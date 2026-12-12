import { CategoryId } from './culina';
import { CulinarySkillId } from './professor';

export type GymDifficulty =
  | 'principiante'
  | 'basico'
  | 'intermedio'
  | 'avanzado'
  | 'profesional';

export type GymMechanic =
  | 'sequence'
  | 'association'
  | 'error_detection'
  | 'simulation'
  | 'experimentation'
  | 'technique_combo';

export interface CulinarySkillDefinition {
  id: CulinarySkillId;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  scienceFocus: string;
  relatedBookIds: string[];
  relatedRecipeIds: string[];
  transferableNote: string;
  accentHex: string;
  softBgClass: string;
  borderTintClass: string;
  accentTextClass: string;
  progressFillClass: string;
}

export interface GymDrillBase {
  id: string;
  skillId: CulinarySkillId;
  mechanic: GymMechanic;
  difficulty: GymDifficulty;
  title: string;
  subtitle: string;
  prompt: string;
  scienceWhy: string;
  relatedBookIds: string[];
  relatedCategory?: CategoryId;
  isAiGenerated?: boolean;
}

export interface GymSequenceDrill extends GymDrillBase {
  mechanic: 'sequence';
  correctSteps: string[];
}

export interface GymAssociationPair {
  id: string;
  leftLabel: string;
  rightLabel: string;
}

export interface GymAssociationDrill extends GymDrillBase {
  mechanic: 'association';
  pairs: GymAssociationPair[];
}

export interface GymErrorLine {
  id: string;
  text: string;
  isError: boolean;
  reason: string;
}

export interface GymErrorDetectionDrill extends GymDrillBase {
  mechanic: 'error_detection';
  scenarioContext: string;
  lines: GymErrorLine[];
  fixOptions: { id: string; label: string; isCorrect: boolean; feedback: string }[];
}

export interface GymSimulationVariable {
  id: string;
  label: string;
  options: { id: string; label: string; isOptimal: boolean; effectNote: string }[];
}

export interface GymSimulationDrill extends GymDrillBase {
  mechanic: 'simulation';
  situation: string;
  targetOutcome: string;
  variables: GymSimulationVariable[];
}

export interface GymExperimentDrill extends GymDrillBase {
  mechanic: 'experimentation';
  hypothesisPrompt: string;
  variableChange: string;
  options: { id: string; label: string; isCorrect: boolean; outcomeExplanation: string }[];
}

export interface GymTechniqueComboDrill extends GymDrillBase {
  mechanic: 'technique_combo';
  goalDescription: string;
  techniques: { id: string; name: string; role: string; isRequired: boolean }[];
  requiredCount: number;
  idealSequenceHint: string;
}

export type AnyGymDrill =
  | GymSequenceDrill
  | GymAssociationDrill
  | GymErrorDetectionDrill
  | GymSimulationDrill
  | GymExperimentDrill
  | GymTechniqueComboDrill;

export interface SkillProgressStats {
  xp: number;
  masteryPct: number;
  drillsCompleted: number;
  bestAccuracyPct: number;
  currentDifficulty: GymDifficulty;
  lastTrainedAt: string | null;
}

export interface GymAchievement {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
}

export interface GymProgress {
  gymXp: number;
  totalDrillsCompleted: number;
  completedDrillIds: string[];
  aiDrillsCompleted: number;
  skillStats: Record<CulinarySkillId, SkillProgressStats>;
  unlockedAchievementIds: string[];
  recentDrillSummaries: {
    drillId: string;
    skillId: CulinarySkillId;
    title: string;
    accuracyPct: number;
    xpEarned: number;
    completedAt: string;
  }[];
}
