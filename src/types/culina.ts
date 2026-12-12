export type TabId = 'inicio' | 'libros' | 'gimnasio' | 'jugar' | 'comunidad' | 'perfil';

export type CategoryId =
  | 'argentina'
  | 'italiana'
  | 'mexicana'
  | 'reposteria'
  | 'panaderia'
  | 'saludable';

export type Difficulty = 'Principiante' | 'Intermedio' | 'Avanzado';

export type DishIllustrationKey =
  | 'empanadas'
  | 'milanesa'
  | 'locro'
  | 'carbonara'
  | 'risotto'
  | 'focaccia'
  | 'tacos'
  | 'guacamole'
  | 'mole'
  | 'lemon_pie'
  | 'volcan'
  | 'flan'
  | 'masa_madre'
  | 'medialunas'
  | 'baguette'
  | 'bowl'
  | 'salmon'
  | 'crema';

export interface Ingredient {
  name: string;
  amount: number;
  unit: string;
}

export interface Recipe {
  id: string;
  bookId: string;
  category: CategoryId;
  title: string;
  subtitle: string;
  prepTimeMin: number;
  cookTimeMin: number;
  servings: number;
  difficulty: Difficulty;
  image?: string;
  illustrationKey: DishIllustrationKey;
  description: string;
  ingredients: Ingredient[];
  steps: string[];
  culinaryTip: string;
  lessonId: string;
}

export interface MultipleChoiceExercise {
  id: string;
  type: 'multiple_choice';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface FillIngredientsExercise {
  id: string;
  type: 'fill_ingredients';
  prompt: string;
  /** Use ___ as slot markers matching missingIngredients length */
  sentenceParts: string[];
  missingIngredients: string[];
  distractors: string[];
  explanation: string;
}

export interface OrderStepsExercise {
  id: string;
  type: 'order_steps';
  prompt: string;
  /** Correct chronological order */
  correctSteps: string[];
  explanation: string;
}

export interface IdentifyTechniqueExercise {
  id: string;
  type: 'identify_technique';
  prompt: string;
  scenario: string;
  techniqueDiagram: 'emulsion' | 'repulgue' | 'autolisis' | 'escalfado' | 'nixtamal' | 'merengue';
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type Exercise =
  | MultipleChoiceExercise
  | FillIngredientsExercise
  | OrderStepsExercise
  | IdentifyTechniqueExercise;

export interface Lesson {
  id: string;
  bookId: string;
  recipeId?: string;
  title: string;
  subtitle: string;
  category: CategoryId;
  xpReward: number;
  estimatedMinutes: number;
  exercises: Exercise[];
}

export interface Book {
  id: string;
  category: CategoryId;
  title: string;
  subtitle: string;
  description: string;
  coverImage: string;
  accentHex: string;
  recipeIds: string[];
  lessonIds: string[];
}

export interface CommunityQuestion {
  id: string;
  authorName: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  createdAt: string;
}

export interface CommunityRecipe {
  id: string;
  authorName: string;
  title: string;
  prepTimeMin: number;
  servings: number;
  description: string;
  ingredients: string[];
  steps: string[];
  createdAt: string;
}

export interface CommunityChannel {
  id: string;
  name: string;
  description: string;
  category: CategoryId;
  authorName: string;
  memberCount: number;
  isJoined: boolean;
  recipes: CommunityRecipe[];
  questions: CommunityQuestion[];
  lessons: Lesson[];
  createdAt: string;
}

export type RecipeMasteryStatus = 'pendiente' | 'en_aprendizaje' | 'dominada';

export interface DailyActivity {
  dayLabel: string;
  dateKey: string;
  xpEarned: number;
}

export interface UserProgress {
  userName: string;
  xp: number;
  dailyGoalXp: number;
  todayXp: number;
  streakDays: number;
  bestStreakDays: number;
  lastPracticeDate: string;
  startedLessonIds: string[];
  completedLessonIds: string[];
  passedEvaluationRecipeIds: string[];
  completedRecipeIds: string[];
  answeredQuestionIds: string[];
  dailyActivity: DailyActivity[];
}
