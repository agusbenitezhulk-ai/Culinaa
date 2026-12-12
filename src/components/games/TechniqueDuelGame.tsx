import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flame, ShieldCheck, Sparkles, ThermometerSun, XCircle } from 'lucide-react';
import {
  CookingTechniqueId,
  GameScoreBreakdown,
  SurpriseEvent,
  TechniqueDuelScenario,
} from '../../types/games';
import { CulinaCoachMessage, pickCulinaMessage } from '../../utils/culinaFeedback';
import { playGameCue } from '../../utils/gameAudio';
import { computeScoreBreakdown } from '../../utils/gameStorage';
import { DishMedia } from '../DishMedia';
import { SurpriseEventCard } from './GameFeedbackWidgets';
import { GameStageShell, StageDefinition } from './GameStageShell';

interface TechniqueDuelGameProps {
  scenario: TechniqueDuelScenario;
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

const HEAT_OPTIONS: { id: 'suave' | 'medio' | 'fuerte'; label: string }[] = [
  { id: 'suave', label: 'Suave' },
  { id: 'medio', label: 'Medio' },
  { id: 'fuerte', label: 'Fuerte' },
];

const MEDIUM_OPTIONS: {
  id: 'seco' | 'aceite' | 'liquido' | 'vapor';
  label: string;
}[] = [
  { id: 'seco', label: 'Calor seco / mínimo aceite' },
  { id: 'aceite', label: 'Inmersión en aceite' },
  { id: 'liquido', label: 'Líquido o caldo' },
  { id: 'vapor', label: 'Vapor indirecto' },
];

export const TechniqueDuelGame: React.FC<TechniqueDuelGameProps> = ({
  scenario,
  surpriseEvent,
  variationSeed,
  potentialXp,
  soundEnabled,
  onFinish,
}) => {
  const stages = useMemo<StageDefinition[]>(() => {
    const list: StageDefinition[] = [
      { id: 'intro', label: 'Alimento' },
      { id: 'method', label: 'Técnica' },
      { id: 'heat_medium', label: 'Fuego y medio' },
    ];
    if (surpriseEvent) {
      list.push({ id: 'surprise', label: 'Imprevisto' });
    }
    list.push({ id: 'outcome', label: 'Resultado' });
    return list;
  }, [surpriseEvent]);

  const [stageIdx, setStageIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next');
  const [selectedTech, setSelectedTech] = useState<CookingTechniqueId | null>(null);
  const [heat, setHeat] = useState<'suave' | 'medio' | 'fuerte'>('medio');
  const [medium, setMedium] = useState<'seco' | 'aceite' | 'liquido' | 'vapor'>('seco');
  const [surpriseChoiceId, setSurpriseChoiceId] = useState<string | null>(null);
  const [surpriseOptimal, setSurpriseOptimal] = useState<boolean | null>(null);
  const [coachMessage, setCoachMessage] = useState<CulinaCoachMessage | null>({
    text: 'El secreto está en la técnica.',
    tone: 'positive',
  });

  const presentedOutcomes = useMemo(() => {
    const list = [...scenario.outcomes];
    if (variationSeed > 0 && list.length > 1) {
      const shift = variationSeed % list.length;
      return [...list.slice(shift), ...list.slice(0, shift)];
    }
    return list;
  }, [scenario.outcomes, variationSeed]);

  const chosenOutcome = scenario.outcomes.find(
    (o) => o.techniqueId === selectedTech
  );

  const goToStage = (nextIdx: number, dir: 'next' | 'prev') => {
    playGameCue('action', soundEnabled);
    setSlideDir(dir);
    setStageIdx(nextIdx);
  };

  const handleApplyAndReveal = () => {
    if (!selectedTech) return;
    const isGood = Boolean(chosenOutcome?.isIdeal);
    playGameCue(isGood ? 'success' : 'error', soundEnabled);
    setCoachMessage(
      pickCulinaMessage(isGood ? 'positive' : 'coaching', variationSeed + 1)
    );
    setSlideDir('next');
    setStageIdx(stages.length - 1);
  };

  const handleComplete = () => {
    if (!chosenOutcome) return;
    const heatExact = heat === scenario.idealHeat;
    const mediumExact = medium === scenario.idealMedium;
    const surpriseBoost =
      surpriseEvent && surpriseOptimal === true
        ? 6
        : surpriseEvent && surpriseOptimal === false
        ? -5
        : 0;

    const precision = Math.min(100, Math.max(20, chosenOutcome.score + surpriseBoost));
    const technique = Math.min(
      100,
      Math.round(
        chosenOutcome.score * 0.55 +
          (heatExact ? 25 : 10) +
          (mediumExact ? 20 : 5) +
          (surpriseOptimal ? 5 : 0)
      )
    );
    const efficiency =
      chosenOutcome.isIdeal && heatExact && mediumExact
        ? 96
        : chosenOutcome.isIdeal
        ? 82
        : 55;
    const knowledge = Math.round(
      (chosenOutcome.isIdeal ? 60 : 30) +
        (heatExact ? 20 : 8) +
        (mediumExact ? 20 : 5)
    );

    const breakdown = computeScoreBreakdown(
      precision,
      technique,
      efficiency,
      knowledge
    );

    const takeaways = [chosenOutcome.consequence, scenario.heatAndMediumNote];
    if (scenario.safetyNote) takeaways.push(scenario.safetyNote);

    const headline =
      breakdown.total >= 85
        ? '¡Técnica ejecutada con precisión!'
        : breakdown.total >= 65
        ? 'Buen criterio, ajustá calor o medio'
        : 'Observá cómo responde el alimento al calor';

    playGameCue('complete', soundEnabled);
    onFinish(breakdown, headline, takeaways);
  };

  const renderVesselPreview = () => (
    <div className="flex items-center gap-4 rounded-3xl border border-[#BDD5E0] bg-[#EDF5F8] p-4">
      <svg viewBox="0 0 84 54" className="h-14 w-24 shrink-0" aria-hidden="true">
        {medium === 'vapor' && (
          <path
            d="M24 14 Q28 8 24 4 M42 14 Q46 8 42 4 M60 14 Q64 8 60 4"
            stroke="#2B576E"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
        )}
        <rect
          x="14"
          y="20"
          width="56"
          height="20"
          rx="5"
          fill={
            medium === 'liquido'
              ? '#DCE3D3'
              : medium === 'aceite'
              ? '#F7E5AE'
              : '#FAF7F1'
          }
          stroke="#1F1D1A"
          strokeWidth="1.8"
        />
        {heat === 'suave' && (
          <path d="M38 48 Q42 41 46 48 Z" fill="#D9822B" />
        )}
        {heat === 'medio' && (
          <>
            <path d="M30 48 Q34 40 38 48 Z" fill="#D9822B" />
            <path d="M46 48 Q50 40 54 48 Z" fill="#D9822B" />
          </>
        )}
        {heat === 'fuerte' && (
          <>
            <path d="M24 48 Q28 38 32 48 Z" fill="#C85A32" />
            <path d="M38 48 Q42 36 46 48 Z" fill="#C85A32" />
            <path d="M52 48 Q56 38 60 48 Z" fill="#C85A32" />
          </>
        )}
      </svg>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-[#1F1D1A]">
          {chosenOutcome ? chosenOutcome.label : 'Configuración actual'}
        </p>
        <p className="mt-0.5 text-sm text-[#355568]">
          Fuego {heat} · {MEDIUM_OPTIONS.find((m) => m.id === medium)?.label}
        </p>
      </div>
    </div>
  );

  const currentStageId = stages[stageIdx]?.id;

  if (currentStageId === 'intro') {
    return (
      <GameStageShell
        gameId="technique_duel"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Alimento y objetivo"
        title={scenario.ingredientFocus}
        subtitle={scenario.culinaryGoal}
        titleIcon={<Flame className="h-5 w-5" />}
        coachMessage={coachMessage}
        primaryAction={{
          label: 'Elegir método de cocción',
          onClick: () => goToStage(1, 'next'),
        }}
      >
        <div className="overflow-hidden rounded-3xl border border-[#E4DBC9] bg-white">
          <DishMedia
            image={scenario.image}
            illustrationKey={scenario.illustrationKey}
            category={scenario.category}
            alt={scenario.title}
            className="aspect-[16/9] w-full"
          />
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'method') {
    return (
      <GameStageShell
        gameId="technique_duel"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Consigna 1 · Duelo de métodos"
        title="Elegí la técnica principal"
        subtitle="Compará cómo reacciona este alimento según el método de cocción."
        titleIcon={<Flame className="h-5 w-5" />}
        coachMessage={coachMessage}
        onBack={() => goToStage(0, 'prev')}
        primaryAction={{
          label: 'Ajustar fuego y medio',
          disabled: !selectedTech,
          onClick: () => goToStage(2, 'next'),
        }}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {presentedOutcomes.map((opt) => {
            const active = selectedTech === opt.techniqueId;
            return (
              <button
                key={opt.techniqueId}
                type="button"
                onClick={() => {
                  playGameCue('select', soundEnabled);
                  setSelectedTech(opt.techniqueId);
                }}
                className={`flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                  active
                    ? 'animate-culina-pop border-[#2B576E] bg-[#EDF5F8]'
                    : 'border-[#E4DBC9] bg-white hover:bg-[#FAF7F1]'
                }`}
              >
                <p className="text-[15px] font-semibold text-[#1F1D1A]">{opt.label}</p>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                    active ? 'border-[#2B576E] bg-[#2B576E] text-white' : 'border-[#C9BFA9]'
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

  if (currentStageId === 'heat_medium') {
    const hasSurpriseNext = Boolean(surpriseEvent);
    return (
      <GameStageShell
        gameId="technique_duel"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Consigna 2 · Control térmico"
        title="Regulá la intensidad del fuego y el medio"
        subtitle="La transferencia de calor termina de definir la textura exterior e interior."
        titleIcon={<ThermometerSun className="h-5 w-5" />}
        onBack={() => goToStage(1, 'prev')}
        primaryAction={{
          label: hasSurpriseNext ? 'Continuar cocción' : 'Aplicar técnica',
          onClick: () => {
            if (hasSurpriseNext) {
              setCoachMessage(pickCulinaMessage('surprise', variationSeed));
              goToStage(3, 'next');
            } else {
              handleApplyAndReveal();
            }
          },
        }}
      >
        {renderVesselPreview()}

        <div className="space-y-2.5 rounded-3xl border border-[#E4DBC9] bg-white p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-[#1F1D1A]">
            <Flame className="h-4 w-4 text-[#C85A32]" />
            <span>Intensidad del fuego</span>
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {HEAT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  playGameCue('select', soundEnabled);
                  setHeat(opt.id);
                }}
                className={`min-h-[48px] rounded-2xl px-3 py-2 text-sm font-bold transition-colors ${
                  heat === opt.id
                    ? 'animate-culina-pop bg-[#2B576E] text-white'
                    : 'bg-[#F3EFE6] text-[#4F4940] hover:text-[#1F1D1A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 rounded-3xl border border-[#E4DBC9] bg-white p-4">
          <p className="text-sm font-bold text-[#1F1D1A]">Medio de transferencia térmica</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {MEDIUM_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  playGameCue('select', soundEnabled);
                  setMedium(opt.id);
                }}
                className={`min-h-[48px] rounded-2xl px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                  medium === opt.id
                    ? 'animate-culina-pop bg-[#2B576E] text-white'
                    : 'bg-[#F3EFE6] text-[#4F4940] hover:text-[#1F1D1A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'surprise') {
    return (
      <GameStageShell
        gameId="technique_duel"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Etapa sorpresa · Control en vivo"
        title="Ajuste técnico en el momento"
        subtitle="Resolvé este cambio antes de ver el resultado final de la cocción."
        titleIcon={<Sparkles className="h-5 w-5" />}
        coachMessage={coachMessage}
        onBack={() => goToStage(2, 'prev')}
        primaryAction={{
          label: 'Ver resultado de la técnica',
          disabled: Boolean(surpriseEvent && surpriseChoiceId === null),
          onClick: handleApplyAndReveal,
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
                pickCulinaMessage(isOptimal ? 'positive' : 'coaching', 3)
              );
            }}
          />
        )}
      </GameStageShell>
    );
  }

  // Final Stage: Outcome & Culinary Science
  const idealOutcome = scenario.outcomes.find((o) => o.isIdeal);
  return (
    <GameStageShell
      gameId="technique_duel"
      stages={stages}
      currentStage={stageIdx}
      slideDirection={slideDir}
      potentialXp={potentialXp}
      kicker="Resultado de la técnica"
      title={chosenOutcome?.label || 'Resultado'}
      subtitle={
        chosenOutcome?.isIdeal
          ? 'Elegiste el método ideal para el resultado buscado.'
          : 'Mirá cómo respondió el alimento y cuál era la técnica óptima.'
      }
      titleIcon={
        chosenOutcome?.isIdeal ? (
          <CheckCircle2 className="h-5 w-5" />
        ) : (
          <XCircle className="h-5 w-5" />
        )
      }
      coachMessage={coachMessage}
      primaryAction={{
        label: 'Ver evaluación técnica',
        onClick: handleComplete,
      }}
    >
      {chosenOutcome && (
        <div
          className={`rounded-3xl border p-5 ${
            chosenOutcome.isIdeal
              ? 'border-[#3F5234] bg-[#EAF1E4]'
              : 'border-[#C85A32] bg-[#FDF0EA]'
          }`}
        >
          <p className="text-sm font-bold text-[#1F1D1A]">
            {chosenOutcome.isIdeal ? 'Resultado logrado' : 'Qué ocurrió con tu técnica'}
          </p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[#2F2A24]">
            {chosenOutcome.consequence}
          </p>
        </div>
      )}

      {!chosenOutcome?.isIdeal && idealOutcome && (
        <div className="rounded-3xl border border-[#CED9C4] bg-white p-5">
          <p className="text-sm font-bold text-[#3F5234]">
            Método óptimo: {idealOutcome.label}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4F4940]">
            {idealOutcome.consequence}
          </p>
        </div>
      )}

      <div className="space-y-3 rounded-3xl border border-[#E8D28F] bg-[#FDF7DE] p-5 text-sm leading-relaxed text-[#1F1D1A]">
        <p className="font-bold text-[#734B07]">Calor y medio ideales</p>
        <p className="text-[#3F3A34]">{scenario.heatAndMediumNote}</p>
        {scenario.safetyNote && (
          <p className="flex items-start gap-2 border-t border-[#E8D28F]/70 pt-3 text-[#4F4940]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#3F5234]" />
            <span>{scenario.safetyNote}</span>
          </p>
        )}
      </div>
    </GameStageShell>
  );
};
