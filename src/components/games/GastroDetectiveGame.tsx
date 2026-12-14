import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, HelpCircle, Search, XCircle } from 'lucide-react';
import { GameScoreBreakdown, GastroDetectiveScenario } from '../../types/games';
import { CulinaCoachMessage, pickCulinaMessage } from '../../utils/culinaFeedback';
import { playGameCue } from '../../utils/gameAudio';
import { computeScoreBreakdown } from '../../utils/gameStorage';
import { GameStageShell, StageDefinition } from './GameStageShell';

interface GastroDetectiveGameProps {
  scenario: GastroDetectiveScenario;
  variationSeed: number;
  potentialXp: number;
  soundEnabled: boolean;
  onFinish: (
    breakdown: GameScoreBreakdown,
    headline: string,
    takeaways: string[]
  ) => void;
}

const SECTION_LABEL: Record<GastroDetectiveScenario['lines'][number]['section'], string> = {
  ingrediente: 'Ingrediente',
  paso: 'Procedimiento',
  temperatura: 'Temperatura',
  higiene: 'Inocuidad e higiene',
};

export const GastroDetectiveGame: React.FC<GastroDetectiveGameProps> = ({
  scenario,
  variationSeed,
  potentialXp,
  soundEnabled,
  onFinish,
}) => {
  const stages = useMemo<StageDefinition[]>(
    () => [
      { id: 'intro', label: 'Expediente' },
      { id: 'audit', label: 'Inspección' },
      { id: 'verdict', label: 'Veredicto' },
    ],
    []
  );

  const [stageIdx, setStageIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next');
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [hintsShown, setHintsShown] = useState(0);
  const [inspected, setInspected] = useState(false);
  const [popId, setPopId] = useState<string | null>(null);
  const [coachMessage, setCoachMessage] = useState<CulinaCoachMessage | null>(null);

  const presentedLines = useMemo(() => {
    const list = [...scenario.lines];
    if (variationSeed > 0 && list.length > 2) {
      const shift = variationSeed % list.length;
      return [...list.slice(shift), ...list.slice(0, shift)];
    }
    return list;
  }, [scenario.lines, variationSeed]);

  const errorLines = scenario.lines.filter((l) => l.hasError);
  const maxHints =
    scenario.difficulty === 'experto' ? 1 : scenario.hints.length;

  const goToStage = (nextIdx: number, dir: 'next' | 'prev') => {
    playGameCue('action', soundEnabled);
    setSlideDir(dir);
    setStageIdx(nextIdx);
  };

  const toggleFlag = (lineId: string) => {
    if (inspected) return;
    playGameCue('select', soundEnabled);
    setPopId(lineId);
    setFlaggedIds((prev) =>
      prev.includes(lineId)
        ? prev.filter((id) => id !== lineId)
        : [...prev, lineId]
    );
  };

  const handleRevealHint = () => {
    if (hintsShown >= maxHints) return;
    playGameCue('action', soundEnabled);
    setHintsShown((prev) => prev + 1);
  };

  const handleInspectSheet = () => {
    setInspected(true);
    const truePositives = errorLines.filter((l) =>
      flaggedIds.includes(l.id)
    ).length;
    const falsePositives = scenario.lines.filter(
      (l) => !l.hasError && flaggedIds.includes(l.id)
    ).length;

    const strong = truePositives >= 2 && falsePositives === 0;
    playGameCue(strong ? 'success' : 'error', soundEnabled);
    setCoachMessage(
      pickCulinaMessage(strong ? 'positive' : 'coaching', truePositives)
    );
    setSlideDir('next');
    setStageIdx(2);
  };

  const handleFinish = () => {
    const truePositives = errorLines.filter((l) =>
      flaggedIds.includes(l.id)
    ).length;
    const falsePositives = scenario.lines.filter(
      (l) => !l.hasError && flaggedIds.includes(l.id)
    ).length;

    const precision = Math.max(
      15,
      Math.round(
        (truePositives / Math.max(1, errorLines.length)) * 100 -
          falsePositives * 18
      )
    );
    const technique = Math.max(
      25,
      Math.round(
        (truePositives / Math.max(1, errorLines.length)) * 90 +
          (falsePositives === 0 ? 10 : 0)
      )
    );
    const efficiency = Math.max(
      40,
      100 - hintsShown * 10 - falsePositives * 15
    );
    const knowledge = Math.max(
      30,
      Math.round((truePositives / Math.max(1, errorLines.length)) * 100)
    );

    const breakdown = computeScoreBreakdown(
      precision,
      technique,
      efficiency,
      knowledge
    );

    const takeaways = errorLines.map(
      (err) => `${err.errorType || 'Error técnico'}: ${err.explanation}`
    );

    const headline =
      breakdown.total >= 85
        ? '¡Auditoría culinaria impecable!'
        : breakdown.total >= 65
        ? 'Buen ojo clínico en la cocina'
        : 'Cada fallo detectado evita errores reales';

    playGameCue('complete', soundEnabled);
    onFinish(breakdown, headline, takeaways);
  };

  const currentStageId = stages[stageIdx]?.id;

  if (currentStageId === 'intro') {
    return (
      <GameStageShell
        gameId="gastro_detective"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Expediente de inspección"
        title="Detectá los errores ocultos en la ficha"
        subtitle={scenario.briefing}
        titleIcon={<Search className="h-5 w-5" />}
        primaryAction={{
          label: 'Abrir ficha técnica',
          onClick: () => goToStage(1, 'next'),
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-danger-text)]">
              Fallos ocultos
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
              {errorLines.length} errores
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-secondary)]">
              Pistas disponibles
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
              {maxHints} {maxHints === 1 ? 'pista' : 'pistas'}
            </p>
          </div>
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'audit') {
    return (
      <GameStageShell
        gameId="gastro_detective"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Consigna · Marcá las líneas sospechosas"
        title={`Señalá hasta ${errorLines.length} errores en el procedimiento`}
        subtitle="Tocá cualquier línea que tenga fallas de técnica, temperatura, higiene o ingredientes."
        titleIcon={<ClipboardCheck className="h-5 w-5" />}
        statusRight={
          <span className="text-xs font-bold text-[var(--culina-text-primary)] tabular-nums">
            {flaggedIds.length}/{errorLines.length} marcadas
          </span>
        }
        onBack={() => goToStage(0, 'prev')}
        primaryAction={{
          label: `Confirmar inspección (${flaggedIds.length})`,
          disabled: flaggedIds.length === 0,
          onClick: handleInspectSheet,
        }}
      >
        {maxHints > 0 && (
          <div className="space-y-2.5 rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                Pistas de auditoría
              </span>
              <button
                type="button"
                disabled={hintsShown >= maxHints}
                onClick={handleRevealHint}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--culina-bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--culina-accent-gold-text)] shadow-2xs hover:bg-[var(--culina-bg-canvas)] disabled:opacity-45"
              >
                <HelpCircle className="h-4 w-4" />
                <span>
                  {hintsShown >= maxHints
                    ? 'Sin más pistas'
                    : `Ver pista (${hintsShown}/${maxHints})`}
                </span>
              </button>
            </div>

            {hintsShown > 0 && (
              <ul className="animate-culina-enter space-y-1.5 text-sm leading-relaxed text-[var(--culina-accent-gold-text)]">
                {scenario.hints.slice(0, hintsShown).map((hint, idx) => (
                  <li key={idx}>
                    · Pista {idx + 1}: {hint}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="space-y-2.5">
          {presentedLines.map((line) => {
            const isFlagged = flaggedIds.includes(line.id);
            const popClass = popId === line.id ? 'animate-culina-pop' : '';

            return (
              <button
                key={line.id}
                type="button"
                onClick={() => toggleFlag(line.id)}
                className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${popClass} ${
                  isFlagged
                    ? 'border-[var(--culina-accent-danger)] bg-[var(--culina-bg-danger-soft)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] hover:bg-[var(--culina-bg-canvas)]'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-danger-text)]">
                    {SECTION_LABEL[line.section]}
                  </p>
                  <p className="text-[15px] leading-relaxed text-[var(--culina-text-primary)]">
                    {line.text}
                  </p>
                </div>

                <span
                  className={`mt-1 shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                    isFlagged
                      ? 'bg-[var(--culina-accent-danger)] text-[var(--culina-accent-on-danger)]'
                      : 'bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)]'
                  }`}
                >
                  {isFlagged ? 'Marcado' : 'Revisar'}
                </span>
              </button>
            );
          })}
        </div>
      </GameStageShell>
    );
  }

  // Stage 3: Verdict & Explanations
  return (
    <GameStageShell
      gameId="gastro_detective"
      stages={stages}
      currentStage={stageIdx}
      slideDirection={slideDir}
      potentialXp={potentialXp}
      kicker="Veredicto de inspección"
      title="Detalle de cada punto auditado"
      subtitle="Compará tus sospechas con los fallos técnicos reales de la receta."
      titleIcon={<ClipboardCheck className="h-5 w-5" />}
      coachMessage={coachMessage}
      primaryAction={{
        label: 'Ver puntuación de auditoría',
        onClick: handleFinish,
      }}
    >
      <div className="space-y-3">
        {presentedLines.map((line) => {
          const isFlagged = flaggedIds.includes(line.id);
          const hit = line.hasError && isFlagged;
          const missed = line.hasError && !isFlagged;
          const falseAlarm = !line.hasError && isFlagged;

          let cardClass = 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]';
          if (hit) cardClass = 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]';
          else if (missed || falseAlarm) {
            cardClass = 'animate-culina-shake border-[var(--culina-accent-danger)] bg-[var(--culina-bg-danger-soft)]';
          }

          return (
            <div key={line.id} className={`rounded-2xl border p-4 ${cardClass}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-secondary)]">
                    {SECTION_LABEL[line.section]}
                    {line.hasError && line.errorType ? ` · ${line.errorType}` : ''}
                  </p>
                  <p className="text-[15px] font-medium leading-relaxed text-[var(--culina-text-primary)]">
                    {line.text}
                  </p>
                </div>

                <span className="shrink-0 text-xs font-bold whitespace-nowrap">
                  {hit ? (
                    <span className="inline-flex items-center gap-1 text-[var(--culina-accent-primary)]">
                      <CheckCircle2 className="h-4 w-4" />
                      Detectado
                    </span>
                  ) : missed ? (
                    <span className="inline-flex items-center gap-1 text-[var(--culina-accent-danger-text)]">
                      <XCircle className="h-4 w-4" />
                      Faltó marcar
                    </span>
                  ) : falseAlarm ? (
                    <span className="inline-flex items-center gap-1 text-[var(--culina-accent-danger-text)]">
                      <XCircle className="h-4 w-4" />
                      Era correcto
                    </span>
                  ) : (
                    <span className="text-[var(--culina-accent-primary)]">Válido</span>
                  )}
                </span>
              </div>

              <p className="mt-2.5 border-t border-black/10 pt-2.5 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                {line.explanation}
              </p>
            </div>
          );
        })}
      </div>
    </GameStageShell>
  );
};
