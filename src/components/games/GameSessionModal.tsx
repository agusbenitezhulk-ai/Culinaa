import React, { useMemo, useState } from 'react';
import {
  ChefHat,
  Clock,
  FlaskConical,
  Flame,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  GAME_DEFINITIONS,
  getScenarioByGameAndDifficulty,
  pickSurpriseEvent,
} from '../../data/gamesData';
import { Recipe, UserProgress } from '../../types/culina';
import {
  AnyGameScenario,
  GameAttemptResult,
  GameDifficulty,
  GameId,
  GameProgress,
  GameReward,
  GameScoreBreakdown,
} from '../../types/games';
import {
  deriveSkillInsights,
  DIFFICULTY_LABELS,
  getRecommendedDifficulty,
} from '../../utils/gameStorage';
import { GAME_VISUAL_THEMES } from '../../utils/gameTheme';
import { ChefChallengeGame } from './ChefChallengeGame';
import { FlavorLabGame } from './FlavorLabGame';
import { GameResultScreen } from './GameResultScreen';
import { GastroDetectiveGame } from './GastroDetectiveGame';
import { RescueDishGame } from './RescueDishGame';
import { TechniqueDuelGame } from './TechniqueDuelGame';
import { TimeAttackKitchenGame } from './TimeAttackKitchenGame';

interface GameSessionModalProps {
  gameId: GameId;
  initialDifficulty?: GameDifficulty;
  fixedScenario?: AnyGameScenario;
  isDailyChallenge: boolean;
  gameProgress: GameProgress;
  userProgress: UserProgress;
  onToggleSound: () => void;
  onToggleReduceAnimations: () => void;
  onRecordResult: (params: {
    gameId: GameId;
    scenarioId: string;
    difficulty: GameDifficulty;
    breakdown: GameScoreBreakdown;
    isDailyChallenge: boolean;
    discoveredFlavorIds?: string[];
  }) => {
    xpAwarded: number;
    isNewRecord: boolean;
    newlyUnlockedRewards: GameReward[];
  };
  onOpenRecipe: (recipe: Recipe) => void;
  onClose: () => void;
}

const GAME_ICON: Record<GameId, React.ComponentType<{ className?: string }>> = {
  chef_challenge: ChefHat,
  rescue_dish: Wrench,
  flavor_lab: FlaskConical,
  technique_duel: Flame,
  time_attack: Clock,
  gastro_detective: Search,
};

export const GameSessionModal: React.FC<GameSessionModalProps> = ({
  gameId,
  initialDifficulty,
  fixedScenario,
  isDailyChallenge,
  gameProgress,
  userProgress,
  onToggleSound,
  onToggleReduceAnimations,
  onRecordResult,
  onOpenRecipe,
  onClose,
}) => {
  const recommendedDiff = useMemo(
    () => getRecommendedDifficulty(gameId, gameProgress, userProgress),
    [gameId, gameProgress, userProgress]
  );

  const [difficulty, setDifficulty] = useState<GameDifficulty>(
    fixedScenario?.difficulty || initialDifficulty || recommendedDiff
  );
  const [attemptNonce, setAttemptNonce] = useState(0);
  const [result, setResult] = useState<GameAttemptResult | null>(null);

  const gameDef =
    GAME_DEFINITIONS.find((g) => g.id === gameId) || GAME_DEFINITIONS[0];
  const theme = GAME_VISUAL_THEMES[gameId];
  const GameIcon = GAME_ICON[gameId];

  const activeScenario = useMemo(() => {
    if (fixedScenario) return fixedScenario;
    return getScenarioByGameAndDifficulty(gameId, difficulty, attemptNonce);
  }, [attemptNonce, difficulty, fixedScenario, gameId]);

  const activeSurpriseEvent = useMemo(
    () => pickSurpriseEvent(activeScenario, attemptNonce),
    [activeScenario, attemptNonce]
  );

  const potentialXp = gameDef.maxXpByDifficulty[activeScenario.difficulty];

  const handleFinishGame = (
    breakdown: GameScoreBreakdown,
    headline: string,
    takeaways: string[],
    meta?: { discoveredFlavorIds?: string[] }
  ) => {
    const { xpAwarded, isNewRecord, newlyUnlockedRewards } = onRecordResult({
      gameId: activeScenario.gameId,
      scenarioId: activeScenario.id,
      difficulty: activeScenario.difficulty,
      breakdown,
      isDailyChallenge,
      discoveredFlavorIds: meta?.discoveredFlavorIds,
    });

    const { demonstratedSkills, areasToImprove } = deriveSkillInsights(breakdown);

    setResult({
      gameId: activeScenario.gameId,
      scenarioId: activeScenario.id,
      difficulty: activeScenario.difficulty,
      breakdown,
      xpEarned: xpAwarded,
      isNewRecord,
      isDailyChallenge,
      headline,
      demonstratedSkills,
      areasToImprove,
      takeaways,
      newlyUnlockedRewards,
      linkedRecipeId: activeScenario.linkedRecipeId,
    });
  };

  const handleSwitchDifficulty = (nextDiff: GameDifficulty) => {
    setDifficulty(nextDiff);
    setResult(null);
    setAttemptNonce((n) => n + 1);
  };

  const handleReplay = () => {
    setResult(null);
    setAttemptNonce((n) => n + 1);
  };

  const bestScenarioScore =
    gameProgress.recordsByScenario[activeScenario.id]?.bestScore ??
    result?.breakdown.total ??
    0;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4 ${
        gameProgress.reduceAnimations ? 'culina-reduce-motion' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={gameDef.title}
    >
      <div className="flex h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-[var(--culina-bg-canvas)] shadow-2xl sm:h-[min(850px,92vh)] sm:rounded-3xl">
        {/* Compact Game Identity Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${theme.iconBgClass} ${theme.iconTextClass}`}
            >
              <GameIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className={`truncate text-xs font-semibold ${theme.accentTextClass}`}>
                {gameDef.title}
                {isDailyChallenge ? ' · Desafío diario' : ''}
                {activeScenario.isSpecialChallenge ? ' · Desafío especial' : ''}
              </p>
              <h2 className="truncate font-display text-lg font-semibold text-[var(--culina-text-primary)] sm:text-xl">
                {activeScenario.title}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onToggleReduceAnimations}
              title={
                gameProgress.reduceAnimations
                  ? 'Activar animaciones fluidas'
                  : 'Reducir animaciones'
              }
              aria-label={
                gameProgress.reduceAnimations
                  ? 'Activar animaciones fluidas'
                  : 'Reducir animaciones'
              }
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                gameProgress.reduceAnimations
                  ? 'bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                  : 'text-[var(--culina-text-secondary)] hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-text-primary)]'
              }`}
            >
              <Sparkles className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title={
                gameProgress.soundEnabled
                  ? 'Silenciar efectos del juego'
                  : 'Activar efectos del juego'
              }
              aria-label={
                gameProgress.soundEnabled
                  ? 'Silenciar efectos del juego'
                  : 'Activar efectos del juego'
              }
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--culina-text-secondary)] hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-text-primary)]"
            >
              {gameProgress.soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar juego"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--culina-text-secondary)] hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Difficulty Switcher (compact, non-scrolling) */}
        {!fixedScenario && !result && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-4 py-2 sm:px-6">
            <div className="inline-flex items-center gap-1 rounded-xl bg-[var(--culina-bg-surface)] p-1">
              {(['principiante', 'intermedio', 'experto'] as GameDifficulty[]).map(
                (diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => handleSwitchDifficulty(diff)}
                    className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      difficulty === diff
                        ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                        : 'text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                    }`}
                  >
                    {DIFFICULTY_LABELS[diff]}
                  </button>
                )
              )}
            </div>

            <span className="text-xs font-medium text-[var(--culina-text-secondary)] tabular-nums">
              {recommendedDiff === difficulty
                ? 'Nivel sugerido'
                : `Hasta ${potentialXp} XP`}
            </span>
          </div>
        )}

        {/* Active Staged Game or Two-Step Result Screen */}
        {result ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <GameResultScreen
              result={result}
              bestScenarioScore={bestScenarioScore}
              soundEnabled={gameProgress.soundEnabled}
              onReplay={handleReplay}
              onExit={onClose}
              onOpenRecipe={(recipe) => {
                onClose();
                onOpenRecipe(recipe);
              }}
            />
          </div>
        ) : (
          <div
            key={`${activeScenario.id}-${attemptNonce}`}
            className="flex min-h-0 flex-1 flex-col"
          >
            {activeScenario.gameId === 'chef_challenge' && (
              <ChefChallengeGame
                scenario={activeScenario}
                surpriseEvent={activeSurpriseEvent}
                variationSeed={attemptNonce}
                potentialXp={potentialXp}
                soundEnabled={gameProgress.soundEnabled}
                onFinish={handleFinishGame}
              />
            )}
            {activeScenario.gameId === 'rescue_dish' && (
              <RescueDishGame
                scenario={activeScenario}
                surpriseEvent={activeSurpriseEvent}
                variationSeed={attemptNonce}
                potentialXp={potentialXp}
                soundEnabled={gameProgress.soundEnabled}
                onFinish={handleFinishGame}
              />
            )}
            {activeScenario.gameId === 'flavor_lab' && (
              <FlavorLabGame
                scenario={activeScenario}
                surpriseEvent={activeSurpriseEvent}
                variationSeed={attemptNonce}
                potentialXp={potentialXp}
                soundEnabled={gameProgress.soundEnabled}
                onFinish={handleFinishGame}
              />
            )}
            {activeScenario.gameId === 'technique_duel' && (
              <TechniqueDuelGame
                scenario={activeScenario}
                surpriseEvent={activeSurpriseEvent}
                variationSeed={attemptNonce}
                potentialXp={potentialXp}
                soundEnabled={gameProgress.soundEnabled}
                onFinish={handleFinishGame}
              />
            )}
            {activeScenario.gameId === 'time_attack' && (
              <TimeAttackKitchenGame
                scenario={activeScenario}
                surpriseEvent={activeSurpriseEvent}
                variationSeed={attemptNonce}
                potentialXp={potentialXp}
                soundEnabled={gameProgress.soundEnabled}
                onFinish={handleFinishGame}
              />
            )}
            {activeScenario.gameId === 'gastro_detective' && (
              <GastroDetectiveGame
                scenario={activeScenario}
                variationSeed={attemptNonce}
                potentialXp={potentialXp}
                soundEnabled={gameProgress.soundEnabled}
                onFinish={handleFinishGame}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
