import { personalStorage } from '../lib/sync/personalStorage';
import { BOOKS } from '../data/culinaData';
import { CULINARY_SKILLS, GYM_DRILLS } from '../data/culinarySkillsData';
import { UserProgress } from '../types/culina';
import {
  AnyGymDrill,
  CulinarySkillDefinition,
  GymAchievement,
  GymDifficulty,
  GymProgress,
  SkillProgressStats,
} from '../types/gym';
import { CulinarySkillId, PedagogicalMemory } from '../types/professor';

const GYM_PROGRESS_KEY = 'culina_gym_progress_v1';

export const GYM_DIFFICULTY_ORDER: GymDifficulty[] = [
  'principiante',
  'basico',
  'intermedio',
  'avanzado',
  'profesional',
];

export const GYM_DIFFICULTY_LABELS: Record<GymDifficulty, string> = {
  principiante: 'Principiante',
  basico: 'Básico',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
  profesional: 'Profesional',
};

export const GYM_DIFFICULTY_XP: Record<GymDifficulty, number> = {
  principiante: 20,
  basico: 28,
  intermedio: 36,
  avanzado: 45,
  profesional: 55,
};

export const GYM_ACHIEVEMENTS: GymAchievement[] = [
  {
    id: 'gym-first-rep',
    title: 'Primera sesión de técnica',
    description: 'Completá tu primer entrenamiento en el Gimnasio Culinario.',
    requirementLabel: '1 entrenamiento',
  },
  {
    id: 'gym-transfer',
    title: 'Criterio transferible',
    description: 'Entrená al menos 4 categorías distintas del Mapa de Habilidades.',
    requirementLabel: '4 categorías entrenadas',
  },
  {
    id: 'gym-precision',
    title: 'Mano precisa',
    description: 'Alcanzá 90%+ de precisión en una práctica sin apuro.',
    requirementLabel: '90%+ de precisión',
  },
  {
    id: 'gym-science-lab',
    title: 'Mente científica',
    description: 'Completá un entrenamiento generado con IA o de nivel Avanzado.',
    requirementLabel: 'IA o nivel Avanzado',
  },
  {
    id: 'gym-all-nine',
    title: 'Brigada integral',
    description: 'Registrá práctica en las 9 disciplinas culinarias del gimnasio.',
    requirementLabel: '9 disciplinas activas',
  },
];

export interface GymLevelInfo {
  level: number;
  title: string;
  currentMinXp: number;
  nextLevelXp: number;
  progressPct: number;
}

const GYM_LEVEL_TITLES = [
  'Aprendiz de Técnica',
  'Practicante de Estación',
  'Oficial de Cocina',
  'Especialista Técnico',
  'Maestro del Gimnasio',
];

export function getGymLevelInfo(gymXp: number): GymLevelInfo {
  const perLevel = 100;
  const level = Math.floor(gymXp / perLevel) + 1;
  const currentMinXp = (level - 1) * perLevel;
  const nextLevelXp = level * perLevel;
  const progressPct = Math.min(100, Math.round(((gymXp - currentMinXp) / perLevel) * 100));
  const title = GYM_LEVEL_TITLES[Math.min(level - 1, GYM_LEVEL_TITLES.length - 1)];
  return { level, title, currentMinXp, nextLevelXp, progressPct };
}

function createInitialSkillStats(): Record<CulinarySkillId, SkillProgressStats> {
  const map = {} as Record<CulinarySkillId, SkillProgressStats>;
  for (const skill of CULINARY_SKILLS) {
    map[skill.id] = {
      xp: 0,
      masteryPct: 0,
      drillsCompleted: 0,
      bestAccuracyPct: 0,
      currentDifficulty: 'principiante',
      lastTrainedAt: null,
    };
  }
  return map;
}

export function createDefaultGymProgress(): GymProgress {
  return {
    gymXp: 0,
    totalDrillsCompleted: 0,
    completedDrillIds: [],
    aiDrillsCompleted: 0,
    skillStats: createInitialSkillStats(),
    unlockedAchievementIds: [],
    recentDrillSummaries: [],
  };
}

export function loadGymProgress(): GymProgress {
  try {
    const raw = personalStorage.getItem(GYM_PROGRESS_KEY);
    if (!raw) return createDefaultGymProgress();
    const parsed = JSON.parse(raw) as Partial<GymProgress>;
    const defaults = createDefaultGymProgress();
    const mergedSkills = createInitialSkillStats();
    if (parsed.skillStats) {
      for (const skill of CULINARY_SKILLS) {
        if (parsed.skillStats[skill.id]) {
          mergedSkills[skill.id] = {
            ...mergedSkills[skill.id],
            ...parsed.skillStats[skill.id],
          };
        }
      }
    }
    return {
      ...defaults,
      ...parsed,
      completedDrillIds: Array.isArray(parsed.completedDrillIds)
        ? Array.from(new Set(parsed.completedDrillIds))
        : [],
      unlockedAchievementIds: Array.isArray(parsed.unlockedAchievementIds)
        ? Array.from(new Set(parsed.unlockedAchievementIds))
        : [],
      recentDrillSummaries: Array.isArray(parsed.recentDrillSummaries)
        ? parsed.recentDrillSummaries.slice(0, 12)
        : [],
      skillStats: mergedSkills,
    };
  } catch {
    return createDefaultGymProgress();
  }
}

export function saveGymProgress(progress: GymProgress): void {
  try {
    personalStorage.setItem(GYM_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors
  }
}

export function resetGymProgress(): GymProgress {
  const fresh = createDefaultGymProgress();
  saveGymProgress(fresh);
  return fresh;
}

export function deriveAdaptiveDifficulty(
  stat: SkillProgressStats
): GymDifficulty {
  if (stat.masteryPct >= 82 && stat.bestAccuracyPct >= 85) return 'profesional';
  if (stat.masteryPct >= 62) return 'avanzado';
  if (stat.masteryPct >= 40) return 'intermedio';
  if (stat.drillsCompleted >= 1 || stat.masteryPct >= 18) return 'basico';
  return 'principiante';
}

export function recordGymDrillOutcome(
  prev: GymProgress,
  drill: AnyGymDrill,
  accuracyPct: number
): {
  nextProgress: GymProgress;
  xpAwarded: number;
  newAchievements: GymAchievement[];
} {
  const clampedAcc = Math.max(0, Math.min(100, Math.round(accuracyPct)));
  const baseXp = GYM_DIFFICULTY_XP[drill.difficulty];
  const alreadyCompleted = prev.completedDrillIds.includes(drill.id);
  // Prioritizes precision without allowing infinite repetition farming of the exact same drill
  const xpAwarded = alreadyCompleted
    ? Math.max(4, Math.round(baseXp * 0.25 * (clampedAcc / 100)))
    : Math.max(8, Math.round(baseXp * (0.45 + 0.55 * (clampedAcc / 100))));

  const prevSkill = prev.skillStats[drill.skillId];
  const masteryGain =
    clampedAcc >= 80 ? 22 : clampedAcc >= 60 ? 15 : Math.max(6, Math.round(clampedAcc * 0.14));
  const nextMastery = Math.min(
    100,
    prevSkill.masteryPct + (alreadyCompleted ? Math.round(masteryGain * 0.4) : masteryGain)
  );
  const nextBest = Math.max(prevSkill.bestAccuracyPct, clampedAcc);
  const nextDrillsCount = prevSkill.drillsCompleted + 1;

  const draftSkill: SkillProgressStats = {
    xp: prevSkill.xp + xpAwarded,
    masteryPct: nextMastery,
    drillsCompleted: nextDrillsCount,
    bestAccuracyPct: nextBest,
    currentDifficulty: prevSkill.currentDifficulty,
    lastTrainedAt: new Date().toISOString(),
  };
  draftSkill.currentDifficulty = deriveAdaptiveDifficulty(draftSkill);

  const nextSkillStats = {
    ...prev.skillStats,
    [drill.skillId]: draftSkill,
  };

  const nextCompletedDrillIds = alreadyCompleted
    ? prev.completedDrillIds
    : [...prev.completedDrillIds, drill.id];

  const nextAiCount = prev.aiDrillsCompleted + (drill.isAiGenerated ? 1 : 0);

  const activeSkillsCount = CULINARY_SKILLS.filter(
    (s) => nextSkillStats[s.id].drillsCompleted > 0
  ).length;

  const unlockedSet = new Set(prev.unlockedAchievementIds);
  if (prev.totalDrillsCompleted + 1 >= 1) unlockedSet.add('gym-first-rep');
  if (activeSkillsCount >= 4) unlockedSet.add('gym-transfer');
  if (clampedAcc >= 90) unlockedSet.add('gym-precision');
  if (
    drill.isAiGenerated ||
    drill.difficulty === 'avanzado' ||
    drill.difficulty === 'profesional'
  ) {
    unlockedSet.add('gym-science-lab');
  }
  if (activeSkillsCount >= CULINARY_SKILLS.length) unlockedSet.add('gym-all-nine');

  const nextUnlockedIds = Array.from(unlockedSet);
  const newAchievements = GYM_ACHIEVEMENTS.filter(
    (a) => nextUnlockedIds.includes(a.id) && !prev.unlockedAchievementIds.includes(a.id)
  );

  const nextProgress: GymProgress = {
    gymXp: prev.gymXp + xpAwarded,
    totalDrillsCompleted: prev.totalDrillsCompleted + 1,
    completedDrillIds: nextCompletedDrillIds,
    aiDrillsCompleted: nextAiCount,
    skillStats: nextSkillStats,
    unlockedAchievementIds: nextUnlockedIds,
    recentDrillSummaries: [
      {
        drillId: drill.id,
        skillId: drill.skillId,
        title: drill.title,
        accuracyPct: clampedAcc,
        xpEarned: xpAwarded,
        completedAt: new Date().toISOString(),
      },
      ...prev.recentDrillSummaries,
    ].slice(0, 12),
  };

  return { nextProgress, xpAwarded, newAchievements };
}

export interface ProfessorSkillRecommendation {
  skill: CulinarySkillDefinition;
  reason: string;
  bookTitles: string[];
  suggestedDrill: AnyGymDrill;
}

/**
 * Recommends 3 high-leverage Culinary Gym skills grounded in the learner's active books,
 * pedagogical errors, and untrained gaps — never unlocking recipes or bypassing evaluations.
 */
export function getProfessorRecommendedSkills(
  userProgress: UserProgress,
  gymProgress: GymProgress,
  memory: PedagogicalMemory
): ProfessorSkillRecommendation[] {
  const activeBookIds = new Set<string>();
  BOOKS.forEach((book) => {
    const hasActivity = book.lessonIds.some(
      (id) =>
        userProgress.startedLessonIds.includes(id) ||
        userProgress.completedLessonIds.includes(id)
    );
    if (hasActivity) activeBookIds.add(book.id);
  });

  const errorSkillIds = new Set<CulinarySkillId>();
  memory.frequentErrors.forEach((err) => {
    if (err.skillId) errorSkillIds.add(err.skillId);
  });

  const scored = CULINARY_SKILLS.map((skill) => {
    const stat = gymProgress.skillStats[skill.id];
    const matchingBooks = BOOKS.filter(
      (b) => activeBookIds.has(b.id) && skill.relatedBookIds.includes(b.id)
    );
    const hasError = errorSkillIds.has(skill.id);

    let priority = 0;
    if (hasError) priority += 50;
    if (matchingBooks.length > 0) priority += 30;
    if (stat.masteryPct < 35) priority += 20;
    priority -= stat.masteryPct * 0.25;

    let reason = skill.transferableNote;
    if (hasError) {
      reason = `Refuerzo sugerido por errores recientes en esta técnica; practicarla acá fortalecerá tus próximas lecciones.`;
    } else if (matchingBooks.length > 0) {
      reason = `Clave para tus libros activos (${matchingBooks.map((b) => b.title).join(', ')}).`;
    }

    const drillsForSkill = GYM_DRILLS.filter((d) => d.skillId === skill.id);
    const uncompleted = drillsForSkill.find(
      (d) => !gymProgress.completedDrillIds.includes(d.id)
    );
    const suggestedDrill = uncompleted || drillsForSkill[0];

    return {
      skill,
      priority,
      reason,
      bookTitles: BOOKS.filter((b) => skill.relatedBookIds.includes(b.id)).map(
        (b) => b.title
      ),
      suggestedDrill,
    };
  });

  return scored
    .filter((item) => Boolean(item.suggestedDrill))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 3)
    .map(({ skill, reason, bookTitles, suggestedDrill }) => ({
      skill,
      reason,
      bookTitles,
      suggestedDrill,
    }));
}
