import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Sparkles, Stethoscope, Wrench, XCircle } from 'lucide-react';
import { GameScoreBreakdown, RescueDishScenario, SurpriseEvent } from '../../types/games';
import { CulinaCoachMessage, pickCulinaMessage } from '../../utils/culinaFeedback';
import { playGameCue } from '../../utils/gameAudio';
import { computeScoreBreakdown } from '../../utils/gameStorage';
import { SurpriseEventCard } from './GameFeedbackWidgets';
import { GameStageShell, StageDefinition } from './GameStageShell';

interface RescueDishGameProps {
  scenario: RescueDishScenario;
  surpriseEvent?: SurpriseEvent;
  variationSeed: number;
  potentialXp: number;
  soundEnabled: boolean;
  onFinish: (
    breakdown: GameScoreBreakdown,
    headline: string,
    takeaways: string[]
  ) => void;
}

export const RescueDishGame: React.FC<RescueDishGameProps> = ({
  scenario,
  surpriseEvent,
  variationSeed,
  potentialXp,
  soundEnabled,
  onFinish,
}) => {
  const stages = useMemo<StageDefinition[]>(() => {
    const list: StageDefinition[] = [
      { id: 'intro', label: 'Situación' },
      { id: 'cause', label: 'Diagnóstico' },
      { id: 'actions', label: 'Plan de rescate' },
    ];
    if (surpriseEvent) {
      list.push({ id: 'surprise', label: 'Imprevisto' });
    }
    list.push({ id: 'review', label: 'Resultado' });
    return list;
  }, [surpriseEvent]);

  const [stageIdx, setStageIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next');
  const [selectedCauseId, setSelectedCauseId] = useState<string | null>(null);
  const [selectedActionIds, setSelectedActionIds] = useState<string[]>([]);
  const [evaluated, setEvaluated] = useState(false);
  const [surpriseChoiceId, setSurpriseChoiceId] = useState<string | null>(null);
  const [surpriseOptimal, setSurpriseOptimal] = useState<boolean | null>(null);
  const [coachMessage, setCoachMessage] = useState<CulinaCoachMessage | null>({
    text: 'Ese plato todavía se puede salvar.',
    tone: 'coaching',
  });

  const presentedCauses = useMemo(() => {
    const list = [...scenario.causes];
    if (variationSeed > 0 && list.length > 1) {
      const shift = variationSeed % list.length;
      return [...list.slice(shift), ...list.slice(0, shift)];
    }
    return list;
  }, [scenario.causes, variationSeed]);

  const presentedActions = useMemo(() => {
    const list = [...scenario.actions];
    if (variationSeed > 0 && list.length > 1) {
      const shift = (variationSeed + 1) % list.length;
      return [...list.slice(shift), ...list.slice(0, shift)];
    }
    return list;
  }, [scenario.actions, variationSeed]);

  const goToStage = (nextIdx: number, dir: 'next' | 'prev') => {
    playGameCue('action', soundEnabled);
    setSlideDir(dir);
    setStageIdx(nextIdx);
  };

  const toggleAction = (id: string) => {
    if (evaluated) return;
    playGameCue('select', soundEnabled);
    setSelectedActionIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= scenario.maxSelectableActions) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const chosenCause = scenario.causes.find((c) => c.id === selectedCauseId);
  const validActionTotal = scenario.actions.filter((a) => a.isValid).length;
  const chosenActions = scenario.actions.filter((a) =>
    selectedActionIds.includes(a.id)
  );
  const validChosenCount = chosenActions.filter((a) => a.isValid).length;
  const invalidChosenCount = chosenActions.filter((a) => !a.isValid).length;

  const rescueRatio =
    (chosenCause?.isCorrect ? 0.35 : 0) +
    (validChosenCount /
      Math.max(1, Math.min(scenario.maxSelectableActions, validActionTotal))) *
      0.65 -
    invalidChosenCount * 0.25 +
    (surpriseOptimal === true ? 0.08 : surpriseOptimal === false ? -0.05 : 0);

  const visualHealthPct = evaluated
    ? Math.max(20, Math.min(100, Math.round(rescueRatio * 100)))
    : 30;

  const handleEvaluateAndAdvance = () => {
    setEvaluated(true);
    const ok = rescueRatio >= 0.65;
    playGameCue(ok ? 'success' : 'error', soundEnabled);
    setCoachMessage(
      pickCulinaMessage(ok ? 'positive' : 'coaching', validChosenCount + 1)
    );
    setSlideDir('next');
    setStageIdx(stages.length - 1);
  };

  const handleComplete = () => {
    const surpriseBoost =
      surpriseEvent && surpriseOptimal === true
        ? 8
        : surpriseEvent && surpriseOptimal === false
        ? -6
        : 0;

    const precision = Math.min(
      100,
      Math.round(
        (chosenCause?.isCorrect ? 40 : 10) +
          (validChosenCount / scenario.maxSelectableActions) * 60 -
          invalidChosenCount * 20 +
          surpriseBoost
      )
    );
    const technique = Math.min(
      100,
      Math.round(
        (validChosenCount / Math.max(1, selectedActionIds.length)) * 85 +
          (invalidChosenCount === 0 ? 15 : 0) +
          (surpriseOptimal ? 5 : 0)
      )
    );
    const efficiency = Math.max(
      30,
      100 -
        invalidChosenCount * 30 -
        (selectedActionIds.length < scenario.maxSelectableActions ? 10 : 0)
    );
    const knowledge = chosenCause?.isCorrect ? 92 : 48;

    const breakdown = computeScoreBreakdown(
      precision,
      technique,
      efficiency,
      knowledge
    );

    const takeaways: string[] = [];
    if (chosenCause) takeaways.push(chosenCause.feedback);
    chosenActions.forEach((act) => takeaways.push(act.feedback));
    takeaways.push(scenario.culinaryScience);

    const headline =
      breakdown.total >= 80
        ? '¡Plato rescatado con criterio!'
        : breakdown.total >= 60
        ? 'Rescate parcial: observá el motivo técnico'
        : 'Ojo con los mitos de cocina';

    playGameCue('complete', soundEnabled);
    onFinish(breakdown, headline, takeaways);
  };

  const currentStageId = stages[stageIdx]?.id;

  if (currentStageId === 'intro') {
    return (
      <GameStageShell
        gameId="rescue_dish"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker={scenario.symptomMeterLabel}
        title={scenario.crisisTitle}
        subtitle={scenario.kitchenContext}
        titleIcon={<AlertTriangle className="h-5 w-5" />}
        coachMessage={coachMessage}
        primaryAction={{
          label: 'Diagnosticar problema',
          onClick: () => goToStage(1, 'next'),
        }}
      >
        <div className="space-y-3 rounded-3xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-5">
          <div className="flex items-center justify-between text-sm tabular-nums">
            <span className="font-semibold text-[var(--culina-accent-gold-text)]">Estado actual del plato</span>
            <span className="font-bold text-[var(--culina-accent-gold-text)]">Requiere rescate</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--culina-bg-elevated)]/80">
            <div
              className="h-full rounded-full bg-[var(--culina-accent-danger)] transition-all duration-300"
              style={{ width: '30%' }}
            />
          </div>
          <p className="text-sm leading-relaxed text-[var(--culina-accent-gold-text)]">
            Primero vas a detectar por qué ocurrió el problema y luego elegir las correcciones reales que salvan la preparación.
          </p>
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'cause') {
    return (
      <GameStageShell
        gameId="rescue_dish"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Consigna 1 · Diagnóstico"
        title="¿Qué provocó el problema?"
        subtitle="Identificá la causa técnica antes de intervenir el plato."
        titleIcon={<Stethoscope className="h-5 w-5" />}
        coachMessage={coachMessage}
        onBack={() => goToStage(0, 'prev')}
        primaryAction={{
          label: 'Elegir soluciones',
          disabled: !selectedCauseId,
          onClick: () => goToStage(2, 'next'),
        }}
      >
        <div className="space-y-3">
          {presentedCauses.map((cause) => {
            const active = selectedCauseId === cause.id;
            return (
              <button
                key={cause.id}
                type="button"
                onClick={() => {
                  playGameCue('select', soundEnabled);
                  setSelectedCauseId(cause.id);
                }}
                className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                  active
                    ? 'animate-culina-pop border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] hover:bg-[var(--culina-bg-canvas)]'
                }`}
              >
                <p className="text-[15px] font-semibold leading-snug text-[var(--culina-text-primary)]">
                  {cause.label}
                </p>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                    active ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]' : 'border-[var(--culina-border)]'
                  }`}
                >
                  {active && <CheckCircle2 className="h-4 w-4" />}
                </span>
              </button>
            );
          })}
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'actions') {
    const hasSurpriseNext = Boolean(surpriseEvent);
    return (
      <GameStageShell
        gameId="rescue_dish"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Consigna 2 · Plan de acción"
        title={`Elegí hasta ${scenario.maxSelectableActions} soluciones reales`}
        subtitle="Evitá mitos de cocina que empeoran la textura o tapan el error."
        titleIcon={<Wrench className="h-5 w-5" />}
        statusRight={
          <span className="text-xs font-bold text-[var(--culina-text-primary)] tabular-nums">
            {selectedActionIds.length}/{scenario.maxSelectableActions}
          </span>
        }
        onBack={() => goToStage(1, 'prev')}
        primaryAction={{
          label: hasSurpriseNext ? 'Continuar rescate' : 'Aplicar rescate',
          disabled: selectedActionIds.length === 0,
          onClick: () => {
            if (hasSurpriseNext) {
              setCoachMessage(pickCulinaMessage('surprise', variationSeed));
              goToStage(3, 'next');
            } else {
              handleEvaluateAndAdvance();
            }
          },
        }}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {presentedActions.map((action) => {
            const active = selectedActionIds.includes(action.id);
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => toggleAction(action.id)}
                className={`rounded-2xl border p-4 text-left transition-colors ${
                  active
                    ? 'animate-culina-pop border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] hover:bg-[var(--culina-bg-canvas)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[15px] font-semibold text-[var(--culina-text-primary)]">{action.label}</p>
                  {active && <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--culina-accent-primary)]" />}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                  {action.detail}
                </p>
              </button>
            );
          })}
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'surprise') {
    return (
      <GameStageShell
        gameId="rescue_dish"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Etapa sorpresa · En el pase"
        title="Imprevisto de último minuto"
        subtitle="Antes de aplicar el rescate final, respondé a esta situación."
        titleIcon={<Sparkles className="h-5 w-5" />}
        coachMessage={coachMessage}
        onBack={() => goToStage(2, 'prev')}
        primaryAction={{
          label: 'Aplicar rescate',
          disabled: Boolean(surpriseEvent && surpriseChoiceId === null),
          onClick: handleEvaluateAndAdvance,
        }}
      >
        {surpriseEvent && (
          <SurpriseEventCard
            event={surpriseEvent}
            selectedChoiceId={surpriseChoiceId}
            soundEnabled={soundEnabled}
            onSelectChoice={(choiceId, isOptimal) => {
              setSurpriseChoiceId(choiceId);
              setSurpriseOptimal(isOptimal);
              setCoachMessage(
                pickCulinaMessage(isOptimal ? 'positive' : 'coaching', 2)
              );
            }}
          />
        )}
      </GameStageShell>
    );
  }

  // Final Stage: Result & Culinary Explanation
  return (
    <GameStageShell
      gameId="rescue_dish"
      stages={stages}
      currentStage={stageIdx}
      slideDirection={slideDir}
      potentialXp={potentialXp}
      kicker="Resultado del rescate"
      title={
        visualHealthPct >= 70
          ? `Plato recuperado al ${visualHealthPct}%`
          : `Recuperación parcial (${visualHealthPct}%)`
      }
      subtitle="Revisá el impacto de tu diagnóstico y tus soluciones."
      titleIcon={<Wrench className="h-5 w-5" />}
      coachMessage={coachMessage}
      primaryAction={{
        label: 'Ver puntuación y recompensa',
        onClick: handleComplete,
      }}
    >
      <div className="space-y-2 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4">
        <div className="flex items-center justify-between text-sm tabular-nums">
          <span className="font-medium text-[var(--culina-text-secondary)]">Recuperación lograda</span>
          <span className="font-bold text-[var(--culina-accent-primary)]">{visualHealthPct}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              visualHealthPct >= 70 ? 'bg-[var(--culina-accent-primary)]' : 'bg-[var(--culina-accent-gold-bg)]'
            }`}
            style={{ width: `${visualHealthPct}%` }}
          />
        </div>
      </div>

      {chosenCause && (
        <div
          className={`rounded-2xl border p-4 ${
            chosenCause.isCorrect
              ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
              : 'border-[var(--culina-accent-danger)] bg-[var(--culina-bg-danger-soft)]'
          }`}
        >
          <p className="flex items-center gap-2 text-sm font-bold text-[var(--culina-text-primary)]">
            {chosenCause.isCorrect ? (
              <CheckCircle2 className="h-4 w-4 text-[var(--culina-accent-primary)]" />
            ) : (
              <XCircle className="h-4 w-4 text-[var(--culina-accent-danger)]" />
            )}
            <span>Tu diagnóstico: {chosenCause.label}</span>
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
            {chosenCause.feedback}
          </p>
        </div>
      )}

      <div className="space-y-2.5">
        {chosenActions.map((act) => (
          <div
            key={act.id}
            className={`rounded-2xl border p-4 ${
              act.isValid
                ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)]'
                : 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]/70'
            }`}
          >
            <p className="flex items-center gap-2 text-sm font-bold text-[var(--culina-text-primary)]">
              {act.isValid ? (
                <CheckCircle2 className="h-4 w-4 text-[var(--culina-accent-primary)]" />
              ) : (
                <XCircle className="h-4 w-4 text-[var(--culina-accent-danger)]" />
              )}
              <span>{act.label}</span>
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--culina-text-secondary)]">{act.feedback}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-4 text-sm leading-relaxed text-[var(--culina-text-primary)]">
        <p className="font-bold text-[var(--culina-accent-gold-text)]">Por qué funciona</p>
        <p className="mt-1 text-[var(--culina-text-secondary)]">{scenario.culinaryScience}</p>
      </div>
    </GameStageShell>
  );
};
