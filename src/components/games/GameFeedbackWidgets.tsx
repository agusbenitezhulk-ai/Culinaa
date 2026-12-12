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
      ? 'border-[#B8CEAA] bg-[#EAF1E4] text-[#25361C]'
      : message.tone === 'surprise'
      ? 'border-[#E8D28F] bg-[#FDF7DE] text-[#734B07]'
      : 'border-[#DFD5C3] bg-[#F4EDE0] text-[#35302A]';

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
    <div className="animate-culina-enter space-y-4 rounded-3xl border border-[#E8C589] bg-[#FEF7E4] p-5 shadow-[0_2px_8px_rgba(115,75,7,0.06)]">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F7E5AE] text-[#734B07]">
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[#8C5609]">
            Imprevisto en cocina
          </p>
          <h4 className="mt-0.5 font-display text-lg font-semibold text-[#1F1D1A] sm:text-xl">
            {event.title}
          </h4>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4E473E]">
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
                    ? 'animate-culina-pop border-[#3F5234] bg-[#EAF1E4] text-[#25361C]'
                    : isPicked && !choice.isOptimal
                    ? 'animate-culina-shake border-[#C85A32] bg-[#FDF0EA] text-[#8E3618]'
                    : choice.isOptimal
                    ? 'border-[#3F5234]/50 bg-white text-[#25361C]'
                    : 'border-[#E4DBC9] bg-white/70 text-[#7A7267]'
                  : 'border-[#E4DBC9] bg-white text-[#1F1D1A] hover:border-[#B88B32] hover:bg-[#FFFDF7]'
              }`}
            >
              <span>{choice.label}</span>
              {isResolved && choice.isOptimal && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#3F5234]" />
              )}
              {isResolved && isPicked && !choice.isOptimal && (
                <XCircle className="h-5 w-5 shrink-0 text-[#C85A32]" />
              )}
            </button>
          );
        })}
      </div>

      {chosen && (
        <div className="animate-culina-enter rounded-2xl bg-white/90 px-4 py-3 text-sm leading-relaxed text-[#2F2A24]">
          {chosen.feedback}
        </div>
      )}
    </div>
  );
};
