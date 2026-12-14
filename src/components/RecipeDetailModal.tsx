import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  ListRestart,
  Loader2,
  Lock,
  MessageSquare,
  Minus,
  Pause,
  Play,
  Plus,
  Repeat1,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, LESSONS } from '../data/culinaData';
import { Lesson, Recipe, RecipeMasteryStatus } from '../types/culina';
import {
  COOKING_TAG_META,
  CookingJournalEntry,
  CookingOutcomeTag,
} from '../utils/journalStorage';
import { MASTERY_STATUS_LABELS } from '../utils/mastery';
import { buildRecipeChapters } from '../utils/tts/culinaScriptFormatter';
import {
  getCulinaTtsProvider,
  SPEED_PRESETS,
} from '../utils/tts/neuralTtsAdapter';
import {
  clearRecipeAudioProgress,
  loadRecipeAudioProgress,
  saveRecipeAudioProgress,
} from '../utils/tts/recipeAudioProgress';
import {
  NarrationPlaybackState,
  NarrationPreferences,
  TtsVoiceOption,
} from '../utils/tts/types';
import { DishMedia } from './DishMedia';
import { GuidedKitchenModeModal } from './GuidedKitchenModeModal';
import { VoiceSelectorPanel } from './VoiceSelectorPanel';

interface RecipeDetailModalProps {
  recipe: Recipe;
  isCooked: boolean;
  masteryStatus?: RecipeMasteryStatus;
  lessonsCompleted?: boolean;
  soundEnabled?: boolean;
  journalEntries?: CookingJournalEntry[];
  narrationPrefs: NarrationPreferences;
  onUpdateNarrationPrefs: (next: NarrationPreferences) => void;
  onToggleCooked: (recipeId: string) => void;
  onCookedActivity?: (recipeId: string) => void;
  onSaveJournalEntry?: (entry: {
    recipeId: string;
    recipeTitle: string;
    servingsCooked: number;
    tag: CookingOutcomeTag;
    note: string;
  }) => void;
  onAskProfessor?: (prompt: string) => void;
  onStartLesson?: (lesson: Lesson) => void;
  onStartFinalEvaluation?: (recipe: Recipe) => void;
  initialAction?: 'listen' | 'cook' | null;
  onClose: () => void;
}

function formatScaledAmount(
  amount: number,
  baseServings: number,
  targetServings: number
): string {
  const scaled = (amount * targetServings) / baseServings;
  if (Number.isInteger(scaled)) return String(scaled);
  return scaled.toFixed(1).replace(/\.0$/, '').replace('.', ',');
}

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({
  recipe,
  isCooked,
  masteryStatus = 'pendiente',
  lessonsCompleted = false,
  soundEnabled = true,
  journalEntries = [],
  narrationPrefs,
  onUpdateNarrationPrefs,
  onToggleCooked,
  onCookedActivity,
  onSaveJournalEntry,
  onAskProfessor,
  onStartLesson,
  onStartFinalEvaluation,
  initialAction = null,
  onClose,
}) => {
  const ttsProvider = useMemo(() => getCulinaTtsProvider(), []);

  const [servings, setServings] = useState(recipe.servings);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [showKitchenMode, setShowKitchenMode] = useState(
    () =>
      initialAction === 'cook' &&
      (recipe.bookId === 'community' || masteryStatus === 'dominada')
  );
  const [journalTag, setJournalTag] = useState<CookingOutcomeTag>('punto_exacto');
  const [journalNote, setJournalNote] = useState('');
  const [journalSavedToast, setJournalSavedToast] = useState(false);

  const journalSectionRef = useRef<HTMLElement | null>(null);
  const isApprovedForKitchen =
    recipe.bookId === 'community' || masteryStatus === 'dominada';
  const recipeJournalEntries = useMemo(
    () => journalEntries.filter((e) => e.recipeId === recipe.id),
    [journalEntries, recipe.id]
  );

  const chapters = useMemo(
    () => buildRecipeChapters(recipe, servings),
    [recipe, servings]
  );

  const [currentChapterIndex, setCurrentChapterIndex] = useState<number>(() => {
    const saved = loadRecipeAudioProgress(recipe.id, recipe.steps.length + 1);
    return saved ? saved.chapterIndex : 0;
  });

  const [narrationState, setNarrationState] = useState<NarrationPlaybackState>('idle');
  const [isSingleStepMode, setIsSingleStepMode] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<TtsVoiceOption[]>([]);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);

  const isSingleStepRef = useRef(false);
  const linkedLesson = LESSONS.find((l) => l.id === recipe.lessonId);

  useEffect(() => {
    let active = true;
    const syncVoices = (voices: TtsVoiceOption[]) => {
      if (!active) return;
      setAvailableVoices(voices);
    };

    void ttsProvider.getAvailableVoices().then(syncVoices);
    const unsubscribe = ttsProvider.onVoicesChanged(syncVoices);

    return () => {
      active = false;
      unsubscribe();
    };
  }, [ttsProvider]);

  // Reset UI state when recipe changes and restore saved step progress if available
  useEffect(() => {
    ttsProvider.stop();
    setServings(recipe.servings);
    setCheckedIngredients({});
    setNarrationState('idle');
    setIsSingleStepMode(false);
    isSingleStepRef.current = false;
    setSpeechError(null);

    const saved = loadRecipeAudioProgress(recipe.id, recipe.steps.length + 1);
    const startIdx = saved ? saved.chapterIndex : 0;
    setCurrentChapterIndex(startIdx);

    if (initialAction === 'cook' && isApprovedForKitchen) {
      setShowKitchenMode(true);
    } else {
      setShowKitchenMode(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe, ttsProvider, initialAction]);

  useEffect(() => {
    if (initialAction !== 'listen') return;
    const saved = loadRecipeAudioProgress(recipe.id, recipe.steps.length + 1);
    const startIdx = saved ? saved.chapterIndex : 0;
    const timer = window.setTimeout(() => {
      playFromChapter(startIdx, false);
    }, 60);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe.id, initialAction]);

  // Pre-initialize TTS engine & cache entry segment when opening recipe or changing voice
  useEffect(() => {
    if (narrationState === 'idle') {
      const targetChapter = chapters[currentChapterIndex] || chapters[0];
      void ttsProvider.prepareChapter(targetChapter, narrationPrefs.voiceId);
    }
  }, [chapters, currentChapterIndex, narrationPrefs.voiceId, narrationState, ttsProvider]);

  useEffect(() => {
    return () => {
      ttsProvider.stop();
    };
  }, [ttsProvider]);

  const stopNarration = () => {
    ttsProvider.stop();
    setNarrationState('idle');
    setIsSingleStepMode(false);
    isSingleStepRef.current = false;
  };

  const playFromChapter = (
    chapterIndex: number,
    singleChapterOnly: boolean,
    prefsOverride: NarrationPreferences = narrationPrefs
  ) => {
    if (!ttsProvider.isSupported()) {
      setSpeechError('Tu navegador actual no soporta narración por voz.');
      return;
    }

    const clamped = Math.max(0, Math.min(chapters.length - 1, chapterIndex));
    setSpeechError(null);
    setIsSingleStepMode(singleChapterOnly);
    isSingleStepRef.current = singleChapterOnly;
    setCurrentChapterIndex(clamped);

    const targetChapter = chapters[clamped];
    saveRecipeAudioProgress(recipe.id, clamped, targetChapter?.stepIndex ?? null);

    ttsProvider.speakChapters(
      chapters,
      clamped,
      {
        voiceId: prefsOverride.voiceId,
        speedPreset: prefsOverride.speedPreset,
        singleChapterOnly,
      },
      {
        onChapterChange: (idx, stepIdx) => {
          setCurrentChapterIndex(idx);
          saveRecipeAudioProgress(recipe.id, idx, stepIdx);
        },
        onStateChange: (state) => {
          setNarrationState(state);
        },
        onComplete: () => {
          setNarrationState('idle');
          if (!isSingleStepRef.current) {
            // Finished full recipe cleanly -> reset saved bookmark back to start
            clearRecipeAudioProgress(recipe.id);
            setCurrentChapterIndex(0);
          }
          setIsSingleStepMode(false);
          isSingleStepRef.current = false;
        },
        onError: (msg) => {
          setSpeechError(msg);
          setNarrationState('idle');
          setIsSingleStepMode(false);
          isSingleStepRef.current = false;
        },
      }
    );
  };

  const handleTogglePlayPause = () => {
    if (narrationState === 'speaking') {
      ttsProvider.pause();
      return;
    }
    if (narrationState === 'preparing') {
      stopNarration();
      return;
    }
    if (narrationState === 'paused') {
      ttsProvider.resume();
      return;
    }
    playFromChapter(currentChapterIndex, false);
  };

  const handlePrevStep = () => {
    const targetIdx = Math.max(0, currentChapterIndex - 1);
    playFromChapter(targetIdx, false);
  };

  const handleNextStep = () => {
    const targetIdx = Math.min(chapters.length - 1, currentChapterIndex + 1);
    playFromChapter(targetIdx, false);
  };

  const handleRepeatCurrentStep = () => {
    playFromChapter(currentChapterIndex, true);
  };

  const handleRestartFromBeginning = () => {
    clearRecipeAudioProgress(recipe.id);
    playFromChapter(0, false);
  };

  const handleSpeakSpecificStep = (stepIndex: number) => {
    const targetChapterIdx = stepIndex + 1;
    if (
      narrationState === 'speaking' &&
      currentChapterIndex === targetChapterIdx &&
      isSingleStepMode
    ) {
      ttsProvider.pause();
      return;
    }
    if (
      narrationState === 'paused' &&
      currentChapterIndex === targetChapterIdx &&
      isSingleStepMode
    ) {
      ttsProvider.resume();
      return;
    }
    playFromChapter(targetChapterIdx, true);
  };

  const handlePreferencesChange = (nextPrefs: NarrationPreferences) => {
    onUpdateNarrationPrefs(nextPrefs);
    if (narrationState === 'speaking' || narrationState === 'paused') {
      playFromChapter(currentChapterIndex, isSingleStepMode, nextPrefs);
    }
  };

  const toggleIngredient = (idx: number) => {
    setCheckedIngredients((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const currentChapter = chapters[currentChapterIndex] || chapters[0];
  const activeStepIdx = currentChapter?.stepIndex ?? null;
  const totalSteps = recipe.steps.length;

  const progressPct = useMemo(() => {
    if (totalSteps === 0) return 0;
    if (currentChapterIndex === 0) return 0;
    return Math.min(100, Math.round((currentChapterIndex / totalSteps) * 100));
  }, [currentChapterIndex, totalSteps]);

  const activeVoice = useMemo(() => {
    if (narrationPrefs.voiceId) {
      const found = availableVoices.find((v) => v.id === narrationPrefs.voiceId);
      if (found) return found;
    }
    return availableVoices[0] || null;
  }, [availableVoices, narrationPrefs.voiceId]);

  const speedLabel = SPEED_PRESETS[narrationPrefs.speedPreset]?.label || 'Normal';

  const chapterPositionLabel =
    activeStepIdx !== null
      ? `Paso ${activeStepIdx + 1} de ${totalSteps}`
      : `Introducción · ${totalSteps} pasos`;

  const subStatusLabel = (() => {
    if (narrationState === 'preparing') return 'Preparando audio...';
    if (narrationState === 'paused') return 'En pausa';
    if (narrationState === 'speaking') {
      return isSingleStepMode ? 'Repitiendo solo este paso' : 'Reproducción continua';
    }
    const voicePart = activeVoice ? activeVoice.name : 'Voz predeterminada';
    if (currentChapterIndex > 0) {
      return `Último paso guardado · ${voicePart} · ${speedLabel}`;
    }
    return `${voicePart} · Velocidad ${speedLabel.toLowerCase()}`;
  })();

  const primaryButtonLabel = (() => {
    if (narrationState === 'preparing') return 'Preparando...';
    if (narrationState === 'speaking') return 'Pausar';
    if (narrationState === 'paused') return 'Reanudar';
    if (currentChapterIndex > 0) return 'Continuar';
    return 'Escuchar';
  })();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--culina-text-primary)]/45 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={recipe.title}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-[var(--culina-bg-canvas)] shadow-2xl sm:rounded-3xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-[var(--culina-border)] bg-[var(--culina-bg-canvas)]/95 px-5 py-3">
          <p className="truncate text-xs font-medium text-[var(--culina-text-muted)]">
            {CATEGORY_LABELS[recipe.category]} · {recipe.difficulty}
            {recipe.bookId !== 'community' && ` · ${MASTERY_STATUS_LABELS[masteryStatus]}`}
          </p>

          <button
            type="button"
            onClick={() => {
              stopNarration();
              onClose();
            }}
            aria-label="Cerrar receta"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--culina-text-secondary)] hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Editorial Recipe */}
        <div className="flex-1 overflow-y-auto">
          <DishMedia
            image={recipe.image}
            illustrationKey={recipe.illustrationKey}
            category={recipe.category}
            alt={recipe.title}
            className="aspect-[16/10] w-full"
          />

          <div className="space-y-8 p-5 sm:p-8">
            {/* Title & Quiet Metadata */}
            <div>
              <h1 className="font-display text-2xl font-semibold leading-tight text-[var(--culina-text-primary)] sm:text-3xl">
                {recipe.title}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                {recipe.description}
              </p>

              <p className="mt-4 text-xs font-medium text-[var(--culina-text-muted)] tabular-nums">
                Prep {recipe.prepTimeMin} min · Cocción {recipe.cookTimeMin} min · {servings}{' '}
                {servings === 1 ? 'porción' : 'porciones'}
              </p>

              {!isApprovedForKitchen ? (
                <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)]/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[var(--culina-accent-gold-text)]" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                        Vista previa de estudio
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                        {lessonsCompleted
                          ? 'Ya completaste la lección teórica. Aprobá el examen final para habilitar el Modo Cocina paso a paso y tu bitácora.'
                          : 'Podés estudiar los ingredientes y pasos. Completá la lección y aprobá el examen para habilitar el Modo Cocina paso a paso.'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]/75 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                      {recipe.bookId === 'community' ? 'Receta de comunidad' : 'Receta aprobada para cocinar'}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--culina-text-secondary)]">
                      Pantalla paso a paso con temporizadores automáticos detectados y audio por paso.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      stopNarration();
                      setShowKitchenMode(true);
                    }}
                    className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--culina-accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)] whitespace-nowrap"
                  >
                    <ChefHat className="h-4 w-4" />
                    <span>Modo Cocina paso a paso</span>
                  </button>
                </div>
              )}
            </div>

            {/* Minimalist Audiobook Player */}
            <section
              aria-label="Reproductor de receta por voz"
              className="space-y-4 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4 shadow-[0_1px_3px_rgba(28,25,23,0.04)] sm:p-5"
            >
              {/* Player Header: Step Counter + Voice Settings Toggle */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--culina-accent-primary)] tabular-nums">
                    {chapterPositionLabel}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--culina-text-muted)]">
                    {subStatusLabel}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowVoiceSettings((v) => !v)}
                  aria-expanded={showVoiceSettings}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    showVoiceSettings
                      ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary-dark)]'
                      : 'border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Voz</span>
                </button>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
                  <div
                    className="h-full rounded-full bg-[var(--culina-accent-primary)] transition-all duration-300"
                    style={{
                      width: `${
                        narrationState === 'speaking' && currentChapterIndex === 0
                          ? 6
                          : progressPct
                      }%`,
                    }}
                  />
                </div>
              </div>

              {/* Audiobook Transport Row */}
              <div className="flex items-center justify-between gap-1.5 sm:justify-center sm:gap-3">
                <button
                  type="button"
                  onClick={handleRestartFromBeginning}
                  aria-label="Reiniciar receta desde el principio"
                  title="Reiniciar desde el principio"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--culina-text-secondary)] transition-colors hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-text-primary)]"
                >
                  <ListRestart className="h-[18px] w-[18px]" />
                </button>

                <button
                  type="button"
                  onClick={handlePrevStep}
                  disabled={currentChapterIndex === 0}
                  aria-label="Paso anterior"
                  title="Paso anterior"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--culina-text-primary)] transition-colors hover:bg-[var(--culina-bg-surface)] disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <SkipBack className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={handleTogglePlayPause}
                  className="inline-flex min-h-[48px] min-w-[132px] items-center justify-center gap-2 rounded-2xl bg-[var(--culina-accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--culina-accent-on-primary)] transition-colors hover:bg-[var(--culina-accent-primary-dark)] active:scale-[0.98] whitespace-nowrap"
                >
                  {narrationState === 'preparing' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : narrationState === 'speaking' ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )}
                  <span>{primaryButtonLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={currentChapterIndex >= chapters.length - 1}
                  aria-label="Paso siguiente"
                  title="Paso siguiente"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--culina-text-primary)] transition-colors hover:bg-[var(--culina-bg-surface)] disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <SkipForward className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={handleRepeatCurrentStep}
                  aria-label="Repetir únicamente el paso actual"
                  title="Repetir paso actual"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    isSingleStepMode && narrationState !== 'idle'
                      ? 'bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                      : 'text-[var(--culina-text-secondary)] hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-text-primary)]'
                  }`}
                >
                  <Repeat1 className="h-[18px] w-[18px]" />
                </button>
              </div>

              {speechError && (
                <p className="rounded-xl bg-[var(--culina-bg-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--culina-accent-danger-text)]">
                  {speechError}
                </p>
              )}

              {showVoiceSettings && (
                <div className="border-t border-[var(--culina-border)] pt-4">
                  <VoiceSelectorPanel
                    compact
                    preferences={narrationPrefs}
                    onUpdatePreferences={handlePreferencesChange}
                    onBeforeSamplePlay={() => {
                      setNarrationState('idle');
                      setIsSingleStepMode(false);
                      isSingleStepRef.current = false;
                    }}
                  />
                </div>
              )}
            </section>

            {/* Ingredients + Servings Scaler */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                  Ingredientes
                </h2>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--culina-text-muted)]">Porciones</span>
                  <div className="flex items-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]">
                    <button
                      type="button"
                      onClick={() => setServings((s) => Math.max(1, s - 1))}
                      aria-label="Reducir porciones"
                      className="flex h-9 w-9 items-center justify-center text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center text-xs font-semibold text-[var(--culina-text-primary)] tabular-nums">
                      {servings}
                    </span>
                    <button
                      type="button"
                      onClick={() => setServings((s) => Math.min(24, s + 1))}
                      aria-label="Aumentar porciones"
                      className="flex h-9 w-9 items-center justify-center text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <ul className="divide-y divide-[var(--culina-border)] rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]">
                {recipe.ingredients.map((ing, idx) => {
                  const isChecked = Boolean(checkedIngredients[idx]);
                  return (
                    <li key={ing.name}>
                      <button
                        type="button"
                        onClick={() => toggleIngredient(idx)}
                        className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--culina-bg-canvas)]/60"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                              isChecked
                                ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                                : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                            }`}
                          >
                            {isChecked && <Check className="h-3.5 w-3.5" />}
                          </span>
                          <span
                            className={`text-sm ${
                              isChecked ? 'text-[var(--culina-text-muted)] line-through' : 'text-[var(--culina-text-primary)]'
                            }`}
                          >
                            {ing.name}
                          </span>
                        </div>

                        <span className="text-sm font-semibold text-[var(--culina-text-primary)] tabular-nums whitespace-nowrap shrink-0">
                          {formatScaledAmount(ing.amount, recipe.servings, servings)} {ing.unit}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Preparation Step-by-Step */}
            <section className="space-y-3">
              <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                Preparación
              </h2>

              <ol className="divide-y divide-[var(--culina-border)] overflow-hidden rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]">
                {recipe.steps.map((step, idx) => {
                  const isCurrent = activeStepIdx === idx;
                  const isSpeakingThis =
                    isCurrent && (narrationState === 'speaking' || narrationState === 'preparing');

                  return (
                    <li
                      key={idx}
                      className={`flex items-start justify-between gap-4 p-4 sm:p-5 transition-colors ${
                        isCurrent ? 'bg-[var(--culina-bg-accent-soft)]' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                            isCurrent
                              ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                              : 'bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <p className="pt-0.5 text-sm leading-relaxed text-[var(--culina-text-primary)]">{step}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSpeakSpecificStep(idx)}
                        aria-label={
                          isSpeakingThis
                            ? `Pausar paso ${idx + 1}`
                            : isCurrent
                            ? `Repetir paso ${idx + 1}`
                            : `Escuchar paso ${idx + 1}`
                        }
                        title={
                          isSpeakingThis
                            ? `Pausar paso ${idx + 1}`
                            : isCurrent
                            ? `Repetir paso ${idx + 1}`
                            : `Escuchar paso ${idx + 1}`
                        }
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          isCurrent
                            ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-dark)]'
                            : 'text-[var(--culina-text-muted)] hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-accent-primary)]'
                        }`}
                      >
                        {isSpeakingThis ? (
                          <Pause className="h-4 w-4" />
                        ) : isCurrent ? (
                          <RotateCcw className="h-4 w-4" />
                        ) : (
                          <Volume2 className="h-4 w-4" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>

            {/* Editorial Tip */}
            <section className="rounded-2xl bg-[var(--culina-bg-surface)] p-5">
              <p className="text-xs font-semibold text-[var(--culina-accent-primary)]">Nota técnica</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--culina-text-primary)]">
                {recipe.culinaryTip}
              </p>
            </section>

            {/* Real Cooking Journal (Unlocked only when approved) */}
            {isApprovedForKitchen && onSaveJournalEntry && (
              <section
                ref={journalSectionRef}
                className="space-y-4 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                    Bitácora de cocción real
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                    ¿Cómo te salió este plato?
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                    Registrar tus resultados reales actualiza la memoria del Profesor para ajustar sus próximos consejos.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(Object.keys(COOKING_TAG_META) as CookingOutcomeTag[]).map((tagKey) => {
                    const meta = COOKING_TAG_META[tagKey];
                    const selected = journalTag === tagKey;
                    return (
                      <button
                        key={tagKey}
                        type="button"
                        onClick={() => setJournalTag(tagKey)}
                        className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          selected
                            ? meta.isIssue
                              ? 'border-[var(--culina-accent-danger)] bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]'
                              : 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary-hover)]'
                            : 'border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                        }`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>

                <textarea
                  value={journalNote}
                  onChange={(e) => setJournalNote(e.target.value)}
                  rows={2}
                  maxLength={240}
                  placeholder="Ej.: Se me doró rápido la base o quiero lograr más jugo interior la próxima vez..."
                  className="w-full rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] p-3 text-sm text-[var(--culina-text-primary)] placeholder:text-[var(--culina-text-muted)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSaveJournalEntry({
                        recipeId: recipe.id,
                        recipeTitle: recipe.title,
                        servingsCooked: servings,
                        tag: journalTag,
                        note: journalNote.trim(),
                      });
                      if (!isCooked) {
                        onToggleCooked(recipe.id);
                      }
                      setJournalNote('');
                      setJournalSavedToast(true);
                      window.setTimeout(() => setJournalSavedToast(false), 2600);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--culina-accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Guardar en bitácora</span>
                  </button>

                  {onAskProfessor && COOKING_TAG_META[journalTag].isIssue && (
                    <button
                      type="button"
                      onClick={() => {
                        const prefix = COOKING_TAG_META[journalTag].professorPromptPrefix;
                        const detail = journalNote.trim()
                          ? ` Detalle que noté: "${journalNote.trim()}".`
                          : '';
                        stopNarration();
                        onClose();
                        onAskProfessor(
                          `${prefix} preparando "${recipe.title}" (${servings} porciones).${detail} ¿Qué ajuste técnico puntual me recomendás para corregirlo la próxima vez?`
                        );
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--culina-accent-danger)] bg-[var(--culina-bg-danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--culina-accent-danger-text)] hover:bg-[var(--culina-bg-danger-soft)]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Pedir ajuste al Profesor</span>
                    </button>
                  )}
                </div>

                {journalSavedToast && (
                  <p className="text-xs font-semibold text-[var(--culina-accent-primary)]">
                    Registro guardado y sincronizado con la memoria pedagógica.
                  </p>
                )}

                {recipeJournalEntries.length > 0 && (
                  <div className="divide-y divide-[var(--culina-bg-surface)] border-t border-[var(--culina-bg-surface)] pt-3">
                    {recipeJournalEntries.slice(0, 4).map((entry) => {
                      const meta = COOKING_TAG_META[entry.tag];
                      return (
                        <div key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`text-xs font-bold ${
                                meta.isIssue ? 'text-[var(--culina-accent-danger-text)]' : 'text-[var(--culina-accent-primary)]'
                              }`}
                            >
                              {meta.label} · {entry.servingsCooked} porc.
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--culina-text-muted)] tabular-nums">
                              <Clock className="h-3 w-3" />
                              {new Date(entry.createdAt).toLocaleDateString('es-AR')}
                            </span>
                          </div>
                          {entry.note && (
                            <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                              {entry.note}
                            </p>
                          )}
                          {meta.isIssue && onAskProfessor && (
                            <button
                              type="button"
                              onClick={() => {
                                stopNarration();
                                onClose();
                                onAskProfessor(
                                  `${meta.professorPromptPrefix} preparando "${recipe.title}".${
                                    entry.note ? ` Observación: "${entry.note}".` : ''
                                  } ¿Cómo evito que vuelva a pasar?`
                                );
                              }}
                              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--culina-accent-danger-text)] hover:underline"
                            >
                              <MessageSquare className="h-3 w-3" />
                              <span>Consultar ajuste al Profesor</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-5 py-3.5 pb-safe">
          {isApprovedForKitchen ? (
            <button
              type="button"
              onClick={() => onToggleCooked(recipe.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isCooked
                  ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary-dark)]'
                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{isCooked ? 'Receta cocinada' : 'Marcar como cocinada'}</span>
            </button>
          ) : (
            <span className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-4 py-2 text-xs font-medium text-[var(--culina-text-muted)]">
              <Lock className="h-3.5 w-3.5" />
              <span>Cocina desbloqueada al aprobar</span>
            </span>
          )}

          {masteryStatus === 'en_aprendizaje' && lessonsCompleted && onStartFinalEvaluation ? (
            <button
              type="button"
              onClick={() => {
                stopNarration();
                onClose();
                onStartFinalEvaluation(recipe);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--culina-accent-primary)] px-5 py-2 text-xs font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-dark)] whitespace-nowrap shrink-0"
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>Rendir evaluación final</span>
            </button>
          ) : (
            linkedLesson &&
            onStartLesson && (
              <button
                type="button"
                onClick={() => {
                  stopNarration();
                  onClose();
                  onStartLesson(linkedLesson);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--culina-accent-primary)] px-5 py-2 text-xs font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-dark)] whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>
                  {masteryStatus === 'dominada'
                    ? 'Repasar lección'
                    : `Practicar lección (+${linkedLesson.xpReward} XP)`}
                </span>
              </button>
            )
          )}
        </div>
      </div>

      {showKitchenMode && isApprovedForKitchen && (
        <GuidedKitchenModeModal
          recipe={recipe}
          servings={servings}
          soundEnabled={soundEnabled}
          narrationPrefs={narrationPrefs}
          isCooked={isCooked}
          onFinishCooking={(recipeId, openJournal) => {
            if (!isCooked) {
              onToggleCooked(recipeId);
            } else if (onCookedActivity) {
              onCookedActivity(recipeId);
            }
            setShowKitchenMode(false);
            if (openJournal) {
              window.setTimeout(() => {
                journalSectionRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }, 80);
            }
          }}
          onClose={() => setShowKitchenMode(false)}
        />
      )}
    </div>
  );
};
