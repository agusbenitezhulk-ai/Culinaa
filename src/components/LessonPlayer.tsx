import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Award,
  Loader2,
  Lock,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { CATEGORY_LABELS, RECIPES } from '../data/culinaData';
import { Exercise, Lesson, Recipe } from '../types/culina';
import { ProfessorInquiryStyle, ProfessorIntervention } from '../types/professor';
import { EVALUATION_PASS_THRESHOLD_PCT } from '../utils/mastery';
import { CATEGORY_VISUAL_THEMES } from '../utils/gameTheme';
import { requestProfessorIntervention } from '../utils/professorApi';
import { DEFAULT_NARRATION_PREFERENCES } from '../utils/tts/neuralTtsAdapter';
import { NarrationPreferences } from '../utils/tts/types';
import { TechniqueDiagram } from './DishMedia';
import {
  LessonInterventionModal,
  LessonProfessorDrawer,
} from './LessonProfessorPanel';
import { ProfessorAvatar } from './ProfessorAvatar';

interface LessonPlayerProps {
  lesson: Lesson;
  mode?: 'lesson' | 'evaluation';
  isAlreadyCompleted?: boolean;
  userName?: string;
  pedagogicalSummary?: string;
  activeBooksSummary?: string;
  skillMapSummary?: string;
  narrationPrefs?: NarrationPreferences;
  onRecordError?: (topic: string, detail: string) => void;
  onRecordStyleUsed?: (style: ProfessorInquiryStyle, topic: string) => void;
  onRecordMasteryAfterHelp?: (technique: string, style?: ProfessorInquiryStyle) => void;
  onRecordInterventionDone?: (topic: string) => void;
  onMarkLessonStarted?: (lessonId: string) => void;
  onClose: () => void;
  onComplete: (lesson: Lesson, earnedXp: number, accuracyPct: number) => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onStartFinalEvaluation?: (recipe: Recipe) => void;
}

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.every((val, idx) => val === items[idx])) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

const EXERCISE_TYPE_LABELS: Record<Exercise['type'], string> = {
  multiple_choice: 'Opción múltiple',
  fill_ingredients: 'Completar ingredientes',
  order_steps: 'Ordenar preparación',
  identify_technique: 'Técnica culinaria',
};

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  lesson,
  mode = 'lesson',
  isAlreadyCompleted = false,
  userName = 'Estudiante',
  pedagogicalSummary = '',
  activeBooksSummary = '',
  skillMapSummary = '',
  narrationPrefs = DEFAULT_NARRATION_PREFERENCES,
  onRecordError,
  onRecordStyleUsed,
  onRecordMasteryAfterHelp,
  onRecordInterventionDone,
  onMarkLessonStarted,
  onClose,
  onComplete,
  onOpenRecipe,
  onStartFinalEvaluation,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [checkedStatus, setCheckedStatus] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [isFinished, setIsFinished] = useState(false);

  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [filledSlots, setFilledSlots] = useState<(string | null)[]>([]);
  const [orderedSteps, setOrderedSteps] = useState<string[]>([]);

  const [showProfessorDrawer, setShowProfessorDrawer] = useState(false);
  const [lastStyleUsed, setLastStyleUsed] = useState<ProfessorInquiryStyle | undefined>(undefined);
  const [activeIntervention, setActiveIntervention] = useState<ProfessorIntervention | null>(null);
  const [isLoadingIntervention, setIsLoadingIntervention] = useState(false);
  const [interventionError, setInterventionError] = useState<string | null>(null);
  const [interventionTriggeredOnce, setInterventionTriggeredOnce] = useState(false);

  const currentExercise = lesson.exercises[stepIndex];
  const linkedRecipe = RECIPES.find((r) => r.id === lesson.recipeId);
  const catTheme = CATEGORY_VISUAL_THEMES[lesson.category];

  const ingredientBank = useMemo(() => {
    if (currentExercise?.type !== 'fill_ingredients') return [];
    const combined = [
      ...currentExercise.missingIngredients,
      ...currentExercise.distractors,
    ];
    return deterministicShuffle(combined, currentExercise.id);
  }, [currentExercise]);

  useEffect(() => {
    if (!currentExercise) return;
    setCheckedStatus('idle');
    setSelectedChoice(null);
    if (currentExercise.type === 'fill_ingredients') {
      setFilledSlots(currentExercise.missingIngredients.map(() => null));
    }
    if (currentExercise.type === 'order_steps') {
      setOrderedSteps(
        deterministicShuffle(currentExercise.correctSteps, currentExercise.id)
      );
    }
  }, [currentExercise]);

  const canCheck = useMemo(() => {
    if (!currentExercise || checkedStatus !== 'idle') return false;
    if (
      currentExercise.type === 'multiple_choice' ||
      currentExercise.type === 'identify_technique'
    ) {
      return selectedChoice !== null;
    }
    if (currentExercise.type === 'fill_ingredients') {
      return filledSlots.length > 0 && filledSlots.every((slot) => slot !== null);
    }
    if (currentExercise.type === 'order_steps') {
      return orderedSteps.length > 0;
    }
    return false;
  }, [currentExercise, checkedStatus, selectedChoice, filledSlots, orderedSteps]);

  const handleCheck = () => {
    if (!currentExercise) return;
    let isCorrect = false;

    if (
      currentExercise.type === 'multiple_choice' ||
      currentExercise.type === 'identify_technique'
    ) {
      isCorrect = selectedChoice === currentExercise.correctIndex;
    } else if (currentExercise.type === 'fill_ingredients') {
      isCorrect = currentExercise.missingIngredients.every(
        (ing, idx) => filledSlots[idx] === ing
      );
    } else if (currentExercise.type === 'order_steps') {
      isCorrect = currentExercise.correctSteps.every(
        (step, idx) => orderedSteps[idx] === step
      );
    }

    if (mode === 'lesson' && onMarkLessonStarted) {
      onMarkLessonStarted(lesson.id);
    }

    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      setCheckedStatus('correct');
      if (mode === 'lesson' && lastStyleUsed && onRecordMasteryAfterHelp) {
        onRecordMasteryAfterHelp(lesson.title, lastStyleUsed);
      }
    } else {
      const nextMistakes = mistakeCount + 1;
      setMistakeCount(nextMistakes);
      setCheckedStatus('incorrect');
      if (mode === 'lesson' && onRecordError) {
        onRecordError(lesson.title, currentExercise.prompt);
      }
    }
  };

  const handleTriggerGapIntervention = async () => {
    if (mode !== 'lesson' || !currentExercise || isLoadingIntervention) return;
    setIsLoadingIntervention(true);
    setInterventionError(null);
    try {
      const intervention = await requestProfessorIntervention({
        lessonMode: 'lesson',
        topic: lesson.title,
        failedPrompt: currentExercise.prompt,
        explanation: currentExercise.explanation,
        pedagogicalSummary,
      });
      setActiveIntervention(intervention);
      setInterventionTriggeredOnce(true);
    } catch (err: unknown) {
      setInterventionError(
        err instanceof Error
          ? err.message
          : 'No pudimos abrir la pausa pedagógica en este momento.'
      );
    } finally {
      setIsLoadingIntervention(false);
    }
  };

  const handleResetAttempt = () => {
    setStepIndex(0);
    setCorrectCount(0);
    setMistakeCount(0);
    setCheckedStatus('idle');
    setIsFinished(false);
    setSelectedChoice(null);
    setInterventionTriggeredOnce(false);
  };

  const handleNext = () => {
    if (stepIndex + 1 < lesson.exercises.length) {
      setStepIndex((prev) => prev + 1);
    } else {
      const accuracyPct = Math.round(
        (correctCount / lesson.exercises.length) * 100
      );
      const passedEvaluation =
        mode === 'evaluation' ? accuracyPct >= EVALUATION_PASS_THRESHOLD_PCT : true;

      let earnedXp = 0;
      if (passedEvaluation) {
        if (isAlreadyCompleted) {
          earnedXp = 0;
        } else {
          earnedXp = Math.max(
            15,
            Math.round(lesson.xpReward * (0.6 + 0.4 * (correctCount / lesson.exercises.length)))
          );
        }
      }

      onComplete(lesson, earnedXp, accuracyPct);
      setIsFinished(true);
    }
  };

  const handleAssignIngredient = (word: string) => {
    if (checkedStatus !== 'idle') return;
    const firstEmpty = filledSlots.findIndex((s) => s === null);
    if (firstEmpty === -1) return;
    const next = [...filledSlots];
    next[firstEmpty] = word;
    setFilledSlots(next);
  };

  const handleClearSlot = (slotIdx: number) => {
    if (checkedStatus !== 'idle') return;
    const next = [...filledSlots];
    next[slotIdx] = null;
    setFilledSlots(next);
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    if (checkedStatus !== 'idle') return;
    const target = index + direction;
    if (target < 0 || target >= orderedSteps.length) return;
    const next = [...orderedSteps];
    [next[index], next[target]] = [next[target], next[index]];
    setOrderedSteps(next);
  };

  if (isFinished) {
    const accuracyPct = Math.round(
      (correctCount / lesson.exercises.length) * 100
    );
    const isEval = mode === 'evaluation';
    const evalPassed = !isEval || accuracyPct >= EVALUATION_PASS_THRESHOLD_PCT;
    const earnedXp =
      !evalPassed || isAlreadyCompleted
        ? 0
        : Math.max(
            15,
            Math.round(lesson.xpReward * (0.6 + 0.4 * (correctCount / lesson.exercises.length)))
          );

    return (
      <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[var(--culina-bg-canvas)]">
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 py-10 text-center">
          <div
            className={`animate-culina-celebrate flex h-20 w-20 items-center justify-center rounded-3xl ${
              evalPassed
                ? 'bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                : 'bg-[var(--culina-bg-gold-soft)] text-[var(--culina-accent-gold-text)]'
            }`}
          >
            {evalPassed ? <Trophy className="h-10 w-10" /> : <RotateCcw className="h-10 w-10" />}
          </div>

          <h1 className="mt-6 font-display text-3xl font-semibold text-[var(--culina-text-primary)] sm:text-4xl">
            {isEval
              ? evalPassed
                ? 'Receta dominada'
                : 'Evaluación no superada'
              : 'Lección completada'}
          </h1>
          <p className="mt-2 text-base text-[var(--culina-text-secondary)]">
            {lesson.title} · {CATEGORY_LABELS[lesson.category]}
          </p>

          {isEval && !evalPassed && (
            <p className="mt-3 max-w-sm rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] px-4 py-3 text-sm leading-relaxed text-[var(--culina-accent-gold-text)]">
              Necesitas al menos {EVALUATION_PASS_THRESHOLD_PCT}% de aciertos para pasar de En aprendizaje a Dominada.
            </p>
          )}
          {isAlreadyCompleted && evalPassed && (
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--culina-text-secondary)]">
              Modo repaso: tu porcentaje de progreso se mantiene sin cambios.
            </p>
          )}

          <div className="mt-7 grid w-full grid-cols-2 divide-x divide-[var(--culina-border)] rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] py-5">
            <div className="px-4">
              <span className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                Experiencia
              </span>
              <p className="mt-1 font-display text-3xl font-semibold text-[var(--culina-accent-primary)] tabular-nums">
                +{earnedXp} XP
              </p>
            </div>
            <div className="px-4">
              <span className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                Precisión
              </span>
              <p className="mt-1 font-display text-3xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
                {accuracyPct}%
              </p>
            </div>
          </div>

          <div className="mt-8 flex w-full flex-col gap-3">
            {isEval && !evalPassed && (
              <button
                type="button"
                onClick={handleResetAttempt}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--culina-accent-primary)] px-5 py-3 text-[15px] font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reintentar evaluación final</span>
              </button>
            )}

            {!isEval && linkedRecipe && onStartFinalEvaluation && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartFinalEvaluation(linkedRecipe);
                }}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--culina-accent-primary)] px-5 py-3 text-[15px] font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
              >
                <Trophy className="h-4 w-4" />
                <span>Rendir evaluación final</span>
              </button>
            )}

            {linkedRecipe && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRecipe(linkedRecipe);
                }}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-5 py-3 text-[15px] font-semibold text-[var(--culina-text-primary)] hover:bg-[var(--culina-bg-surface)]"
              >
                <BookOpen className="h-4 w-4 text-[var(--culina-accent-primary)]" />
                <span>Ver receta y escuchar narración</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className={`flex min-h-[50px] w-full items-center justify-center rounded-2xl px-5 py-3 text-[15px] font-semibold ${
                (!isEval && linkedRecipe && onStartFinalEvaluation) || (isEval && !evalPassed)
                  ? 'text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                  : 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]'
              }`}
            >
              Volver
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(
    ((stepIndex + (checkedStatus !== 'idle' ? 1 : 0)) / lesson.exercises.length) * 100
  );

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[var(--culina-bg-canvas)]"
      role="dialog"
      aria-modal="true"
      aria-label={lesson.title}
    >
      {/* Clear Progress & Lesson Stage Header */}
      <header className={`shrink-0 border-b border-[var(--culina-border)] ${catTheme.surfaceBg} px-4 py-3.5 sm:px-6`}>
        <div className="mx-auto flex max-w-xl items-center gap-3.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Salir de la lección"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span className={catTheme.accentText}>
                Consigna {stepIndex + 1} de {lesson.exercises.length}
              </span>
              {!isAlreadyCompleted && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--culina-bg-gold-soft)] px-2 py-0.5 text-[var(--culina-accent-gold-text)]">
                  <Award className="h-3.5 w-3.5" />
                  +{lesson.xpReward} XP
                </span>
              )}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--culina-bg-elevated)]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${catTheme.accentBar}`}
                style={{ width: `${Math.max(10, progressPct)}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Focused Stage Canvas with Separated Prompt Card */}
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-8">
        <div
          key={currentExercise.id}
          className="animate-culina-slide-next mx-auto max-w-xl space-y-5"
        >
          {/* Separated Consigna Card + Professor Mentor Strip */}
          <div className={`rounded-3xl border ${catTheme.borderTint} bg-[var(--culina-bg-elevated)] p-5 shadow-sm sm:p-6`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={`text-xs font-bold uppercase tracking-wide ${catTheme.accentText}`}>
                {mode === 'evaluation'
                  ? `Evaluación final · ${EVALUATION_PASS_THRESHOLD_PCT}% para aprobar`
                  : EXERCISE_TYPE_LABELS[currentExercise.type]}
              </p>

              {mode === 'lesson' ? (
                <button
                  type="button"
                  onClick={() => setShowProfessorDrawer(true)}
                  className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--culina-accent-primary)] transition-colors hover:opacity-90"
                >
                  <ProfessorAvatar size="xs" className="!h-6 !w-6 !rounded-lg" />
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Consultar al Profesor</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--culina-text-secondary)]">
                  <Lock className="h-3.5 w-3.5 text-[var(--culina-accent-danger-text)]" />
                  <span>Evaluación formal: sin pistas</span>
                </span>
              )}
            </div>

            <h2 className="mt-2 font-display text-2xl font-semibold leading-snug text-[var(--culina-text-primary)] sm:text-[28px]">
              {currentExercise.prompt}
            </h2>

            {/* Offer Autonomous Pedagogical Pause when a knowledge gap shows up in lesson mode */}
            {mode === 'lesson' &&
              checkedStatus === 'incorrect' &&
              mistakeCount >= 1 &&
              !interventionTriggeredOnce && (
                <div className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2.5">
                    <ProfessorAvatar size="xs" />
                    <p className="text-xs font-medium leading-snug text-[var(--culina-accent-gold-text)]">
                      ¿Querés pausar un momento para afirmar la base técnica de este punto antes de seguir?
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isLoadingIntervention}
                    onClick={() => void handleTriggerGapIntervention()}
                    className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--culina-accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)] disabled:opacity-60"
                  >
                    {isLoadingIntervention ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Preparando...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Pausa con el Profesor</span>
                      </>
                    )}
                  </button>
                </div>
              )}

            {interventionError && (
              <p className="mt-2 text-xs font-medium text-[var(--culina-accent-danger-text)]">{interventionError}</p>
            )}
          </div>

          {/* 1. MULTIPLE CHOICE */}
          {currentExercise.type === 'multiple_choice' && (
            <div className="space-y-3">
              {currentExercise.options.map((opt, idx) => {
                const isSelected = selectedChoice === idx;
                const showCorrect =
                  checkedStatus !== 'idle' && idx === currentExercise.correctIndex;
                const showWrong =
                  checkedStatus === 'incorrect' &&
                  isSelected &&
                  idx !== currentExercise.correctIndex;

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={checkedStatus !== 'idle'}
                    onClick={() => setSelectedChoice(idx)}
                    className={`flex min-h-[60px] w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left text-[15px] font-semibold transition-colors sm:text-base ${
                      showCorrect
                        ? 'animate-culina-pop border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                        : showWrong
                        ? 'animate-culina-shake border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]'
                        : isSelected
                        ? 'animate-culina-pop border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-text-primary)]'
                        : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                    }`}
                  >
                    <span>{opt}</span>
                    {showCorrect && <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--culina-accent-primary)]" />}
                    {showWrong && <XCircle className="h-5 w-5 shrink-0 text-[var(--culina-accent-danger)]" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* 2. FILL INGREDIENTS */}
          {currentExercise.type === 'fill_ingredients' && (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5 text-base leading-loose text-[var(--culina-text-primary)] sm:text-[17px]">
                {currentExercise.sentenceParts.map((part, idx) => {
                  const slotVal = filledSlots[idx];
                  const hasSlotAfter = idx < currentExercise.missingIngredients.length;
                  const isSlotCorrect =
                    checkedStatus !== 'idle' &&
                    slotVal === currentExercise.missingIngredients[idx];
                  const isSlotWrong =
                    checkedStatus === 'incorrect' &&
                    slotVal !== currentExercise.missingIngredients[idx];

                  return (
                    <React.Fragment key={idx}>
                      <span>{part}</span>
                      {hasSlotAfter && (
                        <button
                          type="button"
                          onClick={() => handleClearSlot(idx)}
                          disabled={checkedStatus !== 'idle' || slotVal === null}
                          className={`mx-1.5 inline-flex min-h-[40px] min-w-[116px] items-center justify-center rounded-xl border px-3.5 py-1 text-[15px] font-bold transition-colors ${
                            isSlotCorrect
                              ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                              : isSlotWrong
                              ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]'
                              : slotVal
                              ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                              : 'border-dashed border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                          }`}
                        >
                          {slotVal || `Espacio ${idx + 1}`}
                        </button>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              <div className="space-y-3 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-4 sm:p-5">
                <div className="flex items-center justify-between text-sm text-[var(--culina-text-secondary)]">
                  <span className="font-semibold">Tocá los ingredientes faltantes</span>
                  {checkedStatus === 'idle' && filledSlots.some(Boolean) && (
                    <button
                      type="button"
                      onClick={() =>
                        setFilledSlots(currentExercise.missingIngredients.map(() => null))
                      }
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--culina-accent-primary)] hover:opacity-80"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Limpiar
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {ingredientBank.map((word) => {
                    const isUsed = filledSlots.includes(word);
                    return (
                      <button
                        key={word}
                        type="button"
                        disabled={isUsed || checkedStatus !== 'idle'}
                        onClick={() => handleAssignIngredient(word)}
                        className={`min-h-[46px] rounded-2xl border px-4 py-2 text-[15px] font-semibold transition-colors ${
                          isUsed
                            ? 'cursor-not-allowed border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] text-[var(--culina-text-muted)] opacity-55'
                            : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)] active:scale-[0.98]'
                        }`}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. ORDER STEPS */}
          {currentExercise.type === 'order_steps' && (
            <div className="space-y-3">
              {orderedSteps.map((step, idx) => {
                const isPositionCorrect =
                  checkedStatus !== 'idle' && currentExercise.correctSteps[idx] === step;
                const isPositionWrong =
                  checkedStatus === 'incorrect' && currentExercise.correctSteps[idx] !== step;

                return (
                  <div
                    key={step}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 ${
                      isPositionCorrect
                        ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                        : isPositionWrong
                        ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]'
                        : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--culina-bg-surface)] text-sm font-bold text-[var(--culina-accent-primary)] tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="text-[15px] font-semibold text-[var(--culina-text-primary)]">{step}</span>
                    </div>

                    {checkedStatus === 'idle' && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveStep(idx, -1)}
                          aria-label={`Subir paso ${idx + 1}`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)] disabled:opacity-30"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderedSteps.length - 1}
                          onClick={() => moveStep(idx, 1)}
                          aria-label={`Bajar paso ${idx + 1}`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)] disabled:opacity-30"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {checkedStatus === 'incorrect' && (
                <div className="rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-4 text-sm text-[var(--culina-accent-gold-text)]">
                  <p className="font-bold text-[var(--culina-text-primary)]">Orden correcto:</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5">
                    {currentExercise.correctSteps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {/* 4. IDENTIFY TECHNIQUE */}
          {currentExercise.type === 'identify_technique' && (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-4 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5 sm:flex-row">
                <div className="flex w-full shrink-0 items-center justify-center rounded-2xl bg-[var(--culina-bg-surface)] p-4 sm:w-44">
                  <TechniqueDiagram diagram={currentExercise.techniqueDiagram} />
                </div>
                <p className="text-[15px] leading-relaxed text-[var(--culina-text-secondary)]">
                  {currentExercise.scenario}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {currentExercise.options.map((opt, idx) => {
                  const isSelected = selectedChoice === idx;
                  const showCorrect =
                    checkedStatus !== 'idle' && idx === currentExercise.correctIndex;
                  const showWrong =
                    checkedStatus === 'incorrect' &&
                    isSelected &&
                    idx !== currentExercise.correctIndex;

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={checkedStatus !== 'idle'}
                      onClick={() => setSelectedChoice(idx)}
                      className={`flex min-h-[58px] items-center justify-between gap-2 rounded-2xl border px-4 py-3.5 text-left text-[15px] font-semibold transition-colors ${
                        showCorrect
                          ? 'animate-culina-pop border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                          : showWrong
                          ? 'animate-culina-shake border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]'
                          : isSelected
                          ? 'animate-culina-pop border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-text-primary)]'
                          : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                      }`}
                    >
                      <span>{opt}</span>
                      {showCorrect && <CheckCircle2 className="h-5 w-5 text-[var(--culina-accent-primary)]" />}
                      {showWrong && <XCircle className="h-5 w-5 text-[var(--culina-accent-danger)]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Thumb-Zone Feedback & Next Bar */}
      <footer
        className={`shrink-0 border-t px-4 py-4 pb-safe sm:px-6 ${
          checkedStatus === 'correct'
            ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]'
            : checkedStatus === 'incorrect'
            ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]'
            : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
        }`}
      >
        <div className="mx-auto flex max-w-xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {checkedStatus !== 'idle' ? (
            <div className="flex items-start gap-3">
              {checkedStatus === 'correct' ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--culina-accent-primary)]" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--culina-accent-danger)]" />
              )}
              <div>
                <p
                  className={`text-[15px] font-bold ${
                    checkedStatus === 'correct'
                      ? 'text-[var(--culina-accent-primary)]'
                      : 'text-[var(--culina-accent-danger-text)]'
                  }`}
                >
                  {checkedStatus === 'correct' ? '¡Correcto!' : 'Revisá la técnica'}
                </p>
                <p
                  className={`mt-0.5 text-sm leading-relaxed ${
                    checkedStatus === 'correct'
                      ? 'text-[var(--culina-text-primary)]'
                      : 'text-[var(--culina-accent-danger-text)]'
                  }`}
                >
                  {currentExercise.explanation}
                </p>
              </div>
            </div>
          ) : (
            <span className="text-sm font-medium text-[var(--culina-text-secondary)]">
              {isAlreadyCompleted ? 'Modo repaso' : `+${lesson.xpReward} XP al completar`}
            </span>
          )}

          {checkedStatus === 'idle' ? (
            <button
              type="button"
              disabled={!canCheck}
              onClick={handleCheck}
              className="min-h-[48px] shrink-0 whitespace-nowrap rounded-2xl bg-[var(--culina-accent-primary)] px-6 py-3 text-[15px] font-semibold text-[var(--culina-accent-on-primary)] transition-colors hover:bg-[var(--culina-accent-primary-hover)] disabled:opacity-40"
            >
              Comprobar
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className={`min-h-[48px] shrink-0 whitespace-nowrap rounded-2xl px-6 py-3 text-[15px] font-semibold ${
                checkedStatus === 'correct'
                  ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]'
                  : 'bg-[var(--culina-accent-danger)] text-[var(--culina-accent-on-danger)] hover:opacity-90'
              }`}
            >
              {stepIndex + 1 < lesson.exercises.length ? 'Siguiente' : 'Finalizar'}
            </button>
          )}
        </div>
      </footer>

      {mode === 'lesson' && showProfessorDrawer && (
        <LessonProfessorDrawer
          lessonTitle={lesson.title}
          recipeTitle={linkedRecipe?.title}
          exercisePrompt={currentExercise.prompt}
          exerciseType={EXERCISE_TYPE_LABELS[currentExercise.type]}
          userName={userName}
          pedagogicalSummary={pedagogicalSummary}
          activeBooksSummary={activeBooksSummary}
          skillMapSummary={skillMapSummary}
          narrationPrefs={narrationPrefs}
          onStyleUsed={(style) => {
            setLastStyleUsed(style);
            onRecordStyleUsed?.(style, lesson.title);
          }}
          onClose={() => setShowProfessorDrawer(false)}
        />
      )}

      {mode === 'lesson' && activeIntervention && (
        <LessonInterventionModal
          intervention={activeIntervention}
          narrationPrefs={narrationPrefs}
          onResumeLesson={(understood) => {
            if (understood) {
              onRecordMasteryAfterHelp?.(
                activeIntervention.topic,
                'scientific_explanation'
              );
            }
            onRecordInterventionDone?.(activeIntervention.topic);
            setActiveIntervention(null);
          }}
        />
      )}
    </div>
  );
};
