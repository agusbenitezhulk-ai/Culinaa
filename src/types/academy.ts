import { CategoryId, Difficulty } from './culina';
import { CulinarySkillId } from './professor';

// 1. Academic Rank & Prestige
export type AcademicRankId =
  | 'aspirante'
  | 'brigada'
  | 'oficial'
  | 'partida'
  | 'instructor';

export interface PrestigeLedgerEntry {
  id: string;
  source:
    | 'recipe_exam'
    | 'book_exam'
    | 'certification'
    | 'specialization'
    | 'excellence'
    | 'badge_rank';
  title: string;
  points: number;
  detail: string;
  earnedAt: string;
}

// 2. Culicoins & Cosmetics (Strictly non-academic, non-competitive)
export type CosmeticKind = 'avatar' | 'frame' | 'banner' | 'effect';

export interface CosmeticItem {
  id: string;
  kind: CosmeticKind;
  name: string;
  description: string;
  priceCulicoins: number;
  previewToken: string;
}

// 3. Hybrid Badge System
export type BadgeRank = 'bronce' | 'plata' | 'oro' | 'platino';

export type BadgeCategory =
  | 'formacion'
  | 'especializaciones'
  | 'ciencia'
  | 'excelencia'
  | 'especiales';

export type BadgeRarity =
  | 'comun'
  | 'poco_comun'
  | 'rara'
  | 'epica'
  | 'legendaria'
  | 'mitica';

export interface EvolutiveBadgeDefinition {
  id: string;
  kind: 'evolutive';
  name: string;
  category: BadgeCategory;
  rarity: BadgeRarity;
  skillId: CulinarySkillId;
  description: string;
  iconKey: 'knife' | 'flame' | 'flask' | 'wheat' | 'shield';
  rankRequirements: Record<
    BadgeRank,
    {
      label: string;
      minGymMasteryPct: number;
      minPassedExamsOrCerts: number;
    }
  >;
}

export interface CollectibleBadgeDefinition {
  id: string;
  kind: 'collectible';
  name: string;
  category: BadgeCategory;
  rarity: BadgeRarity;
  isSecret: boolean;
  description: string;
  requirementLabel: string;
  iconKey: 'award' | 'star' | 'sparkles' | 'book' | 'chef' | 'lock';
}

export interface BadgeUnlockRecord {
  badgeId: string;
  rank?: BadgeRank;
  unlockedAt: string;
}

// 4. Proportional Multi-Stage Recipe Exams
export type ExamQuestionFormat =
  | 'recognition'
  | 'order'
  | 'error_detect'
  | 'situation'
  | 'timed_challenge';

export interface RecipeExamQuestion {
  id: string;
  format: ExamQuestionFormat;
  prompt: string;
  scenario?: string;
  options: string[];
  correctIndex: number;
  /** Optional ordered sequence for 'order' format */
  orderedSteps?: string[];
  professorCorrection: string;
  isFoodSafetyCritical?: boolean;
}

export interface RecipeExamStage {
  stageIndex: number;
  title: string;
  subtitle: string;
  includesTimedChallenge: boolean;
  timeLimitSec?: number;
  questions: RecipeExamQuestion[];
}

export interface RecipeExamSuite {
  recipeId: string;
  difficulty: Difficulty;
  totalStages: number;
  stages: RecipeExamStage[];
}

export interface RecipeExamProgressRecord {
  recipeId: string;
  passedStageIndices: number[];
  bestScoreByStage: Record<number, number>;
  lastAttemptAt: string;
}

export interface BookExamSuite {
  bookId: string;
  bookTitle: string;
  recipeTitles: string[];
  totalStages: number;
  stages: RecipeExamStage[];
}

export interface BookExamProgressRecord {
  bookId: string;
  passedStageIndices: number[];
  bestScoreByStage: Record<number, number>;
  passedAt?: string;
  lastAttemptAt: string;
}

// 5. Certifications & Narrative Missions
export type CertificationDifficulty = 'intermedio' | 'avanzado' | 'profesional';

export interface CertificationCompetency {
  id: string;
  label: string;
  isFundamental: boolean;
}

export interface CertificationStep {
  id: string;
  competencyId: string;
  title: string;
  narrativeSituation: string;
  question: string;
  hint: string;
  isTimed?: boolean;
  timeLimitSec?: number;
  options: {
    id: string;
    label: string;
    scoreImpact: number; // 0..100
    isCriticalSafetyError?: boolean;
    consequence: string;
  }[];
}

export interface CertificationMission {
  id: string;
  title: string;
  specialty: string;
  categoryFocus: CategoryId | 'general';
  skillFocusIds: CulinarySkillId[];
  minAcademicRank: AcademicRankId;
  difficulty: CertificationDifficulty;
  briefing: string;
  professorIntro: string;
  competencies: CertificationCompetency[];
  steps: CertificationStep[];
  prestigeReward: number;
  xpReward: number;
  culicoinsReward: number;
}

export interface CertificationFinalReport {
  certificationId: string;
  missionTitle: string;
  passed: boolean;
  overallScore: number;
  competencyScores: {
    competencyId: string;
    label: string;
    score: number;
    isFundamental: boolean;
    passed: boolean;
  }[];
  hasCriticalSafetyError: boolean;
  mistakesMade: string[];
  masteredCompetencies: string[];
  areasToImprove: string[];
  professorRecommendations: string[];
  recommendedSkillIds: CulinarySkillId[];
  aiSummary?: string;
  completedAt: string;
}

export interface CertificationAttemptsState {
  dateKey: string;
  /** Failed academic assessments across recipes, books and certifications for this local day. */
  failuresUsed: number;
  /** Kept for backward compatibility with previously saved Culina profiles. */
  attemptsUsedByCert: Record<string, number>;
}

// 6. Asynchronous Competitive Challenges & Honest Rankings
export type AsyncChallengeMode = 'duel_tecnico' | 'contrarreloj' | 'conocimiento';

export type RankingTimeframe = 'semanal' | 'mensual' | 'general';

export type RankingBoardType = 'prestigio' | 'especializaciones' | 'desafios';

export interface AsyncChallengeResultRecord {
  id: string;
  challengeId: string;
  mode: AsyncChallengeMode;
  title: string;
  score: number;
  accuracyPct: number;
  durationSec: number;
  verificationCode: string;
  createdAt: string;
  opponentReference?: {
    challengerName: string;
    challengerScore: number;
    challengeCode: string;
  };
}

/** Future-ready contract for real-time or cloud leaderboard sync */
export interface RemoteCompetitionAdapter {
  readonly isRemoteConnected: boolean;
  syncProfileVisibility?: (visible: boolean) => Promise<void>;
}

// Unified Academy State persisted alongside UserProgress
export interface AcademyState {
  academicPrestige: number;
  prestigeLedger: PrestigeLedgerEntry[];
  culicoins: number;
  unlockedCosmeticIds: string[];
  equippedCosmetics: {
    avatarId: string;
    frameId: string;
    bannerId: string;
    effectId: string;
  };
  evolutiveBadgeRanks: Record<string, BadgeRank | null>;
  unlockedCollectibleIds: string[];
  badgeHistory: BadgeUnlockRecord[];
  recipeExamRecords: Record<string, RecipeExamProgressRecord>;
  bookExamRecords: Record<string, BookExamProgressRecord>;
  passedBookExamIds: string[];
  passedCertificationIds: string[];
  certificationReports: CertificationFinalReport[];
  certificationAttempts: CertificationAttemptsState;
  publicRankingOptIn: boolean;
  asyncChallengeResults: AsyncChallengeResultRecord[];
  completedChallengeDates: Record<string, string>;
}
