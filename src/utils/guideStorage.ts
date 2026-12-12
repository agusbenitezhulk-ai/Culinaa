import { personalStorage } from '../lib/sync/personalStorage';
import { CULINA_TUTORIALS, getTutorialById } from '../data/guideTutorialsData';
import {
  GuideAssistanceLevel,
  GuideChatMessage,
  GuideCompanionSuggestion,
  GuideLiveContextSnapshot,
  GuideMemoryState,
  GuidePreferences,
  GuideSectionId,
  UserAdaptiveLevel,
} from '../types/guide';

const GUIDE_MEMORY_STORAGE_KEY = 'culina_guide_memory_v1';

const VALID_SECTIONS: GuideSectionId[] = [
  'inicio',
  'libros',
  'gimnasio',
  'jugar',
  'comunidad',
  'perfil',
  'cocina_3d',
  'tienda_3d',
  'receta',
  'leccion',
  'examen',
];

const VALID_ASSISTANCE_LEVELS: GuideAssistanceLevel[] = [
  'esencial',
  'equilibrado',
  'detallado',
];

export const SECTION_LABELS: Record<GuideSectionId, string> = {
  inicio: 'Inicio',
  libros: 'Libros y colecciones',
  gimnasio: 'Gimnasio Culinario',
  jugar: 'Juegos educativos',
  comunidad: 'Comunidad',
  perfil: 'Perfil y ajustes',
  cocina_3d: 'Mi Cocina 3D',
  tienda_3d: 'Tienda de Cocina 3D',
  receta: 'Ficha de receta',
  leccion: 'Lección interactiva',
  examen: 'Evaluación formal',
};

export function createDefaultGuideMemory(): GuideMemoryState {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    completedTutorialIds: [],
    rewardedTutorialIds: [],
    skippedTutorialIds: [],
    visitedSections: [],
    dismissedSectionTips: [],
    knownFeatures: [],
    sectionVisitCounts: {},
    preferences: {
      autoSuggestionsEnabled: true,
      muted: false,
      assistanceLevel: 'equilibrado',
      minimized: true,
    },
    familiarityScore: 0,
    guideChatHistory: [],
    cloudSyncMeta: {
      lastLocalChangeAt: now,
      syncStatus: 'local_ready',
      revision: 1,
    },
    updatedAt: now,
  };
}

export function computeFamiliarityScore(state: {
  completedTutorialIds: string[];
  visitedSections: GuideSectionId[];
  knownFeatures: string[];
}): number {
  const tutorialRatio =
    CULINA_TUTORIALS.length > 0
      ? Math.min(1, state.completedTutorialIds.length / CULINA_TUTORIALS.length)
      : 0;
  const sectionRatio = Math.min(1, state.visitedSections.length / 7);
  const featureRatio =
    CULINA_TUTORIALS.length > 0
      ? Math.min(1, state.knownFeatures.length / CULINA_TUTORIALS.length)
      : 0;
  return Math.round(tutorialRatio * 50 + sectionRatio * 25 + featureRatio * 25);
}

export function computeFamiliarityLabel(score: number): string {
  if (score >= 80) return 'Veterano de Culina';
  if (score >= 45) return 'Practicante orientado';
  if (score >= 15) return 'Explorador en marcha';
  return 'Recién llegado';
}

function isValidSection(val: unknown): val is GuideSectionId {
  return typeof val === 'string' && VALID_SECTIONS.includes(val as GuideSectionId);
}

export function sanitizeGuideMemory(raw: unknown): GuideMemoryState {
  const defaults = createDefaultGuideMemory();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;

  const validTutorialIds = new Set(CULINA_TUTORIALS.map((t) => t.id));
  const completedTutorialIds = Array.isArray(obj.completedTutorialIds)
    ? Array.from(
        new Set(
          obj.completedTutorialIds.filter(
            (id): id is string => typeof id === 'string' && validTutorialIds.has(id)
          )
        )
      )
    : [];

  const skippedTutorialIds = Array.isArray(obj.skippedTutorialIds)
    ? Array.from(
        new Set(
          obj.skippedTutorialIds.filter(
            (id): id is string =>
              typeof id === 'string' &&
              validTutorialIds.has(id) &&
              !completedTutorialIds.includes(id)
          )
        )
      )
    : [];

  const rewardedTutorialIds = Array.isArray(obj.rewardedTutorialIds)
    ? Array.from(
        new Set(
          obj.rewardedTutorialIds.filter(
            (id): id is string => typeof id === 'string' && validTutorialIds.has(id)
          )
        )
      )
    : [...completedTutorialIds];

  const visitedSections = Array.isArray(obj.visitedSections)
    ? Array.from(new Set(obj.visitedSections.filter(isValidSection)))
    : [];

  const dismissedSectionTips = Array.isArray(obj.dismissedSectionTips)
    ? Array.from(new Set(obj.dismissedSectionTips.filter(isValidSection)))
    : [];

  const knownFeatures = Array.isArray(obj.knownFeatures)
    ? Array.from(
        new Set(
          obj.knownFeatures.filter(
            (f): f is string => typeof f === 'string' && f.trim().length > 0
          )
        )
      )
    : [];

  const sectionVisitCounts: Partial<Record<GuideSectionId, number>> = {};
  if (obj.sectionVisitCounts && typeof obj.sectionVisitCounts === 'object') {
    for (const [k, v] of Object.entries(obj.sectionVisitCounts)) {
      if (isValidSection(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        sectionVisitCounts[k] = Math.floor(v);
      }
    }
  }

  const rawPrefs =
    obj.preferences && typeof obj.preferences === 'object'
      ? (obj.preferences as Record<string, unknown>)
      : {};

  const assistanceLevel = VALID_ASSISTANCE_LEVELS.includes(
    rawPrefs.assistanceLevel as GuideAssistanceLevel
  )
    ? (rawPrefs.assistanceLevel as GuideAssistanceLevel)
    : 'equilibrado';

  const preferences: GuidePreferences = {
    autoSuggestionsEnabled:
      typeof rawPrefs.autoSuggestionsEnabled === 'boolean'
        ? rawPrefs.autoSuggestionsEnabled
        : true,
    muted: typeof rawPrefs.muted === 'boolean' ? rawPrefs.muted : false,
    assistanceLevel,
    minimized: typeof rawPrefs.minimized === 'boolean' ? rawPrefs.minimized : true,
  };

  const guideChatHistory: GuideChatMessage[] = Array.isArray(obj.guideChatHistory)
    ? obj.guideChatHistory
        .filter(
          (m): m is GuideChatMessage =>
            Boolean(m) &&
            typeof m === 'object' &&
            typeof (m as GuideChatMessage).id === 'string' &&
            ((m as GuideChatMessage).role === 'user' ||
              (m as GuideChatMessage).role === 'professor') &&
            typeof (m as GuideChatMessage).text === 'string'
        )
        .slice(-40)
    : [];

  const rawSync =
    obj.cloudSyncMeta && typeof obj.cloudSyncMeta === 'object'
      ? (obj.cloudSyncMeta as Record<string, unknown>)
      : {};

  const now = new Date().toISOString();
  const familiarityScore = computeFamiliarityScore({
    completedTutorialIds,
    visitedSections,
    knownFeatures,
  });

  return {
    schemaVersion: 1,
    completedTutorialIds,
    rewardedTutorialIds,
    skippedTutorialIds,
    visitedSections,
    dismissedSectionTips,
    knownFeatures,
    sectionVisitCounts,
    preferences,
    familiarityScore,
    guideChatHistory,
    lastActiveTutorialId:
      typeof obj.lastActiveTutorialId === 'string' &&
      validTutorialIds.has(obj.lastActiveTutorialId)
        ? obj.lastActiveTutorialId
        : undefined,
    lastActiveStepIndex:
      typeof obj.lastActiveStepIndex === 'number' && obj.lastActiveStepIndex >= 0
        ? Math.floor(obj.lastActiveStepIndex)
        : undefined,
    pausedAt: typeof obj.pausedAt === 'string' ? obj.pausedAt : undefined,
    cloudSyncMeta: {
      lastLocalChangeAt:
        typeof rawSync.lastLocalChangeAt === 'string' ? rawSync.lastLocalChangeAt : now,
      syncStatus:
        rawSync.syncStatus === 'exported_ready' ? 'exported_ready' : 'local_ready',
      revision:
        typeof rawSync.revision === 'number' && rawSync.revision >= 1
          ? Math.floor(rawSync.revision)
          : 1,
    },
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
  };
}

export function loadGuideMemory(): GuideMemoryState {
  try {
    const raw = personalStorage.getItem(GUIDE_MEMORY_STORAGE_KEY);
    if (!raw) return createDefaultGuideMemory();
    return sanitizeGuideMemory(JSON.parse(raw));
  } catch {
    return createDefaultGuideMemory();
  }
}

export function saveGuideMemory(state: GuideMemoryState): void {
  try {
    personalStorage.setItem(GUIDE_MEMORY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function resetGuideMemory(): GuideMemoryState {
  const fresh = createDefaultGuideMemory();
  saveGuideMemory(fresh);
  return fresh;
}

function touchRevision(prev: GuideMemoryState): GuideMemoryState {
  const now = new Date().toISOString();
  return {
    ...prev,
    familiarityScore: computeFamiliarityScore(prev),
    cloudSyncMeta: {
      ...prev.cloudSyncMeta,
      lastLocalChangeAt: now,
      syncStatus: 'local_ready',
      revision: prev.cloudSyncMeta.revision + 1,
    },
    updatedAt: now,
  };
}

export function recordSectionVisit(
  prev: GuideMemoryState,
  section: GuideSectionId
): { nextState: GuideMemoryState; isFirstVisit: boolean } {
  const isFirstVisit = !prev.visitedSections.includes(section);
  const visitedSections = isFirstVisit
    ? [...prev.visitedSections, section]
    : prev.visitedSections;
  const nextCount = (prev.sectionVisitCounts[section] || 0) + 1;

  const base: GuideMemoryState = {
    ...prev,
    visitedSections,
    sectionVisitCounts: {
      ...prev.sectionVisitCounts,
      [section]: nextCount,
    },
  };
  return {
    nextState: touchRevision(base),
    isFirstVisit,
  };
}

export function completeTutorial(
  prev: GuideMemoryState,
  tutorialId: string
): GuideMemoryState {
  const tut = getTutorialById(tutorialId);
  const completedTutorialIds = prev.completedTutorialIds.includes(tutorialId)
    ? prev.completedTutorialIds
    : [...prev.completedTutorialIds, tutorialId];
  const rewardedTutorialIds = prev.rewardedTutorialIds.includes(tutorialId)
    ? prev.rewardedTutorialIds
    : [...prev.rewardedTutorialIds, tutorialId];
  const skippedTutorialIds = prev.skippedTutorialIds.filter((id) => id !== tutorialId);
  const knownFeatures =
    tut && !prev.knownFeatures.includes(tut.featureKey)
      ? [...prev.knownFeatures, tut.featureKey]
      : prev.knownFeatures;

  return touchRevision({
    ...prev,
    completedTutorialIds,
    rewardedTutorialIds,
    skippedTutorialIds,
    knownFeatures,
    lastActiveTutorialId: undefined,
    lastActiveStepIndex: undefined,
    pausedAt: undefined,
  });
}

export function skipTutorial(
  prev: GuideMemoryState,
  tutorialId: string
): GuideMemoryState {
  const alreadyCompleted = prev.completedTutorialIds.includes(tutorialId);
  const skippedTutorialIds =
    alreadyCompleted || prev.skippedTutorialIds.includes(tutorialId)
      ? prev.skippedTutorialIds
      : [...prev.skippedTutorialIds, tutorialId];

  return touchRevision({
    ...prev,
    skippedTutorialIds,
    lastActiveTutorialId: undefined,
    lastActiveStepIndex: undefined,
    pausedAt: undefined,
  });
}

export function saveActiveTutorialProgress(
  prev: GuideMemoryState,
  tutorialId: string | undefined,
  stepIndex: number | undefined,
  pausedAt?: string
): GuideMemoryState {
  return touchRevision({
    ...prev,
    lastActiveTutorialId: tutorialId,
    lastActiveStepIndex: stepIndex,
    pausedAt: tutorialId ? pausedAt : undefined,
  });
}

export function computeAdaptiveUserLevel(
  snapshot: Pick<
    GuideLiveContextSnapshot,
    | 'xp'
    | 'completedLessonsCount'
    | 'dominatedRecipesCount'
    | 'passedBookExamsCount'
    | 'currentSection'
  >,
  memory: GuideMemoryState
): {
  level: UserAdaptiveLevel;
  label: string;
  guidanceHint: string;
} {
  const sectionVisits = memory.sectionVisitCounts[snapshot.currentSection] || 0;
  const knowsCurrentSection =
    memory.visitedSections.includes(snapshot.currentSection) && sectionVisits >= 3;

  if (
    (memory.completedTutorialIds.length >= 5 || memory.familiarityScore >= 65) &&
    knowsCurrentSection
  ) {
    return {
      level: 'recurrente',
      label: 'Usuario recurrente',
      guidanceHint: 'Ayuda discreta bajo demanda sin repetir secciones conocidas.',
    };
  }

  if (
    snapshot.xp >= 350 ||
    snapshot.dominatedRecipesCount >= 3 ||
    snapshot.passedBookExamsCount >= 1
  ) {
    return {
      level: 'avanzado',
      label: 'Nivel avanzado',
      guidanceHint: 'Consejos técnicos, atajos y funciones adicionales.',
    };
  }

  if (
    snapshot.xp >= 80 ||
    snapshot.completedLessonsCount >= 2 ||
    memory.completedTutorialIds.length >= 2
  ) {
    return {
      level: 'intermedio',
      label: 'Nivel intermedio',
      guidanceHint: 'Explicaciones breves y directas con ejemplos puntuales.',
    };
  }

  return {
    level: 'principiante',
    label: 'Principiante',
    guidanceHint: 'Instrucciones detalladas paso a paso en cada elemento.',
  };
}

export function markFeatureKnown(
  prev: GuideMemoryState,
  featureKey: string
): GuideMemoryState {
  if (prev.knownFeatures.includes(featureKey)) return prev;
  return touchRevision({
    ...prev,
    knownFeatures: [...prev.knownFeatures, featureKey],
  });
}

export function dismissSectionTip(
  prev: GuideMemoryState,
  section: GuideSectionId
): GuideMemoryState {
  if (prev.dismissedSectionTips.includes(section)) return prev;
  return touchRevision({
    ...prev,
    dismissedSectionTips: [...prev.dismissedSectionTips, section],
  });
}

export function updateGuidePreferences(
  prev: GuideMemoryState,
  patch: Partial<GuidePreferences>
): GuideMemoryState {
  return touchRevision({
    ...prev,
    preferences: {
      ...prev.preferences,
      ...patch,
    },
  });
}

export function appendGuideChatMessage(
  prev: GuideMemoryState,
  message: GuideChatMessage
): GuideMemoryState {
  return touchRevision({
    ...prev,
    guideChatHistory: [...prev.guideChatHistory, message].slice(-40),
  });
}

export function clearGuideChatHistory(prev: GuideMemoryState): GuideMemoryState {
  return touchRevision({
    ...prev,
    guideChatHistory: [],
  });
}

export function getTutorialForSection(
  section: GuideSectionId,
  memory: GuideMemoryState
): {
  primaryTutorialId: string;
  relatedTutorialIds: string[];
} {
  const matches = CULINA_TUTORIALS.filter((t) => t.section === section);
  const uncompleted = matches.find(
    (t) =>
      !memory.completedTutorialIds.includes(t.id) &&
      !memory.skippedTutorialIds.includes(t.id)
  );
  const primary = uncompleted || matches[0] || CULINA_TUTORIALS[0];
  return {
    primaryTutorialId: primary.id,
    relatedTutorialIds: matches.map((m) => m.id),
  };
}

export function getCompanionRecommendations(
  memory: GuideMemoryState,
  snapshot: GuideLiveContextSnapshot
): GuideCompanionSuggestion[] {
  const suggestions: GuideCompanionSuggestion[] = [];
  const completedSet = new Set(memory.completedTutorialIds);
  const skippedSet = new Set(memory.skippedTutorialIds);
  const knownSet = new Set(memory.knownFeatures);

  // Never generate proactive tips while an evaluation or timed game is locked
  if (snapshot.isEvaluationLocked || snapshot.isTimedGameLocked) {
    return [];
  }

  const section = snapshot.currentSection;
  const sectionTutorials = CULINA_TUTORIALS.filter((t) => t.section === section);
  const firstPendingForSection = sectionTutorials.find(
    (t) => !completedSet.has(t.id) && !skippedSet.has(t.id)
  );

  const adaptive = computeAdaptiveUserLevel(snapshot, memory);

  // Recurrent users in familiar sections get quiet on-demand help without repetitive popups
  if (adaptive.level === 'recurrente') {
    return [];
  }

  const visitCount = memory.sectionVisitCounts[section] || 0;
  const tipDismissed = memory.dismissedSectionTips.includes(section);

  // 1. Onboarding tour priority on Inicio if never completed or skipped
  if (
    section === 'inicio' &&
    !completedSet.has('tut-recorrido-inicial') &&
    !skippedSet.has('tut-recorrido-inicial') &&
    !tipDismissed
  ) {
    suggestions.push({
      id: 'onboarding-tour-inicio',
      section,
      kind: 'first_visit',
      title: 'Recorrido inicial guiado (con recompensa)',
      message:
        'Te muestro en 5 acciones reales cómo usar Libros, Gimnasio, Perfil y Temas. Al terminar ganás XP, Culicoins, insignia y objeto 3D.',
      tutorialId: 'tut-recorrido-inicial',
      featureKey: 'feat-recorrido-inicial',
    });
  }

  // 2. First visit or early orientation in current section (only if not completed/dismissed)
  if (firstPendingForSection && !tipDismissed && visitCount <= 2) {
    suggestions.push({
      id: `first-visit-${section}`,
      section,
      kind: 'first_visit',
      title: `¿Recorremos ${SECTION_LABELS[section]}?`,
      message: firstPendingForSection.summary,
      tutorialId: firstPendingForSection.id,
      featureKey: firstPendingForSection.featureKey,
    });
  }

  // 2. Navigation help if the user has visited 3+ sections quickly without completing any tutorial
  if (
    memory.visitedSections.length >= 3 &&
    memory.completedTutorialIds.length === 0 &&
    !skippedSet.has('tut-inicio-navegacion')
  ) {
    suggestions.push({
      id: 'nav-helper-general',
      section,
      kind: 'navigation_tip',
      title: '¿Buscás por dónde empezar en Culina?',
      message:
        'En 2 minutos te muestro cómo se conectan Libros, Exámenes, Gimnasio y tu Cocina 3D para avanzar con claridad.',
      tutorialId: 'tut-inicio-navegacion',
      featureKey: 'feat-navegacion-general',
    });
  }

  // 3. Undiscovered real features based on actual state
  if (
    snapshot.kitchenPlacedCount <= 2 &&
    !completedSet.has('tut-cocina-3d') &&
    !knownSet.has('feat-cocina-3d') &&
    section !== 'cocina_3d'
  ) {
    suggestions.push({
      id: 'discover-kitchen-3d',
      section,
      kind: 'undiscovered_feature',
      title: 'Tu Cocina 3D te está esperando',
      message: `Tenés la cocina ${snapshot.kitchenStyleName} (Nivel ${snapshot.kitchenLevel}). Podés cambiar de ambiente y colocar objetos reales que desbloqueás estudiando.`,
      tutorialId: 'tut-cocina-3d',
      featureKey: 'feat-cocina-3d',
      action: {
        kind: 'open_kitchen_3d',
        label: 'Abrir Mi Cocina 3D',
        requiresConfirmation: true,
      },
    });
  }

  if (
    snapshot.gymXp === 0 &&
    !completedSet.has('tut-gimnasio-juegos') &&
    section !== 'gimnasio'
  ) {
    suggestions.push({
      id: 'discover-gym',
      section,
      kind: 'undiscovered_feature',
      title: 'Reforzá fundamentos en el Gimnasio',
      message:
        'Todavía no sumaste XP en el Gimnasio Culinario. Tiene 9 disciplinas técnicas independientes que preparan tus exámenes.',
      tutorialId: 'tut-gimnasio-juegos',
      featureKey: 'feat-gimnasio-juegos',
      action: {
        kind: 'navigate_tab',
        tabId: 'gimnasio',
        label: 'Explorar Gimnasio',
        requiresConfirmation: true,
      },
    });
  }

  if (
    snapshot.dominatedRecipesCount > 0 &&
    !completedSet.has('tut-xp-prestigio') &&
    section !== 'perfil'
  ) {
    suggestions.push({
      id: 'discover-prestige-badges',
      section,
      kind: 'undiscovered_feature',
      title: 'Tus logros ya generan Prestigio y Culicoins',
      message: `Llevás ${snapshot.academicPrestige} pts de Prestigio y ${snapshot.culicoins} Culicoins. Te explico cómo evolucionan tus insignias y rangos.`,
      tutorialId: 'tut-xp-prestigio',
      featureKey: 'feat-xp-prestigio',
    });
  }

  return suggestions.slice(0, 3);
}

export function buildLiveGuideContextSummary(
  snapshot: GuideLiveContextSnapshot,
  memory: GuideMemoryState
): string {
  const completedNames = memory.completedTutorialIds
    .map((id) => getTutorialById(id)?.shortTitle)
    .filter(Boolean);
  const adaptive = computeAdaptiveUserLevel(snapshot, memory);

  return [
    `Pantalla actual: ${snapshot.currentSectionLabel} (${snapshot.currentSection})`,
    `Tema visual activo: ${snapshot.activeThemeName} (${snapshot.activeThemeId})`,
    `Estudiante: ${snapshot.userName} · Perfil adaptativo: ${adaptive.label} · Rango: ${snapshot.academicRankTitle} (${snapshot.academicPrestige} Prestigio)`,
    `Progreso real: ${snapshot.xp} XP · Racha ${snapshot.streakDays} días · ${snapshot.completedLessonsCount} lecciones · ${snapshot.dominatedRecipesCount}/${snapshot.totalRecipesCount} recetas dominadas`,
    `Exámenes y logros: ${snapshot.passedBookExamsCount} finales de libro · ${snapshot.passedCertificationsCount} certificaciones · ${snapshot.unlockedBadgesCount} insignias · ${snapshot.gymXp} XP Gimnasio`,
    `Economía y Cocina 3D: ${snapshot.culicoins} Culicoins · Cocina "${snapshot.kitchenStyleName}" Nivel ${snapshot.kitchenLevel} (${snapshot.kitchenPlacedCount} colocados / ${snapshot.kitchenOwnedCount} desbloqueados)`,
    `Nivel de detalle preferido: ${memory.preferences.assistanceLevel}`,
    completedNames.length > 0
      ? `Tutoriales ya completados: ${completedNames.join(', ')}`
      : 'Aún no completó tutoriales del guía.',
  ].join('\n');
}
