import { CategoryId, DishIllustrationKey } from './culina';

export type GameId =
  | 'chef_challenge'
  | 'rescue_dish'
  | 'flavor_lab'
  | 'technique_duel'
  | 'time_attack'
  | 'gastro_detective';

export type GameDifficulty = 'principiante' | 'intermedio' | 'experto';

export interface GameScoreBreakdown {
  precision: number;
  technique: number;
  efficiency: number;
  knowledge: number;
  total: number;
}

export interface SurpriseChoice {
  id: string;
  label: string;
  isOptimal: boolean;
  feedback: string;
}

export interface SurpriseEvent {
  id: string;
  title: string;
  situation: string;
  choices: SurpriseChoice[];
}

export interface GameAttemptResult {
  gameId: GameId;
  scenarioId: string;
  difficulty: GameDifficulty;
  breakdown: GameScoreBreakdown;
  xpEarned: number;
  isNewRecord: boolean;
  isDailyChallenge: boolean;
  headline: string;
  demonstratedSkills: string[];
  areasToImprove: string[];
  takeaways: string[];
  newlyUnlockedRewards: GameReward[];
  linkedRecipeId?: string;
}

export interface GameDefinition {
  id: GameId;
  title: string;
  shortTitle: string;
  tagline: string;
  categoryFocus: string;
  mechanicSummary: string;
  maxXpByDifficulty: Record<GameDifficulty, number>;
}

export interface ScenarioBase {
  id: string;
  gameId: GameId;
  difficulty: GameDifficulty;
  title: string;
  subtitle: string;
  category: CategoryId;
  linkedRecipeId?: string;
  illustrationKey?: DishIllustrationKey;
  image?: string;
  isSpecialChallenge?: boolean;
  surpriseEvent?: SurpriseEvent;
}

export interface ChefIngredientOption {
  id: string;
  name: string;
  role: 'base' | 'aromatic' | 'protein' | 'acid_finish' | 'incompatible';
  note: string;
}

export interface ChefCookwareOption {
  id: string;
  name: string;
  description: string;
}

export interface ChefChallengeScenario extends ScenarioBase {
  gameId: 'chef_challenge';
  objective: string;
  situation: string;
  availableIngredients: ChefIngredientOption[];
  minIngredients: number;
  maxIngredients: number;
  requiredIngredientIds: string[];
  idealIngredientIds: string[];
  incompatibleIngredientIds: string[];
  cookwareOptions: ChefCookwareOption[];
  idealCookwareId: string;
  idealHeat: 'bajo' | 'medio' | 'alto';
  heatReason: string;
  idealOrderIds: string[];
  orderExplanation: string;
  safetyNote: string;
}

export interface RescueActionOption {
  id: string;
  label: string;
  detail: string;
  isValid: boolean;
  feedback: string;
}

export interface RescueCauseOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface RescueDishScenario extends ScenarioBase {
  gameId: 'rescue_dish';
  crisisTitle: string;
  kitchenContext: string;
  symptomMeterLabel: string;
  causes: RescueCauseOption[];
  actions: RescueActionOption[];
  maxSelectableActions: number;
  culinaryScience: string;
}

export type TasteAxis = 'salado' | 'acido' | 'dulce' | 'amargo' | 'umami';

export interface TasteProfile {
  salado: number;
  acido: number;
  dulce: number;
  amargo: number;
  umami: number;
}

export interface FlavorIngredient {
  id: string;
  name: string;
  roleLabel: string;
  delta: Partial<TasteProfile>;
  scienceNote: string;
}

export interface FlavorLabScenario extends ScenarioBase {
  gameId: 'flavor_lab';
  dishContext: string;
  goalDescription: string;
  startingProfile: TasteProfile;
  targetRanges: Record<TasteAxis, [number, number]>;
  ingredients: FlavorIngredient[];
  maxAdditions: number;
  minAdditions: number;
  multipleValidNote: string;
}

export type CookingTechniqueId =
  | 'hervir'
  | 'saltear'
  | 'freir'
  | 'hornear'
  | 'sellar'
  | 'brasear'
  | 'vapor';

export interface TechniqueOptionOutcome {
  techniqueId: CookingTechniqueId;
  label: string;
  score: number;
  consequence: string;
  isIdeal: boolean;
}

export interface TechniqueDuelScenario extends ScenarioBase {
  gameId: 'technique_duel';
  ingredientFocus: string;
  culinaryGoal: string;
  idealTechniqueId: CookingTechniqueId;
  idealHeat: 'suave' | 'medio' | 'fuerte';
  idealMedium: 'seco' | 'aceite' | 'liquido' | 'vapor';
  outcomes: TechniqueOptionOutcome[];
  heatAndMediumNote: string;
  safetyNote?: string;
}

export interface KitchenTaskItem {
  id: string;
  station: 'hornalla_1' | 'hornalla_2' | 'horno' | 'mesada';
  stationLabel: string;
  title: string;
  durationSec: number;
  idealPhase: 1 | 2 | 3;
  heatSensitive: boolean;
  tip: string;
}

export interface TimeAttackScenario extends ScenarioBase {
  gameId: 'time_attack';
  serviceOrder: string;
  planningTimeLimitSec: number;
  tasks: KitchenTaskItem[];
  organizationLesson: string;
}

export interface DetectiveClueLine {
  id: string;
  section: 'ingrediente' | 'paso' | 'temperatura' | 'higiene';
  text: string;
  hasError: boolean;
  errorType?: string;
  explanation: string;
}

export interface GastroDetectiveScenario extends ScenarioBase {
  gameId: 'gastro_detective';
  briefing: string;
  lines: DetectiveClueLine[];
  hints: string[];
}

export type AnyGameScenario =
  | ChefChallengeScenario
  | RescueDishScenario
  | FlavorLabScenario
  | TechniqueDuelScenario
  | TimeAttackScenario
  | GastroDetectiveScenario;

export interface GameRecord {
  bestScore: number;
  bestBreakdown: GameScoreBreakdown;
  attempts: number;
  xpEarnedFromScenario: number;
  lastPlayedAt: string;
}

export interface GameProgress {
  totalGameXp: number;
  gamesPlayed: number;
  completedScenarioIds: string[];
  recordsByScenario: Record<string, GameRecord>;
  bestScoreByGame: Partial<Record<GameId, number>>;
  completedDailyKeys: string[];
  dailyBestScore: number;
  dailyStreak: number;
  lastDailyDate: string;
  unlockedRewardIds: string[];
  /** Stage 2 discoveries & motivating non-punitive progress counters */
  discoveredFlavorIngredients: string[];
  techniqueRunsCount: number;
  problemSolvesCount: number;
  recordsBrokenCount: number;
  soundEnabled: boolean;
  reduceAnimations: boolean;
}

export type GameRewardKind = 'utensilio' | 'insignia' | 'titulo' | 'desafio_especial';

export interface GameReward {
  id: string;
  kind: GameRewardKind;
  title: string;
  description: string;
  requirementLabel: string;
}

export interface GameGoal {
  id: string;
  title: string;
  current: number;
  target: number;
  completed: boolean;
}
