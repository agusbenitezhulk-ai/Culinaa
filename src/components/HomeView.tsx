import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Box,
  ChefHat,
  Dumbbell,
  Flame,
  MessageSquare,
  Play,
  ShoppingBasket,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import { BOOKS, CATEGORY_LABELS, LESSONS, RECIPES } from '../data/culinaData';
import { Book, Lesson, Recipe, UserProgress } from '../types/culina';
import {
  areRecipeLessonsCompleted,
  getBookMasteryStats,
  getGlobalMasteryStats,
  getRecipeMasteryStatus,
} from '../utils/mastery';
import { CATEGORY_VISUAL_THEMES } from '../utils/gameTheme';
import { getAcademicRankInfo } from '../utils/academyStorage';
import { getLevelInfo } from '../utils/storage';
import { DishMedia } from './DishMedia';
import { ProfessorAvatar } from './ProfessorAvatar';
import { ThemeOrnamentDivider } from './theme/ThemeOrnamentDivider';
import { CulinaThemePreferences } from '../types/theme';

interface HomeViewProps {
  progress: UserProgress;
  gymXp?: number;
  academicPrestige?: number;
  passedBookExamIds?: string[];
  dishOfTheDay?: Recipe | null;
  lastCookedRecipe?: Recipe | null;
  onStartLesson: (lesson: Lesson) => void;
  onStartFinalEvaluation: (recipe: Recipe) => void;
  onStartBookFinalExam?: (book: Book) => void;
  onOpenRecipe: (recipe: Recipe, initialAction?: 'listen' | 'cook') => void;
  onOpenBook: (book: Book) => void;
  onGoToBooks: () => void;
  onOpenProfessor?: () => void;
  onGoToGym?: () => void;
  onOpenShoppingList?: () => void;
  kitchenStyleName?: string;
  kitchenLevel?: number;
  kitchenObjectsCount?: number;
  onOpenKitchen3D?: () => void;
  themePrefs?: CulinaThemePreferences;
}

export const HomeView: React.FC<HomeViewProps> = ({
  progress,
  gymXp = 0,
  academicPrestige = 0,
  passedBookExamIds = [],
  dishOfTheDay = null,
  lastCookedRecipe = null,
  onStartLesson,
  onStartFinalEvaluation,
  onStartBookFinalExam,
  onOpenRecipe,
  onOpenBook,
  onGoToBooks,
  onOpenProfessor,
  onGoToGym,
  onOpenShoppingList,
  kitchenStyleName = 'Hogareña y Familiar',
  kitchenLevel = 1,
  kitchenObjectsCount = 0,
  onOpenKitchen3D,
  themePrefs,
}) => {
  const levelInfo = getLevelInfo(progress.xp);
  const rankInfo = getAcademicRankInfo(academicPrestige);
  const completedSet = new Set(progress.completedLessonIds);
  const pendingLessons = LESSONS.filter((l) => !completedSet.has(l.id));
  const nextLesson = pendingLessons[0] || LESSONS[0];
  const hasPendingLesson = pendingLessons.length > 0;
  const globalStats = getGlobalMasteryStats(progress);

  const evaluationReadyRecipes = useMemo(
    () =>
      RECIPES.filter((recipe) => {
        const status = getRecipeMasteryStatus(recipe.id, progress);
        return status === 'en_aprendizaje' && areRecipeLessonsCompleted(recipe.id, progress);
      }),
    [progress]
  );

  const approvedRecipesToCook = useMemo(() => {
    return RECIPES.filter(
      (r) => getRecipeMasteryStatus(r.id, progress) === 'dominada'
    );
  }, [progress]);

  const activeDishOfTheDay = useMemo(() => {
    if (
      dishOfTheDay &&
      approvedRecipesToCook.some((r) => r.id === dishOfTheDay.id)
    ) {
      return dishOfTheDay;
    }
    return approvedRecipesToCook[0] || null;
  }, [approvedRecipesToCook, dishOfTheDay]);

  const remainingApprovedRecipes = useMemo(() => {
    if (!activeDishOfTheDay) return approvedRecipesToCook;
    return approvedRecipesToCook.filter((r) => r.id !== activeDishOfTheDay.id);
  }, [activeDishOfTheDay, approvedRecipesToCook]);

  const fallbackFocusEvaluationRecipe = !hasPendingLesson
    ? evaluationReadyRecipes[0]
    : undefined;
  const fallbackHeroRecipe =
    fallbackFocusEvaluationRecipe ||
    RECIPES.find((r) => r.id === nextLesson.recipeId) ||
    RECIPES[0];

  const heroCategory = activeDishOfTheDay
    ? activeDishOfTheDay.category
    : fallbackHeroRecipe?.category || nextLesson.category;
  const heroTheme = CATEGORY_VISUAL_THEMES[heroCategory];

  const handleFallbackPrimaryAction = () => {
    if (fallbackFocusEvaluationRecipe) {
      onStartFinalEvaluation(fallbackFocusEvaluationRecipe);
      return;
    }
    onStartLesson(nextLesson);
  };

  const recommendedBooks = useMemo(() => {
    return BOOKS.map((book) => getBookMasteryStats(book, progress))
      .sort((a, b) => {
        const aScore = a.learningCount > 0 ? 2 : a.dominatedPct < 100 ? 1 : 0;
        const bScore = b.learningCount > 0 ? 2 : b.dominatedPct < 100 ? 1 : 0;
        if (bScore !== aScore) return bScore - aScore;
        return a.dominatedPct - b.dominatedPct;
      })
      .slice(0, 3);
  }, [progress]);

  const readyBookFinalExams = useMemo(() => {
    const passedSet = new Set(passedBookExamIds);
    return BOOKS.filter((book) => {
      if (passedSet.has(book.id)) return false;
      const stats = getBookMasteryStats(book, progress);
      return stats.totalRecipes > 0 && stats.dominatedCount === stats.totalRecipes;
    });
  }, [passedBookExamIds, progress]);

  const userInitial = (progress.userName.trim()[0] || 'C').toUpperCase();

  return (
    <div className="space-y-9 sm:space-y-11">
      {/* Editorial User Card */}
      <section
        data-guide-target="home-user-card"
        className="culina-hero-card relative overflow-hidden rounded-3xl border p-6 sm:p-8"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--culina-hero-highlight)]/45 bg-[var(--culina-hero-text)]/10 font-display text-2xl font-semibold text-[var(--culina-hero-highlight)] shadow-inner sm:h-16 sm:w-16 sm:text-3xl">
              {userInitial}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--culina-hero-highlight)]">
                Tu cocina de hoy · {rankInfo.current.title}
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[var(--culina-hero-text)] sm:text-4xl">
                Hola, {progress.userName}
              </h1>
              <p className="mt-1 text-xs font-medium text-[var(--culina-hero-text)]/80">
                Nivel {levelInfo.level} · {levelInfo.title}
              </p>
            </div>
          </div>

          {hasPendingLesson && (
            <button
              type="button"
              onClick={() => onStartLesson(nextLesson)}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-[var(--culina-hero-highlight)]/35 bg-[var(--culina-hero-text)]/10 px-4 py-2 text-xs font-semibold text-[var(--culina-hero-text)] transition-colors hover:bg-[var(--culina-hero-text)]/20 sm:self-auto"
            >
              <BookOpen className="h-4 w-4 text-[var(--culina-hero-highlight)]" />
              <span>Siguiente clase: {nextLesson.title}</span>
            </button>
          )}
        </div>

        {/* Metrics Strip */}
        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[var(--culina-hero-text)]/15 pt-5">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--culina-hero-text)]/80">
              <Sparkles className="h-3.5 w-3.5 text-[var(--culina-hero-highlight)]" />
              <span>Experiencia</span>
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-[var(--culina-hero-highlight)] tabular-nums sm:text-xl">
              {progress.xp} XP
            </p>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--culina-hero-text)]/80">
              <Flame className="h-3.5 w-3.5 text-[var(--culina-hero-highlight)]" />
              <span>Racha</span>
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-[var(--culina-hero-text)] tabular-nums sm:text-xl">
              {progress.streakDays} {progress.streakDays === 1 ? 'día' : 'días'}
            </p>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--culina-hero-text)]/80">
              <Award className="h-3.5 w-3.5 text-[var(--culina-hero-text)]/85" />
              <span>Prestigio</span>
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-[var(--culina-hero-text)] tabular-nums sm:text-xl">
              {academicPrestige} pts
            </p>
          </div>
        </div>

        {/* Mastery Progress Bar */}
        <div className="mt-5 space-y-2 border-t border-[var(--culina-hero-text)]/15 pt-4">
          <div className="flex items-center justify-between text-xs text-[var(--culina-hero-text)]/85 tabular-nums sm:text-sm">
            <span className="font-medium">Dominio del recetario</span>
            <span className="font-bold text-[var(--culina-hero-highlight)]">
              {globalStats.dominatedPct}% ({globalStats.dominatedCount}/{globalStats.totalRecipes} dominadas)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--culina-hero-text)]/15">
            <div
              className="h-full rounded-full bg-[var(--culina-hero-highlight)] transition-all duration-300"
              style={{ width: `${globalStats.dominatedPct}%` }}
            />
          </div>
        </div>
      </section>

      {themePrefs && (
        <ThemeOrnamentDivider prefs={themePrefs} label="Mesa y Oficio" />
      )}

      {/* Primary Hero Card: El Plato del Día (from learned recipes) or fallback starter */}
      {activeDishOfTheDay ? (
        <section
          data-guide-target="home-dish-of-day"
          className="culina-card-elevated overflow-hidden rounded-3xl border border-[var(--culina-border-accent)] lg:grid lg:grid-cols-12"
        >
          <button
            type="button"
            onClick={() => onOpenRecipe(activeDishOfTheDay)}
            aria-label={`Ver el plato del día: ${activeDishOfTheDay.title}`}
            className="block w-full overflow-hidden text-left lg:order-2 lg:col-span-6"
          >
            <DishMedia
              image={activeDishOfTheDay.image}
              illustrationKey={activeDishOfTheDay.illustrationKey}
              category={activeDishOfTheDay.category}
              alt={activeDishOfTheDay.title}
              className="aspect-[4/3] w-full transition-transform duration-500 hover:scale-[1.02] lg:h-full"
            />
          </button>

          <div
            className={`flex flex-col justify-between ${heroTheme.surfaceBg} p-6 sm:p-8 lg:order-1 lg:col-span-6`}
          >
            <div className="space-y-3">
              <p
                className={`text-xs font-bold uppercase tracking-[0.12em] ${heroTheme.accentText} tabular-nums`}
              >
                El plato del día · {CATEGORY_LABELS[activeDishOfTheDay.category]} ·{' '}
                {activeDishOfTheDay.prepTimeMin + activeDishOfTheDay.cookTimeMin} min
              </p>
              <h2 className="font-display text-2xl font-semibold leading-snug text-[var(--culina-text-primary)] sm:text-3xl">
                {activeDishOfTheDay.title}
              </h2>
              <p className="text-[15px] leading-relaxed text-[var(--culina-text-secondary)]">
                {activeDishOfTheDay.subtitle}
              </p>
              <p className="text-xs font-medium text-[var(--culina-text-muted)]">
                {lastCookedRecipe && lastCookedRecipe.id !== activeDishOfTheDay.id
                  ? `Sugerencia rotada para hoy tras cocinar "${lastCookedRecipe.title}".`
                  : 'Selección diaria dentro de tus recetas aprendidas, renovada cada día sin repetirse.'}
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenRecipe(activeDishOfTheDay, 'cook')}
                className="culina-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold active:scale-[0.99] sm:flex-initial whitespace-nowrap"
              >
                <ChefHat className="h-4 w-4" />
                <span>Preparar ahora</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenRecipe(activeDishOfTheDay, 'listen')}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-5 py-3 text-sm font-semibold text-[var(--culina-text-primary)] transition-colors hover:border-[var(--culina-accent-primary)] sm:flex-initial whitespace-nowrap"
              >
                <Volume2 className="h-4 w-4 text-[var(--culina-accent-primary)]" />
                <span>Escuchar</span>
              </button>

              {remainingApprovedRecipes.length === 0 && onOpenShoppingList && (
                <button
                  type="button"
                  onClick={onOpenShoppingList}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] px-4 py-3 text-xs font-semibold text-[var(--culina-accent-primary)] hover:border-[var(--culina-accent-primary)] whitespace-nowrap"
                >
                  <ShoppingBasket className="h-4 w-4 text-[var(--culina-accent-primary)]" />
                  <span>Lista de compras</span>
                </button>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section
          data-guide-target="home-dish-of-day"
          className="culina-card-elevated overflow-hidden rounded-3xl border lg:grid lg:grid-cols-12"
        >
          <button
            type="button"
            onClick={() => fallbackHeroRecipe && onOpenRecipe(fallbackHeroRecipe)}
            aria-label={`Ver receta ${fallbackHeroRecipe?.title || nextLesson.title}`}
            className="block w-full overflow-hidden text-left lg:order-2 lg:col-span-6"
          >
            <DishMedia
              image={fallbackHeroRecipe?.image}
              illustrationKey={fallbackHeroRecipe?.illustrationKey}
              category={heroCategory}
              alt={fallbackHeroRecipe?.title || nextLesson.title}
              className="aspect-[4/3] w-full transition-transform duration-500 hover:scale-[1.02] lg:h-full"
            />
          </button>

          <div
            className={`flex flex-col justify-between ${heroTheme.surfaceBg} p-6 sm:p-8 lg:order-1 lg:col-span-6`}
          >
            <div className="space-y-3">
              <p
                className={`text-xs font-bold uppercase tracking-wide ${heroTheme.accentText} tabular-nums`}
              >
                {fallbackFocusEvaluationRecipe
                  ? `Evaluación final · ${CATEGORY_LABELS[fallbackFocusEvaluationRecipe.category]}`
                  : `${CATEGORY_LABELS[nextLesson.category]} · ${nextLesson.estimatedMinutes} min`}
              </p>
              <h2 className="font-display text-2xl font-semibold leading-snug text-[var(--culina-text-primary)] sm:text-3xl">
                {fallbackFocusEvaluationRecipe
                  ? fallbackFocusEvaluationRecipe.title
                  : nextLesson.title}
              </h2>
              <p className="text-[15px] leading-relaxed text-[var(--culina-text-secondary)]">
                {fallbackFocusEvaluationRecipe
                  ? 'Ya completaste las lecciones de esta receta. Rinde la evaluación final para dominarla.'
                  : nextLesson.subtitle}
              </p>
            </div>

            <div className="mt-7">
              <button
                type="button"
                onClick={handleFallbackPrimaryAction}
                className="culina-btn-primary inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3 text-[15px] font-semibold active:scale-[0.99] sm:w-auto whitespace-nowrap"
              >
                {fallbackFocusEvaluationRecipe ? (
                  <Trophy className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
                <span>Continuar aprendiendo</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Remaining Approved Recipes Ready to Listen & Cook */}
      {remainingApprovedRecipes.length > 0 && (
        <section className="space-y-5 rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]/55 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                Tu repertorio dominado · {approvedRecipesToCook.length}{' '}
                {approvedRecipesToCook.length === 1 ? 'receta lista' : 'recetas listas'}
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)] sm:text-3xl">
                Listas para escuchar y preparar
              </h2>
            </div>

            {onOpenShoppingList && (
              <button
                type="button"
                onClick={onOpenShoppingList}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--culina-accent-primary)] hover:border-[var(--culina-accent-primary)] whitespace-nowrap"
              >
                <ShoppingBasket className="h-4 w-4 text-[var(--culina-accent-primary)]" />
                <span>Lista de compras</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {remainingApprovedRecipes.map((recipe) => {
              const catTheme = CATEGORY_VISUAL_THEMES[recipe.category];
              return (
                <article
                  key={recipe.id}
                  className="culina-card-elevated group flex flex-col justify-between overflow-hidden rounded-3xl border transition-colors hover:border-[var(--culina-accent-primary)]"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(recipe)}
                      className="block w-full overflow-hidden text-left"
                    >
                      <DishMedia
                        image={recipe.image}
                        illustrationKey={recipe.illustrationKey}
                        category={recipe.category}
                        alt={recipe.title}
                        className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    </button>

                    <div className="p-5 pb-4">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
                        <span className={catTheme.accentText}>
                          {CATEGORY_LABELS[recipe.category]} · {recipe.difficulty}
                        </span>
                        <span className="text-[var(--culina-text-muted)]">
                          {recipe.prepTimeMin + recipe.cookTimeMin} min · {recipe.servings} porc.
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenRecipe(recipe)}
                        className="mt-1.5 block text-left"
                      >
                        <h3 className="font-display text-xl font-semibold leading-snug text-[var(--culina-text-primary)] group-hover:text-[var(--culina-accent-primary)] sm:text-2xl">
                          {recipe.title}
                        </h3>
                      </button>

                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--culina-text-muted)]">
                        {recipe.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/70 px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(recipe, 'listen')}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--culina-text-primary)] transition-colors hover:border-[var(--culina-accent-primary)] whitespace-nowrap"
                    >
                      <Volume2 className="h-4 w-4 text-[var(--culina-accent-primary)]" />
                      <span>Escuchar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenRecipe(recipe, 'cook')}
                      className="culina-btn-primary inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
                    >
                      <ChefHat className="h-4 w-4" />
                      <span>Preparar</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Professor Culina & Culinary Gym Editorial Strip */}
      {(onOpenProfessor || onGoToGym) && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {onOpenProfessor && (
            <button
              type="button"
              onClick={onOpenProfessor}
              className="group flex items-center gap-4 rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]/70 p-5 text-left transition-colors hover:border-[var(--culina-accent-primary)]"
            >
              <ProfessorAvatar size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                  Mentor con IA y memoria
                </p>
                <h2 className="mt-0.5 font-display text-xl font-semibold text-[var(--culina-text-primary)] group-hover:text-[var(--culina-accent-primary)]">
                  El Profesor de Culina
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                  Conversación libre sobre ciencia culinaria, técnicas y errores frecuentes.
                </p>
              </div>
              <MessageSquare className="h-5 w-5 shrink-0 text-[var(--culina-accent-primary)]" />
            </button>
          )}

          {onGoToGym && (
            <button
              type="button"
              onClick={onGoToGym}
              className="group flex items-center gap-4 rounded-3xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)]/75 p-5 text-left transition-colors hover:border-[var(--culina-accent-gold)]"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--culina-bg-elevated)] text-[var(--culina-accent-gold-text)] shadow-sm">
                <Dumbbell className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)] tabular-nums">
                  9 disciplinas · {gymXp} XP Gimnasio
                </p>
                <h2 className="mt-0.5 font-display text-xl font-semibold text-[var(--culina-text-primary)] group-hover:text-[var(--culina-accent-gold-text)]">
                  Gimnasio Culinario
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                  Entrená cortes, emulsiones, cocciones y seguridad con experimentos guiados.
                </p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-[var(--culina-accent-gold-text)]" />
            </button>
          )}
        </section>
      )}

      {/* Mi Cocina 3D Entry Card */}
      {onOpenKitchen3D && (
        <section data-guide-target="home-kitchen-3d">
          <button
            type="button"
            onClick={onOpenKitchen3D}
            className="culina-card-elevated group flex w-full items-center justify-between gap-4 rounded-3xl border p-5 text-left transition-colors hover:border-[var(--culina-accent-primary)] sm:p-6"
          >
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--culina-hero-from)] text-[var(--culina-hero-highlight)] shadow-sm">
                <Box className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)] tabular-nums">
                  Espacio personal 3D · Nivel {kitchenLevel} · {kitchenObjectsCount} objetos
                </p>
                <h2 className="mt-0.5 font-display text-xl font-semibold text-[var(--culina-text-primary)] group-hover:text-[var(--culina-accent-primary)]">
                  Mi Cocina 3D · {kitchenStyleName}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                  Explorá y personalizá tu cocina en 3D con estilos, equipamiento y logros desbloqueados.
                </p>
              </div>
            </div>
            <span className="culina-btn-primary inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold">
              <span>Abrir 3D</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </section>
      )}

      {/* Pending Evaluations (Recipes & Book Finals) */}
      {(evaluationReadyRecipes.length > 0 ||
        (readyBookFinalExams.length > 0 && Boolean(onStartBookFinalExam))) && (
        <section
          data-guide-target="home-pending-evals"
          className="space-y-4 rounded-3xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)]/70 p-5 sm:p-6"
        >
          <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)] sm:text-2xl">
            Listas para evaluación final
          </h2>
          <div className="divide-y divide-[var(--culina-border)] overflow-hidden rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]">
            {readyBookFinalExams.map((book) => (
              <div
                key={book.id}
                className="flex items-center justify-between gap-4 bg-[var(--culina-bg-accent-soft)]/45 p-4"
              >
                <button
                  type="button"
                  onClick={() => onOpenBook(book)}
                  className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                >
                  <DishMedia
                    image={book.coverImage}
                    category={book.category}
                    alt={book.title}
                    className="h-16 w-18 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                      Examen final del libro completo
                    </p>
                    <h3 className="truncate text-[15px] font-semibold text-[var(--culina-text-primary)]">
                      {book.title}
                    </h3>
                  </div>
                </button>
                {onStartBookFinalExam && (
                  <button
                    type="button"
                    onClick={() => onStartBookFinalExam(book)}
                    className="culina-btn-primary min-h-[44px] shrink-0 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap"
                  >
                    Rendir libro
                  </button>
                )}
              </div>
            ))}
            {evaluationReadyRecipes.map((recipe) => (
              <div
                key={recipe.id}
                className="flex items-center justify-between gap-4 p-4"
              >
                <button
                  type="button"
                  onClick={() => onOpenRecipe(recipe)}
                  className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                >
                  <DishMedia
                    image={recipe.image}
                    illustrationKey={recipe.illustrationKey}
                    category={recipe.category}
                    alt={recipe.title}
                    className="h-16 w-18 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--culina-accent-gold-text)]">
                      {CATEGORY_LABELS[recipe.category]}
                    </p>
                    <h3 className="truncate text-[15px] font-semibold text-[var(--culina-text-primary)]">
                      {recipe.title}
                    </h3>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onStartFinalEvaluation(recipe)}
                  className="culina-btn-primary min-h-[44px] shrink-0 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap"
                >
                  Evaluar
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommended Books (Compact shelf at the bottom) */}
      <section data-guide-target="home-books-strip" className="space-y-3.5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[var(--culina-text-secondary)] sm:text-xl">
            Libros recomendados
          </h2>
          <button
            type="button"
            onClick={onGoToBooks}
            className="inline-flex min-h-[38px] items-center gap-1 text-xs font-semibold text-[var(--culina-accent-primary)] hover:text-[var(--culina-accent-primary-hover)] whitespace-nowrap shrink-0 sm:text-sm"
          >
            <span>Explorar todos</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {recommendedBooks.map((stats) => {
            const catTheme = CATEGORY_VISUAL_THEMES[stats.book.category];
            return (
              <button
                key={stats.book.id}
                type="button"
                onClick={() => onOpenBook(stats.book)}
                className="culina-card-elevated group flex items-center gap-3 overflow-hidden rounded-2xl border p-3 text-left transition-colors hover:border-[var(--culina-accent-primary)]"
              >
                <DishMedia
                  image={stats.book.coverImage}
                  category={stats.book.category}
                  alt={stats.book.title}
                  className="h-16 w-16 shrink-0 rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-display text-base font-semibold text-[var(--culina-text-primary)] group-hover:text-[var(--culina-accent-primary)]">
                    {stats.book.title}
                  </h3>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-[var(--culina-text-muted)] tabular-nums">
                    <span>
                      {stats.dominatedCount}/{stats.totalRecipes} dominadas
                    </span>
                    <span className={catTheme.accentText}>{stats.dominatedPct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
                    <div
                      className={`h-full rounded-full transition-all ${catTheme.accentBar}`}
                      style={{ width: `${stats.dominatedPct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
