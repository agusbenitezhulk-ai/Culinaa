import React, { useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  ChefHat,
  Clock,
  FlaskConical,
  Flame,
  Lock,
  Play,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { CATEGORY_LABELS, RECIPES } from '../data/culinaData';
import {
  ALL_GAME_SCENARIOS,
  GAME_DEFINITIONS,
  getDailyChallengeScenario,
  getScenariosForGame,
  getSpecialChallengeScenario,
} from '../data/gamesData';
import { CategoryId, UserProgress } from '../types/culina';
import {
  AnyGameScenario,
  GameDifficulty,
  GameId,
  GameProgress,
} from '../types/games';
import {
  DAILY_CHALLENGE_BONUS_XP,
  DIFFICULTY_LABELS,
  GAME_REWARDS,
  GAME_REWARD_KIND_LABELS,
  getGameChefTitle,
  getGameGoals,
  getRecommendedDifficulty,
} from '../utils/gameStorage';
import { CATEGORY_VISUAL_THEMES, GAME_VISUAL_THEMES } from '../utils/gameTheme';
import { getTodayKey } from '../utils/storage';
import { DishMedia } from './DishMedia';

interface PlayViewProps {
  userProgress: UserProgress;
  gameProgress: GameProgress;
  onToggleSound: () => void;
  onToggleReduceAnimations: () => void;
  onStartGame: (params: {
    gameId: GameId;
    difficulty?: GameDifficulty;
    fixedScenario?: AnyGameScenario;
    isDailyChallenge: boolean;
  }) => void;
}

const GAME_ICON: Record<GameId, React.ComponentType<{ className?: string }>> = {
  chef_challenge: ChefHat,
  rescue_dish: Wrench,
  flavor_lab: FlaskConical,
  technique_duel: Flame,
  time_attack: Clock,
  gastro_detective: Search,
};

export const PlayView: React.FC<PlayViewProps> = ({
  userProgress,
  gameProgress,
  onToggleSound,
  onToggleReduceAnimations,
  onStartGame,
}) => {
  const todayKey = getTodayKey();
  const daily = useMemo(() => getDailyChallengeScenario(todayKey), [todayKey]);
  const isDailyDone = gameProgress.completedDailyKeys.includes(todayKey);
  const specialChallenge = useMemo(() => getSpecialChallengeScenario(), []);
  const isSpecialUnlocked = gameProgress.unlockedRewardIds.includes(
    'rew-special-three-course'
  );
  const chefTitle = useMemo(() => getGameChefTitle(gameProgress), [gameProgress]);
  const goals = useMemo(() => getGameGoals(gameProgress), [gameProgress]);

  const studyLinkedScenarios = useMemo(() => {
    const activeRecipeIds = new Set<string>();
    RECIPES.forEach((recipe) => {
      if (
        userProgress.startedLessonIds.includes(recipe.lessonId) ||
        userProgress.completedLessonIds.includes(recipe.lessonId) ||
        userProgress.passedEvaluationRecipeIds.includes(recipe.id)
      ) {
        activeRecipeIds.add(recipe.id);
      }
    });

    const matches = ALL_GAME_SCENARIOS.filter(
      (s) =>
        !s.isSpecialChallenge &&
        s.linkedRecipeId &&
        activeRecipeIds.has(s.linkedRecipeId)
    );
    return (matches.length > 0 ? matches : ALL_GAME_SCENARIOS).slice(0, 3);
  }, [userProgress]);

  const categoryGameStats = useMemo(() => {
    const categories = Object.keys(CATEGORY_LABELS) as CategoryId[];
    return categories
      .map((cat) => {
        const scenarios = ALL_GAME_SCENARIOS.filter((s) => s.category === cat);
        const completed = scenarios.filter((s) =>
          gameProgress.completedScenarioIds.includes(s.id)
        ).length;
        return {
          category: cat,
          label: CATEGORY_LABELS[cat],
          total: scenarios.length,
          completed,
          pct:
            scenarios.length > 0
              ? Math.round((completed / scenarios.length) * 100)
              : 0,
        };
      })
      .filter((c) => c.total > 0);
  }, [gameProgress.completedScenarioIds]);

  const unlockedRewardsCount = gameProgress.unlockedRewardIds.length;
  const dailyTheme = GAME_VISUAL_THEMES[daily.scenario.gameId];

  return (
    <div
      className={`space-y-10 sm:space-y-12 ${
        gameProgress.reduceAnimations ? 'culina-reduce-motion' : ''
      }`}
    >
      {/* Header Band with Chef Title & Controls */}
      <section className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/80 p-5 sm:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
              {chefTitle} · Entrenamiento interactivo
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[var(--culina-text-primary)] sm:text-4xl">
              Jugar y practicar
            </h1>
          </div>

          <p className="text-sm font-semibold text-[var(--culina-text-secondary)] tabular-nums">
            {gameProgress.completedScenarioIds.length}/{ALL_GAME_SCENARIOS.length} desafíos ·{' '}
            <span className="text-[var(--culina-accent-gold-text)]">{gameProgress.totalGameXp} XP</span>
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={gameProgress.soundEnabled}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              gameProgress.soundEnabled
                ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)]'
            }`}
          >
            {gameProgress.soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            <span>
              {gameProgress.soundEnabled ? 'Sonidos activados' : 'Sonidos silenciados'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleReduceAnimations}
            aria-pressed={gameProgress.reduceAnimations}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              gameProgress.reduceAnimations
                ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)]'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {gameProgress.reduceAnimations
                ? 'Animaciones reducidas'
                : 'Animaciones fluidas'}
            </span>
          </button>
        </div>
      </section>

      {/* Featured Daily Challenge */}
      <section className="culina-card-elevated overflow-hidden rounded-3xl border border-[var(--culina-border-gold)] lg:grid lg:grid-cols-12">
        <div className="lg:order-2 lg:col-span-5">
          <DishMedia
            image={daily.scenario.image}
            illustrationKey={daily.scenario.illustrationKey}
            category={daily.scenario.category}
            alt={daily.scenario.title}
            className="aspect-[16/10] w-full lg:h-full"
          />
        </div>

        <div className="flex flex-col justify-between bg-[var(--culina-bg-gold-soft)]/60 p-6 sm:p-8 lg:order-1 lg:col-span-7">
          <div className="space-y-3">
            <p className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${dailyTheme.accentTextClass} tabular-nums`}>
              <Sparkles className="h-4 w-4" />
              <span>
                Desafío diario · {daily.gameDef.title} ·{' '}
                {DIFFICULTY_LABELS[daily.scenario.difficulty]}
              </span>
            </p>
            <h2 className="font-display text-2xl font-semibold leading-snug text-[var(--culina-text-primary)] sm:text-3xl">
              {daily.scenario.title}
            </h2>
            <p className="text-[15px] leading-relaxed text-[var(--culina-text-secondary)]">
              {daily.scenario.subtitle}. {daily.gameDef.tagline}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() =>
                onStartGame({
                  gameId: daily.scenario.gameId,
                  fixedScenario: daily.scenario,
                  isDailyChallenge: true,
                })
              }
              className="culina-btn-primary inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3 text-[15px] font-semibold sm:w-auto whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>
                {isDailyDone ? 'Volver a jugar desafío' : 'Jugar desafío de hoy'}
              </span>
            </button>

            <p className="text-sm font-semibold text-[var(--culina-accent-gold-text)] tabular-nums">
              {isDailyDone
                ? `Completado hoy · Récord: ${gameProgress.dailyBestScore} pts`
                : `+${DAILY_CHALLENGE_BONUS_XP} XP extra hoy · Récord: ${gameProgress.dailyBestScore} pts`}
            </p>
          </div>
        </div>
      </section>

      {/* Six Mini-Games with Distinct Visual Identity */}
      <section data-guide-target="play-modes" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--culina-text-primary)] sm:text-3xl">
              Modos de cocina
            </h2>
            <p className="mt-1 text-sm text-[var(--culina-text-muted)]">
              Partidas por etapas cortas y enfocadas en decisiones reales.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {GAME_DEFINITIONS.map((game) => {
            const Icon = GAME_ICON[game.id];
            const theme = GAME_VISUAL_THEMES[game.id];
            const scenarios = getScenariosForGame(game.id, false);
            const completedCount = scenarios.filter((s) =>
              gameProgress.completedScenarioIds.includes(s.id)
            ).length;
            const bestScore = gameProgress.bestScoreByGame[game.id] ?? 0;
            const recommended = getRecommendedDifficulty(
              game.id,
              gameProgress,
              userProgress
            );

            return (
              <div
                key={game.id}
                className={`culina-card-elevated flex flex-col justify-between overflow-hidden rounded-3xl border ${theme.borderTintClass}`}
              >
                <div>
                  <div className={`flex items-center justify-between gap-3 ${theme.bandBgClass} px-5 py-4`}>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold uppercase tracking-wide ${theme.accentTextClass}`}>
                        {game.categoryFocus}
                      </p>
                      <h3 className="mt-0.5 font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                        {game.title}
                      </h3>
                    </div>
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${theme.iconBgClass} ${theme.iconTextClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>

                  <div className="space-y-2 p-5 pb-3">
                    <p className="text-[15px] font-medium leading-relaxed text-[var(--culina-text-primary)]">
                      {game.tagline}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--culina-text-muted)]">
                      {game.mechanicSummary}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 border-t border-[var(--culina-border)] px-5 py-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--culina-text-muted)] tabular-nums sm:text-sm">
                    <span>
                      {completedCount}/{scenarios.length} completados
                    </span>
                    <span className={theme.accentTextClass}>
                      {bestScore > 0
                        ? `Récord ${bestScore} pts`
                        : `Sugerido: ${DIFFICULTY_LABELS[recommended]}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onStartGame({
                        gameId: game.id,
                        difficulty: recommended,
                        isDailyChallenge: false,
                      })
                    }
                    className="culina-btn-primary inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Jugar</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Unlockable Special Challenge */}
      {specialChallenge && (
        <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] p-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-danger-text)]">
              Desafío especial desbloqueable
            </p>
            <h2 className="font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
              {specialChallenge.title}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--culina-text-secondary)]">
              {isSpecialUnlocked
                ? specialChallenge.subtitle
                : `Completá ${Math.max(0, 4 - gameProgress.completedScenarioIds.length)} desafíos más para habilitar este servicio especial de cocina.`}
            </p>
          </div>

          {isSpecialUnlocked ? (
            <button
              type="button"
              onClick={() =>
                onStartGame({
                  gameId: specialChallenge.gameId,
                  fixedScenario: specialChallenge,
                  isDailyChallenge: false,
                })
              }
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[var(--culina-accent-danger)] px-6 py-3 text-sm font-semibold text-[var(--culina-accent-on-danger)] transition-colors hover:opacity-90 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Jugar especial</span>
            </button>
          ) : (
            <span className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-elevated)] px-4 py-2 text-sm font-semibold text-[var(--culina-accent-danger-text)] tabular-nums whitespace-nowrap">
              <Lock className="h-4 w-4" />
              <span>{gameProgress.completedScenarioIds.length}/4 desafíos</span>
            </span>
          )}
        </section>
      )}

      {/* Reachable Goals & Utensils/Rewards */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]/60 p-5 sm:p-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
              Objetivos alcanzables
            </h2>
            <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">
              Metas a tu ritmo, sin perder avances por descansar.
            </p>
          </div>

          <div className="space-y-4">
            {goals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.current / goal.target) * 100));
              return (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span
                      className={`inline-flex items-center gap-2 font-semibold ${
                        goal.completed ? 'text-[var(--culina-accent-primary)]' : 'text-[var(--culina-text-primary)]'
                      }`}
                    >
                      {goal.completed && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--culina-accent-primary)]" />}
                      <span>{goal.title}</span>
                    </span>
                    <span className="shrink-0 font-bold text-[var(--culina-accent-primary)] tabular-nums">
                      {goal.current}/{goal.target}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--culina-bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--culina-accent-primary)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="culina-card-elevated space-y-4 rounded-3xl border p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[var(--culina-text-primary)]">
              <Award className="h-5 w-5 text-[var(--culina-accent-gold)]" />
              <span>Utensilios, títulos e insignias</span>
            </h2>
            <span className="text-sm font-bold text-[var(--culina-accent-gold-text)] tabular-nums">
              {unlockedRewardsCount}/{GAME_REWARDS.length}
            </span>
          </div>

          <div className="divide-y divide-[var(--culina-border)]">
            {GAME_REWARDS.map((reward) => {
              const unlocked = gameProgress.unlockedRewardIds.includes(reward.id);
              return (
                <div
                  key={reward.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                      {GAME_REWARD_KIND_LABELS[reward.kind]}
                    </p>
                    <p
                      className={`text-[15px] font-semibold ${
                        unlocked ? 'text-[var(--culina-text-primary)]' : 'text-[var(--culina-text-muted)]'
                      }`}
                    >
                      {reward.title}
                    </p>
                    <p className="text-sm text-[var(--culina-text-muted)]">{reward.description}</p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold whitespace-nowrap ${
                      unlocked ? 'text-[var(--culina-accent-primary)]' : 'text-[var(--culina-text-muted)]'
                    }`}
                  >
                    {unlocked ? 'Obtenido' : reward.requirementLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Study-Linked Challenges + Kitchen Progress */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
              Conectados con tus recetas
            </h2>
            <p className="mt-1 text-sm text-[var(--culina-text-muted)]">
              Practicá técnicas reales vinculadas a tus recetas en estudio sin alterar su evaluación oficial.
            </p>
          </div>

          <div className="culina-card-elevated divide-y divide-[var(--culina-border)] overflow-hidden rounded-3xl border">
            {studyLinkedScenarios.map((scenario) => {
              const linkedRecipe = RECIPES.find(
                (r) => r.id === scenario.linkedRecipeId
              );
              const record = gameProgress.recordsByScenario[scenario.id];
              const gameDef = GAME_DEFINITIONS.find((g) => g.id === scenario.gameId);
              const sTheme = GAME_VISUAL_THEMES[scenario.gameId];

              return (
                <div
                  key={scenario.id}
                  className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className={`text-xs font-bold uppercase tracking-wide ${sTheme.accentTextClass}`}>
                      {gameDef?.shortTitle} · {DIFFICULTY_LABELS[scenario.difficulty]}
                      {linkedRecipe ? ` · ${linkedRecipe.title}` : ''}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-[var(--culina-text-primary)]">
                      {scenario.title}
                    </h3>
                    {record && (
                      <p className="mt-0.5 text-sm font-medium text-[var(--culina-accent-primary)] tabular-nums">
                        Mejor marca: {record.bestScore} pts
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onStartGame({
                        gameId: scenario.gameId,
                        fixedScenario: scenario,
                        isDailyChallenge: false,
                      })
                    }
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--culina-text-primary)] transition-colors hover:border-[var(--culina-accent-primary)] whitespace-nowrap"
                  >
                    Practicar
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/75 p-5 sm:p-6 lg:col-span-5">
          <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
            Progreso por cocina
          </h2>
          <div className="space-y-4">
            {categoryGameStats.map((cat) => {
              const catTheme = CATEGORY_VISUAL_THEMES[cat.category];
              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm tabular-nums">
                    <span className="font-semibold text-[var(--culina-text-primary)]">{cat.label}</span>
                    <span className={`font-semibold ${catTheme.accentText}`}>
                      {cat.completed}/{cat.total} ({cat.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--culina-bg-elevated)]">
                    <div
                      className={`h-full rounded-full transition-all ${catTheme.accentBar}`}
                      style={{ width: `${cat.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
