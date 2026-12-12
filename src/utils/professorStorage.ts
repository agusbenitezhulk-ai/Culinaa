import { personalStorage } from '../lib/sync/personalStorage';
import { BOOKS, LESSONS, RECIPES } from '../data/culinaData';
import { CULINARY_SKILLS } from '../data/culinarySkillsData';
import { UserProgress } from '../types/culina';
import { GymProgress } from '../types/gym';
import {
  CulinarySkillId,
  PedagogicalMemory,
  ProfessorChatMessage,
  ProfessorInquiryStyle,
} from '../types/professor';
import { getBookMasteryStats } from './mastery';

const PEDAGOGICAL_MEMORY_KEY = 'culina_pedagogical_memory_v1';

export const PROFESSOR_STYLE_LABELS: Record<ProfessorInquiryStyle, string> = {
  more_depth: 'Más profundidad',
  another_example: 'Otro ejemplo',
  different_explanation: 'Explicación diferente',
  demonstration: 'Una demostración',
  scientific_explanation: 'Explicación científica',
  analogy: 'Una analogía',
  extra_practice: 'Práctica adicional',
};

export function createDefaultPedagogicalMemory(): PedagogicalMemory {
  return {
    masteredTechniques: [],
    demonstratedKnowledge: [],
    frequentErrors: [],
    struggles: [],
    reinforcementsGiven: [],
    effectiveMethods: {},
    gapInterventionsCompleted: 0,
    notes: [],
    conversationHistory: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function loadPedagogicalMemory(): PedagogicalMemory {
  try {
    const raw = personalStorage.getItem(PEDAGOGICAL_MEMORY_KEY);
    if (!raw) return createDefaultPedagogicalMemory();
    const parsed = JSON.parse(raw) as Partial<PedagogicalMemory>;
    const defaults = createDefaultPedagogicalMemory();
    return {
      ...defaults,
      ...parsed,
      masteredTechniques: Array.isArray(parsed.masteredTechniques)
        ? Array.from(new Set(parsed.masteredTechniques))
        : defaults.masteredTechniques,
      demonstratedKnowledge: Array.isArray(parsed.demonstratedKnowledge)
        ? Array.from(new Set(parsed.demonstratedKnowledge))
        : defaults.demonstratedKnowledge,
      frequentErrors: Array.isArray(parsed.frequentErrors)
        ? parsed.frequentErrors
        : [],
      struggles: Array.isArray(parsed.struggles)
        ? Array.from(new Set(parsed.struggles))
        : [],
      reinforcementsGiven: Array.isArray(parsed.reinforcementsGiven)
        ? parsed.reinforcementsGiven
        : [],
      effectiveMethods: parsed.effectiveMethods || {},
      gapInterventionsCompleted:
        typeof parsed.gapInterventionsCompleted === 'number'
          ? parsed.gapInterventionsCompleted
          : 0,
      notes: Array.isArray(parsed.notes) ? parsed.notes : defaults.notes,
      conversationHistory: Array.isArray(parsed.conversationHistory)
        ? parsed.conversationHistory.slice(-24)
        : [],
      lastUpdatedAt: parsed.lastUpdatedAt || defaults.lastUpdatedAt,
    };
  } catch {
    return createDefaultPedagogicalMemory();
  }
}

export function savePedagogicalMemory(memory: PedagogicalMemory): void {
  try {
    personalStorage.setItem(PEDAGOGICAL_MEMORY_KEY, JSON.stringify(memory));
  } catch {
    // Ignore quota errors
  }
}

export function resetPedagogicalMemory(): PedagogicalMemory {
  const fresh = createDefaultPedagogicalMemory();
  savePedagogicalMemory(fresh);
  return fresh;
}

export function recordLessonOrGymError(
  prev: PedagogicalMemory,
  params: { topic: string; detail: string; skillId?: CulinarySkillId }
): PedagogicalMemory {
  const now = new Date().toISOString();
  const existingIdx = prev.frequentErrors.findIndex(
    (e) => e.topic.toLowerCase() === params.topic.toLowerCase()
  );

  let nextErrors = [...prev.frequentErrors];
  if (existingIdx >= 0) {
    const cur = nextErrors[existingIdx];
    nextErrors[existingIdx] = {
      ...cur,
      detail: params.detail,
      count: cur.count + 1,
      lastSeenAt: now,
    };
  } else {
    nextErrors.unshift({
      id: `err-${Date.now()}`,
      topic: params.topic,
      skillId: params.skillId,
      detail: params.detail,
      count: 1,
      lastSeenAt: now,
    });
  }
  nextErrors = nextErrors.slice(0, 14);

  const nextStruggles = prev.struggles.includes(params.topic)
    ? prev.struggles
    : [params.topic, ...prev.struggles].slice(0, 10);

  return {
    ...prev,
    frequentErrors: nextErrors,
    struggles: nextStruggles,
    lastUpdatedAt: now,
  };
}

export function recordMasteredConcept(
  prev: PedagogicalMemory,
  params: {
    technique?: string;
    knowledge?: string;
    lastEffectiveStyle?: ProfessorInquiryStyle;
  }
): PedagogicalMemory {
  const now = new Date().toISOString();
  const masteredTechniques =
    params.technique && !prev.masteredTechniques.includes(params.technique)
      ? [params.technique, ...prev.masteredTechniques].slice(0, 18)
      : prev.masteredTechniques;

  const demonstratedKnowledge =
    params.knowledge && !prev.demonstratedKnowledge.includes(params.knowledge)
      ? [params.knowledge, ...prev.demonstratedKnowledge].slice(0, 20)
      : prev.demonstratedKnowledge;

  const effectiveMethods = { ...prev.effectiveMethods };
  if (params.lastEffectiveStyle) {
    effectiveMethods[params.lastEffectiveStyle] =
      (effectiveMethods[params.lastEffectiveStyle] || 0) + 1;
  }

  return {
    ...prev,
    masteredTechniques,
    demonstratedKnowledge,
    effectiveMethods,
    lastUpdatedAt: now,
  };
}

export function recordReinforcement(
  prev: PedagogicalMemory,
  params: { topic: string; style: ProfessorInquiryStyle; skillId?: CulinarySkillId }
): PedagogicalMemory {
  const now = new Date().toISOString();
  return {
    ...prev,
    reinforcementsGiven: [
      {
        id: `reinf-${Date.now()}`,
        topic: params.topic,
        skillId: params.skillId,
        style: params.style,
        timestamp: now,
      },
      ...prev.reinforcementsGiven,
    ].slice(0, 20),
    lastUpdatedAt: now,
  };
}

export function appendConversationTurn(
  prev: PedagogicalMemory,
  messages: ProfessorChatMessage[]
): PedagogicalMemory {
  return {
    ...prev,
    conversationHistory: [...prev.conversationHistory, ...messages].slice(-24),
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function buildPedagogicalSummary(
  memory: PedagogicalMemory,
  userProgress: UserProgress
): string {
  const passedRecipes = RECIPES.filter((r) =>
    userProgress.passedEvaluationRecipeIds.includes(r.id)
  ).map((r) => r.title);

  const pendingEvaluationRecipes = RECIPES.filter(
    (r) =>
      userProgress.completedLessonIds.includes(r.lessonId) &&
      !userProgress.passedEvaluationRecipeIds.includes(r.id)
  ).map((r) => r.title);

  const topMethods = Object.entries(memory.effectiveMethods)
    .sort((a, b) => (b[1] || 0) - (a[1] || 0))
    .slice(0, 2)
    .map(([style]) => PROFESSOR_STYLE_LABELS[style as ProfessorInquiryStyle] || style);

  const errorsText =
    memory.frequentErrors.length > 0
      ? memory.frequentErrors
          .slice(0, 4)
          .map((e) => `${e.topic} (${e.count}x: ${e.detail})`)
          .join('; ')
      : 'Sin errores recurrentes registrados todavía';

  return [
    `Alumno: ${userProgress.userName} (XP total: ${userProgress.xp}, racha: ${userProgress.streakDays} días).`,
    `Lecciones completadas: ${userProgress.completedLessonIds.length}/${LESSONS.length}.`,
    `Evaluaciones aprobadas: ${passedRecipes.length > 0 ? passedRecipes.join(', ') : 'ninguna aún'}.`,
    `Evaluaciones pendientes tras lección: ${pendingEvaluationRecipes.length > 0 ? pendingEvaluationRecipes.join(', ') : 'ninguna pendiente'}.`,
    `Técnicas consolidadas: ${memory.masteredTechniques.slice(0, 5).join(', ') || 'en construcción'}.`,
    `Errores o dificultades observadas: ${errorsText}.`,
    `Intervenciones de brecha completadas: ${memory.gapInterventionsCompleted}.`,
    `Estilos que mejor resultado dieron: ${topMethods.length > 0 ? topMethods.join(', ') : 'explicación científica y ejemplos prácticos'}.`,
  ].join('\n');
}

export function buildActiveBooksSummary(userProgress: UserProgress): string {
  return BOOKS.map((b) => {
    const stats = getBookMasteryStats(b, userProgress);
    return `- ${b.title}: ${stats.dominatedCount}/${stats.totalRecipes} dominadas, ${stats.learningCount} en aprendizaje`;
  }).join('\n');
}

export function buildSkillMapSummary(gymProgress: GymProgress): string {
  return CULINARY_SKILLS.map((skill) => {
    const stat = gymProgress.skillStats[skill.id];
    return `- ${skill.title}: ${stat.masteryPct}% (${stat.currentDifficulty}, ${stat.drillsCompleted} prácticas)`;
  }).join('\n');
}
