export type NarrationPlaybackState = 'idle' | 'preparing' | 'speaking' | 'paused';

export type SpeechSection = 'intro' | 'ingredients' | 'step' | 'tip';

export type SpeedPreset = 'slow' | 'normal' | 'fast';

export type VoiceEngine = 'gemini' | 'webspeech';

export type VoiceGender = 'femenina' | 'masculina' | 'neutra';

export type VoiceGenderFilter = 'all' | 'femenina' | 'masculina';

export interface SpeechSegment {
  id: string;
  text: string;
  section: SpeechSection;
  stepIndex: number | null;
  /** Natural silence after finishing this segment (ms) */
  pauseAfterMs: number;
}

export interface RecipeChapter {
  id: string;
  chapterIndex: number;
  /** null for opening intro/ingredients chapter; 0..N-1 for preparation steps */
  stepIndex: number | null;
  title: string;
  segments: SpeechSegment[];
}

export interface RecipeAudioProgress {
  chapterIndex: number;
  stepIndex: number | null;
  updatedAt: number;
}

export interface TtsVoiceOption {
  id: string;
  name: string;
  lang: string;
  label: string;
  description?: string;
  isArgentine: boolean;
  isNatural: boolean;
  genderHint: VoiceGender;
  engine: VoiceEngine;
  voiceName?: string;
}

export interface NarrationPreferences {
  speedPreset: SpeedPreset;
  rate: number;
  voiceId: string | null;
}

export interface TtsSpeakCallbacks {
  onSegmentStart: (segment: SpeechSegment, index: number, total: number) => void;
  onStateChange: (state: NarrationPlaybackState) => void;
  onComplete: () => void;
  onError: (message: string) => void;
}

export interface TtsProvider {
  readonly id: string;
  readonly name: string;
  isSupported(): boolean;
  getAvailableVoices(): Promise<TtsVoiceOption[]>;
  onVoicesChanged(listener: (voices: TtsVoiceOption[]) => void): () => void;
  speak(
    segments: SpeechSegment[],
    options: { rate: number; voiceId: string | null },
    callbacks: TtsSpeakCallbacks
  ): void;
  pause(): void;
  resume(): void;
  stop(): void;
}
