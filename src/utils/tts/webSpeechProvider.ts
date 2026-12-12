import {
  NarrationPlaybackState,
  SpeechSegment,
  TtsProvider,
  TtsSpeakCallbacks,
  TtsVoiceOption,
  VoiceGender,
} from './types';

const FEMALE_NAME_HINTS = [
  'elena',
  'sofia',
  'sofía',
  'valeria',
  'monica',
  'mónica',
  'paulina',
  'sabina',
  'helena',
  'laura',
  'lucia',
  'lucía',
  'camila',
  'paloma',
  'marisol',
  'dalia',
  'ximena',
  'andrea',
  'maria',
  'maría',
  'carmen',
  'isabel',
  'conchita',
  'penelope',
  'penélope',
  'valentina',
  'florencia',
  'veronica',
  'verónica',
  'female',
  'mujer',
  'femenina',
];

const MALE_NAME_HINTS = [
  'tomas',
  'tomás',
  'jorge',
  'diego',
  'pablo',
  'mateo',
  'carlos',
  'alvaro',
  'álvaro',
  'raul',
  'raúl',
  'alonso',
  'enrique',
  'emilio',
  'santiago',
  'miguel',
  'sergio',
  'antonio',
  'andres',
  'andrés',
  'juan',
  'male',
  'hombre',
  'masculina',
];

const NATURAL_VOICE_HINTS = [
  'natural',
  'neural',
  'online',
  'google',
  'wavenet',
  'studio',
  'premium',
  'enhanced',
  'siri',
];

const ROBOTIC_VOICE_HINTS = [
  'espeak',
  'mbrola',
  'festival',
  'eloquence',
  'compact',
  'robot',
];

export function inferWebSpeechGender(voiceName: string): VoiceGender {
  const lower = voiceName.toLowerCase();
  if (FEMALE_NAME_HINTS.some((hint) => lower.includes(hint))) return 'femenina';
  if (MALE_NAME_HINTS.some((hint) => lower.includes(hint))) return 'masculina';
  return 'neutra';
}

function isLikelyNatural(voice: SpeechSynthesisVoice): boolean {
  const lower = voice.name.toLowerCase();
  if (ROBOTIC_VOICE_HINTS.some((bad) => lower.includes(bad))) return false;
  if (NATURAL_VOICE_HINTS.some((good) => lower.includes(good))) return true;
  return !voice.localService;
}

function scoreSpanishVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  const lowerName = voice.name.toLowerCase();
  let score = 0;

  if (lang === 'es-ar' || lang.startsWith('es-ar')) {
    score += 1000;
  } else if (lang === 'es-uy' || lang === 'es-419') {
    score += 700;
  } else if (
    lang === 'es-mx' ||
    lang === 'es-us' ||
    lang === 'es-cl' ||
    lang === 'es-co'
  ) {
    score += 550;
  } else if (lang.startsWith('es')) {
    score += 400;
  }

  if (NATURAL_VOICE_HINTS.some((hint) => lowerName.includes(hint))) {
    score += 220;
  }
  if (!voice.localService) {
    score += 120;
  }
  if (ROBOTIC_VOICE_HINTS.some((bad) => lowerName.includes(bad))) {
    score -= 600;
  }

  return score;
}

function formatLocaleLabel(lang: string): string {
  const lower = lang.toLowerCase();
  if (lower.startsWith('es-ar')) return 'Argentina';
  if (lower.startsWith('es-uy')) return 'Uruguay';
  if (lower.startsWith('es-419')) return 'Latinoamérica';
  if (lower.startsWith('es-mx')) return 'México';
  if (lower.startsWith('es-us')) return 'EE. UU.';
  if (lower.startsWith('es-cl')) return 'Chile';
  if (lower.startsWith('es-co')) return 'Colombia';
  if (lower.startsWith('es-es')) return 'España';
  return lang;
}

function cleanDisplayName(rawName: string): string {
  return rawName
    .replace(/\bMicrosoft\b/gi, '')
    .replace(/\bOnline\s*\(Natural\)\b/gi, '')
    .replace(/\bNatural\b/gi, '')
    .replace(/\s*-\s*Spanish.*$/i, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function toVoiceOption(voice: SpeechSynthesisVoice): TtsVoiceOption {
  const isNatural = isLikelyNatural(voice);
  const isArgentine = voice.lang.toLowerCase().startsWith('es-ar');
  const genderHint = inferWebSpeechGender(voice.name);
  const shortName = cleanDisplayName(voice.name) || voice.name;
  const locale = formatLocaleLabel(voice.lang);
  const qualityTag = isNatural ? 'Natural' : 'Dispositivo';

  return {
    id: `webspeech:${voice.voiceURI}`,
    name: shortName,
    lang: voice.lang,
    label: `${shortName} (${locale} · ${qualityTag})`,
    description: `${locale} · ${qualityTag}`,
    isArgentine,
    isNatural,
    genderHint,
    engine: 'webspeech',
  };
}

function stripEnginePrefix(voiceId: string | null): string | null {
  if (!voiceId) return null;
  if (voiceId.startsWith('webspeech:')) {
    return voiceId.slice('webspeech:'.length);
  }
  return voiceId;
}

export class WebSpeechTtsProvider implements TtsProvider {
  readonly id = 'web-speech-api';
  readonly name = 'Voces del dispositivo (Web Speech)';

  private segments: SpeechSegment[] = [];
  private currentIndex = 0;
  private rate = 0.94;
  private voiceId: string | null = null;
  private callbacks: TtsSpeakCallbacks | null = null;
  private state: NarrationPlaybackState = 'idle';
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingPauseAdvance = false;
  private runToken = 0;
  private cachedVoices: SpeechSynthesisVoice[] = [];

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      // Eagerly populate browser voice cache before user hits play
      this.cachedVoices = this.getRankedSpanishVoices();
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        this.cachedVoices = this.getRankedSpanishVoices();
      });
    }
  }

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  warmUp(): void {
    if (!this.isSupported()) return;
    this.cachedVoices = this.getRankedSpanishVoices();
  }

  private getRankedSpanishVoices(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return [];
    const all = window.speechSynthesis.getVoices();
    const spanish = all.filter((v) => v.lang.toLowerCase().startsWith('es'));
    return [...spanish].sort((a, b) => scoreSpanishVoice(b) - scoreSpanishVoice(a));
  }

  async getAvailableVoices(): Promise<TtsVoiceOption[]> {
    if (!this.isSupported()) return [];
    const immediate = this.getRankedSpanishVoices();
    if (immediate.length > 0) {
      this.cachedVoices = immediate;
      return immediate.map(toVoiceOption);
    }

    return new Promise((resolve) => {
      let resolved = false;
      const finish = () => {
        if (resolved) return;
        resolved = true;
        const ranked = this.getRankedSpanishVoices();
        this.cachedVoices = ranked;
        resolve(ranked.map(toVoiceOption));
      };
      const timer = setTimeout(finish, 450);
      const handler = () => {
        clearTimeout(timer);
        window.speechSynthesis.removeEventListener('voiceschanged', handler);
        finish();
      };
      window.speechSynthesis.addEventListener('voiceschanged', handler);
    });
  }

  onVoicesChanged(listener: (voices: TtsVoiceOption[]) => void): () => void {
    if (!this.isSupported()) return () => {};
    const handler = () => {
      const ranked = this.getRankedSpanishVoices();
      this.cachedVoices = ranked;
      listener(ranked.map(toVoiceOption));
    };
    window.speechSynthesis.addEventListener('voiceschanged', handler);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', handler);
    };
  }

  private resolveVoice(): SpeechSynthesisVoice | null {
    const ranked =
      this.cachedVoices.length > 0
        ? this.cachedVoices
        : this.getRankedSpanishVoices();
    if (ranked.length === 0) return null;
    const rawUri = stripEnginePrefix(this.voiceId);
    if (rawUri) {
      const matched = ranked.find((v) => v.voiceURI === rawUri);
      if (matched) return matched;
    }
    return ranked[0];
  }

  private clearPauseTimer() {
    if (this.pauseTimer !== null) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
  }

  private setState(next: NarrationPlaybackState) {
    this.state = next;
    this.callbacks?.onStateChange(next);
  }

  speak(
    segments: SpeechSegment[],
    options: { rate: number; voiceId: string | null },
    callbacks: TtsSpeakCallbacks
  ): void {
    if (!this.isSupported()) {
      callbacks.onError('Tu navegador no soporta síntesis de voz.');
      return;
    }

    this.stopInternal(false);
    this.runToken += 1;
    this.segments = segments;
    this.currentIndex = 0;
    this.rate = options.rate;
    this.voiceId = options.voiceId;
    this.callbacks = callbacks;
    this.pendingPauseAdvance = false;

    if (segments.length === 0) {
      this.setState('idle');
      callbacks.onComplete();
      return;
    }

    this.setState('speaking');
    this.speakCurrentSegment(this.runToken);
  }

  private speakCurrentSegment(token: number) {
    if (token !== this.runToken) return;
    if (this.currentIndex >= this.segments.length) {
      this.setState('idle');
      this.callbacks?.onComplete();
      return;
    }

    const segment = this.segments[this.currentIndex];
    const voice = this.resolveVoice();

    this.callbacks?.onSegmentStart(segment, this.currentIndex, this.segments.length);

    const utterance = new SpeechSynthesisUtterance(segment.text);
    utterance.lang = voice?.lang || 'es-AR';
    if (voice) utterance.voice = voice;
    utterance.rate = Math.min(1.4, Math.max(0.7, this.rate));

    const gender = voice ? inferWebSpeechGender(voice.name) : 'neutra';
    utterance.pitch = gender === 'masculina' ? 0.98 : 1.01;
    utterance.volume = 1;

    utterance.onend = () => {
      if (token !== this.runToken) return;
      if (this.state === 'paused') {
        this.pendingPauseAdvance = true;
        return;
      }

      const waitMs = Math.max(0, segment.pauseAfterMs);
      if (waitMs === 0) {
        this.currentIndex += 1;
        this.speakCurrentSegment(token);
      } else {
        this.clearPauseTimer();
        this.pauseTimer = setTimeout(() => {
          if (token !== this.runToken) return;
          if (this.state === 'paused') {
            this.pendingPauseAdvance = true;
            return;
          }
          this.currentIndex += 1;
          this.speakCurrentSegment(token);
        }, waitMs);
      }
    };

    utterance.onerror = (event) => {
      if (token !== this.runToken) return;
      if (event.error === 'canceled' || event.error === 'interrupted') return;
      this.setState('idle');
      this.callbacks?.onError('No se pudo reproducir el audio de voz.');
    };

    window.speechSynthesis.speak(utterance);
  }

  pause(): void {
    if (!this.isSupported() || this.state !== 'speaking') return;
    this.setState('paused');
    if (this.pauseTimer !== null) {
      this.clearPauseTimer();
      this.pendingPauseAdvance = true;
    }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
    }
  }

  resume(): void {
    if (!this.isSupported() || this.state !== 'paused') return;
    this.setState('speaking');
    const token = this.runToken;

    if (this.pendingPauseAdvance) {
      this.pendingPauseAdvance = false;
      this.currentIndex += 1;
      this.speakCurrentSegment(token);
      return;
    }

    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    } else if (!window.speechSynthesis.speaking) {
      this.speakCurrentSegment(token);
    }
  }

  stop(): void {
    this.stopInternal(true);
  }

  private stopInternal(notifyIdle: boolean) {
    this.runToken += 1;
    this.clearPauseTimer();
    this.pendingPauseAdvance = false;
    // Avoid calling cancel() if speechSynthesis is already idle to eliminate cold-start delay
    if (
      this.isSupported() &&
      (window.speechSynthesis.speaking || window.speechSynthesis.paused)
    ) {
      window.speechSynthesis.cancel();
    }
    if (notifyIdle) {
      this.setState('idle');
    } else {
      this.state = 'idle';
    }
  }
}

export const webSpeechTtsProvider = new WebSpeechTtsProvider();
