import { BOOKS, LESSONS, RECIPES } from '../data/culinaData';
import { Book, Lesson, Recipe, RecipeMasteryStatus, UserProgress } from '../types/culina';

export const EVALUATION_PASS_THRESHOLD_PCT = 67;

export function getLessonsForRecipe(recipeId: string): Lesson[] {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  return LESSONS.filter(
    (l) => l.recipeId === recipeId || (recipe && l.id === recipe.lessonId)
  );
}

export function getRecipeMasteryStatus(
  recipeId: string,
  progress: UserProgress
): RecipeMasteryStatus {
  const recipeLessons = getLessonsForRecipe(recipeId);
  const completedSet = new Set(progress.completedLessonIds);
  const startedSet = new Set(progress.startedLessonIds || []);
  const passedEvalSet = new Set(progress.passedEvaluationRecipeIds || []);

  const allLessonsCompleted =
    recipeLessons.length > 0 &&
    recipeLessons.every((lesson) => completedSet.has(lesson.id));

  const anyLessonStartedOrCompleted = recipeLessons.some(
    (lesson) => startedSet.has(lesson.id) || completedSet.has(lesson.id)
  );

  const passedEvaluation = passedEvalSet.has(recipeId);

  if (allLessonsCompleted && passedEvaluation) {
    return 'dominada';
  }

  if (anyLessonStartedOrCompleted || passedEvaluation) {
    return 'en_aprendizaje';
  }

  return 'pendiente';
}

export function areRecipeLessonsCompleted(
  recipeId: string,
  progress: UserProgress
): boolean {
  const recipeLessons = getLessonsForRecipe(recipeId);
  if (recipeLessons.length === 0) return false;
  const completedSet = new Set(progress.completedLessonIds);
  return recipeLessons.every((lesson) => completedSet.has(lesson.id));
}

export interface BookMasteryStats {
  book: Book;
  totalRecipes: number;
  dominatedCount: number;
  learningCount: number;
  pendingCount: number;
  /** Strictly calculated only from Dominada recipes */
  dominatedPct: number;
}

export function getBookMasteryStats(
  book: Book,
  progress: UserProgress
): BookMasteryStats {
  const totalRecipes = book.recipeIds.length;
  let dominatedCount = 0;
  let learningCount = 0;
  let pendingCount = 0;

  for (const recipeId of book.recipeIds) {
    const status = getRecipeMasteryStatus(recipeId, progress);
    if (status === 'dominada') dominatedCount += 1;
    else if (status === 'en_aprendizaje') learningCount += 1;
    else pendingCount += 1;
  }

  const dominatedPct =
    totalRecipes > 0 ? Math.round((dominatedCount / totalRecipes) * 100) : 0;

  return {
    book,
    totalRecipes,
    dominatedCount,
    learningCount,
    pendingCount,
    dominatedPct,
  };
}

export interface GlobalMasteryStats {
  totalRecipes: number;
  dominatedCount: number;
  learningCount: number;
  pendingCount: number;
  /** Strictly calculated only from Dominada recipes across all books */
  dominatedPct: number;
  dominatedBooksCount: number;
  totalBooks: number;
}

export function getGlobalMasteryStats(
  progress: UserProgress
): GlobalMasteryStats {
  let totalRecipes = 0;
  let dominatedCount = 0;
  let learningCount = 0;
  let pendingCount = 0;
  let dominatedBooksCount = 0;

  for (const book of BOOKS) {
    const stats = getBookMasteryStats(book, progress);
    totalRecipes += stats.totalRecipes;
    dominatedCount += stats.dominatedCount;
    learningCount += stats.learningCount;
    pendingCount += stats.pendingCount;
    if (stats.totalRecipes > 0 && stats.dominatedCount === stats.totalRecipes) {
      dominatedBooksCount += 1;
    }
  }

  const dominatedPct =
    totalRecipes > 0 ? Math.round((dominatedCount / totalRecipes) * 100) : 0;

  return {
    totalRecipes,
    dominatedCount,
    learningCount,
    pendingCount,
    dominatedPct,
    dominatedBooksCount,
    totalBooks: BOOKS.length,
  };
}

export function getNextLessonForRecipe(
  recipe: Recipe,
  progress: UserProgress
): Lesson | null {
  const lessons = getLessonsForRecipe(recipe.id);
  const completedSet = new Set(progress.completedLessonIds);
  return lessons.find((l) => !completedSet.has(l.id)) || lessons[0] || null;
}

export const MASTERY_STATUS_LABELS: Record<RecipeMasteryStatus, string> = {
  pendiente: 'Pendiente',
  en_aprendizaje: 'En aprendizaje',
  dominada: 'Dominada',
};
