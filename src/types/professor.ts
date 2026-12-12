export type CulinarySkillId =
  | 'cortes'
  | 'coccion'
  | 'ciencia'
  | 'ingredientes'
  | 'salsas_emulsiones'
  | 'masas_pastas'
  | 'temperaturas'
  | 'organizacion'
  | 'seguridad';

export type ProfessorInquiryStyle =
  | 'more_depth'
  | 'another_example'
  | 'different_explanation'
  | 'demonstration'
  | 'scientific_explanation'
  | 'analogy'
  | 'extra_practice';

export interface ProfessorErrorRecord {
  id: string;
  topic: string;
  skillId?: CulinarySkillId;
  detail: string;
  count: number;
  lastSeenAt: string;
}

export interface ProfessorReinforcementRecord {
  id: string;
  topic: string;
  skillId?: CulinarySkillId;
  style: ProfessorInquiryStyle;
  timestamp: string;
}

export interface ProfessorChatMessage {
  id: string;
  role: 'user' | 'professor';
  text: string;
  style?: ProfessorInquiryStyle;
  contextLabel?: string;
  timestamp: string;
}

export interface PedagogicalMemory {
  masteredTechniques: string[];
  demonstratedKnowledge: string[];
  frequentErrors: ProfessorErrorRecord[];
  struggles: string[];
  reinforcementsGiven: ProfessorReinforcementRecord[];
  effectiveMethods: Partial<Record<ProfessorInquiryStyle, number>>;
  gapInterventionsCompleted: number;
  notes: string[];
  conversationHistory: ProfessorChatMessage[];
  lastUpdatedAt: string;
}

export interface ProfessorIntervention {
  topic: string;
  skillId?: CulinarySkillId;
  gapDiagnosis: string;
  explanation: string;
  miniDemonstration: string;
  checkQuestion: string;
  checkOptions: string[];
  correctIndex: number;
  checkFeedback: string;
}

export interface ProfessorChatRequestContext {
  userName: string;
  currentLessonTitle?: string;
  currentExercisePrompt?: string;
  currentExerciseType?: string;
  currentRecipeTitle?: string;
  currentSectionLabel?: string;
  guideScreenContext?: string;
  activeThemeName?: string;
  adaptiveLevel?: string;
  preferredProfessorMode?: 'guia' | 'docente';
  pedagogicalSummary: string;
  activeBooksSummary: string;
  skillMapSummary: string;
}
