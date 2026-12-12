import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Dumbbell,
  Lightbulb,
  Loader2,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import { CULINARY_SKILLS } from '../data/culinarySkillsData';
import {
  CertificationFinalReport,
  CertificationMission,
} from '../types/academy';
import {
  CERT_DAILY_MAX_ATTEMPTS,
  CERT_MIN_COMPETENCY_SCORE,
  CERT_MIN_OVERALL_SCORE,
} from '../utils/academyStorage';
import { playGameCue } from '../utils/gameAudio';
import { askProfessorChat } from '../utils/professorApi';
import { ProfessorAvatar } from './ProfessorAvatar';

interface CertificationMissionModalProps {
  mission: CertificationMission;
  remainingAttempts: number;
  alreadyPassed: boolean;
  soundEnabled: boolean;
  userName: string;
  pedagogicalSummary: string;
  activeBooksSummary: string;
  skillMapSummary: string;
  onConsumeAttempt: (certId: string) => void;
  onFinishReport: (
    report: CertificationFinalReport,
    mission: CertificationMission,
    usedHintsCount: number
  ) => void;
  onGoToGymSkill: () => void;
  onClose: () => void;
}

interface StepOutcome {
  stepId: string;
  competencyId: string;
  title: string;
  score: number;
  isCriticalSafetyError: boolean;
  consequence: string;
  usedHint: boolean;
}

function deterministicOptionOrder<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (seed * 13 + i * 29) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const CertificationMissionModal: React.FC<CertificationMissionModalProps> = ({
  mission,
  remainingAttempts,
  alreadyPassed,
  soundEnabled,
  userName,
  pedagogicalSummary,
  activeBooksSummary,
  skillMapSummary,
  onConsumeAttempt,
  onFinishReport,
  onGoToGymSkill,
  onClose,
}) => {
  const [phase, setPhase] = useState<'briefing' | 'active' | 'report'>('briefing');
  const [stepIdx, setStepIdx] = useState(0);
  const [attemptSeed] = useState(() => Date.now() % 97);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [hasSubmittedStep, setHasSubmittedStep] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeftSec, setTimeLeftSec] = useState<number | null>(null);

  const [outcomes, setOutcomes] = useState<StepOutcome[]>([]);
  const [finalReport, setFinalReport] = useState<CertificationFinalReport | null>(null);
  const [aiComment, setAiComment] = useState<string | null>(null);
  const [loadingAiComment, setLoadingAiComment] = useState(false);

  const currentStep = mission.steps[stepIdx] || null;

  const shuffledOptions = useMemo(() => {
    if (!currentStep) return [];
    return deterministicOptionOrder(currentStep.options, attemptSeed + stepIdx);
  }, [currentStep, attemptSeed, stepIdx]);

  // Countdown timer for timed certification steps
  useEffect(() => {
    if (
      phase !== 'active' ||
      !currentStep ||
      !currentStep.isTimed ||
      hasSubmittedStep
    ) {
      setTimeLeftSec(null);
      return;
    }
    const limit = currentStep.timeLimitSec || 25;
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
  }, [phase, currentStep, hasSubmittedStep]);

  useEffect(() => {
    if (
      phase === 'active' &&
      timeLeftSec === 0 &&
      currentStep?.isTimed &&
      !hasSubmittedStep
    ) {
      setTimedOut(true);
      setHasSubmittedStep(true);
      const outcome: StepOutcome = {
        stepId: currentStep.id,
        competencyId: currentStep.competencyId,
        title: currentStep.title,
        score: 0,
        isCriticalSafetyError: false,
        consequence:
          'Tiempo agotado en servicio: la duda prolongada paralizó el despacho de la estación.',
        usedHint: showHint,
      };
      setOutcomes((prev) => [...prev, outcome]);
      playGameCue('error', soundEnabled);
    }
  }, [phase, timeLeftSec, currentStep, hasSubmittedStep, showHint, soundEnabled]);

  const handleStartMission = () => {
    if (remainingAttempts <= 0) return;
    onConsumeAttempt(mission.id);
    setPhase('active');
    setStepIdx(0);
    setSelectedOptionId(null);
    setShowHint(false);
    setHasSubmittedStep(false);
    setTimedOut(false);
    setOutcomes([]);
    playGameCue('action', soundEnabled);
  };

  const handleSubmitStep = () => {
    if (!currentStep || !selectedOptionId || hasSubmittedStep) return;
    const chosen = currentStep.options.find((o) => o.id === selectedOptionId);
    if (!chosen) return;

    const hintPenalty = showHint && chosen.scoreImpact > 0 ? 4 : 0;
    const finalStepScore = Math.max(0, chosen.scoreImpact - hintPenalty);

    const outcome: StepOutcome = {
      stepId: currentStep.id,
      competencyId: currentStep.competencyId,
      title: currentStep.title,
      score: finalStepScore,
      isCriticalSafetyError: Boolean(chosen.isCriticalSafetyError),
      consequence: chosen.consequence,
      usedHint: showHint,
    };

    setOutcomes((prev) => [...prev, outcome]);
    setHasSubmittedStep(true);
    playGameCue(
      chosen.isCriticalSafetyError ? 'error' : finalStepScore >= 85 ? 'success' : 'warn',
      soundEnabled
    );
  };

  const buildAndFinalizeReport = (allOutcomes: StepOutcome[]) => {
    const overallScore = Math.round(
      allOutcomes.reduce((acc, o) => acc + o.score, 0) /
        Math.max(1, allOutcomes.length)
    );
    const hasCriticalSafetyError = allOutcomes.some((o) => o.isCriticalSafetyError);

    const competencyScores = mission.competencies.map((comp) => {
      const matching = allOutcomes.filter((o) => o.competencyId === comp.id);
      const score =
        matching.length > 0
          ? Math.round(
              matching.reduce((acc, m) => acc + m.score, 0) / matching.length
            )
          : overallScore;
      return {
        competencyId: comp.id,
        label: comp.label,
        score,
        isFundamental: comp.isFundamental,
        passed: score >= CERT_MIN_COMPETENCY_SCORE,
      };
    });

    const fundamentalFailed = competencyScores.some(
      (c) => c.isFundamental && !c.passed
    );

    const passed =
      overallScore >= CERT_MIN_OVERALL_SCORE &&
      !fundamentalFailed &&
      !hasCriticalSafetyError;

    const mistakesMade = allOutcomes
      .filter((o) => o.score < 85 || o.isCriticalSafetyError)
      .map((o) => `${o.title}: ${o.consequence}`);

    const masteredCompetencies = competencyScores
      .filter((c) => c.passed)
      .map((c) => `${c.label} (${c.score}/100)`);

    const areasToImprove = competencyScores
      .filter((c) => !c.passed || c.score < 85)
      .map((c) => `${c.label} (${c.score}/100)`);

    const professorRecommendations: string[] = [];
    if (hasCriticalSafetyError) {
      professorRecommendations.push(
        'Repasa de inmediato protocolos de inocuidad alimentaria: ningún sabor ni velocidad compensa un error higiénico.'
      );
    }
    if (fundamentalFailed) {
      professorRecommendations.push(
        'Refuerza en el Gimnasio Culinario las competencias fundamentales por debajo de 70/100 antes de volver a rendir.'
      );
    }
    if (passed) {
      professorRecommendations.push(
        'Muestra sólida de criterio bajo presión. Puedes consolidar precisión llevando estas habilidades al siguiente rango en el Gimnasio.'
      );
    } else if (professorRecommendations.length === 0) {
      professorRecommendations.push(
        'El promedio quedó debajo de 75/100; revisa las consecuencias señaladas arriba y practica la estación recomendada.'
      );
    }

    const report: CertificationFinalReport = {
      certificationId: mission.id,
      missionTitle: mission.title,
      passed,
      overallScore,
      competencyScores,
      hasCriticalSafetyError,
      mistakesMade,
      masteredCompetencies,
      areasToImprove,
      professorRecommendations,
      recommendedSkillIds: mission.skillFocusIds,
      completedAt: new Date().toISOString(),
    };

    setFinalReport(report);
    setPhase('report');
    const usedHintsCount = allOutcomes.filter((o) => o.usedHint).length;
    onFinishReport(report, mission, usedHintsCount);
    playGameCue(passed ? 'reward' : 'warn', soundEnabled);

    // Optional Professor narrative commentary via Gemini if online
    setLoadingAiComment(true);
    askProfessorChat({
      mode: 'free',
      message: `Redacta una devolución breve (máximo 3 frases) como Profesor de Culina tras completar la certificación "${mission.title}". Resultado: ${
        passed ? 'APROBADA' : 'NO APROBADA'
      }, puntaje ${overallScore}/100, error crítico de seguridad: ${
        hasCriticalSafetyError ? 'SÍ' : 'NO'
      }. Áreas fuertes: ${
        masteredCompetencies.join(', ') || 'ninguna destacada aún'
      }. Áreas a mejorar: ${areasToImprove.join(', ') || 'ninguna'}. Sé directo, exigente, motivador y concreto.`,
      context: {
        userName,
        pedagogicalSummary,
        activeBooksSummary,
        skillMapSummary,
      },
    })
      .then((reply) => setAiComment(reply))
      .catch(() => setAiComment(null))
      .finally(() => setLoadingAiComment(false));
  };

  const handleNextStep = () => {
    if (stepIdx + 1 < mission.steps.length) {
      setStepIdx((i) => i + 1);
      setSelectedOptionId(null);
      setShowHint(false);
      setHasSubmittedStep(false);
      setTimedOut(false);
      playGameCue('tap', soundEnabled);
    } else {
      buildAndFinalizeReport(outcomes);
    }
  };

  const latestOutcome = outcomes[outcomes.length - 1];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1A]/70 p-3 sm:p-5">
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E4DBC9] bg-[#FAF7F1] shadow-2xl">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[#E4DBC9] bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-[#734B07]">
              Certificación Oficial · {mission.specialty}
            </p>
            <h2 className="truncate font-display text-lg font-semibold text-[#1F1D1A] sm:text-xl">
              {mission.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar certificación"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4DBC9] text-[#4F4940] hover:bg-[#F4EDE0]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {/* PHASE 1: BRIEFING */}
          {phase === 'briefing' && (
            <div className="space-y-6">
              <div className="flex items-start gap-3.5 rounded-2xl border border-[#E4DBC9] bg-[#F4EDE0]/85 p-4 sm:p-5">
                <ProfessorAvatar size="md" />
                <div className="space-y-1.5 text-sm text-[#3F3A32]">
                  <p className="font-bold text-[#1F1D1A]">
                    Profesor Culina presenta la misión
                  </p>
                  <p className="leading-relaxed">“{mission.professorIntro}”</p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E4DBC9] bg-white p-5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#5E574D]">
                  Escenario de evaluación
                </p>
                <p className="text-sm leading-relaxed text-[#2B2723]">{mission.briefing}</p>

                <div className="border-t border-[#F0E8D8] pt-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#3F5234]">
                    Competencias evaluadas
                  </p>
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    {mission.competencies.map((comp) => (
                      <li
                        key={comp.id}
                        className="flex items-center justify-between rounded-xl border border-[#E4DBC9] bg-[#FAF7F1] px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-[#1F1D1A]">{comp.label}</span>
                        <span className="font-bold text-[#6E675C]">
                          {comp.isFundamental ? 'Fundamental' : 'Complementaria'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Strict Passing Criteria & Attempts Warning */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#CED9C4] bg-[#EAF1E4]/55 p-4 text-xs text-[#25361C]">
                  <p className="font-bold uppercase tracking-wide">Criterios de aprobación</p>
                  <ul className="mt-2 space-y-1">
                    <li>• Promedio general mínimo: {CERT_MIN_OVERALL_SCORE}/100</li>
                    <li>• Cada competencia fundamental: ≥ {CERT_MIN_COMPETENCY_SCORE}/100</li>
                    <li>• Cero errores críticos de inocuidad</li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#E8D28F] bg-[#FDF7DE]/75 p-4 text-xs text-[#734B07]">
                  <p className="font-bold uppercase tracking-wide">
                    Intentos diarios disponibles
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-semibold text-[#1F1D1A] tabular-nums">
                    {remainingAttempts} / {CERT_DAILY_MAX_ATTEMPTS} hoy
                  </p>
                  <p className="mt-1 leading-snug">
                    Iniciar consume 1 intento del día (incluso si abandonas). El Gimnasio es siempre ilimitado.
                  </p>
                </div>
              </div>

              {alreadyPassed && (
                <div className="flex items-center gap-2 rounded-2xl border border-[#CED9C4] bg-[#EAF1E4] px-4 py-3 text-sm font-semibold text-[#25361C]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Ya cuentas con esta certificación aprobada. Puedes reevaluarte sin duplicar prestigio.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs font-semibold text-[#5E574D] tabular-nums">
                  {alreadyPassed
                    ? 'Modo perfeccionamiento'
                    : `Recompensa: +${mission.prestigeReward} Prestigio · +${mission.xpReward} XP · +${mission.culicoinsReward} Culicoins`}
                </span>
                <button
                  type="button"
                  disabled={remainingAttempts <= 0}
                  onClick={handleStartMission}
                  className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold transition-colors ${
                    remainingAttempts > 0
                      ? 'bg-[#3F5234] text-white hover:bg-[#2F4026]'
                      : 'cursor-not-allowed bg-[#E4DBC9] text-[#6E675C]'
                  }`}
                >
                  <Play className="h-4 w-4" />
                  <span>
                    {remainingAttempts > 0
                      ? 'Iniciar Certificación Oficial'
                      : 'Sin intentos disponibles hoy'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* PHASE 2: ACTIVE MISSION STEP */}
          {phase === 'active' && currentStep && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[#5E574D]">
                    Situación {stepIdx + 1} de {mission.steps.length} · {currentStep.title}
                  </p>
                  <p className="text-xs font-semibold text-[#3F5234]">
                    Competencia:{' '}
                    {mission.competencies.find((c) => c.id === currentStep.competencyId)
                      ?.label || 'General'}
                  </p>
                </div>

                {timeLeftSec !== null && (
                  <div
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold tabular-nums ${
                      timeLeftSec <= 8
                        ? 'border-[#EAC5B4] bg-[#FDF1EB] text-[#8E3618]'
                        : 'border-[#E8D28F] bg-[#FDF7DE] text-[#734B07]'
                    }`}
                  >
                    <Timer className="h-4 w-4" />
                    <span>{timeLeftSec}s</span>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#E4DBC9] bg-[#F4EDE0]/80 p-4 text-sm leading-relaxed text-[#3F3A32]">
                {currentStep.narrativeSituation}
              </div>

              <h3 className="font-display text-xl font-semibold text-[#1F1D1A]">
                {currentStep.question}
              </h3>

              {/* Optional Hint */}
              {!hasSubmittedStep && (
                <div>
                  {!showHint ? (
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#734B07] hover:underline"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>Solicitar pista técnica del Profesor (-4 pts en este paso)</span>
                    </button>
                  ) : (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-[#E8D28F] bg-[#FDF7DE]/80 p-3.5 text-xs text-[#734B07]">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />
                      <p>
                        <strong>Pista del Profesor:</strong> {currentStep.hint}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Decision Options */}
              <div className="space-y-2.5">
                {shuffledOptions.map((opt, idx) => {
                  const isPicked = selectedOptionId === opt.id;
                  const bestScore = Math.max(
                    ...currentStep.options.map((o) => o.scoreImpact)
                  );
                  const isBest = opt.scoreImpact === bestScore;

                  let style =
                    'border-[#E4DBC9] bg-white text-[#1F1D1A] hover:border-[#B6AC98]';
                  if (hasSubmittedStep) {
                    if (isBest) {
                      style = 'border-[#3F5234] bg-[#EAF1E4]/85 text-[#1F1D1A] font-semibold';
                    } else if (isPicked && opt.isCriticalSafetyError) {
                      style = 'border-[#8E3618] bg-[#FDF1EB] text-[#8E3618] font-semibold';
                    } else if (isPicked) {
                      style = 'border-[#C85A32] bg-[#FDF1EB]/80 text-[#8E3618]';
                    } else {
                      style = 'border-[#E4DBC9] bg-white/60 text-[#6E675C]';
                    }
                  } else if (isPicked) {
                    style = 'border-[#3F5234] bg-[#EAF1E4]/65 text-[#1F1D1A] font-semibold';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={hasSubmittedStep}
                      onClick={() => {
                        setSelectedOptionId(opt.id);
                        playGameCue('select', soundEnabled);
                      }}
                      className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-sm transition-colors ${style}`}
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                        {idx + 1}
                      </span>
                      <span className="leading-snug">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Immediate Consequence Feedback */}
              {hasSubmittedStep && latestOutcome && (
                <div
                  className={`flex items-start gap-3.5 rounded-2xl border p-4 ${
                    latestOutcome.isCriticalSafetyError
                      ? 'border-[#8E3618] bg-[#FDF1EB]'
                      : latestOutcome.score >= 85
                      ? 'border-[#CED9C4] bg-[#EAF1E4]/80'
                      : 'border-[#E8D28F] bg-[#FDF7DE]'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {latestOutcome.isCriticalSafetyError ? (
                      <ShieldAlert className="h-5 w-5 text-[#8E3618]" />
                    ) : latestOutcome.score >= 85 ? (
                      <CheckCircle2 className="h-5 w-5 text-[#3F5234]" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-[#734B07]" />
                    )}
                  </div>
                  <div className="text-sm text-[#2B2723]">
                    <p className="font-bold">
                      {latestOutcome.isCriticalSafetyError
                        ? 'Error crítico de seguridad alimentaria'
                        : timedOut
                        ? 'Tiempo vencido en servicio'
                        : latestOutcome.score >= 85
                        ? `Decisión sólida (${latestOutcome.score}/100)`
                        : `Decisión parcial (${latestOutcome.score}/100)`}
                    </p>
                    <p className="mt-1 leading-relaxed">{latestOutcome.consequence}</p>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                {!hasSubmittedStep ? (
                  <button
                    type="button"
                    disabled={!selectedOptionId}
                    onClick={handleSubmitStep}
                    className={`min-h-[46px] rounded-xl px-6 py-2.5 text-sm font-semibold ${
                      selectedOptionId
                        ? 'bg-[#3F5234] text-white hover:bg-[#2F4026]'
                        : 'cursor-not-allowed bg-[#E4DBC9] text-[#6E675C]'
                    }`}
                  >
                    Ejecutar decisión
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#25361C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1B2814]"
                  >
                    <span>
                      {stepIdx + 1 < mission.steps.length
                        ? 'Siguiente situación'
                        : 'Emitir Informe Final'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* PHASE 3: STRUCTURED FINAL REPORT */}
          {phase === 'report' && finalReport && (
            <div className="space-y-6">
              <div
                className={`rounded-3xl border p-6 text-center ${
                  finalReport.passed
                    ? 'border-[#CED9C4] bg-[#EAF1E4]/75'
                    : 'border-[#EAC5B4] bg-[#FDF1EB]/85'
                }`}
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
                  {finalReport.passed ? (
                    <Award className="h-6 w-6 text-[#3F5234]" />
                  ) : (
                    <XCircle className="h-6 w-6 text-[#8E3618]" />
                  )}
                </div>
                <p className="mt-3 text-xs font-bold uppercase tracking-wide text-[#5E574D]">
                  Informe Final de Certificación
                </p>
                <p className="mt-1 font-display text-4xl font-semibold text-[#1F1D1A] tabular-nums">
                  {finalReport.overallScore} / 100
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#1F1D1A]">
                  {finalReport.passed
                    ? 'Certificación Oficial Aprobada'
                    : finalReport.hasCriticalSafetyError
                    ? 'Reprobada por error crítico de inocuidad'
                    : 'Certificación aún no alcanzada'}
                </h3>
                <p className="mx-auto mt-1 max-w-md text-xs text-[#4F4940]">
                  Tu progreso previo en recetas, gimnasio, insignias y rangos se mantiene intacto.
                </p>
              </div>

              {/* Professor Narrative Note (Gemini enhanced with clean offline fallback) */}
              <div className="flex items-start gap-3.5 rounded-2xl border border-[#E4DBC9] bg-white p-4">
                <ProfessorAvatar size="sm" />
                <div className="flex-1 text-sm text-[#3F3A32]">
                  <p className="font-bold text-[#1F1D1A]">
                    Evaluación del Profesor Culina
                  </p>
                  {loadingAiComment ? (
                    <p className="mt-1 flex items-center gap-2 text-xs text-[#6E675C]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Redigiendo síntesis académica personalizada...</span>
                    </p>
                  ) : (
                    <p className="mt-1 leading-relaxed">
                      {aiComment || finalReport.professorRecommendations[0]}
                    </p>
                  )}
                </div>
              </div>

              {/* Competency Breakdown */}
              <div className="space-y-2.5 rounded-2xl border border-[#E4DBC9] bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-[#5E574D]">
                  Puntaje por competencia (mínimo {CERT_MIN_COMPETENCY_SCORE} en fundamentales)
                </p>
                <div className="space-y-2.5">
                  {finalReport.competencyScores.map((c) => (
                    <div key={c.competencyId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[#1F1D1A]">
                          {c.label}{' '}
                          {c.isFundamental && (
                            <span className="text-[#6E675C]">· Fundamental</span>
                          )}
                        </span>
                        <span
                          className={`tabular-nums ${
                            c.passed ? 'text-[#3F5234]' : 'text-[#8E3618]'
                          }`}
                        >
                          {c.score}/100
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4EDE0]">
                        <div
                          className={`h-full rounded-full ${
                            c.passed ? 'bg-[#3F5234]' : 'bg-[#C85A32]'
                          }`}
                          style={{ width: `${c.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mastered, Mistakes & Recommendations */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#CED9C4] bg-[#EAF1E4]/45 p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-bold uppercase tracking-wide text-[#25361C]">
                    <ShieldCheck className="h-4 w-4" />
                    Competencias logradas
                  </p>
                  {finalReport.masteredCompetencies.length === 0 ? (
                    <p className="mt-2 text-[#5E574D]">Ninguna superó 70 pts esta vez.</p>
                  ) : (
                    <ul className="mt-2 space-y-1 text-[#25361C]">
                      {finalReport.masteredCompetencies.map((m, idx) => (
                        <li key={idx}>• {m}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-2xl border border-[#EAC5B4] bg-[#FDF1EB]/60 p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-bold uppercase tracking-wide text-[#8E3618]">
                    <AlertTriangle className="h-4 w-4" />
                    Errores y focos a mejorar
                  </p>
                  {finalReport.mistakesMade.length === 0 ? (
                    <p className="mt-2 text-[#4F4940]">
                      Sin errores graves detectados durante la misión.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-1.5 text-[#5C2918]">
                      {finalReport.mistakesMade.map((m, idx) => (
                        <li key={idx}>• {m}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Recommended Gym Skills */}
              <div className="rounded-2xl border border-[#E4DBC9] bg-[#F4EDE0]/75 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-[#3F5234]">
                  Estaciones del Gimnasio recomendadas para reforzar
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1F1D1A]">
                  {CULINARY_SKILLS.filter((s) =>
                    finalReport.recommendedSkillIds.includes(s.id)
                  )
                    .map((s) => s.title)
                    .join(' · ')}
                </p>
                <ul className="mt-2 space-y-1 text-xs text-[#4F4940]">
                  {finalReport.professorRecommendations.map((rec, i) => (
                    <li key={i}>• {rec}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap justify-between gap-3">
                <button
                  type="button"
                  onClick={onGoToGymSkill}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#CED9C4] bg-white px-4 py-2 text-sm font-semibold text-[#25361C] hover:border-[#3F5234]"
                >
                  <Dumbbell className="h-4 w-4" />
                  <span>Ir a entrenar al Gimnasio</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#3F5234] px-6 py-2 text-sm font-semibold text-white hover:bg-[#2F4026]"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Volver a Certificaciones</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
