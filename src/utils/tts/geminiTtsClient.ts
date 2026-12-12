import {
  getCachedAudioUrl,
  getCachedMemoryUrl,
  storeCachedAudioFromBase64,
} from './audioCache';
import {
  NarrationPlaybackState,
  SpeechSegment,
  TtsSpeakCallbacks,
  TtsVoiceOption,
} from './types';

interface TtsStatusResponse {
  available: boolean;
  voices?: TtsVoiceOption[];
}

interface SpeakResponse {
  mimeType: string;
  audioBase64: string;
}

class GeminiTtsClient {
  private cachedVoices: TtsVoiceOption[] | null = null;
  private statusChecked = false;
  private runtimeDisabled = false;
  private statusListeners = new Set<() => void>();

  private audioEl: HTMLAudioElement | null = null;
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private abortController: AbortController | null = null;
  private inflightRequests = new Map<string, Promise<string>>();
  private playbackState: NarrationPlaybackState = 'idle';
  private pendingPauseAdvance = false;
  private currentIndex = 0;
  private segments: SpeechSegment[] = [];
  private rate = 1.0;
  private voiceName = 'Kore';
  private callbacks: TtsSpeakCallbacks | null = null;
  private runToken = 0;

  onAvailabilityChanged(listener: () => void): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private notifyAvailabilityChanged() {
    this.statusListeners.forEach((fn) => fn());
  }

  async fetchAvailableVoices(forceRefresh = false): Promise<TtsVoiceOption[]> {
    if (this.runtimeDisabled) return [];
    if (this.statusChecked && !forceRefresh && this.cachedVoices) {
      return this.cachedVoices;
    }

    try {
      const res = await fetch('/api/tts/status');
      if (!res.ok) {
        this.statusChecked = true;
        this.cachedVoices = [];
        return [];
      }
      const data = (await res.json()) as TtsStatusResponse;
      this.statusChecked = true;
      this.cachedVoices =
        data.available && Array.isArray(data.voices) ? data.voices : [];
      return this.cachedVoices;
    } catch {
      this.statusChecked = true;
      this.cachedVoices = [];
      return [];
    }
  }

  isGeminiVoiceId(voiceId: string | null): boolean {
    return Boolean(voiceId && voiceId.startsWith('gemini:'));
  }

  private extractVoiceName(voiceId: string | null): string {
    if (!voiceId) return 'Kore';
    return voiceId.startsWith('gemini:')
      ? voiceId.slice('gemini:'.length)
      : voiceId;
  }

  private async fetchAudioUrl(
    text: string,
    voiceName: string,
    signal?: AbortSignal
  ): Promise<string> {
    const cacheKey = `${voiceName}::${text}`;

    // 1. Check persistent IndexedDB + memory cache first (0 network cost)
    const cachedUrl = await getCachedAudioUrl(cacheKey);
    if (cachedUrl) {
      return cachedUrl;
    }

    // 2. Deduplicate concurrent in-flight fetches for the same clip
    const existing = this.inflightRequests.get(cacheKey);
    if (existing) {
      return existing;
    }

    const promise = (async () => {
      const res = await fetch('/api/tts/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceName }),
        signal,
      });

      if (!res.ok) {
        let errorMessage = 'No se pudo generar el audio con Gemini TTS.';
        let code = '';
        try {
          const errBody = (await res.json()) as { error?: string; code?: string };
          if (errBody.error) errorMessage = errBody.error;
          if (errBody.code) code = errBody.code;
        } catch {
          // Ignore JSON parse failure
        }

        if (code === 'MISSING_KEY' || code === 'UNAVAILABLE') {
          this.runtimeDisabled = true;
          this.cachedVoices = [];
          this.notifyAvailabilityChanged();
        }
        throw new Error(errorMessage);
      }

      const data = (await res.json()) as SpeakResponse;
      return storeCachedAudioFromBase64(
        cacheKey,
        data.audioBase64,
        data.mimeType || 'audio/wav'
      );
    })();

    promise.finally(() => {
      if (this.inflightRequests.get(cacheKey) === promise) {
        this.inflightRequests.delete(cacheKey);
      }
    });

    this.inflightRequests.set(cacheKey, promise);
    return promise;
  }

  /**
   * Smartly preloads a single segment (e.g. entry segment or immediate next step)
   * without bulk-downloading the entire recipe.
   */
  async preloadSegment(text: string, voiceId: string | null): Promise<void> {
    if (this.runtimeDisabled || !text.trim()) return;
    const voiceName = this.extractVoiceName(voiceId);
    try {
      await this.fetchAudioUrl(text, voiceName);
    } catch {
      // Quietly ignore preload failures; active play will surface errors if needed
    }
  }

  private clearPauseTimer() {
    if (this.pauseTimer !== null) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
  }

  private setState(next: NarrationPlaybackState) {
    this.playbackState = next;
    this.callbacks?.onStateChange(next);
  }

  speak(
    segments: SpeechSegment[],
    options: { rate: number; voiceId: string | null; prefetchNextText?: string },
    callbacks: TtsSpeakCallbacks
  ): void {
    this.stopInternal(false);
    this.runToken += 1;
    this.segments = segments;
    this.currentIndex = 0;
    this.rate = options.rate;
    this.voiceName = this.extractVoiceName(options.voiceId);
    this.callbacks = callbacks;
    this.pendingPauseAdvance = false;

    if (segments.length === 0) {
      this.setState('idle');
      callbacks.onComplete();
      return;
    }

    void this.playCurrentSegment(this.runToken, options.prefetchNextText);
  }

  private async playCurrentSegment(
    token: number,
    externalPrefetchText?: string
  ): Promise<void> {
    if (token !== this.runToken) return;
    if (this.currentIndex >= this.segments.length) {
      this.setState('idle');
      this.callbacks?.onComplete();
      return;
    }

    const segment = this.segments[this.currentIndex];
    this.callbacks?.onSegmentStart(segment, this.currentIndex, this.segments.length);

    const cacheKey = `${this.voiceName}::${segment.text}`;
    const alreadyInMemory = Boolean(getCachedMemoryUrl(cacheKey));
    if (!alreadyInMemory) {
      this.setState('preparing');
    }

    this.abortController = new AbortController();

    try {
      const objectUrl = await this.fetchAudioUrl(
        segment.text,
        this.voiceName,
        this.abortController.signal
      );

      if (token !== this.runToken) return;

      // Smart 1-clip lookahead prefetch: either next segment inside chapter or next chapter's opener
      const nextSegment = this.segments[this.currentIndex + 1];
      if (nextSegment) {
        void this.fetchAudioUrl(nextSegment.text, this.voiceName).catch(() => {});
      } else if (externalPrefetchText) {
        void this.fetchAudioUrl(externalPrefetchText, this.voiceName).catch(() => {});
      }

      const audio = new Audio(objectUrl);
      this.audioEl = audio;
      audio.playbackRate = Math.min(1.35, Math.max(0.75, this.rate));

      audio.onended = () => {
        if (token !== this.runToken) return;
        if (this.playbackState === 'paused') {
          this.pendingPauseAdvance = true;
          return;
        }
        const waitMs = Math.max(0, segment.pauseAfterMs);
        if (waitMs === 0) {
          this.currentIndex += 1;
          void this.playCurrentSegment(token, externalPrefetchText);
        } else {
          this.clearPauseTimer();
          this.pauseTimer = setTimeout(() => {
            if (token !== this.runToken) return;
            if (this.playbackState === 'paused') {
              this.pendingPauseAdvance = true;
              return;
            }
            this.currentIndex += 1;
            void this.playCurrentSegment(token, externalPrefetchText);
          }, waitMs);
        }
      };

      audio.onerror = () => {
        if (token !== this.runToken) return;
        this.setState('idle');
        this.callbacks?.onError('No se pudo reproducir el audio generado.');
      };

      if (this.playbackState === 'paused') {
        return;
      }

      this.setState('speaking');
      await audio.play();
    } catch (err: unknown) {
      if (token !== this.runToken) return;
      if ((err as { name?: string })?.name === 'AbortError') return;
      this.setState('idle');
      const msg =
        err instanceof Error
          ? err.message
          : 'Gemini TTS no pudo responder en este momento.';
      this.callbacks?.onError(msg);
    }
  }

  pause(): void {
    if (this.playbackState !== 'speaking' && this.playbackState !== 'preparing') return;
    this.setState('paused');
    if (this.pauseTimer !== null) {
      this.clearPauseTimer();
      this.pendingPauseAdvance = true;
    }
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
  }

  resume(): void {
    if (this.playbackState !== 'paused') return;
    this.setState('speaking');
    const token = this.runToken;

    if (this.pendingPauseAdvance) {
      this.pendingPauseAdvance = false;
      this.currentIndex += 1;
      void this.playCurrentSegment(token);
      return;
    }

    if (this.audioEl && this.audioEl.paused) {
      void this.audioEl.play().catch(() => {});
    } else if (!this.audioEl) {
      void this.playCurrentSegment(token);
    }
  }

  stop(): void {
    this.stopInternal(true);
  }

  private stopInternal(notifyIdle: boolean) {
    this.runToken += 1;
    this.clearPauseTimer();
    this.pendingPauseAdvance = false;
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.audioEl) {
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }

    if (notifyIdle) {
      this.setState('idle');
    } else {
      this.playbackState = 'idle';
    }
  }
}

export const geminiTtsClient = new GeminiTtsClient();
