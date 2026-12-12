import { personalStorage } from '../../lib/sync/personalStorage';
import { geminiTtsClient } from './geminiTtsClient';
import {
  NarrationPlaybackState,
  NarrationPreferences,
  RecipeChapter,
  SpeechSegment,
  SpeedPreset,
  TtsProvider,
  TtsSpeakCallbacks,
  TtsVoiceOption,
} from './types';
import { webSpeechTtsProvider } from './webSpeechProvider';

const TTS_PREFS_STORAGE_KEY = 'culina_tts_prefs_v1';

export interface SpeedPresetConfig {
  id: SpeedPreset;
  label: string;
  webSpeechRate: number;
  audioPlaybackRate: number;
}

export const SPEED_PRESETS: Record<SpeedPreset, SpeedPresetConfig> = {
  slow: {
    id: 'slow',
    label: 'Lenta',
    webSpeechRate: 0.8,
    audioPlaybackRate: 0.85,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    webSpeechRate: 0.94,
    audioPlaybackRate: 1.0,
  },
  fast: {
    id: 'fast',
    label: 'Rápida',
    webSpeechRate: 1.15,
    audioPlaybackRate: 1.18,
  },
};

export const SPEED_PRESET_LIST: SpeedPresetConfig[] = [
  SPEED_PRESETS.slow,
  SPEED_PRESETS.normal,
  SPEED_PRESETS.fast,
];

export const SAMPLE_VOICE_TEXT =
  'Hola, soy tu guía en Culina. Hoy vamos a cocinar juntos paso a paso, con calma y buen ritmo.';

function deriveSpeedPresetFromRate(rate: number): SpeedPreset {
  if (rate <= 0.87) return 'slow';
  if (rate >= 1.08) return 'fast';
  return 'normal';
}

export const DEFAULT_NARRATION_PREFERENCES: NarrationPreferences = {
  speedPreset: 'normal',
  rate: SPEED_PRESETS.normal.webSpeechRate,
  voiceId: null,
};

export function loadNarrationPreferences(): NarrationPreferences {
  try {
    const raw = personalStorage.getItem(TTS_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_NARRATION_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<NarrationPreferences>;

    let speedPreset: SpeedPreset = 'normal';
    if (
      parsed.speedPreset === 'slow' ||
      parsed.speedPreset === 'normal' ||
      parsed.speedPreset === 'fast'
    ) {
      speedPreset = parsed.speedPreset;
    } else if (typeof parsed.rate === 'number') {
      speedPreset = deriveSpeedPresetFromRate(parsed.rate);
    }

    const rate = SPEED_PRESETS[speedPreset].webSpeechRate;

    let voiceId = typeof parsed.voiceId === 'string' ? parsed.voiceId : null;
    if (voiceId && !voiceId.startsWith('gemini:') && !voiceId.startsWith('webspeech:')) {
      voiceId = `webspeech:${voiceId}`;
    }

    return { speedPreset, rate, voiceId };
  } catch {
    return DEFAULT_NARRATION_PREFERENCES;
  }
}

export function saveNarrationPreferences(prefs: NarrationPreferences): void {
  try {
    personalStorage.setItem(TTS_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function getRateForEngine(
  speedPreset: SpeedPreset,
  engine: 'gemini' | 'webspeech'
): number {
  const cfg = SPEED_PRESETS[speedPreset] || SPEED_PRESETS.normal;
  return engine === 'gemini' ? cfg.audioPlaybackRate : cfg.webSpeechRate;
}

export interface ChapterSpeakCallbacks {
  onChapterChange: (chapterIndex: number, stepIndex: number | null) => void;
  onSegmentStart?: (segment: SpeechSegment) => void;
  onStateChange: (state: NarrationPlaybackState) => void;
  onComplete: () => void;
  onError: (message: string) => void;
}

class UnifiedCulinaTtsProvider implements TtsProvider {
  readonly id = 'culina-unified-tts';
  readonly name = 'Culina Voz Natural';

  private activeEngine: 'gemini' | 'webspeech' | null = null;
  private cachedVoices: TtsVoiceOption[] = [];
  private chapterSessionToken = 0;

  isSupported(): boolean {
    return webSpeechTtsProvider.isSupported() || typeof fetch === 'function';
  }

  async getAvailableVoices(): Promise<TtsVoiceOption[]> {
    const [geminiVoices, webVoices] = await Promise.all([
      geminiTtsClient.fetchAvailableVoices(),
      webSpeechTtsProvider.getAvailableVoices(),
    ]);

    this.cachedVoices = [...geminiVoices, ...webVoices];
    return this.cachedVoices;
  }

  onVoicesChanged(listener: (voices: TtsVoiceOption[]) => void): () => void {
    const refresh = () => {
      void this.getAvailableVoices().then(listener);
    };

    const unsubWeb = webSpeechTtsProvider.onVoicesChanged(refresh);
    const unsubGemini = geminiTtsClient.onAvailabilityChanged(refresh);

    return () => {
      unsubWeb();
      unsubGemini();
    };
  }

  private resolveEngineForVoice(voiceId: string | null): 'gemini' | 'webspeech' {
    if (
      voiceId &&
      geminiTtsClient.isGeminiVoiceId(voiceId) &&
      this.cachedVoices.some((v) => v.id === voiceId && v.engine === 'gemini')
    ) {
      return 'gemini';
    }
    if (
      !voiceId &&
      this.cachedVoices.length > 0 &&
      this.cachedVoices[0].engine === 'gemini'
    ) {
      return 'gemini';
    }
    return 'webspeech';
  }

  /**
   * Warm up the TTS engine and cache only the entry segment of the target chapter
   * so hitting Play starts instantaneously without wasting bandwidth.
   */
  async prepareChapter(
    chapter: RecipeChapter | undefined,
    voiceId: string | null
  ): Promise<void> {
    if (this.cachedVoices.length === 0) {
      await this.getAvailableVoices();
    }
    webSpeechTtsProvider.warmUp();

    const engine = this.resolveEngineForVoice(voiceId);
    if (engine === 'gemini' && chapter && chapter.segments.length > 0) {
      const targetVoiceId =
        voiceId ||
        this.cachedVoices.find((v) => v.engine === 'gemini')?.id ||
        'gemini:Kore';
      await geminiTtsClient.preloadSegment(chapter.segments[0].text, targetVoiceId);
    }
  }

  speak(
    segments: SpeechSegment[],
    options: { rate: number; voiceId: string | null; speedPreset?: SpeedPreset },
    callbacks: TtsSpeakCallbacks
  ): void {
    this.stop();

    const preset = options.speedPreset || deriveSpeedPresetFromRate(options.rate);
    const engine = this.resolveEngineForVoice(options.voiceId);
    this.activeEngine = engine;

    if (engine === 'gemini') {
      const targetVoiceId =
        options.voiceId ||
        this.cachedVoices.find((v) => v.engine === 'gemini')?.id ||
        'gemini:Kore';

      geminiTtsClient.speak(
        segments,
        {
          rate: getRateForEngine(preset, 'gemini'),
          voiceId: targetVoiceId,
        },
        callbacks
      );
      return;
    }

    webSpeechTtsProvider.speak(
      segments,
      {
        rate: getRateForEngine(preset, 'webspeech'),
        voiceId: options.voiceId,
      },
      callbacks
    );
  }

  /**
   * Plays chapters sequentially starting from `startChapterIndex`,
   * automatically advancing across steps unless `singleChapterOnly` is true.
   */
  speakChapters(
    chapters: RecipeChapter[],
    startChapterIndex: number,
    options: {
      voiceId: string | null;
      speedPreset: SpeedPreset;
      singleChapterOnly?: boolean;
    },
    callbacks: ChapterSpeakCallbacks
  ): void {
    this.stop();
    const token = ++this.chapterSessionToken;

    if (
      chapters.length === 0 ||
      startChapterIndex < 0 ||
      startChapterIndex >= chapters.length
    ) {
      callbacks.onStateChange('idle');
      callbacks.onComplete();
      return;
    }

    const engine = this.resolveEngineForVoice(options.voiceId);
    this.activeEngine = engine;

    const targetVoiceId =
      engine === 'gemini'
        ? options.voiceId ||
          this.cachedVoices.find((v) => v.engine === 'gemini')?.id ||
          'gemini:Kore'
        : options.voiceId;

    const playChapterAt = (idx: number) => {
      if (token !== this.chapterSessionToken) return;
      if (idx >= chapters.length) {
        callbacks.onStateChange('idle');
        callbacks.onComplete();
        return;
      }

      const chapter = chapters[idx];
      const nextChapter = !options.singleChapterOnly ? chapters[idx + 1] : undefined;
      const prefetchNextText = nextChapter?.segments[0]?.text;

      callbacks.onChapterChange(chapter.chapterIndex, chapter.stepIndex);

      const segmentCallbacks: TtsSpeakCallbacks = {
        onSegmentStart: (seg) => {
          if (token !== this.chapterSessionToken) return;
          callbacks.onSegmentStart?.(seg);
        },
        onStateChange: (state) => {
          if (token !== this.chapterSessionToken) return;
          callbacks.onStateChange(state);
        },
        onComplete: () => {
          if (token !== this.chapterSessionToken) return;
          if (options.singleChapterOnly || idx + 1 >= chapters.length) {
            callbacks.onStateChange('idle');
            callbacks.onComplete();
          } else {
            playChapterAt(idx + 1);
          }
        },
        onError: (msg) => {
          if (token !== this.chapterSessionToken) return;
          callbacks.onError(msg);
        },
      };

      if (engine === 'gemini') {
        geminiTtsClient.speak(
          chapter.segments,
          {
            rate: getRateForEngine(options.speedPreset, 'gemini'),
            voiceId: targetVoiceId,
            prefetchNextText,
          },
          segmentCallbacks
        );
      } else {
        webSpeechTtsProvider.speak(
          chapter.segments,
          {
            rate: getRateForEngine(options.speedPreset, 'webspeech'),
            voiceId: targetVoiceId,
          },
          segmentCallbacks
        );
      }
    };

    playChapterAt(startChapterIndex);
  }

  speakSample(
    voice: TtsVoiceOption,
    speedPreset: SpeedPreset,
    callbacks: {
      onStateChange: (state: NarrationPlaybackState) => void;
      onComplete: () => void;
      onError: (msg: string) => void;
    }
  ): void {
    const sampleSegment: SpeechSegment = {
      id: `sample-${voice.id}`,
      text: SAMPLE_VOICE_TEXT,
      section: 'intro',
      stepIndex: null,
      pauseAfterMs: 0,
    };

    this.stop();
    this.activeEngine = voice.engine;

    if (voice.engine === 'gemini') {
      geminiTtsClient.speak(
        [sampleSegment],
        {
          rate: getRateForEngine(speedPreset, 'gemini'),
          voiceId: voice.id,
        },
        {
          onSegmentStart: () => {},
          onStateChange: callbacks.onStateChange,
          onComplete: callbacks.onComplete,
          onError: callbacks.onError,
        }
      );
      return;
    }

    webSpeechTtsProvider.speak(
      [sampleSegment],
      {
        rate: getRateForEngine(speedPreset, 'webspeech'),
        voiceId: voice.id,
      },
      {
        onSegmentStart: () => {},
        onStateChange: callbacks.onStateChange,
        onComplete: callbacks.onComplete,
        onError: callbacks.onError,
      }
    );
  }

  pause(): void {
    if (this.activeEngine === 'gemini') {
      geminiTtsClient.pause();
    } else if (this.activeEngine === 'webspeech') {
      webSpeechTtsProvider.pause();
    }
  }

  resume(): void {
    if (this.activeEngine === 'gemini') {
      geminiTtsClient.resume();
    } else if (this.activeEngine === 'webspeech') {
      webSpeechTtsProvider.resume();
    }
  }

  stop(): void {
    this.chapterSessionToken += 1;
    geminiTtsClient.stop();
    webSpeechTtsProvider.stop();
    this.activeEngine = null;
  }
}

export const culinaUnifiedTtsProvider = new UnifiedCulinaTtsProvider();

export function getCulinaTtsProvider(): UnifiedCulinaTtsProvider {
  return culinaUnifiedTtsProvider;
}
