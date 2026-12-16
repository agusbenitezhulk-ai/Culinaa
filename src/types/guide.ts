import { TabId } from './culina';

export type GuideMode = 'aprender' | 'consultar' | 'acompanar';

export type GuideAssistanceLevel = 'esencial' | 'equilibrado' | 'detallado';

export type UserAdaptiveLevel =
  | 'principiante'
  | 'intermedio'
  | 'avanzado'
  | 'recurrente';

export type ProfessorOperationMode = 'guia' | 'docente';

export type GuideSectionId =
  | 'inicio'
  | 'libros'
  | 'gimnasio'
  | 'jugar'
  | 'comunidad'
  | 'perfil'
  | 'cocina_3d'
  | 'tienda_3d'
  | 'receta'
  | 'leccion'
  | 'examen';

export type GuideProfileSectionTarget =
  | 'stats'
  | 'hitos'
  | 'insignias'
  | 'cosmeticos'
  | 'ajustes';

export type GuideAuthorizedActionKind =
  | 'navigate_tab'
  | 'open_kitchen_3d'
  | 'open_kitchen_shop'
  | 'open_profile_section'
  | 'open_professor_studio'
  | 'start_tutorial';

export interface GuideAuthorizedAction {
  kind: GuideAuthorizedActionKind;
  label: string;
  description?: string;
  tabId?: TabId;
  profileSection?: GuideProfileSectionTarget;
  tutorialId?: string;
  requiresConfirmation?: boolean;
}

export interface GuideStepActionTrigger {
  type: 'click_target' | 'enter_section';
  targetKey?: string;
  section?: GuideSectionId;
  instructionLabel: string;
}

export interface GuideTutorialReward {
  xp: number;
  culicoins: number;
  /** Los tutoriales de navegación jamás otorgan prestigio académico */
  prestige: 0;
  badgeId?: string;
  kitchenItemId?: string;
  summaryLabel: string;
}

export interface GuideKnowledgeCheck {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GuideTutorialStep {
  id: string;
  title: string;
  explanation: string;
  detailNote?: string;
  advancedTip?: string;
  practicalExample: string;
  knowledgeCheck?: GuideKnowledgeCheck;
  targetKey?: string;
  arrowDirection?: 'up' | 'down' | 'left' | 'right';
  requiredSection?: GuideSectionId;
  actionTrigger?: GuideStepActionTrigger;
  authorizedAction?: GuideAuthorizedAction;
}

export interface GuideTutorialDefinition {
  id: string;
  title: string;
  shortTitle: string;
  categoryLabel: string;
  section: GuideSectionId;
  summary: string;
  estimatedMinutes: number;
  featureKey: string;
  isInteractiveOnboarding?: boolean;
  reward?: GuideTutorialReward;
  steps: GuideTutorialStep[];
}

export interface GuideChatMessage {
  id: string;
  role: 'user' | 'professor';
  text: string;
  source: 'local_knowledge' | 'gemini_live' | 'system_guard';
  operationMode?: ProfessorOperationMode;
  suggestedAction?: GuideAuthorizedAction;
  suggestedTutorialId?: string;
  timestamp: string;
}

export interface GuidePreferences {
  autoSuggestionsEnabled: boolean;
  muted: boolean;
  assistanceLevel: GuideAssistanceLevel;
  minimized: boolean;
}

export interface GuideMemoryState {
  schemaVersion: 1;
  completedTutorialIds: string[];
  rewardedTutorialIds: string[];
  skippedTutorialIds: string[];
  visitedSections: GuideSectionId[];
  dismissedSectionTips: GuideSectionId[];
  knownFeatures: string[];
  sectionVisitCounts: Partial<Record<GuideSectionId, number>>;
  preferences: GuidePreferences;
  familiarityScore: number;
  guideChatHistory: GuideChatMessage[];
  lastActiveTutorialId?: string;
  lastActiveStepIndex?: number;
  pausedAt?: string;
  cloudSyncMeta: {
    lastLocalChangeAt: string;
    syncStatus: 'local_ready' | 'exported_ready';
    revision: number;
  };
  updatedAt: string;
}

export interface GuideCompanionSuggestion {
  id: string;
  section: GuideSectionId;
  kind: 'first_visit' | 'undiscovered_feature' | 'navigation_tip';
  title: string;
  message: string;
  tutorialId?: string;
  featureKey?: string;
  action?: GuideAuthorizedAction;
}

export interface GuideLiveContextSnapshot {
  currentSection: GuideSectionId;
  currentSectionLabel: string;
  isEvaluationLocked: boolean;
  isTimedGameLocked: boolean;
  userName: string;
  xp: number;
  streakDays: number;
  academicPrestige: number;
  academicRankTitle: string;
  culicoins: number;
  dominatedRecipesCount: number;
  totalRecipesCount: number;
  completedLessonsCount: number;
  passedBookExamsCount: number;
  passedCertificationsCount: number;
  unlockedBadgesCount: number;
  gymXp: number;
  kitchenStyleName: string;
  kitchenLevel: number;
  kitchenPlacedCount: number;
  kitchenOwnedCount: number;
  activeThemeId: string;
  activeThemeName: string;
}
