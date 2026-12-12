import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import {
  BOOK_EXAM_PASS_THRESHOLD_PCT,
  buildBookFinalExamSuite,
  getBookExamRewards,
} from '../data/recipeExamsData';
import {
  BookExamProgressRecord,
  RecipeExamQuestion,
} from '../types/academy';
import { Book } from '../types/culina';
import { playGameCue } from '../utils/gameAudio';
import { ProfessorAvatar } from './ProfessorAvatar';

interface BookExamModalProps {
  book: Book;
  examRecord?: BookExamProgressRecord;
  isBookAlreadyCertified: boolean;
  remainingAttempts: number;
  soundEnabled: boolean;
  onStageEvaluated: (params: {
    book: Book;
    stageIndex: number;
    totalStages: number;
    scorePct: number;
    passed: boolean;
    mistakes: { prompt: string; correction: string }[];
  }) => void;
  onGoToGym: () => void;
  onClose: () => void;
}

const FORMAT_LABELS: Record<RecipeExamQuestion['format'], string> = {
  recognition: 'Reconocimiento técnico del tomo',
  order: 'Secuencia de elaboración',
  error_detect: 'Detección de errores',
  situation: 'Criterio comparado del libro',
  timed_challenge: 'Prueba contrarreloj integradora',
};

function shuffleStepsDeterministically(steps: string[], seed: number): string[] {
  const arr = [...steps];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (seed * 17 + i * 31) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.every((s, idx) => s === steps[idx])) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

export const BookExamModal: React.FC<BookExamModalProps> = ({
  book,
  examRecord,
  isBookAlreadyCertified,
  remainingAttempts,
  soundEnabled,
  onStageEvaluated,
  onGoToGym,
  onClose,
}) => {
  const [attemptNonce, setAttemptNonce] = useState(0);
  const suite = useMemo(
    () => buildBookFinalExamSuite(book, attemptNonce),
    [book, attemptNonce]
  );

  const passedSet = useMemo(
    () => new Set(examRecord?.passedStageIndices || []),
    [examRecord]
  );

  const [activeStageIdx, setActiveStageIdx] = useState<number | null>(null);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [orderedSelection, setOrderedSelection] = useState<string[]>([]);
  const [hasSubmittedCurrent, setHasSubmittedCurrent] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeftSec, setTimeLeftSec] = useState<number | null>(null);

  const [correctCount, setCorrectCount] = useState(0);
  const [stageMistakes, setStageMistakes] = useState<
    { prompt: string; correction: string }[]
  >([]);
  const [stageFinishedSummary, setStageFinishedSummary] = useState<{
    stageIndex: number;
    scorePct: number;
    passed: boolean;
  } | null>(null);

  const activeStage =
    activeStageIdx !== null ? suite.stages[activeStageIdx] || null : null;
  const currentQuestion = activeStage ? activeStage.questions[questionIdx] || null : null;

  const shuffledOrderPool = useMemo(() => {
    if (!currentQuestion || currentQuestion.format !== 'order' || !currentQuestion.orderedSteps) {
      return [];
    }
    return shuffleStepsDeterministically(
      currentQuestion.orderedSteps,
      attemptNonce + questionIdx + 5
    );
  }, [currentQuestion, attemptNonce, questionIdx]);

  useEffect(() => {
    if (
      !activeStage ||
      !currentQuestion ||
      currentQuestion.format !== 'timed_challenge' ||
      hasSubmittedCurrent ||
      stageFinishedSummary
    ) {
      setTimeLeftSec(null);
      return;
    }

    const limit = activeStage.timeLimitSec || 35;
    setTimeLeftSec(limit);
    const interval = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [activeStage, currentQuestion, hasSubmittedCurrent, stageFinishedSummary]);

  useEffect(() => {
    if (
      timeLeftSec === 0 &&
      currentQuestion &&
      currentQuestion.format === 'timed_challenge' &&
      !hasSubmittedCurrent
    ) {
      setTimedOut(true);
      setHasSubmittedCurrent(true);
      setIsCurrentCorrect(false);
      setStageMistakes((prev) => [
        ...prev,
        {
          prompt: currentQuestion.prompt,
          correction: `Tiempo agotado. ${currentQuestion.professorCorrection}`,
        },
      ]);
      playGameCue('error', soundEnabled);
    }
  }, [timeLeftSec, currentQuestion, hasSubmittedCurrent, soundEnabled]);

  const startStage = (stageIndex: number, incrementNonce = false) => {
    const stageAlreadyPassed =
      isBookAlreadyCertified || passedSet.has(stageIndex);
    if (remainingAttempts <= 0 && !stageAlreadyPassed) return;
    if (incrementNonce) {
      setAttemptNonce((n) => n + 1);
    }
    setActiveStageIdx(stageIndex);
    setQuestionIdx(0);
    setSelectedOption(null);
    setOrderedSelection([]);
    setHasSubmittedCurrent(false);
    setIsCurrentCorrect(false);
    setTimedOut(false);
    setCorrectCount(0);
    setStageMistakes([]);
    setStageFinishedSummary(null);
    playGameCue('action', soundEnabled);
  };

  const handleToggleOrderStep = (stepText: string) => {
    if (hasSubmittedCurrent) return;
    playGameCue('select', soundEnabled);
    setOrderedSelection((prev) =>
      prev.includes(stepText) ? prev.filter((s) => s !== stepText) : [...prev, stepText]
    );
  };

  const handleSubmitAnswer = () => {
    if (!currentQuestion || hasSubmittedCurrent) return;

    let correct = false;
    if (currentQuestion.format === 'order' && currentQuestion.orderedSteps) {
      if (orderedSelection.length !== currentQuestion.orderedSteps.length) return;
      correct = currentQuestion.orderedSteps.every(
        (step, idx) => orderedSelection[idx] === step
      );
    } else {
      if (selectedOption === null) return;
      correct = selectedOption === currentQuestion.correctIndex;
    }

    setHasSubmittedCurrent(true);
    setIsCurrentCorrect(correct);
    if (correct) {
      setCorrectCount((c) => c + 1);
      playGameCue('success', soundEnabled);
    } else {
      setStageMistakes((prev) => [
        ...prev,
        {
          prompt: currentQuestion.prompt,
          correction: currentQuestion.professorCorrection,
        },
      ]);
      playGameCue('warn', soundEnabled);
    }
  };

  const handleAdvanceQuestion = () => {
    if (!activeStage) return;
    if (questionIdx + 1 < activeStage.questions.length) {
      setQuestionIdx((i) => i + 1);
      setSelectedOption(null);
      setOrderedSelection([]);
      setHasSubmittedCurrent(false);
      setIsCurrentCorrect(false);
      setTimedOut(false);
      playGameCue('tap', soundEnabled);
      return;
    }

    const totalQ = activeStage.questions.length;
    const scorePct = Math.round((correctCount / Math.max(1, totalQ)) * 100);
    const passed = scorePct >= BOOK_EXAM_PASS_THRESHOLD_PCT;

    onStageEvaluated({
      book,
      stageIndex: activeStage.stageIndex,
      totalStages: suite.totalStages,
      scorePct,
      passed,
      mistakes: stageMistakes,
    });

    setStageFinishedSummary({
      stageIndex: activeStage.stageIndex,
      scorePct,
      passed,
    });
    playGameCue(passed ? 'complete' : 'warn', soundEnabled);
  };

  const rewards = getBookExamRewards();
  const allStagesPassed =
    isBookAlreadyCertified ||
    suite.stages.every((st) => passedSet.has(st.stageIndex));

  const canSubmit = currentQuestion
    ? currentQuestion.format === 'order'
      ? orderedSelection.length === (currentQuestion.orderedSteps?.length || 0)
      : selectedOption !== null
    : false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1A]/65 p-3 sm:p-5">
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E4DBC9] bg-[#FAF7F1] shadow-2xl">
        {/* Top Modal Header */}
        <header className="flex items-center justify-between border-b border-[#E4DBC9] bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-[#3F5234]">
              Examen Final Integrador del Libro · {suite.totalStages} etapas
            </p>
            <h2 className="truncate font-display text-lg font-semibold text-[#1F1D1A] sm:text-xl">
              {book.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar examen del libro"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4DBC9] text-[#4F4940] hover:bg-[#F4EDE0] hover:text-[#1F1D1A]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {activeStageIdx === null && (
            <div className="space-y-6">
              <div className="flex items-start gap-3.5 rounded-2xl border border-[#CED9C4] bg-[#EAF1E4]/55 p-4">
                <ProfessorAvatar size="sm" />
                <div className="text-sm text-[#3F3A32]">
                  <p className="font-semibold text-[#1F1D1A]">
                    Evaluación Final de Especialización
                  </p>
                  <p className="mt-1 leading-relaxed">
                    {allStagesPassed
                      ? 'Ya aprobaste el examen integrador de este libro. Puedes repasar cualquiera de sus 2 etapas con consignas rotadas.'
                      : `Ya dominaste todos los platos individuales de "${book.title}". Este examen final integra conceptos, comparaciones técnicas y un servicio contrarreloj sobre las 3 recetas del tomo. Aprueba cada etapa con al menos ${BOOK_EXAM_PASS_THRESHOLD_PCT}%.`}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E4DBC9] bg-white p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#5E574D]">
                  <BookOpen className="h-3.5 w-3.5 text-[#3F5234]" />
                  <span>Platos evaluados en conjunto</span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {suite.recipeTitles.map((title) => (
                    <span
                      key={title}
                      className="rounded-xl border border-[#E4DBC9] bg-[#FAF7F1] px-3 py-1.5 text-xs font-semibold text-[#1F1D1A]"
                    >
                      {title}
                    </span>
                  ))}
                </div>
              </div>

              {!isBookAlreadyCertified && remainingAttempts <= 0 && (
                <p className="rounded-xl border border-[#EAC5B4] bg-[#FDF1EB] px-4 py-3 text-sm font-semibold text-[#8E3618]">
                  Alcanzaste los 3 fallos académicos de hoy. Podés seguir practicando en el Gimnasio y volver mañana.
                </p>
              )}

              {!isBookAlreadyCertified && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E8D28F] bg-[#FDF7DE]/80 px-4 py-3 text-xs font-semibold text-[#734B07]">
                  <span>Recompensa de graduación del tomo:</span>
                  <span className="tabular-nums">
                    +{rewards.xp} XP · +{rewards.prestige} Prestigio · +{rewards.culicoins} Culicoins
                  </span>
                </div>
              )}

              <div className="space-y-3">
                {suite.stages.map((st) => {
                  const isStagePassed =
                    isBookAlreadyCertified || passedSet.has(st.stageIndex);
                  const prevPassed =
                    st.stageIndex === 0 ||
                    isBookAlreadyCertified ||
                    passedSet.has(st.stageIndex - 1);
                  const bestScore = examRecord?.bestScoreByStage[st.stageIndex];

                  return (
                    <div
                      key={st.stageIndex}
                      className={`rounded-2xl border p-4 sm:p-5 ${
                        isStagePassed
                          ? 'border-[#CED9C4] bg-[#EAF1E4]/55'
                          : prevPassed
                          ? 'border-[#E4DBC9] bg-white'
                          : 'border-[#E4DBC9] bg-[#F4EDE0]/45 opacity-80'
                      }`}
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {isStagePassed ? (
                              <CheckCircle2 className="h-4 w-4 text-[#3F5234]" />
                            ) : prevPassed ? (
                              <Award className="h-4 w-4 text-[#C85A32]" />
                            ) : (
                              <Lock className="h-4 w-4 text-[#857D70]" />
                            )}
                            <h3 className="font-display text-lg font-semibold text-[#1F1D1A]">
                              {st.title}
                            </h3>
                          </div>
                          <p className="text-sm text-[#4F4940]">{st.subtitle}</p>
                          <p className="text-xs font-medium text-[#6E675C] tabular-nums">
                            {st.questions.length} consignas
                            {st.includesTimedChallenge &&
                              ` · Incluye contrarreloj de ${st.timeLimitSec || 35}s`}
                            {typeof bestScore === 'number' && ` · Mejor marca: ${bestScore}%`}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={
                            !prevPassed || (remainingAttempts <= 0 && !isStagePassed)
                          }
                          onClick={() => startStage(st.stageIndex)}
                          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                            !prevPassed
                              ? 'cursor-not-allowed bg-[#E4DBC9] text-[#6E675C]'
                              : isStagePassed
                              ? 'border border-[#CED9C4] bg-white text-[#25361C] hover:border-[#3F5234]'
                              : 'bg-[#3F5234] text-white hover:bg-[#2F4026]'
                          }`}
                        >
                          <Play className="h-4 w-4" />
                          <span>
                            {isStagePassed
                              ? 'Repasar etapa'
                              : prevPassed
                              ? 'Comenzar etapa'
                              : 'Requiere etapa previa'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeStageIdx !== null && stageFinishedSummary && activeStage && (
            <div className="space-y-6">
              <div
                className={`rounded-3xl border p-6 text-center ${
                  stageFinishedSummary.passed
                    ? 'border-[#CED9C4] bg-[#EAF1E4]/75'
                    : 'border-[#EAC5B4] bg-[#FDF1EB]/80'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wide text-[#5E574D]">
                  {activeStage.title}
                </p>
                <p className="mt-2 font-display text-4xl font-semibold text-[#1F1D1A] tabular-nums">
                  {stageFinishedSummary.scorePct}%
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#1F1D1A]">
                  {stageFinishedSummary.passed
                    ? stageFinishedSummary.stageIndex + 1 < suite.totalStages
                      ? 'Etapa del tomo aprobada'
                      : `¡Libro "${book.title}" graduado!`
                    : 'Etapa aún sin aprobar'}
                </h3>
                <p className="mx-auto mt-1 max-w-md text-sm text-[#4F4940]">
                  {stageFinishedSummary.passed
                    ? stageFinishedSummary.stageIndex + 1 < suite.totalStages
                      ? 'Ya desbloqueaste la segunda etapa integradora del libro.'
                      : 'Completaste el examen final de todo el libro y sumaste la certificación de este tomo.'
                    : `Necesitas al menos ${BOOK_EXAM_PASS_THRESHOLD_PCT}% para aprobar esta etapa del libro. Las consignas rotarán en tu próximo intento.`}
                </p>
              </div>

              {stageMistakes.length > 0 && (
                <div className="space-y-3 rounded-2xl border border-[#E4DBC9] bg-white p-5">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#8E3618]">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Devolución del Profesor sobre tus errores</span>
                  </div>
                  <div className="space-y-3">
                    {stageMistakes.map((m, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#F0E8D8] bg-[#FAF7F1] p-3.5 text-sm"
                      >
                        <p className="font-semibold text-[#1F1D1A]">{m.prompt}</p>
                        <p className="mt-1 text-[#4F4940]">{m.correction}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveStageIdx(null);
                    setStageFinishedSummary(null);
                  }}
                  className="min-h-[44px] rounded-xl border border-[#D9CEB8] bg-white px-4 py-2 text-sm font-semibold text-[#1F1D1A] hover:border-[#3F5234]"
                >
                  Ver etapas del libro
                </button>

                <div className="flex flex-wrap gap-2.5">
                  {!stageFinishedSummary.passed && (
                    <button
                      type="button"
                      onClick={onGoToGym}
                      className="min-h-[44px] rounded-xl border border-[#CED9C4] bg-[#EAF1E4] px-4 py-2 text-sm font-semibold text-[#25361C] hover:bg-[#DCE7D4]"
                    >
                      Practicar en Gimnasio
                    </button>
                  )}

                  {stageFinishedSummary.passed &&
                  stageFinishedSummary.stageIndex + 1 < suite.totalStages ? (
                    <button
                      type="button"
                      onClick={() => startStage(stageFinishedSummary.stageIndex + 1)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#3F5234] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2F4026]"
                    >
                      <span>Siguiente etapa</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : !stageFinishedSummary.passed ? (
                    <button
                      type="button"
                      onClick={() => startStage(stageFinishedSummary.stageIndex, true)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#C85A32] px-5 py-2 text-sm font-semibold text-white hover:bg-[#AE4A25]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Reintentar con preguntas rotadas</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#3F5234] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2F4026]"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Finalizar graduación</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeStage && currentQuestion && !stageFinishedSummary && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[#5E574D]">
                    {activeStage.title} · Consigna {questionIdx + 1} de{' '}
                    {activeStage.questions.length}
                  </p>
                  <p className="text-xs font-semibold text-[#3F5234]">
                    {FORMAT_LABELS[currentQuestion.format]}
                  </p>
                </div>

                {timeLeftSec !== null && (
                  <div
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold tabular-nums ${
                      timeLeftSec <= 10
                        ? 'border-[#EAC5B4] bg-[#FDF1EB] text-[#8E3618]'
                        : 'border-[#E8D28F] bg-[#FDF7DE] text-[#734B07]'
                    }`}
                  >
                    <Timer className="h-4 w-4" />
                    <span>{timeLeftSec}s</span>
                  </div>
                )}
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAE2D3]">
                <div
                  className="h-full rounded-full bg-[#3F5234] transition-all"
                  style={{
                    width: `${Math.round(
                      ((questionIdx + (hasSubmittedCurrent ? 1 : 0)) /
                        activeStage.questions.length) *
                        100
                    )}%`,
                  }}
                />
              </div>

              {currentQuestion.scenario && (
                <div className="rounded-2xl border border-[#E4DBC9] bg-[#F4EDE0]/75 p-4 text-sm text-[#4F4940]">
                  {currentQuestion.isFoodSafetyCritical && (
                    <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#8E3618]">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Seguridad alimentaria crítica
                    </p>
                  )}
                  <p>{currentQuestion.scenario}</p>
                </div>
              )}

              <h3 className="font-display text-xl font-semibold leading-snug text-[#1F1D1A]">
                {currentQuestion.prompt}
              </h3>

              {currentQuestion.format === 'order' && currentQuestion.orderedSteps ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#E4DBC9] bg-white p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#5E574D]">
                        Tu secuencia seleccionada ({orderedSelection.length}/
                        {currentQuestion.orderedSteps.length})
                      </p>
                      {!hasSubmittedCurrent && orderedSelection.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setOrderedSelection([])}
                          className="text-xs font-semibold text-[#C85A32] hover:underline"
                        >
                          Limpiar orden
                        </button>
                      )}
                    </div>
                    {orderedSelection.length === 0 ? (
                      <p className="mt-2 text-sm text-[#857D70]">
                        Toca los pasos abajo en el orden exacto de preparación.
                      </p>
                    ) : (
                      <ol className="mt-3 space-y-2">
                        {orderedSelection.map((step, i) => (
                          <li
                            key={step}
                            className="flex items-start gap-2.5 rounded-xl bg-[#EAF1E4]/65 px-3 py-2 text-sm text-[#1F1D1A]"
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#3F5234] text-xs font-bold text-white">
                              {i + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>

                  <div className="space-y-2">
                    {shuffledOrderPool.map((step) => {
                      const pos = orderedSelection.indexOf(step);
                      const isPicked = pos !== -1;
                      return (
                        <button
                          key={step}
                          type="button"
                          disabled={hasSubmittedCurrent}
                          onClick={() => handleToggleOrderStep(step)}
                          className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-sm transition-colors ${
                            isPicked
                              ? 'border-[#3F5234] bg-[#EAF1E4]/50 text-[#1F1D1A]'
                              : 'border-[#E4DBC9] bg-white text-[#2B2723] hover:border-[#B6AC98]'
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              isPicked
                                ? 'bg-[#3F5234] text-white'
                                : 'border border-[#C9BFA9] text-[#5E574D]'
                            }`}
                          >
                            {isPicked ? pos + 1 : '·'}
                          </span>
                          <span className="leading-snug">{step}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = selectedOption === idx;
                    const isRight = idx === currentQuestion.correctIndex;
                    let cardStyle =
                      'border-[#E4DBC9] bg-white text-[#1F1D1A] hover:border-[#B6AC98]';
                    if (hasSubmittedCurrent) {
                      if (isRight) {
                        cardStyle =
                          'border-[#3F5234] bg-[#EAF1E4]/85 text-[#1F1D1A] font-semibold';
                      } else if (isPicked && !isRight) {
                        cardStyle = 'border-[#C85A32] bg-[#FDF1EB] text-[#8E3618]';
                      } else {
                        cardStyle = 'border-[#E4DBC9] bg-white/60 text-[#6E675C]';
                      }
                    } else if (isPicked) {
                      cardStyle =
                        'border-[#3F5234] bg-[#EAF1E4]/65 text-[#1F1D1A] font-semibold';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={hasSubmittedCurrent}
                        onClick={() => {
                          setSelectedOption(idx);
                          playGameCue('select', soundEnabled);
                        }}
                        className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-sm transition-colors ${cardStyle}`}
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {hasSubmittedCurrent && (
                <div
                  className={`flex items-start gap-3.5 rounded-2xl border p-4 ${
                    isCurrentCorrect
                      ? 'border-[#CED9C4] bg-[#EAF1E4]/75'
                      : 'border-[#EAC5B4] bg-[#FDF1EB]'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {isCurrentCorrect ? (
                      <CheckCircle2 className="h-5 w-5 text-[#3F5234]" />
                    ) : timedOut ? (
                      <Clock className="h-5 w-5 text-[#8E3618]" />
                    ) : (
                      <XCircle className="h-5 w-5 text-[#8E3618]" />
                    )}
                  </div>
                  <div className="text-sm text-[#3F3A32]">
                    <p className="font-bold text-[#1F1D1A]">
                      {isCurrentCorrect
                        ? 'Criterio técnico correcto'
                        : timedOut
                        ? 'Se agotó el tiempo de reacción'
                        : 'Corrección del Profesor'}
                    </p>
                    <p className="mt-1 leading-relaxed">
                      {currentQuestion.professorCorrection}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                {!hasSubmittedCurrent ? (
                  <button
                    type="button"
                    disabled={!canSubmit}
                    onClick={handleSubmitAnswer}
                    className={`min-h-[46px] rounded-xl px-6 py-2.5 text-sm font-semibold transition-colors ${
                      canSubmit
                        ? 'bg-[#3F5234] text-white hover:bg-[#2F4026]'
                        : 'cursor-not-allowed bg-[#E4DBC9] text-[#6E675C]'
                    }`}
                  >
                    Confirmar respuesta
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleAdvanceQuestion}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#25361C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1B2814]"
                  >
                    <span>
                      {questionIdx + 1 < activeStage.questions.length
                        ? 'Siguiente consigna'
                        : 'Ver resultado de la etapa'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
