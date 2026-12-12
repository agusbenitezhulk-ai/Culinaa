import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Circle,
  Clock,
  Dumbbell,
  Lock,
  Play,
  ShoppingBasket,
  Trophy,
} from 'lucide-react';
import { BOOKS, CATEGORY_LABELS, LESSONS, RECIPES } from '../data/culinaData';
import { CULINARY_SKILLS } from '../data/culinarySkillsData';
import { getStageCountForDifficulty } from '../data/recipeExamsData';
import { Book, Lesson, Recipe, UserProgress } from '../types/culina';
import { GymProgress } from '../types/gym';
import { CATEGORY_VISUAL_THEMES } from '../utils/gameTheme';
import {
  areRecipeLessonsCompleted,
  getBookMasteryStats,
  getRecipeMasteryStatus,
  MASTERY_STATUS_LABELS,
} from '../utils/mastery';
import { DishMedia } from './DishMedia';

interface BooksViewProps {
  progress: UserProgress;
  gymProgress?: GymProgress;
  passedBookExamIds?: string[];
  selectedBook: Book | null;
  onSelectBook: (book: Book | null) => void;
  onStartLesson: (lesson: Lesson) => void;
  onStartFinalEvaluation: (recipe: Recipe) => void;
  onStartBookFinalExam?: (book: Book) => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onGoToGym?: () => void;
  onOpenShoppingList?: () => void;
}

type BookFilter = 'all' | 'in_progress' | 'completed' | 'not_started';

export const BooksView: React.FC<BooksViewProps> = ({
  progress,
  gymProgress,
  passedBookExamIds = [],
  selectedBook,
  onSelectBook,
  onStartLesson,
  onStartFinalEvaluation,
  onStartBookFinalExam,
  onOpenRecipe,
  onGoToGym,
  onOpenShoppingList,
}) => {
  const [filter, setFilter] = useState<BookFilter>('all');

  const booksWithStats = useMemo(
    () => BOOKS.map((book) => getBookMasteryStats(book, progress)),
    [progress]
  );

  const filteredBooks = booksWithStats.filter((stats) => {
    if (filter === 'completed') {
      return stats.totalRecipes > 0 && stats.dominatedCount === stats.totalRecipes;
    }
    if (filter === 'in_progress') {
      return (
        stats.dominatedCount < stats.totalRecipes &&
        (stats.dominatedCount > 0 || stats.learningCount > 0)
      );
    }
    if (filter === 'not_started') {
      return stats.dominatedCount === 0 && stats.learningCount === 0;
    }
    return true;
  });

  if (selectedBook) {
    const bookRecipes = RECIPES.filter((r) => r.bookId === selectedBook.id);
    const bookLessons = LESSONS.filter((l) => l.bookId === selectedBook.id);
    const stats = getBookMasteryStats(selectedBook, progress);
    const catTheme = CATEGORY_VISUAL_THEMES[selectedBook.category];

    return (
      <div className="space-y-8">
        <button
          type="button"
          onClick={() => onSelectBook(null)}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a Libros</span>
        </button>

        {/* Book Header */}
        <section className="culina-card-elevated overflow-hidden rounded-3xl border lg:grid lg:grid-cols-12">
          <DishMedia
            image={selectedBook.coverImage}
            category={selectedBook.category}
            alt={selectedBook.title}
            className="aspect-[4/3] w-full lg:col-span-5 lg:h-full"
          />
          <div className={`flex flex-col justify-between ${catTheme.surfaceBg} p-6 sm:p-8 lg:col-span-7`}>
            <div>
              <p className={`text-xs font-bold uppercase tracking-wide ${catTheme.accentText} tabular-nums`}>
                {CATEGORY_LABELS[selectedBook.category]} · {stats.totalRecipes} recetas
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--culina-text-primary)]">
                {selectedBook.title}
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--culina-text-secondary)]">
                {selectedBook.description}
              </p>
            </div>

            <div className="mt-6 space-y-2 border-t border-[var(--culina-border)] pt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[var(--culina-text-secondary)]">Dominio del libro</span>
                <span className="font-bold text-[var(--culina-text-primary)] tabular-nums">
                  {stats.dominatedPct}% ({stats.dominatedCount}/{stats.totalRecipes} dominadas)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--culina-bg-elevated)]">
                <div
                  className={`h-full rounded-full transition-all ${catTheme.accentBar}`}
                  style={{ width: `${stats.dominatedPct}%` }}
                />
              </div>
              <p className="pt-1 text-sm text-[var(--culina-text-muted)] tabular-nums">
                {stats.learningCount} en aprendizaje · {stats.pendingCount}{' '}
                {stats.pendingCount === 1 ? 'pendiente' : 'pendientes'}
              </p>
            </div>
          </div>
        </section>

        {/* Linked Culinary Gym Skills */}
        {onGoToGym && (() => {
          const linkedSkills = CULINARY_SKILLS.filter((s) =>
            s.relatedBookIds.includes(selectedBook.id)
          );
          const avgPrep =
            gymProgress && linkedSkills.length > 0
              ? Math.round(
                  linkedSkills.reduce(
                    (acc, s) => acc + (gymProgress.skillStats[s.id]?.masteryPct || 0),
                    0
                  ) / linkedSkills.length
                )
              : null;

          return (
            <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/75 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)] tabular-nums">
                  Habilidades transferibles del libro
                  {avgPrep !== null && ` · Base técnica en Gimnasio: ${avgPrep}%`}
                </p>
                <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">
                  Este libro trabaja principalmente:{' '}
                  <strong className="text-[var(--culina-text-primary)]">
                    {linkedSkills.map((s) => s.title).join(', ')}
                  </strong>
                  . Entrenarlas aporta preparación real para tus exámenes.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToGym}
                className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--culina-accent-primary)] hover:border-[var(--culina-accent-primary)] whitespace-nowrap"
              >
                <Dumbbell className="h-4 w-4 text-[var(--culina-accent-primary)]" />
                <span>Entrenar en el Gimnasio</span>
              </button>
            </section>
          );
        })()}

        {/* Book Final Exam Card */}
        {onStartBookFinalExam && (() => {
          const allRecipesDominated =
            stats.totalRecipes > 0 && stats.dominatedCount === stats.totalRecipes;
          const isBookCertified = passedBookExamIds.includes(selectedBook.id);
          const remainingCount = Math.max(0, stats.totalRecipes - stats.dominatedCount);

          return (
            <section
              className={`flex flex-col justify-between gap-4 rounded-3xl border p-5 sm:flex-row sm:items-center ${
                isBookCertified
                  ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]/75'
                  : allRecipesDominated
                  ? 'border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)]/80'
                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
              }`}
            >
              <div className="space-y-1">
                <p
                  className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${
                    isBookCertified
                      ? 'text-[var(--culina-accent-primary)]'
                      : allRecipesDominated
                      ? 'text-[var(--culina-accent-gold-text)]'
                      : 'text-[var(--culina-text-muted)]'
                  }`}
                >
                  {isBookCertified ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : allRecipesDominated ? (
                    <Award className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                  <span>
                    {isBookCertified
                      ? 'Libro graduado · Examen final aprobado'
                      : allRecipesDominated
                      ? 'Examen final del libro habilitado'
                      : 'Examen final del libro'}
                  </span>
                </p>
                <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                  Evaluación integradora de {selectedBook.title}
                </h2>
                <p className="text-sm text-[var(--culina-text-secondary)]">
                  {isBookCertified
                    ? 'Aprobaste las 2 etapas finales de todo el tomo. Puedes volver a rendirlo para repasar con consignas rotadas.'
                    : allRecipesDominated
                    ? 'Ya dominaste las 3 recetas del tomo. Rinde el examen integrador con preguntas comparadas y contrarreloj para graduar el libro (+150 XP · +80 Prestigio).'
                    : `Domina ${remainingCount} ${
                        remainingCount === 1 ? 'receta restante' : 'recetas restantes'
                      } de este libro para desbloquear su examen final integrador.`}
                </p>
              </div>

              <button
                type="button"
                disabled={!allRecipesDominated && !isBookCertified}
                onClick={() => onStartBookFinalExam(selectedBook)}
                className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  !allRecipesDominated && !isBookCertified
                    ? 'cursor-not-allowed bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                    : isBookCertified
                    ? 'border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] text-[var(--culina-accent-primary)] hover:border-[var(--culina-accent-primary)]'
                    : 'culina-btn-primary'
                }`}
              >
                <Trophy className="h-4 w-4" />
                <span>
                  {isBookCertified
                    ? 'Repasar final del libro'
                    : allRecipesDominated
                    ? 'Rendir examen del libro'
                    : `Faltan ${remainingCount} recetas`}
                </span>
              </button>
            </section>
          );
        })()}

        {/* Recipes inside the book */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
            Recetas del libro
          </h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {bookRecipes.map((recipe) => {
              const lesson = bookLessons.find((l) => l.id === recipe.lessonId);
              const masteryStatus = getRecipeMasteryStatus(recipe.id, progress);
              const lessonsDone = areRecipeLessonsCompleted(recipe.id, progress);

              return (
                <article
                  key={recipe.id}
                  className="culina-card-elevated flex flex-col justify-between overflow-hidden rounded-3xl border"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(recipe)}
                      className="block w-full text-left"
                    >
                      <DishMedia
                        image={recipe.image}
                        illustrationKey={recipe.illustrationKey}
                        category={recipe.category}
                        alt={recipe.title}
                        className="aspect-[4/3] w-full"
                      />
                    </button>

                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--culina-text-muted)] tabular-nums">
                        <span>{recipe.difficulty}</span>
                        <span>{recipe.prepTimeMin + recipe.cookTimeMin} min</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenRecipe(recipe)}
                        className="mt-1.5 block text-left"
                      >
                        <h3 className="font-display text-xl font-semibold leading-snug text-[var(--culina-text-primary)] hover:text-[var(--culina-accent-primary)]">
                          {recipe.title}
                        </h3>
                      </button>

                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--culina-text-muted)]">
                        {recipe.subtitle}
                      </p>

                      <div className="mt-3.5 flex items-center gap-1.5 text-sm font-semibold">
                        {masteryStatus === 'dominada' && (
                          <span className="inline-flex items-center gap-1.5 text-[var(--culina-accent-primary)]">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>{MASTERY_STATUS_LABELS.dominada} · Lista para cocinar</span>
                          </span>
                        )}
                        {masteryStatus === 'en_aprendizaje' && (
                          <span className="inline-flex items-center gap-1.5 text-[var(--culina-accent-gold-text)]">
                            <Clock className="h-4 w-4" />
                            <span>
                              {lessonsDone
                                ? 'Vista previa · Falta evaluación'
                                : `${MASTERY_STATUS_LABELS.en_aprendizaje} · Vista previa`}
                            </span>
                          </span>
                        )}
                        {masteryStatus === 'pendiente' && (
                          <span className="inline-flex items-center gap-1.5 text-[var(--culina-text-muted)]">
                            <Circle className="h-4 w-4" />
                            <span>Vista previa de estudio</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[var(--culina-border)] px-5 py-3.5">
                    {masteryStatus === 'en_aprendizaje' && lessonsDone ? (
                      <button
                        type="button"
                        onClick={() => onStartFinalEvaluation(recipe)}
                        className="culina-btn-primary inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0"
                      >
                        <Trophy className="h-4 w-4" />
                        <span>
                          Examen ({getStageCountForDifficulty(recipe.difficulty)}{' '}
                          {getStageCountForDifficulty(recipe.difficulty) === 1 ? 'etapa' : 'etapas'})
                        </span>
                      </button>
                    ) : (
                      lesson && (
                        <button
                          type="button"
                          onClick={() => onStartLesson(lesson)}
                          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            masteryStatus === 'dominada'
                              ? 'border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                              : 'culina-btn-primary'
                          }`}
                        >
                          <Play className="h-4 w-4 fill-current" />
                          <span>
                            {masteryStatus === 'dominada'
                              ? 'Repasar'
                              : masteryStatus === 'en_aprendizaje'
                              ? 'Continuar'
                              : 'Comenzar'}
                          </span>
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenRecipe(recipe)}
                      className="min-h-[44px] px-2 text-sm font-semibold text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)] whitespace-nowrap shrink-0"
                    >
                      {masteryStatus === 'dominada' ? 'Abrir y cocinar' : 'Vista previa'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/80 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--culina-text-primary)]">
            Explorar libros
          </h1>
          <p className="mt-1.5 text-[15px] text-[var(--culina-text-secondary)]">
            Colecciones organizadas por cocina con seguimiento de recetas dominadas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          {onOpenShoppingList && (
            <button
              type="button"
              data-guide-target="books-shopping-list"
              onClick={onOpenShoppingList}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--culina-accent-primary)] hover:border-[var(--culina-accent-primary)] whitespace-nowrap"
            >
              <ShoppingBasket className="h-4 w-4 text-[var(--culina-accent-primary)]" />
              <span>Lista de compras</span>
            </button>
          )}

          <div
            role="tablist"
            aria-label="Filtrar libros"
            data-guide-target="books-filters"
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-1"
          >
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'in_progress', label: 'En curso' },
                { id: 'completed', label: 'Dominados' },
                { id: 'not_started', label: 'Pendientes' },
              ] as { id: BookFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                  filter === tab.id
                    ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                    : 'text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredBooks.length === 0 ? (
        <div className="culina-card-elevated rounded-3xl border p-10 text-center">
          <p className="text-base text-[var(--culina-text-muted)]">
            No hay libros en esta categoría todavía.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="culina-btn-primary mt-4 min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold"
          >
            Ver todos los libros
          </button>
        </div>
      ) : (
        <div
          data-guide-target="books-grid"
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredBooks.map((stats) => {
            const catTheme = CATEGORY_VISUAL_THEMES[stats.book.category];
            return (
              <button
                key={stats.book.id}
                type="button"
                onClick={() => onSelectBook(stats.book)}
                className="culina-card-elevated group flex flex-col justify-between overflow-hidden rounded-3xl border text-left transition-colors hover:border-[var(--culina-accent-primary)]"
              >
                <div className="w-full">
                  <DishMedia
                    image={stats.book.coverImage}
                    category={stats.book.category}
                    alt={stats.book.title}
                    className="aspect-[4/3] w-full"
                  />
                  <div className={`h-1.5 w-full ${catTheme.accentBar}`} />
                  <div className="p-5 pb-4">
                    <p className={`text-xs font-bold uppercase tracking-wide ${catTheme.accentText} tabular-nums`}>
                      {CATEGORY_LABELS[stats.book.category]} · {stats.totalRecipes} recetas
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)] group-hover:text-[var(--culina-accent-primary)]">
                      {stats.book.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--culina-text-muted)]">
                      {stats.book.subtitle}
                    </p>
                  </div>
                </div>

                <div className="w-full space-y-2 border-t border-[var(--culina-border)] px-5 py-4">
                  <div className="flex items-center justify-between text-sm tabular-nums">
                    <span className="text-[var(--culina-text-secondary)]">
                      {stats.dominatedCount}/{stats.totalRecipes} dominadas
                    </span>
                    <span className={`font-bold ${catTheme.accentText}`}>
                      {stats.dominatedPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
                    <div
                      className={`h-full rounded-full transition-all ${catTheme.accentBar}`}
                      style={{ width: `${stats.dominatedPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs font-medium tabular-nums">
                    <span className="text-[var(--culina-text-muted)]">
                      {stats.learningCount} en aprendizaje · {stats.pendingCount}{' '}
                      {stats.pendingCount === 1 ? 'pendiente' : 'pendientes'}
                    </span>
                    {passedBookExamIds.includes(stats.book.id) ? (
                      <span className="font-bold text-[var(--culina-accent-primary)]">Final aprobado</span>
                    ) : stats.dominatedCount === stats.totalRecipes &&
                      stats.totalRecipes > 0 ? (
                      <span className="font-bold text-[var(--culina-accent-gold-text)]">Final listo</span>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
