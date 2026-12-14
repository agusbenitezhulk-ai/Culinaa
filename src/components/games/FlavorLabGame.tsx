import React, { useMemo, useState } from 'react';
import { CheckCircle2, FlaskConical, Minus, Plus, Sparkles } from 'lucide-react';
import {
  FlavorLabScenario,
  GameScoreBreakdown,
  SurpriseEvent,
  TasteAxis,
  TasteProfile,
} from '../../types/games';
import { CulinaCoachMessage, pickCulinaMessage } from '../../utils/culinaFeedback';
import { playGameCue } from '../../utils/gameAudio';
import { computeScoreBreakdown } from '../../utils/gameStorage';
import { SurpriseEventCard } from './GameFeedbackWidgets';
import { GameStageShell, StageDefinition } from './GameStageShell';

interface FlavorLabGameProps {
  scenario: FlavorLabScenario;
  surpriseEvent?: SurpriseEvent;
  variationSeed: number;
  potentialXp: number;
  soundEnabled: boolean;
  onFinish: (
    breakdown: GameScoreBreakdown,
    headline: string,
    takeaways: string[],
    meta?: { discoveredFlavorIds?: string[] }
  ) => void;
}

const AXIS_LABELS: Record<TasteAxis, string> = {
  salado: 'Salado',
  acido: 'Ácido',
  dulce: 'Dulce',
  amargo: 'Amargo',
  umami: 'Umami',
};

const AXES: TasteAxis[] = ['salado', 'acido', 'dulce', 'amargo', 'umami'];

export const FlavorLabGame: React.FC<FlavorLabGameProps> = ({
  scenario,
  surpriseEvent,
  variationSeed,
  potentialXp,
  soundEnabled,
  onFinish,
}) => {
  const stages = useMemo<StageDefinition[]>(() => {
    const list: StageDefinition[] = [
      { id: 'intro', label: 'Objetivo' },
      { id: 'mix', label: 'Calibrar mezcla' },
    ];
    if (surpriseEvent) {
      list.push({ id: 'surprise', label: 'Ajuste final' });
    }
    list.push({ id: 'test', label: 'Prueba' });
    return list;
  }, [surpriseEvent]);

  const [stageIdx, setStageIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [tested, setTested] = useState(false);
  const [popId, setPopId] = useState<string | null>(null);
  const [surpriseChoiceId, setSurpriseChoiceId] = useState<string | null>(null);
  const [surpriseOptimal, setSurpriseOptimal] = useState<boolean | null>(null);
  const [coachMessage, setCoachMessage] = useState<CulinaCoachMessage | null>(null);

  const presentedIngredients = useMemo(() => {
    const list = [...scenario.ingredients];
    if (variationSeed > 0 && list.length > 2) {
      const shift = variationSeed % list.length;
      return [...list.slice(shift), ...list.slice(0, shift)];
    }
    return list;
  }, [scenario.ingredients, variationSeed]);

  const totalAdditions = useMemo(
    () => Object.values(counts).reduce((sum, n) => sum + n, 0),
    [counts]
  );

  const currentProfile = useMemo<TasteProfile>(() => {
    const profile: TasteProfile = { ...scenario.startingProfile };
    for (const ing of scenario.ingredients) {
      const qty = counts[ing.id] || 0;
      if (qty <= 0) continue;
      for (const axis of AXES) {
        const delta = ing.delta[axis] || 0;
        profile[axis] = Math.max(0, Math.min(100, profile[axis] + delta * qty));
      }
    }
    return profile;
  }, [counts, scenario]);

  const inRangeCount = useMemo(() => {
    return AXES.filter((axis) => {
      const [min, max] = scenario.targetRanges[axis];
      const val = currentProfile[axis];
      return val >= min && val <= max;
    }).length;
  }, [currentProfile, scenario.targetRanges]);

  const goToStage = (nextIdx: number, dir: 'next' | 'prev') => {
    playGameCue('action', soundEnabled);
    setSlideDir(dir);
    setStageIdx(nextIdx);
  };

  const adjustIngredient = (id: string, delta: -1 | 1) => {
    if (tested) return;
    setCounts((prev) => {
      const current = prev[id] || 0;
      if (delta === 1) {
        if (totalAdditions >= scenario.maxAdditions || current >= 2) {
          playGameCue('warn', soundEnabled);
          return prev;
        }
        playGameCue('select', soundEnabled);
        setPopId(id);
        return { ...prev, [id]: current + 1 };
      }
      if (current <= 0) return prev;
      playGameCue('select', soundEnabled);
      return { ...prev, [id]: current - 1 };
    });
  };

  const handleEnterTestStage = () => {
    setTested(true);
    const balanced = inRangeCount >= 4;
    playGameCue(balanced ? 'success' : 'warn', soundEnabled);
    setCoachMessage(
      pickCulinaMessage(balanced ? 'positive' : 'coaching', inRangeCount)
    );
    setSlideDir('next');
    setStageIdx(stages.length - 1);
  };

  const handleFinish = () => {
    const axisScores = AXES.map((axis) => {
      const [min, max] = scenario.targetRanges[axis];
      const val = currentProfile[axis];
      if (val >= min && val <= max) return 100;
      const dist = val < min ? min - val : val - max;
      return Math.max(20, 100 - dist * 2);
    });
    const avgAxis = axisScores.reduce((a, b) => a + b, 0) / axisScores.length;

    const usedIds = Object.entries(counts)
      .filter(([, qty]) => qty > 0)
      .map(([id]) => id);
    const surpriseBoost =
      surpriseEvent && surpriseOptimal === true
        ? 6
        : surpriseEvent && surpriseOptimal === false
        ? -5
        : 0;

    const precision = Math.min(100, Math.round(avgAxis + surpriseBoost));
    const technique = Math.min(
      100,
      Math.round(inRangeCount * 16 + (usedIds.length >= 2 ? 20 : 5))
    );
    const efficiency =
      totalAdditions >= scenario.minAdditions && totalAdditions <= scenario.maxAdditions
        ? 95
        : 70;
    const knowledge = Math.round(avgAxis * 0.7 + (inRangeCount >= 4 ? 30 : 12));

    const breakdown = computeScoreBreakdown(
      precision,
      technique,
      efficiency,
      knowledge
    );

    const addedNotes = scenario.ingredients
      .filter((i) => (counts[i.id] || 0) > 0)
      .map((i) => `${i.name}: ${i.scienceNote}`);

    const takeaways = [...addedNotes, scenario.multipleValidNote];

    const headline =
      breakdown.total >= 85
        ? '¡Perfil de sabores en armonía!'
        : breakdown.total >= 65
        ? 'Buen equilibrio con margen de ajuste'
        : 'Seguí probando contrastes';

    playGameCue('complete', soundEnabled);
    onFinish(breakdown, headline, takeaways, {
      discoveredFlavorIds: usedIds,
    });
  };

  const renderFlavorMeters = (compact = false) => (
    <div className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-purple-text)]">
          Equilibrio de 5 ejes
        </span>
        <span className="text-sm font-bold text-[var(--culina-text-primary)] tabular-nums">
          {inRangeCount}/5 en zona ideal
        </span>
      </div>

      <div className={`mt-3 ${compact ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2' : 'space-y-3'}`}>
        {AXES.map((axis) => {
          const val = currentProfile[axis];
          const [min, max] = scenario.targetRanges[axis];
          const inRange = val >= min && val <= max;

          return (
            <div key={axis} className="space-y-1">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="font-semibold text-[var(--culina-text-primary)]">{AXIS_LABELS[axis]}</span>
                <span className={`font-bold ${inRange ? 'text-[var(--culina-accent-primary)]' : 'text-[var(--culina-accent-gold-text)]'}`}>
                  {val}% ({min}–{max}%)
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
                <div
                  className="absolute top-0 bottom-0 bg-[var(--culina-bg-purple-soft)]"
                  style={{ left: `${min}%`, width: `${max - min}%` }}
                />
                <div
                  className={`relative h-full rounded-full transition-all duration-300 ${
                    inRange ? 'bg-[var(--culina-accent-primary)]' : 'bg-[var(--culina-accent-danger)]'
                  }`}
                  style={{ width: `${val}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const currentStageId = stages[stageIdx]?.id;

  if (currentStageId === 'intro') {
    return (
      <GameStageShell
        gameId="flavor_lab"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Laboratorio de sabores"
        title={scenario.goalDescription}
        subtitle={scenario.dishContext}
        titleIcon={<FlaskConical className="h-5 w-5" />}
        primaryAction={{
          label: 'Empezar a calibrar',
          onClick: () => goToStage(1, 'next'),
        }}
      >
        {renderFlavorMeters(false)}
      </GameStageShell>
    );
  }

  if (currentStageId === 'mix') {
    const hasSurpriseNext = Boolean(surpriseEvent);
    return (
      <GameStageShell
        gameId="flavor_lab"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Consigna · Combiná ingredientes"
        title="Ajustá los 5 sabores hasta la zona ideal"
        subtitle={`Sumá entre ${scenario.minAdditions} y ${scenario.maxAdditions} toques en el bol.`}
        titleIcon={<FlaskConical className="h-5 w-5" />}
        statusRight={
          <span className="text-xs font-bold text-[var(--culina-text-primary)] tabular-nums">
            {totalAdditions}/{scenario.maxAdditions} toques
          </span>
        }
        onBack={() => goToStage(0, 'prev')}
        primaryAction={{
          label: hasSurpriseNext
            ? 'Continuar al cierre'
            : `Probar mezcla (${totalAdditions}/${scenario.minAdditions} mín.)`,
          disabled: totalAdditions < scenario.minAdditions,
          onClick: () => {
            if (hasSurpriseNext) {
              setCoachMessage(pickCulinaMessage('surprise', variationSeed));
              goToStage(2, 'next');
            } else {
              handleEnterTestStage();
            }
          },
        }}
      >
        {renderFlavorMeters(true)}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {presentedIngredients.map((ing) => {
            const qty = counts[ing.id] || 0;
            return (
              <div
                key={ing.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition-colors ${
                  popId === ing.id ? 'animate-culina-pop' : ''
                } ${
                  qty > 0
                    ? 'border-[var(--culina-accent-purple-text)] bg-[var(--culina-bg-purple-soft)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--culina-text-primary)]">{ing.name}</p>
                  <p className="text-xs font-semibold text-[var(--culina-accent-purple-text)]">{ing.roleLabel}</p>
                  <p className="mt-1 text-sm leading-snug text-[var(--culina-text-secondary)]">{ing.scienceNote}</p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={qty === 0}
                    onClick={() => adjustIngredient(ing.id, -1)}
                    aria-label={`Quitar ${ing.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] disabled:opacity-30"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-5 text-center text-sm font-bold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    disabled={totalAdditions >= scenario.maxAdditions || qty >= 2}
                    onClick={() => adjustIngredient(ing.id, 1)}
                    aria-label={`Agregar ${ing.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--culina-accent-purple-text)] text-[var(--culina-bg-canvas)] disabled:opacity-30"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'surprise') {
    return (
      <GameStageShell
        gameId="flavor_lab"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Etapa sorpresa · Ajuste final"
        title="Decisión en el pase"
        subtitle="Antes de degustar el resultado, resolvé este giro."
        titleIcon={<Sparkles className="h-5 w-5" />}
        coachMessage={coachMessage}
        onBack={() => goToStage(1, 'prev')}
        primaryAction={{
          label: 'Probar mezcla',
          disabled: Boolean(surpriseEvent && surpriseChoiceId === null),
          onClick: handleEnterTestStage,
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
                pickCulinaMessage(isOptimal ? 'positive' : 'coaching', 1)
              );
            }}
          />
        )}
      </GameStageShell>
    );
  }

  // Final Stage: Test Result & Science
  return (
    <GameStageShell
      gameId="flavor_lab"
      stages={stages}
      currentStage={stageIdx}
      slideDirection={slideDir}
      potentialXp={potentialXp}
      kicker="Resultado de laboratorio"
      title={`${inRangeCount} de 5 ejes en armonía`}
      subtitle="Observá cómo cada ingrediente transformó el balance gustativo."
      titleIcon={<CheckCircle2 className="h-5 w-5" />}
      coachMessage={coachMessage}
      primaryAction={{
        label: 'Ver evaluación del laboratorio',
        onClick: handleFinish,
      }}
    >
      {renderFlavorMeters(false)}

      <div className="rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-4 text-sm leading-relaxed text-[var(--culina-text-primary)]">
        <p className="font-bold text-[var(--culina-accent-gold-text)]">Criterio gastronómico flexible</p>
        <p className="mt-1 text-[var(--culina-text-secondary)]">{scenario.multipleValidNote}</p>
      </div>
    </GameStageShell>
  );
};
