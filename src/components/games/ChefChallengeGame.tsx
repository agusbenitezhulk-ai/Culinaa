import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, ChefHat, Flame, ShieldCheck, Sparkles, Utensils } from 'lucide-react';
import { ChefChallengeScenario, GameScoreBreakdown, SurpriseEvent } from '../../types/games';
import { CulinaCoachMessage, pickCulinaMessage } from '../../utils/culinaFeedback';
import { playGameCue } from '../../utils/gameAudio';
import { computeScoreBreakdown } from '../../utils/gameStorage';
import { SurpriseEventCard } from './GameFeedbackWidgets';
import { GameStageShell, StageDefinition } from './GameStageShell';

interface ChefChallengeGameProps {
  scenario: ChefChallengeScenario;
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

export const ChefChallengeGame: React.FC<ChefChallengeGameProps> = ({
  scenario,
  surpriseEvent,
  variationSeed,
  potentialXp,
  soundEnabled,
  onFinish,
}) => {
  const stages = useMemo<StageDefinition[]>(() => {
    const base: StageDefinition[] = [
      { id: 'intro', label: 'Presentación' },
      { id: 'ingredients', label: 'Despensa' },
      { id: 'setup', label: 'Utensilio y fuego' },
      { id: 'sequence', label: 'Orden en sartén' },
    ];
    if (surpriseEvent) {
      base.push({ id: 'surprise', label: 'Imprevisto' });
    }
    return base;
  }, [surpriseEvent]);

  const [stageIdx, setStageIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [lastPopId, setLastPopId] = useState<string | null>(null);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [cookwareId, setCookwareId] = useState<string>(
    scenario.cookwareOptions[0]?.id || ''
  );
  const [heatLevel, setHeatLevel] = useState<'bajo' | 'medio' | 'alto'>('medio');
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [surpriseChoiceId, setSurpriseChoiceId] = useState<string | null>(null);
  const [surpriseOptimal, setSurpriseOptimal] = useState<boolean | null>(null);
  const [coachMessage, setCoachMessage] = useState<CulinaCoachMessage | null>(null);

  const presentedIngredients = useMemo(() => {
    const list = [...scenario.availableIngredients];
    if (variationSeed > 0 && list.length > 2) {
      const shift = variationSeed % list.length;
      return [...list.slice(shift), ...list.slice(0, shift)];
    }
    return list;
  }, [scenario.availableIngredients, variationSeed]);

  const selectedIngredients = useMemo(
    () =>
      selectedIds
        .map((id) => scenario.availableIngredients.find((i) => i.id === id))
        .filter((v): v is NonNullable<typeof v> => Boolean(v)),
    [scenario.availableIngredients, selectedIds]
  );

  const goToStage = (nextIdx: number, dir: 'next' | 'prev') => {
    playGameCue('action', soundEnabled);
    setSlideDir(dir);
    setStageIdx(nextIdx);
  };

  const syncOrderedIngredients = () => {
    setOrderedIds((prev) => {
      const stillPresent = prev.filter((id) => selectedIds.includes(id));
      const missing = selectedIds.filter((id) => !stillPresent.includes(id));
      const combined = [...stillPresent, ...missing];
      return prev.length === 0 ? [...combined].reverse() : combined;
    });
  };

  const toggleIngredient = (id: string) => {
    const ing = scenario.availableIngredients.find((i) => i.id === id);
    if (selectedIds.includes(id)) {
      playGameCue('select', soundEnabled);
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      return;
    }
    if (selectedIds.length >= scenario.maxIngredients) {
      playGameCue('error', soundEnabled);
      setShakeId(id);
      setCoachMessage({
        text: `Máximo ${scenario.maxIngredients} ingredientes para este plato.`,
        tone: 'coaching',
      });
      return;
    }

    if (ing?.role === 'incompatible') {
      playGameCue('warn', soundEnabled);
      setShakeId(id);
      setCoachMessage(pickCulinaMessage('coaching', selectedIds.length + 1));
    } else {
      playGameCue('select', soundEnabled);
      setLastPopId(id);
      setCoachMessage(pickCulinaMessage('positive', selectedIds.length));
    }

    setSelectedIds((prev) => [...prev, id]);
  };

  const moveOrder = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= orderedIds.length) return;
    playGameCue('select', soundEnabled);
    setLastPopId(orderedIds[idx]);
    setOrderedIds((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleCookFinish = () => {
    const requiredHits = scenario.requiredIngredientIds.filter((id) =>
      selectedIds.includes(id)
    ).length;
    const idealHits = scenario.idealIngredientIds.filter((id) =>
      selectedIds.includes(id)
    ).length;
    const badPicks = scenario.incompatibleIngredientIds.filter((id) =>
      selectedIds.includes(id)
    );

    const surpriseBonus =
      surpriseEvent && surpriseOptimal === true
        ? 8
        : surpriseEvent && surpriseOptimal === false
        ? -6
        : 0;

    const precisionScore = Math.max(
      20,
      Math.min(
        100,
        Math.round(
          (requiredHits / scenario.requiredIngredientIds.length) * 65 +
            (idealHits / scenario.idealIngredientIds.length) * 35 -
            badPicks.length * 22 +
            surpriseBonus
        )
      )
    );

    const cookwareMatch = cookwareId === scenario.idealCookwareId;
    const heatMatch = heatLevel === scenario.idealHeat;
    const techniqueScore = Math.min(
      100,
      (cookwareMatch ? 55 : 25) +
        (heatMatch
          ? 45
          : Math.abs(
              ['bajo', 'medio', 'alto'].indexOf(heatLevel) -
                ['bajo', 'medio', 'alto'].indexOf(scenario.idealHeat)
            ) === 1
          ? 25
          : 10) +
        (surpriseOptimal ? 5 : 0)
    );

    const wastePenalty = badPicks.length * 25;
    const efficiencyScore = Math.max(
      25,
      Math.round(
        100 -
          wastePenalty -
          Math.max(0, selectedIds.length - scenario.idealIngredientIds.length) * 10
      )
    );

    const idealSequenceSelected = scenario.idealOrderIds.filter((id) =>
      orderedIds.includes(id)
    );
    let concordantPairs = 0;
    let totalPairs = 0;
    for (let i = 0; i < idealSequenceSelected.length; i++) {
      for (let j = i + 1; j < idealSequenceSelected.length; j++) {
        totalPairs += 1;
        const posA = orderedIds.indexOf(idealSequenceSelected[i]);
        const posB = orderedIds.indexOf(idealSequenceSelected[j]);
        if (posA !== -1 && posB !== -1 && posA < posB) {
          concordantPairs += 1;
        }
      }
    }
    const orderRatio = totalPairs > 0 ? concordantPairs / totalPairs : 0.7;
    const knowledgeScore = Math.round(orderRatio * 75 + (heatMatch ? 25 : 10));

    const breakdown = computeScoreBreakdown(
      precisionScore,
      techniqueScore,
      efficiencyScore,
      knowledgeScore
    );

    const takeaways: string[] = [];
    if (badPicks.length > 0) {
      const names = badPicks
        .map((id) => scenario.availableIngredients.find((i) => i.id === id)?.name)
        .filter(Boolean)
        .join(', ');
      takeaways.push(
        `Evitar ingredientes incompatibles (${names}) mantiene limpia la textura y el sabor.`
      );
    } else {
      takeaways.push(
        'Elegiste una combinación coherente sin agregar elementos que arruinen el plato.'
      );
    }
    takeaways.push(scenario.heatReason);
    takeaways.push(scenario.orderExplanation);
    takeaways.push(scenario.safetyNote);

    const headline =
      breakdown.total >= 85
        ? '¡Plato resuelto con criterio de cocina!'
        : breakdown.total >= 65
        ? 'Buena preparación con margen de ajuste'
        : 'Experiencia útil: revisá orden y temperatura';

    playGameCue(breakdown.total >= 65 ? 'complete' : 'warn', soundEnabled);
    onFinish(breakdown, headline, takeaways);
  };

  const flameCount = heatLevel === 'bajo' ? 1 : heatLevel === 'medio' ? 2 : 3;
  const currentStageId = stages[stageIdx]?.id;

  const renderPanPreview = () => (
    <div className="flex flex-col items-center rounded-3xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] px-4 py-4">
      <svg viewBox="0 0 180 112" className="h-24 w-44" aria-hidden="true">
        <rect x="34" y="84" width="90" height="6" rx="3" fill="var(--culina-text-muted)" />
        {Array.from({ length: flameCount }).map((_, i) => {
          const cx = 62 + i * 17 - (flameCount - 1) * 8.5;
          return (
            <path
              key={i}
              d={`M${cx - 5} 84 Q${cx} 68 ${cx + 5} 84 Z`}
              fill={heatLevel === 'alto' ? 'var(--culina-accent-danger)' : '#D9822B'}
            />
          );
        })}
        {cookwareId.includes('pot') ? (
          <>
            <rect
              x="38"
              y="38"
              width="82"
              height="42"
              rx="6"
              fill="var(--culina-bg-elevated)"
              stroke="var(--culina-text-primary)"
              strokeWidth="2"
            />
            <line x1="28" y1="48" x2="38" y2="48" stroke="var(--culina-text-primary)" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="120" y1="48" x2="130" y2="48" stroke="var(--culina-text-primary)" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path
              d="M34 52 H124 L116 78 H42 Z"
              fill="var(--culina-bg-elevated)"
              stroke="var(--culina-text-primary)"
              strokeWidth="2"
            />
            <line x1="122" y1="58" x2="162" y2="50" stroke="var(--culina-text-primary)" strokeWidth="3.5" strokeLinecap="round" />
          </>
        )}
        {selectedIngredients.slice(0, 5).map((ing, idx) => (
          <circle
            key={ing.id}
            cx={52 + idx * 14}
            cy={64 - (idx % 2) * 6}
            r="6"
            className="transition-all duration-200"
            fill={
              ing.role === 'incompatible'
                ? 'var(--culina-accent-danger)'
                : ing.role === 'protein'
                ? 'var(--culina-accent-gold)'
                : 'var(--culina-accent-primary)'
            }
          />
        ))}
      </svg>
      <p className="mt-1 text-sm font-semibold text-[var(--culina-text-primary)] tabular-nums">
        {selectedIds.length}/{scenario.maxIngredients} ingredientes · Fuego {heatLevel}
      </p>
    </div>
  );

  if (currentStageId === 'intro') {
    return (
      <GameStageShell
        gameId="chef_challenge"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Presentación del desafío"
        title={scenario.objective}
        subtitle={scenario.situation}
        titleIcon={<ChefHat className="h-5 w-5" />}
        primaryAction={{
          label: 'Ir a la despensa',
          onClick: () => goToStage(1, 'next'),
        }}
      >
        {renderPanPreview()}

        <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
          <p className="font-semibold text-[var(--culina-text-primary)]">Cómo vas a cocinar este plato</p>
          <p className="mt-1">
            Elegí entre {scenario.minIngredients} y {scenario.maxIngredients} ingredientes, definí el utensilio y la intensidad del fuego, y ordená qué entra primero a la sartén.
          </p>
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'ingredients') {
    return (
      <GameStageShell
        gameId="chef_challenge"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Consigna 1 · Selección de despensa"
        title={`Elegí entre ${scenario.minIngredients} y ${scenario.maxIngredients} ingredientes`}
        subtitle="Tocá los ingredientes que realmente construyen el sabor y la textura del plato."
        titleIcon={<ChefHat className="h-5 w-5" />}
        coachMessage={coachMessage}
        statusRight={
          <span className="text-xs font-bold text-[var(--culina-text-primary)] tabular-nums">
            {selectedIds.length}/{scenario.maxIngredients}
          </span>
        }
        onBack={() => goToStage(0, 'prev')}
        primaryAction={{
          label: 'Elegir utensilio y fuego',
          disabled: selectedIds.length < scenario.minIngredients,
          onClick: () => goToStage(2, 'next'),
        }}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {presentedIngredients.map((ing) => {
            const isSelected = selectedIds.includes(ing.id);
            const popClass = lastPopId === ing.id ? 'animate-culina-pop' : '';
            const shakeClass = shakeId === ing.id ? 'animate-culina-shake' : '';

            return (
              <button
                key={ing.id}
                type="button"
                onClick={() => toggleIngredient(ing.id)}
                className={`flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${popClass} ${shakeClass} ${
                  isSelected
                    ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] shadow-xs'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] hover:bg-[var(--culina-bg-canvas)]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--culina-text-primary)]">{ing.name}</p>
                  <p className="mt-0.5 text-sm text-[var(--culina-text-secondary)]">{ing.note}</p>
                </div>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-transform ${
                    isSelected
                      ? 'scale-105 border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                      : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                  }`}
                >
                  {isSelected && <Check className="h-4 w-4" />}
                </span>
              </button>
            );
          })}
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'setup') {
    return (
      <GameStageShell
        gameId="chef_challenge"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Consigna 2 · Equipamiento y calor"
        title="Definí el utensilio y la intensidad del fuego"
        subtitle="El material de cocción y la llama definen si lográs dorado parejo o se arrebata."
        titleIcon={<Flame className="h-5 w-5" />}
        coachMessage={coachMessage}
        onBack={() => goToStage(1, 'prev')}
        primaryAction={{
          label: 'Ordenar entrada a la sartén',
          onClick: () => {
            syncOrderedIngredients();
            goToStage(3, 'next');
          },
        }}
      >
        {renderPanPreview()}

        <div className="space-y-3 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-[var(--culina-text-primary)]">
            <Utensils className="h-4 w-4 text-[var(--culina-accent-danger-text)]" />
            <span>Utensilio de cocción</span>
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {scenario.cookwareOptions.map((opt) => {
              const active = cookwareId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playGameCue('select', soundEnabled);
                    setCookwareId(opt.id);
                    setCoachMessage(
                      opt.id === scenario.idealCookwareId
                        ? { text: '¡Buena elección de utensilio!', tone: 'positive' }
                        : { text: 'Pensá cómo transmite el calor ese recipiente.', tone: 'coaching' }
                    );
                  }}
                  className={`rounded-2xl border p-4 text-left transition-colors ${
                    active
                      ? 'animate-culina-pop border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                      : 'border-[var(--culina-border)] bg-[var(--culina-bg-canvas)]/60 hover:bg-[var(--culina-bg-canvas)]'
                  }`}
                >
                  <p className="text-[15px] font-semibold text-[var(--culina-text-primary)]">{opt.name}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-[var(--culina-text-primary)]">
            <Flame className="h-4 w-4 text-[var(--culina-accent-danger)]" />
            <span>Control del fuego</span>
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { id: 'bajo', label: 'Bajo', desc: 'Suave' },
                { id: 'medio', label: 'Medio', desc: 'Parejo' },
                { id: 'alto', label: 'Alto', desc: 'Sellado' },
              ] as const
            ).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  playGameCue('select', soundEnabled);
                  setHeatLevel(h.id);
                  if (h.id === scenario.idealHeat) {
                    setCoachMessage({
                      text: '¡Perfecto! Dominaste el fuego.',
                      tone: 'positive',
                    });
                  }
                }}
                className={`min-h-[66px] rounded-2xl border p-3 text-center transition-colors ${
                  heatLevel === h.id
                    ? 'animate-culina-pop border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-canvas)]/70 text-[var(--culina-text-primary)] hover:bg-[var(--culina-bg-surface)]'
                }`}
              >
                <p className="text-[15px] font-bold">{h.label}</p>
                <p
                  className={`mt-0.5 text-xs ${
                    heatLevel === h.id ? 'text-[var(--culina-accent-on-primary)]/90' : 'text-[var(--culina-text-secondary)]'
                  }`}
                >
                  {h.desc}
                </p>
              </button>
            ))}
          </div>
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'sequence') {
    const hasSurpriseNext = Boolean(surpriseEvent);
    return (
      <GameStageShell
        gameId="chef_challenge"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Consigna 3 · Secuencia de cocción"
        title="Ordená la entrada a la sartén"
        subtitle="Usá las flechas para decidir qué empieza primero (1) y qué se suma al cierre."
        titleIcon={<Utensils className="h-5 w-5" />}
        coachMessage={coachMessage}
        onBack={() => goToStage(2, 'prev')}
        primaryAction={{
          label: hasSurpriseNext ? 'Continuar servicio' : 'Cocinar y evaluar plato',
          onClick: () => {
            if (hasSurpriseNext) {
              setCoachMessage(pickCulinaMessage('surprise', variationSeed));
              goToStage(4, 'next');
            } else {
              handleCookFinish();
            }
          },
        }}
      >
        <ol className="space-y-2.5">
          {orderedIds.map((id, idx) => {
            const ing = scenario.availableIngredients.find((i) => i.id === id);
            if (!ing) return null;
            return (
              <li
                key={id}
                className={`flex items-center justify-between gap-3 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3.5 ${
                  lastPopId === id ? 'animate-culina-pop' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--culina-bg-danger-soft)] text-sm font-bold text-[var(--culina-accent-danger-text)] tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="truncate text-[15px] font-semibold text-[var(--culina-text-primary)]">
                    {ing.name}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveOrder(idx, -1)}
                    aria-label={`Subir ${ing.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] text-[var(--culina-text-primary)] hover:bg-[var(--culina-bg-surface)] disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedIds.length - 1}
                    onClick={() => moveOrder(idx, 1)}
                    aria-label={`Bajar ${ing.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] text-[var(--culina-text-primary)] hover:bg-[var(--culina-bg-surface)] disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="flex items-start gap-3 rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] p-4 text-sm leading-relaxed text-[var(--culina-accent-primary-dark)]">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--culina-accent-primary)]" />
          <span>{scenario.safetyNote}</span>
        </div>
      </GameStageShell>
    );
  }

  // Stage 5 (optional): Surprise Event
  return (
    <GameStageShell
      gameId="chef_challenge"
      stages={stages}
      currentStage={stageIdx}
      slideDirection={slideDir}
      potentialXp={potentialXp}
      kicker="Etapa sorpresa · En pleno servicio"
      title="Resolvé este imprevisto antes de emplatar"
      subtitle="Tomá una decisión rápida para salvar el punto y el sabor del plato."
      titleIcon={<Sparkles className="h-5 w-5" />}
      coachMessage={coachMessage}
      onBack={() => goToStage(3, 'prev')}
      primaryAction={{
        label: 'Cocinar y evaluar plato',
        disabled: Boolean(surpriseEvent && surpriseChoiceId === null),
        onClick: handleCookFinish,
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
              isOptimal
                ? { text: '¡Buena decisión, chef!', tone: 'positive' }
                : { text: 'Un buen chef también aprende de sus errores.', tone: 'coaching' }
            );
          }}
        />
      )}
    </GameStageShell>
  );
};
