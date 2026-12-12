import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
  Square,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  PedagogicalMemory,
  ProfessorInquiryStyle,
  ProfessorIntervention,
} from '../types/professor';
import { askProfessorChat } from '../utils/professorApi';
import { PROFESSOR_STYLE_LABELS } from '../utils/professorStorage';
import { getCulinaTtsProvider } from '../utils/tts/neuralTtsAdapter';
import { NarrationPreferences, SpeechSegment } from '../utils/tts/types';
import { ProfessorAvatar } from './ProfessorAvatar';

const INQUIRY_STYLE_ORDER: ProfessorInquiryStyle[] = [
  'scientific_explanation',
  'demonstration',
  'another_example',
  'analogy',
  'different_explanation',
  'more_depth',
  'extra_practice',
];

interface LessonProfessorDrawerProps {
  lessonTitle: string;
  recipeTitle?: string;
  exercisePrompt: string;
  exerciseType: string;
  userName: string;
  pedagogicalSummary: string;
  activeBooksSummary: string;
  skillMapSummary: string;
  narrationPrefs: NarrationPreferences;
  onStyleUsed: (style: ProfessorInquiryStyle) => void;
  onClose: () => void;
}

export const LessonProfessorDrawer: React.FC<LessonProfessorDrawerProps> = ({
  lessonTitle,
  recipeTitle,
  exercisePrompt,
  exerciseType,
  userName,
  pedagogicalSummary,
  activeBooksSummary,
  skillMapSummary,
  narrationPrefs,
  onStyleUsed,
  onClose,
}) => {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState<string | null>(null);
  const [activeStyle, setActiveStyle] = useState<ProfessorInquiryStyle | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const ttsProvider = useMemo(() => getCulinaTtsProvider(), []);

  useEffect(() => {
    return () => {
      ttsProvider.stop();
    };
  }, [ttsProvider]);

  const askWithStyle = async (
    style?: ProfessorInquiryStyle,
    customMessage?: string
  ) => {
    if (isLoading) return;
    setErrorMsg(null);
    setIsLoading(true);
    ttsProvider.stop();
    setIsSpeaking(false);

    if (style) {
      setActiveStyle(style);
      onStyleUsed(style);
    }

    const msg =
      customMessage ||
      (style
        ? `Respecto a esta consigna ("${exercisePrompt}"), necesito: ${PROFESSOR_STYLE_LABELS[style]}.`
        : 'Necesito orientación para razonar esta consigna.');

    try {
      const answer = await askProfessorChat({
        mode: 'lesson',
        lessonMode: 'lesson',
        inquiryStyle: style,
        message: msg,
        context: {
          userName,
          currentLessonTitle: lessonTitle,
          currentRecipeTitle: recipeTitle,
          currentExercisePrompt: exercisePrompt,
          currentExerciseType: exerciseType,
          pedagogicalSummary,
          activeBooksSummary,
          skillMapSummary,
        },
      });
      setReply(answer);
      if (customMessage) setQuestion('');
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No pudimos consultar al Profesor en este momento.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleSpeak = () => {
    if (!reply) return;
    if (isSpeaking) {
      ttsProvider.stop();
      setIsSpeaking(false);
      return;
    }

    const seg: SpeechSegment = {
      id: `lesson-prof-${Date.now()}`,
      text: reply,
      section: 'tip',
      stepIndex: null,
      pauseAfterMs: 0,
    };

    setIsSpeaking(true);
    ttsProvider.speak(
      [seg],
      {
        rate: narrationPrefs.rate,
        voiceId: narrationPrefs.voiceId,
        speedPreset: narrationPrefs.speedPreset,
      },
      {
        onSegmentStart: () => {},
        onStateChange: (st) => {
          if (st === 'idle') setIsSpeaking(false);
        },
        onComplete: () => setIsSpeaking(false),
        onError: (msg) => {
          setIsSpeaking(false);
          setErrorMsg(msg);
        },
      }
    );
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Asistencia del Profesor durante la lección"
    >
      <div className="flex max-h-[86vh] w-full flex-col overflow-hidden rounded-t-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] shadow-2xl sm:max-w-xl sm:rounded-3xl">
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-5 py-4">
          <div className="flex items-center gap-3">
            <ProfessorAvatar size="sm" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                Guía durante práctica
              </p>
              <h3 className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                Consultar al Profesor
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              ttsProvider.stop();
              onClose();
            }}
            aria-label="Cerrar consulta al Profesor"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-3.5 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
            <span className="font-bold text-[var(--culina-text-primary)]">Consigna en curso: </span>
            {exercisePrompt}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
              Pedile un enfoque específico
            </p>
            <div className="flex flex-wrap gap-2">
              {INQUIRY_STYLE_ORDER.map((style) => (
                <button
                  key={style}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void askWithStyle(style)}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeStyle === style
                      ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                      : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                  }`}
                >
                  {PROFESSOR_STYLE_LABELS[style]}
                </button>
              ))}
            </div>
          </div>

          {isLoading && (
            <div className="flex items-center gap-2 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4 text-sm text-[var(--culina-text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--culina-accent-primary)]" />
              <span>Preparando explicación pedagógica...</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] p-4 text-sm text-[var(--culina-accent-danger-text)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {reply && !isLoading && (
            <div className="rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] p-4 shadow-sm">
              <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--culina-text-primary)]">
                {reply}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-[var(--culina-border)] pt-2.5">
                <button
                  type="button"
                  onClick={handleToggleSpeak}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[var(--culina-bg-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--culina-accent-primary)]"
                >
                  {isSpeaking ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      <span>Detener</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Escuchar explicación</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (question.trim()) void askWithStyle(undefined, question.trim());
          }}
          className="shrink-0 border-t border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-5 py-3 pb-safe"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="O escribí tu duda puntual al Profesor..."
              maxLength={600}
              disabled={isLoading}
              className="min-h-[44px] flex-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3.5 text-sm text-[var(--culina-text-primary)] placeholder:text-[var(--culina-text-muted)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isLoading || !question.trim()}
              aria-label="Enviar pregunta"
              className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] transition-colors hover:bg-[var(--culina-accent-primary-hover)] disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface LessonInterventionModalProps {
  intervention: ProfessorIntervention;
  narrationPrefs: NarrationPreferences;
  onResumeLesson: (understood: boolean) => void;
}

export const LessonInterventionModal: React.FC<LessonInterventionModalProps> = ({
  intervention,
  narrationPrefs,
  onResumeLesson,
}) => {
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const ttsProvider = useMemo(() => getCulinaTtsProvider(), []);

  useEffect(() => {
    return () => {
      ttsProvider.stop();
    };
  }, [ttsProvider]);

  const isCorrect = selected === intervention.correctIndex;

  const handleReadIntervention = () => {
    if (isSpeaking) {
      ttsProvider.stop();
      setIsSpeaking(false);
      return;
    }
    const text = `${intervention.gapDiagnosis}. ${intervention.explanation}. Demostración: ${intervention.miniDemonstration}`;
    const seg: SpeechSegment = {
      id: `interv-${Date.now()}`,
      text,
      section: 'tip',
      stepIndex: null,
      pauseAfterMs: 0,
    };
    setIsSpeaking(true);
    ttsProvider.speak(
      [seg],
      {
        rate: narrationPrefs.rate,
        voiceId: narrationPrefs.voiceId,
        speedPreset: narrationPrefs.speedPreset,
      },
      {
        onSegmentStart: () => {},
        onStateChange: (st) => {
          if (st === 'idle') setIsSpeaking(false);
        },
        onComplete: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      }
    );
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Pausa pedagógica del Profesor"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--culina-border)] bg-[var(--culina-bg-gold-soft)] px-5 py-4">
          <div className="flex items-center gap-3">
            <ProfessorAvatar size="sm" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                Pausa pedagógica · Refuerzo de base
              </p>
              <h3 className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                {intervention.topic}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReadIntervention}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--culina-accent-gold-text)]"
          >
            {isSpeaking ? <Square className="h-3.5 w-3.5 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span>{isSpeaking ? 'Detener' : 'Escuchar'}</span>
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div className="rounded-2xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] p-4 text-sm text-[var(--culina-accent-danger-text)]">
            <p className="font-bold">Qué detectamos:</p>
            <p className="mt-1 leading-relaxed">{intervention.gapDiagnosis}</p>
          </div>

          <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4 text-sm leading-relaxed text-[var(--culina-text-primary)]">
            <p className="font-bold text-[var(--culina-accent-primary)]">El fundamento técnico</p>
            <p className="mt-1">{intervention.explanation}</p>
            <div className="mt-3 rounded-xl bg-[var(--culina-bg-surface)] p-3 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
              <strong className="text-[var(--culina-text-primary)]">Demostración en cocina: </strong>
              {intervention.miniDemonstration}
            </div>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
              Comprobación rápida antes de retomar
            </p>
            <p className="text-sm font-semibold text-[var(--culina-text-primary)]">
              {intervention.checkQuestion}
            </p>
            <div className="space-y-2">
              {intervention.checkOptions.map((opt, idx) => {
                const isSelected = selected === idx;
                const showOk = checked && idx === intervention.correctIndex;
                const showBad = checked && isSelected && idx !== intervention.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelected(idx)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium ${
                      showOk
                        ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                        : showBad
                        ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]'
                        : isSelected
                        ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-text-primary)]'
                        : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-primary)]'
                    }`}
                  >
                    <span>{opt}</span>
                    {showOk && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--culina-accent-primary)]" />}
                    {showBad && <XCircle className="h-4 w-4 shrink-0 text-[var(--culina-accent-danger)]" />}
                  </button>
                );
              })}
            </div>

            {checked && (
              <p className="mt-2 rounded-xl bg-[var(--culina-bg-surface)] p-3 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                {intervention.checkFeedback}
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-5 py-3.5 pb-safe">
          {!checked ? (
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  ttsProvider.stop();
                  onResumeLesson(false);
                }}
                className="min-h-[46px] rounded-2xl border border-[var(--culina-border)] px-4 py-2 text-xs font-semibold text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
              >
                Retomar luego
              </button>
              <button
                type="button"
                disabled={selected === null}
                onClick={() => setChecked(true)}
                className="min-h-[46px] flex-1 rounded-2xl bg-[var(--culina-accent-primary)] px-5 py-2 text-sm font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)] disabled:opacity-40"
              >
                Comprobar comprensión
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                ttsProvider.stop();
                onResumeLesson(isCorrect);
              }}
              className="min-h-[46px] w-full rounded-2xl bg-[var(--culina-accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
            >
              Retomar lección donde quedó
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Re-export type for convenience in LessonPlayer
export type { PedagogicalMemory };
