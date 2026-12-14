import React from 'react';
import { CheckCircle2, MessageCircleHeart, Sparkles, XCircle } from 'lucide-react';
import { SurpriseEvent } from '../../types/games';
import { CulinaCoachMessage } from '../../utils/culinaFeedback';
import { playGameCue } from '../../utils/gameAudio';

export const CulinaCoachBanner: React.FC<{
  message: CulinaCoachMessage | null;
}> = ({ message }) => {
  if (!message) return null;

  const toneClass =
    message.tone === 'positive'
      ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary-dark)]'
      : message.tone === 'surprise'
      ? 'border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] text-[var(--culina-accent-gold-text)]'
      : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-primary)]';

  return (
    <div
      key={message.text}
      className={`animate-culina-enter flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${toneClass}`}
      role="status"
      aria-live="polite"
    >
      <MessageCircleHeart className="h-4 w-4 shrink-0 opacity-85" />
      <span>{message.text}</span>
    </div>
  );
};

interface SurpriseEventCardProps {
  event: SurpriseEvent;
  selectedChoiceId: string | null;
  soundEnabled: boolean;
  onSelectChoice: (choiceId: string, isOptimal: boolean) => void;
}

export const SurpriseEventCard: React.FC<SurpriseEventCardProps> = ({
  event,
  selectedChoiceId,
  soundEnabled,
  onSelectChoice,
}) => {
  const chosen = event.choices.find((c) => c.id === selectedChoiceId);

  return (
    <div className="animate-culina-enter space-y-4 rounded-3xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-5 shadow-[0_2px_8px_rgba(115,75,7,0.06)]">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--culina-bg-gold-soft)] text-[var(--culina-accent-gold-text)]">
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
            Imprevisto en cocina
          </p>
          <h4 className="mt-0.5 font-display text-lg font-semibold text-[var(--culina-text-primary)] sm:text-xl">
            {event.title}
          </h4>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
            {event.situation}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {event.choices.map((choice) => {
          const isPicked = selectedChoiceId === choice.id;
          const isResolved = selectedChoiceId !== null;
          return (
            <button
              key={choice.id}
              type="button"
              disabled={isResolved}
              onClick={() => {
                playGameCue(choice.isOptimal ? 'success' : 'error', soundEnabled);
                onSelectChoice(choice.id, choice.isOptimal);
              }}
              className={`flex min-h-[54px] items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition-colors sm:text-[15px] ${
                isResolved
                  ? isPicked && choice.isOptimal
                    ? 'animate-culina-pop border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary-dark)]'
                    : isPicked && !choice.isOptimal
                    ? 'animate-culina-shake border-[var(--culina-accent-danger)] bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]'
                    : choice.isOptimal
                    ? 'border-[var(--culina-accent-primary)]/50 bg-[var(--culina-bg-elevated)] text-[var(--culina-accent-primary-dark)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]/70 text-[var(--culina-text-muted)]'
                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-gold)] hover:bg-[var(--culina-bg-canvas)]'
              }`}
            >
              <span>{choice.label}</span>
              {isResolved && choice.isOptimal && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--culina-accent-primary)]" />
              )}
              {isResolved && isPicked && !choice.isOptimal && (
                <XCircle className="h-5 w-5 shrink-0 text-[var(--culina-accent-danger)]" />
              )}
            </button>
          );
        })}
      </div>

      {chosen && (
        <div className="animate-culina-enter rounded-2xl bg-[var(--culina-bg-elevated)]/90 px-4 py-3 text-sm leading-relaxed text-[var(--culina-text-primary)]">
          {chosen.feedback}
        </div>
      )}
    </div>
  );
};
