import React, { useEffect, useMemo, useState } from 'react';
import { Check, Loader2, Square, Volume2 } from 'lucide-react';
import {
  getCulinaTtsProvider,
  SPEED_PRESETS,
  SPEED_PRESET_LIST,
} from '../utils/tts/neuralTtsAdapter';
import {
  NarrationPreferences,
  SpeedPreset,
  TtsVoiceOption,
  VoiceGenderFilter,
} from '../utils/tts/types';

interface VoiceSelectorPanelProps {
  preferences: NarrationPreferences;
  onUpdatePreferences: (next: NarrationPreferences) => void;
  /** Optional hook if parent wants to stop active full-recipe narration before previewing */
  onBeforeSamplePlay?: () => void;
  compact?: boolean;
}

const GENDER_LABEL: Record<TtsVoiceOption['genderHint'], string> = {
  femenina: 'Femenina',
  masculina: 'Masculina',
  neutra: 'Voz estándar',
};

export const VoiceSelectorPanel: React.FC<VoiceSelectorPanelProps> = ({
  preferences,
  onUpdatePreferences,
  onBeforeSamplePlay,
  compact = false,
}) => {
  const ttsProvider = useMemo(() => getCulinaTtsProvider(), []);
  const [voices, setVoices] = useState<TtsVoiceOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [genderFilter, setGenderFilter] = useState<VoiceGenderFilter>('all');
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const [isPreparingSample, setIsPreparingSample] = useState(false);
  const [sampleError, setSampleError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);

    const applyVoices = (list: TtsVoiceOption[]) => {
      if (!mounted) return;
      setVoices(list);
      setIsLoading(false);

      // Ensure selected voice resolves to a real available voice
      if (list.length > 0) {
        const stillValid =
          preferences.voiceId && list.some((v) => v.id === preferences.voiceId);
        if (!stillValid) {
          onUpdatePreferences({
            ...preferences,
            voiceId: list[0].id,
          });
        }
      }
    };

    void ttsProvider.getAvailableVoices().then(applyVoices);
    const unsub = ttsProvider.onVoicesChanged(applyVoices);

    return () => {
      mounted = false;
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ttsProvider]);

  useEffect(() => {
    return () => {
      if (previewingVoiceId) {
        ttsProvider.stop();
      }
    };
  }, [previewingVoiceId, ttsProvider]);

  const filteredVoices = useMemo(() => {
    if (genderFilter === 'all') return voices;
    return voices.filter((v) => v.genderHint === genderFilter);
  }, [voices, genderFilter]);

  const activeVoiceId = useMemo(() => {
    if (preferences.voiceId && voices.some((v) => v.id === preferences.voiceId)) {
      return preferences.voiceId;
    }
    return voices[0]?.id || null;
  }, [preferences.voiceId, voices]);

  const handleSpeedSelect = (preset: SpeedPreset) => {
    onUpdatePreferences({
      ...preferences,
      speedPreset: preset,
      rate: SPEED_PRESETS[preset].webSpeechRate,
    });
  };

  const handleVoiceSelect = (voice: TtsVoiceOption) => {
    onUpdatePreferences({
      ...preferences,
      voiceId: voice.id,
    });
  };

  const handleToggleSample = (voice: TtsVoiceOption) => {
    setSampleError(null);
    if (previewingVoiceId === voice.id) {
      ttsProvider.stop();
      setPreviewingVoiceId(null);
      setIsPreparingSample(false);
      return;
    }

    onBeforeSamplePlay?.();
    setPreviewingVoiceId(voice.id);
    setIsPreparingSample(false);

    ttsProvider.speakSample(voice, preferences.speedPreset, {
      onStateChange: (state) => {
        setIsPreparingSample(state === 'preparing');
        if (state === 'idle') {
          setPreviewingVoiceId((current) =>
            current === voice.id ? null : current
          );
          setIsPreparingSample(false);
        }
      },
      onComplete: () => {
        setPreviewingVoiceId((current) =>
          current === voice.id ? null : current
        );
        setIsPreparingSample(false);
      },
      onError: (msg) => {
        setSampleError(msg);
        setPreviewingVoiceId(null);
        setIsPreparingSample(false);
      },
    });
  };

  const femaleCount = voices.filter((v) => v.genderHint === 'femenina').length;
  const maleCount = voices.filter((v) => v.genderHint === 'masculina').length;

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Speed Control: Lenta / Normal / Rápida */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[var(--culina-text-primary)]">Velocidad de voz</p>
          {!compact && (
            <p className="text-xs text-[var(--culina-text-muted)]">
              Se aplica a la lectura completa y a cada paso.
            </p>
          )}
        </div>

        <div
          role="group"
          aria-label="Velocidad de narración"
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-1"
        >
          {SPEED_PRESET_LIST.map((preset) => {
            const isActive = preferences.speedPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSpeedSelect(preset.id)}
                className={`min-h-[34px] rounded-lg px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                    : 'text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Gender Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold text-[var(--culina-text-primary)]">
          Voces disponibles ({voices.length})
        </p>

        <div
          role="tablist"
          aria-label="Filtrar voces por género"
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-1"
        >
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'femenina', label: `Femeninas${femaleCount ? ` (${femaleCount})` : ''}` },
              { id: 'masculina', label: `Masculinas${maleCount ? ` (${maleCount})` : ''}` },
            ] as { id: VoiceGenderFilter; label: string }[]
          ).map((tab) => {
            const isActive = genderFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setGenderFilter(tab.id)}
                className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--culina-bg-elevated)] font-semibold text-[var(--culina-text-primary)] shadow-xs'
                    : 'text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {sampleError && (
        <p className="rounded-xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--culina-accent-danger-text)]">
          {sampleError}
        </p>
      )}

      {/* Real Voices List */}
      {isLoading ? (
        <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-5 text-center text-xs text-[var(--culina-text-muted)]">
          Detectando voces disponibles en español...
        </div>
      ) : voices.length === 0 ? (
        <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-5 text-center text-xs text-[var(--culina-text-muted)]">
          No se detectaron voces en español disponibles en este navegador o servidor.
        </div>
      ) : filteredVoices.length === 0 ? (
        <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-5 text-center text-xs text-[var(--culina-text-muted)]">
          No hay voces de categoría {genderFilter} disponibles en este dispositivo. Prueba con «Todas».
        </div>
      ) : (
        <div
          className={`divide-y divide-[var(--culina-border)] overflow-hidden rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] ${
            compact ? 'max-h-64 overflow-y-auto' : ''
          }`}
        >
          {filteredVoices.map((voice) => {
            const isSelected = activeVoiceId === voice.id;
            const isPreviewing = previewingVoiceId === voice.id;
            const engineLabel =
              voice.engine === 'gemini' ? 'Gemini TTS' : 'Navegador';
            const localeTag = voice.isArgentine ? 'es-AR' : voice.lang;

            return (
              <div
                key={voice.id}
                className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                  isSelected ? 'bg-[var(--culina-bg-accent-soft)]/65' : 'hover:bg-[var(--culina-bg-surface)]/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleVoiceSelect(voice)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected
                        ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                        : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--culina-text-primary)]">
                      {voice.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--culina-text-muted)]">
                      {GENDER_LABEL[voice.genderHint]} · {localeTag} · {engineLabel}
                      {voice.description && voice.engine === 'gemini'
                        ? ` · ${voice.description}`
                        : ''}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleSample(voice)}
                  aria-label={
                    isPreviewing
                      ? `Detener muestra de ${voice.name}`
                      : `Escuchar muestra de ${voice.name}`
                  }
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isPreviewing
                      ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                      : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                  }`}
                >
                  {isPreviewing && isPreparingSample ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>Preparando</span>
                    </>
                  ) : isPreviewing ? (
                    <>
                      <Square className="h-3 w-3 fill-current" />
                      <span>Detener</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[var(--culina-accent-primary)]" />
                      <span>Muestra</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
