import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { RECIPES } from '../../data/culinaData';
import { Recipe } from '../../types/culina';
import { GameAttemptResult } from '../../types/games';
import { playGameCue } from '../../utils/gameAudio';
import {
  DIFFICULTY_LABELS,
  GAME_REWARD_KIND_LABELS,
} from '../../utils/gameStorage';
import { GAME_VISUAL_THEMES } from '../../utils/gameTheme';

interface GameResultScreenProps {
  result: GameAttemptResult;
  bestScenarioScore: number;
  soundEnabled: boolean;
  onReplay: () => void;
  onExit: () => void;
  onOpenRecipe?: (recipe: Recipe) => void;
}

export const GameResultScreen: React.FC<GameResultScreenProps> = ({
  result,
  bestScenarioScore,
  soundEnabled,
  onReplay,
  onExit,
  onOpenRecipe,
}) => {
  const [step, setStep] = useState<'summary' | 'rewards'>('summary');
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next');

  const theme = GAME_VISUAL_THEMES[result.gameId];
  const linkedRecipe = result.linkedRecipeId
    ? RECIPES.find((r) => r.id === result.linkedRecipeId)
    : undefined;

  useEffect(() => {
    if (result.newlyUnlockedRewards.length > 0 && step === 'rewards') {
      const timer = window.setTimeout(() => {
        playGameCue('reward', soundEnabled);
      }, 180);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [result.newlyUnlockedRewards.length, soundEnabled, step]);

  const dimensions = [
    { label: 'Precisión', value: result.breakdown.precision },
    { label: 'Técnica', value: result.breakdown.technique },
    { label: 'Eficiencia', value: result.breakdown.efficiency },
    { label: 'Conocimiento', value: result.breakdown.knowledge },
  ];

  const switchStep = (next: 'summary' | 'rewards', dir: 'next' | 'prev') => {
    playGameCue('action', soundEnabled);
    setSlideDir(dir);
    setStep(next);
  };

  const slideAnim =
    slideDir === 'prev' ? 'animate-culina-slide-prev' : 'animate-culina-slide-next';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Top Result Step Strip */}
      <div className={`shrink-0 border-b border-[var(--culina-border)] ${theme.bandBgClass} px-4 py-3 sm:px-6`}>
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-bold uppercase tracking-wide ${theme.accentTextClass} tabular-nums`}>
            {step === 'summary' ? 'Cierre 1 de 2 · Resultado' : 'Cierre 2 de 2 · Recompensas'}
          </span>

          <div className="inline-flex items-center gap-1 rounded-xl bg-[var(--culina-bg-elevated)]/80 p-1">
            <button
              type="button"
              onClick={() => switchStep('summary', 'prev')}
              className={`min-h-[30px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                step === 'summary'
                  ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                  : 'text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
              }`}
            >
              Análisis
            </button>
            <button
              type="button"
              onClick={() => switchStep('rewards', 'next')}
              className={`min-h-[30px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                step === 'rewards'
                  ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                  : 'text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
              }`}
            >
              Recompensa
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
        {step === 'summary' ? (
          <div key="summary" className={`space-y-4 ${slideAnim}`}>
            {/* Celebratory Score Card */}
            <div className="animate-culina-celebrate rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5 text-center shadow-[0_2px_10px_rgba(31,29,26,0.04)] sm:p-6">
              <p className={`text-xs font-bold uppercase tracking-wide ${theme.accentTextClass} tabular-nums`}>
                {DIFFICULTY_LABELS[result.difficulty]}
                {result.isDailyChallenge ? ' · Desafío diario' : ''}
                {result.isNewRecord ? ' · Nuevo récord personal' : ''}
              </p>

              <div className="mt-2 inline-flex items-baseline gap-1.5">
                <span className="font-display text-5xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
                  {result.breakdown.total}
                </span>
                <span className="text-base font-semibold text-[var(--culina-text-secondary)]">/ 100 pts</span>
              </div>

              <h2 className="mt-1.5 font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
                {result.headline}
              </h2>

              <div className="mt-4 grid grid-cols-2 gap-2.5 text-left sm:grid-cols-4">
                {dimensions.map((dim) => (
                  <div
                    key={dim.label}
                    className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] p-3"
                  >
                    <p className="text-xs font-semibold text-[var(--culina-text-secondary)]">{dim.label}</p>
                    <p className="mt-0.5 font-display text-xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
                      {dim.value}%
                    </p>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--culina-border)]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${theme.progressFillClass}`}
                        style={{ width: `${dim.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Culinary Explanation Card */}
            <div className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--culina-accent-primary)]">
                <Trophy className="h-4 w-4" />
                <span>Explicación culinaria clave</span>
              </div>
              <ul className="mt-3 space-y-2.5">
                {result.takeaways.map((item, idx) => (
                  <li
                    key={idx}
                    className="border-t border-[var(--culina-border)]/70 pt-2.5 text-sm leading-relaxed text-[var(--culina-text-primary)] first:border-t-0 first:pt-0 sm:text-[15px]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div key="rewards" className={`space-y-4 ${slideAnim}`}>
            {/* XP & Personal Record Highlight */}
            <div className="animate-culina-celebrate rounded-3xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--culina-bg-gold-soft)] text-[var(--culina-accent-gold-text)]">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="mt-3 font-display text-3xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
                {result.xpEarned > 0 ? `+${result.xpEarned} XP ganados` : 'Práctica completada'}
              </p>
              <p className="mt-1 text-sm font-medium text-[var(--culina-accent-gold-text)] tabular-nums">
                {result.isNewRecord
                  ? `¡Nuevo récord personal en este desafío: ${bestScenarioScore} pts!`
                  : `Tu mejor marca en este desafío: ${bestScenarioScore} pts`}
              </p>
            </div>

            {/* Newly Unlocked Rewards Celebration */}
            {result.newlyUnlockedRewards.length > 0 && (
              <div className="animate-culina-celebrate space-y-3 rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--culina-accent-primary-dark)]">
                  <Award className="h-5 w-5 text-[var(--culina-accent-primary)]" />
                  <span>
                    {result.newlyUnlockedRewards.length === 1
                      ? 'Nuevo descubrimiento desbloqueado'
                      : 'Nuevos descubrimientos desbloqueados'}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {result.newlyUnlockedRewards.map((rew) => (
                    <div
                      key={rew.id}
                      className="rounded-2xl bg-[var(--culina-bg-elevated)] px-4 py-3.5 text-left"
                    >
                      <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                        {GAME_REWARD_KIND_LABELS[rew.kind]}
                      </p>
                      <p className="mt-0.5 text-[15px] font-semibold text-[var(--culina-text-primary)]">
                        {rew.title}
                      </p>
                      <p className="mt-0.5 text-sm text-[var(--culina-text-secondary)]">{rew.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Demonstrated Skills & Points to Improve */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] p-5">
                <p className="flex items-center gap-2 text-sm font-bold text-[var(--culina-accent-primary)]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Habilidades demostradas</span>
                </p>
                <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[var(--culina-text-primary)]">
                  {result.demonstratedSkills.map((skill, idx) => (
                    <li key={idx}>· {skill}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]/60 p-5">
                <p className="text-sm font-bold text-[var(--culina-accent-danger-text)]">
                  Para seguir puliendo
                </p>
                {result.areasToImprove.length === 0 ? (
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                    Ejecución pareja en todos los ejes. Probá subir el nivel o intentar otra variación para seguir desafiándote.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                    {result.areasToImprove.map((area, idx) => (
                      <li key={idx}>· {area}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Optional Linked Recipe Link */}
            {linkedRecipe && onOpenRecipe && (
              <button
                type="button"
                onClick={() => onOpenRecipe(linkedRecipe)}
                className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-5 py-3 text-sm font-semibold text-[var(--culina-accent-primary)] transition-colors hover:bg-[var(--culina-bg-accent-soft)]"
              >
                <BookOpen className="h-4 w-4" />
                <span>Abrir receta relacionada: {linkedRecipe.title}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Thumb-Zone Bottom Action Bar */}
      <div className="shrink-0 border-t border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3 pb-safe sm:px-6 sm:py-3.5">
        {step === 'summary' ? (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--culina-text-primary)] transition-colors hover:bg-[var(--culina-bg-surface)] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reintentar</span>
            </button>

            <button
              type="button"
              onClick={() => switchStep('rewards', 'next')}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--culina-accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--culina-accent-on-primary)] transition-colors hover:bg-[var(--culina-accent-primary-hover)]"
            >
              <span>Ver recompensa y balance</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => switchStep('summary', 'prev')}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-3.5 py-2.5 text-sm font-semibold text-[var(--culina-text-primary)] hover:bg-[var(--culina-bg-surface)] whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Análisis</span>
            </button>

            <button
              type="button"
              onClick={onReplay}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--culina-text-primary)] hover:bg-[var(--culina-bg-surface)] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Volver a jugar</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--culina-accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--culina-accent-on-primary)] transition-colors hover:bg-[var(--culina-accent-primary-hover)] whitespace-nowrap"
            >
              <Compass className="h-4 w-4" />
              <span>Seguir explorando</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
