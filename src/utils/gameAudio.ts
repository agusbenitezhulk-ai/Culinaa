// Subtle Web Audio API synthesizer for tactile game feedback (isolated from TTS narration)

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export type GameSoundCue =
  | 'tap'
  | 'select'
  | 'action'
  | 'success'
  | 'warn'
  | 'error'
  | 'complete'
  | 'reward';

export function playGameCue(kind: GameSoundCue, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const playTone = (
      freq: number,
      startOffset: number,
      duration: number,
      volume: number,
      type: OscillatorType = 'sine'
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    switch (kind) {
      case 'tap':
      case 'select':
        // Crisp light wooden tap
        playTone(540, 0, 0.045, 0.03, 'triangle');
        break;
      case 'action':
        // Soft ceramic step click
        playTone(440, 0, 0.05, 0.032, 'sine');
        playTone(620, 0.035, 0.06, 0.028, 'sine');
        break;
      case 'warn':
      case 'error':
        // Gentle low muted knock without harsh buzz
        playTone(280, 0, 0.09, 0.035, 'triangle');
        playTone(220, 0.075, 0.12, 0.03, 'triangle');
        break;
      case 'success':
        playTone(523.25, 0, 0.1, 0.04, 'sine');
        playTone(659.25, 0.075, 0.15, 0.04, 'sine');
        break;
      case 'complete':
        playTone(523.25, 0, 0.11, 0.04, 'sine');
        playTone(659.25, 0.085, 0.11, 0.04, 'sine');
        playTone(783.99, 0.17, 0.22, 0.045, 'sine');
        break;
      case 'reward':
        // Uplifting celebratory arpeggio when unlocking utensil/badge/title
        playTone(523.25, 0, 0.1, 0.038, 'sine');
        playTone(659.25, 0.07, 0.1, 0.038, 'sine');
        playTone(783.99, 0.14, 0.11, 0.04, 'sine');
        playTone(1046.5, 0.22, 0.26, 0.045, 'sine');
        break;
    }
  } catch {
    // Ignore audio context issues in restricted browser contexts
  }
}
