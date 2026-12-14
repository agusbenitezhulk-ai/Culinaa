import React from 'react';
import { ArrowLeft, ArrowRight, Award } from 'lucide-react';
import { GameId } from '../../types/games';
import { CulinaCoachMessage } from '../../utils/culinaFeedback';
import { GAME_VISUAL_THEMES } from '../../utils/gameTheme';
import { CulinaCoachBanner } from './GameFeedbackWidgets';

export interface StageDefinition {
  id: string;
  label: string;
}

interface GameStageShellProps {
  gameId: GameId;
  stages: StageDefinition[];
  currentStage: number;
  slideDirection: 'next' | 'prev';
  potentialXp?: number;
  kicker?: string;
  title: string;
  subtitle?: string;
  titleIcon?: React.ReactNode;
  coachMessage?: CulinaCoachMessage | null;
  statusRight?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  primaryAction?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    icon?: React.ReactNode;
  };
  children: React.ReactNode;
}

export const GameStageShell: React.FC<GameStageShellProps> = ({
  gameId,
  stages,
  currentStage,
  slideDirection,
  potentialXp,
  kicker,
  title,
  subtitle,
  titleIcon,
  coachMessage,
  statusRight,
  onBack,
  backLabel = 'Anterior',
  primaryAction,
  children,
}) => {
  const theme = GAME_VISUAL_THEMES[gameId];
  const totalStages = Math.max(1, stages.length);
  const clampedIndex = Math.max(0, Math.min(totalStages - 1, currentStage));
  const progressPct = Math.round(((clampedIndex + 1) / totalStages) * 100);
  const slideAnim =
    slideDirection === 'prev' ? 'animate-culina-slide-prev' : 'animate-culina-slide-next';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Always-Visible Stage Progress Strip */}
      <div className={`shrink-0 border-b border-[var(--culina-border)] ${theme.bandBgClass} px-4 py-3 sm:px-6`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className={`text-xs font-bold uppercase tracking-wide ${theme.accentTextClass} tabular-nums`}>
              Etapa {clampedIndex + 1} de {totalStages}
            </span>
            <span aria-hidden="true" className="text-[var(--culina-text-muted)]">
              ·
            </span>
            <span className="truncate text-xs font-semibold text-[var(--culina-text-primary)]">
              {stages[clampedIndex]?.label}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {statusRight}
            {typeof potentialXp === 'number' && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--culina-bg-gold-soft)] border border-[var(--culina-border-gold)] px-2 py-0.5 text-xs font-bold text-[var(--culina-accent-gold-text)] tabular-nums">
                <Award className="h-3.5 w-3.5" />
                <span>+{potentialXp} XP</span>
              </span>
            )}
          </div>
        </div>

        {/* Segmented Progress Dots + Smooth Bar */}
        <div className="mt-2.5 flex items-center gap-1.5" aria-hidden="true">
          {stages.map((st, idx) => {
            const isPast = idx < clampedIndex;
            const isCurrent = idx === clampedIndex;
            return (
              <div
                key={st.id}
                className="relative h-2 flex-1 overflow-hidden rounded-full bg-[var(--culina-bg-elevated)]/80"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isCurrent || isPast ? theme.progressFillClass : 'bg-transparent'
                  }`}
                  style={{ width: isPast || isCurrent ? '100%' : '0%' }}
                />
              </div>
            );
          })}
          <span className="ml-1 text-[11px] font-semibold text-[var(--culina-text-secondary)] tabular-nums">
            {progressPct}%
          </span>
        </div>
      </div>

      {/* Scrollable Stage Canvas (minimal vertical scroll, clearly separated zones) */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
        <div key={stages[clampedIndex]?.id || clampedIndex} className={`space-y-4 ${slideAnim}`}>
          {/* Differentiated Prompt / Consigna Card */}
          <div className={`rounded-3xl border ${theme.borderTintClass} bg-[var(--culina-bg-elevated)] p-5 shadow-[0_2px_8px_rgba(31,29,26,0.04)]`}>
            <div className="flex items-start gap-3.5">
              {titleIcon && (
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${theme.iconBgClass} ${theme.iconTextClass}`}
                >
                  {titleIcon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {kicker && (
                  <p className={`text-xs font-bold uppercase tracking-wide ${theme.accentTextClass}`}>
                    {kicker}
                  </p>
                )}
                <h3 className="mt-0.5 font-display text-xl font-semibold leading-snug text-[var(--culina-text-primary)] sm:text-2xl">
                  {title}
                </h3>
                {subtitle && (
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--culina-text-secondary)] sm:text-[15px]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
          </div>

          <CulinaCoachBanner message={coachMessage ?? null} />

          {/* Interactive Answer / Stage Zone */}
          <div className="space-y-3.5">{children}</div>
        </div>
      </div>

      {/* Thumb-Zone Bottom Action Bar */}
      {(onBack || primaryAction) && (
        <div className="shrink-0 border-t border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3 pb-safe sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--culina-text-primary)] transition-colors hover:bg-[var(--culina-bg-surface)] active:scale-[0.98] whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{backLabel}</span>
              </button>
            )}

            {primaryAction && (
              <button
                type="button"
                disabled={primaryAction.disabled}
                onClick={primaryAction.onClick}
                className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] disabled:bg-[var(--culina-border)] disabled:text-[var(--culina-text-muted)] sm:text-[15px] ${theme.buttonBgClass} ${theme.buttonHoverClass}`}
              >
                {primaryAction.icon}
                <span className="truncate">{primaryAction.label}</span>
                {!primaryAction.icon && <ArrowRight className="h-4 w-4 shrink-0" />}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
