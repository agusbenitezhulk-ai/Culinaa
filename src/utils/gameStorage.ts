import { personalStorage } from '../lib/sync/personalStorage';
import {
  GameDifficulty,
  GameGoal,
  GameId,
  GameProgress,
  GameReward,
  GameScoreBreakdown,
} from '../types/games';
import { UserProgress } from '../types/culina';
import { getTodayKey } from './storage';

const GAME_PROGRESS_KEY = 'culina_games_progress_v1';

export const DIFFICULTY_LABELS: Record<GameDifficulty, string> = {
  principiante: 'Principiante',
  intermedio: 'Intermedio',
  experto: 'Experto',
};

export const DIFFICULTY_XP_CAP: Record<GameDifficulty, number> = {
  principiante: 30,
  intermedio: 45,
  experto: 65,
};

export const DAILY_CHALLENGE_BONUS_XP = 25;

export const GAME_REWARD_KIND_LABELS: Record<GameReward['kind'], string> = {
  utensilio: 'Utensilio',
  insignia: 'Insignia',
  titulo: 'Título de chef',
  desafio_especial: 'Desafío especial',
};

export const GAME_REWARDS: GameReward[] = [
  {
    id: 'rew-utensil-skillet',
    kind: 'utensilio',
    title: 'Sartén de hierro curada',
    description: 'Desbloqueás la sartén clásica tras completar tu primer desafío culinario.',
    requirementLabel: '1 desafío jugado',
  },
  {
    id: 'rew-utensil-mortar',
    kind: 'utensilio',
    title: 'Mortero de piedra',
    description: 'Herramienta de aromas ganada al equilibrar sabores con 80+ puntos.',
    requirementLabel: '80+ pts en Laboratorio',
  },
  {
    id: 'rew-utensil-thermometer',
    kind: 'utensilio',
    title: 'Termómetro de precisión',
    description: 'Control térmico comprobado al resolver errores de calor o técnica.',
    requirementLabel: '80+ pts en Detective o Técnica',
  },
  {
    id: 'rew-badge-rescue',
    kind: 'insignia',
    title: 'Insignia: Manos que resuelven',
    description: 'Resolviste tres problemas de rescate o auditoría sin perder criterio.',
    requirementLabel: '3 rescates o auditorías',
  },
  {
    id: 'rew-special-three-course',
    kind: 'desafio_especial',
    title: 'Especial: Cena de tres tiempos',
    description: 'Habilita el desafío especial de cocina completa en Desafío de Chef.',
    requirementLabel: '4 desafíos completados',
  },
  {
    id: 'rew-title-sous',
    kind: 'titulo',
    title: 'Título: Sous Chef de Estación',
    description: 'Reconocimiento por dominar tiempos en Contrarreloj y sumar 150 XP en juegos.',
    requirementLabel: '80+ Contrarreloj y 150 XP',
  },
  {
    id: 'rew-title-polyvalent',
    kind: 'titulo',
    title: 'Título: Chef Polivalente',
    description: 'Completaste los seis minijuegos de Culina con criterio real de cocina.',
    requirementLabel: '6 minijuegos jugados',
  },
];

export function createDefaultGameProgress(): GameProgress {
  return {
    totalGameXp: 0,
    gamesPlayed: 0,
    completedScenarioIds: [],
    recordsByScenario: {},
    bestScoreByGame: {},
    completedDailyKeys: [],
    dailyBestScore: 0,
    dailyStreak: 0,
    lastDailyDate: '',
    unlockedRewardIds: [],
    discoveredFlavorIngredients: [],
    techniqueRunsCount: 0,
    problemSolvesCount: 0,
    recordsBrokenCount: 0,
    soundEnabled: true,
    reduceAnimations: false,
  };
}

export function loadGameProgress(): GameProgress {
  try {
    const raw = personalStorage.getItem(GAME_PROGRESS_KEY);
    if (!raw) return createDefaultGameProgress();
    const parsed = JSON.parse(raw) as Partial<GameProgress>;
    const defaults = createDefaultGameProgress();
    return {
      ...defaults,
      ...parsed,
      completedScenarioIds: Array.isArray(parsed.completedScenarioIds)
        ? Array.from(new Set(parsed.completedScenarioIds))
        : [],
      recordsByScenario: parsed.recordsByScenario || {},
      bestScoreByGame: parsed.bestScoreByGame || {},
      completedDailyKeys: Array.isArray(parsed.completedDailyKeys)
        ? Array.from(new Set(parsed.completedDailyKeys))
        : [],
      unlockedRewardIds: Array.isArray(parsed.unlockedRewardIds)
        ? Array.from(new Set(parsed.unlockedRewardIds))
        : [],
      discoveredFlavorIngredients: Array.isArray(parsed.discoveredFlavorIngredients)
        ? Array.from(new Set(parsed.discoveredFlavorIngredients))
        : [],
      techniqueRunsCount:
        typeof parsed.techniqueRunsCount === 'number' ? parsed.techniqueRunsCount : 0,
      problemSolvesCount:
        typeof parsed.problemSolvesCount === 'number' ? parsed.problemSolvesCount : 0,
      recordsBrokenCount:
        typeof parsed.recordsBrokenCount === 'number' ? parsed.recordsBrokenCount : 0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      reduceAnimations:
        typeof parsed.reduceAnimations === 'boolean' ? parsed.reduceAnimations : false,
    };
  } catch {
    return createDefaultGameProgress();
  }
}

export function saveGameProgress(gameProgress: GameProgress): void {
  try {
    personalStorage.setItem(GAME_PROGRESS_KEY, JSON.stringify(gameProgress));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function resetGameProgress(): GameProgress {
  const fresh = createDefaultGameProgress();
  saveGameProgress(fresh);
  return fresh;
}

export function computeScoreBreakdown(
  precision: number,
  technique: number,
  efficiency: number,
  knowledge: number
): GameScoreBreakdown {
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const p = clamp(precision);
  const t = clamp(technique);
  const e = clamp(efficiency);
  const k = clamp(knowledge);
  const total = Math.round(p * 0.3 + t * 0.25 + e * 0.2 + k * 0.25);
  return {
    precision: p,
    technique: t,
    efficiency: e,
    knowledge: k,
    total,
  };
}

export function deriveSkillInsights(breakdown: GameScoreBreakdown): {
  demonstratedSkills: string[];
  areasToImprove: string[];
} {
  const axes = [
    {
      score: breakdown.precision,
      strength: 'Precisión en ingredientes y diagnóstico',
      improve: 'Afinar la selección exacta de ingredientes o fallos',
    },
    {
      score: breakdown.technique,
      strength: 'Aplicación correcta de técnica y temperatura',
      improve: 'Cuidar el punto de fuego y el método de cocción',
    },
    {
      score: breakdown.efficiency,
      strength: 'Organización y aprovechamiento de recursos',
      improve: 'Optimizar tiempos y evitar pasos innecesarios',
    },
    {
      score: breakdown.knowledge,
      strength: 'Fundamento culinario e inocuidad',
      improve: 'Repasar el porqué físico y químico detrás de cada paso',
    },
  ];

  const demonstratedSkills = axes
    .filter((a) => a.score >= 75)
    .map((a) => a.strength);

  const areasToImprove = axes
    .filter((a) => a.score < 75)
    .map((a) => a.improve);

  if (demonstratedSkills.length === 0) {
    const top = [...axes].sort((a, b) => b.score - a.score)[0];
    demonstratedSkills.push(top.strength);
  }

  return { demonstratedSkills, areasToImprove };
}

export function getGameChefTitle(gameProgress: GameProgress): string {
  if (gameProgress.unlockedRewardIds.includes('rew-title-polyvalent')) {
    return 'Chef Polivalente';
  }
  if (gameProgress.unlockedRewardIds.includes('rew-title-sous')) {
    return 'Sous Chef de Estación';
  }
  if (gameProgress.completedScenarioIds.length >= 3) {
    return 'Cocinero de Partida';
  }
  if (gameProgress.gamesPlayed >= 1) {
    return 'Pinche de Mesada';
  }
  return 'Aprendiz en Cocina';
}

export function getGameGoals(gameProgress: GameProgress): GameGoal[] {
  const distinctGames = Object.keys(gameProgress.bestScoreByGame).length;
  return [
    {
      id: 'goal-tech',
      title: 'Completá 3 desafíos de técnica o chef',
      current: Math.min(3, gameProgress.techniqueRunsCount),
      target: 3,
      completed: gameProgress.techniqueRunsCount >= 3,
    },
    {
      id: 'goal-solve',
      title: 'Resolvé 3 rescates o auditorías',
      current: Math.min(3, gameProgress.problemSolvesCount),
      target: 3,
      completed: gameProgress.problemSolvesCount >= 3,
    },
    {
      id: 'goal-flavors',
      title: 'Combiná 8 ingredientes en Laboratorio',
      current: Math.min(8, gameProgress.discoveredFlavorIngredients.length),
      target: 8,
      completed: gameProgress.discoveredFlavorIngredients.length >= 8,
    },
    {
      id: 'goal-record',
      title: 'Superá un récord personal en partida',
      current: Math.min(1, gameProgress.recordsBrokenCount),
      target: 1,
      completed: gameProgress.recordsBrokenCount >= 1,
    },
    {
      id: 'goal-all',
      title: 'Probá los 6 minijuegos de Culina',
      current: Math.min(6, distinctGames),
      target: 6,
      completed: distinctGames >= 6,
    },
  ];
}

/**
 * Computes incremental XP without permitting infinite XP farming by repeating the same scenario.
 */
export function calculateNonFarmableXp(
  previousEarnedXp: number,
  difficulty: GameDifficulty,
  scoreTotal: number,
  isDailyChallenge: boolean,
  alreadyCompletedToday: boolean
): number {
  const cap = DIFFICULTY_XP_CAP[difficulty];
  const targetScenarioXp = Math.max(5, Math.round((scoreTotal / 100) * cap));
  const scenarioDelta = Math.max(0, targetScenarioXp - previousEarnedXp);
  const dailyBonus =
    isDailyChallenge && !alreadyCompletedToday && scoreTotal >= 50
      ? DAILY_CHALLENGE_BONUS_XP
      : 0;
  return scenarioDelta + dailyBonus;
}

export function evaluateUnlockedRewards(
  nextProgress: GameProgress,
  lastGameId: GameId,
  lastScore: number
): string[] {
  const unlocked = new Set(nextProgress.unlockedRewardIds);

  if (nextProgress.gamesPlayed >= 1) {
    unlocked.add('rew-utensil-skillet');
  }
  if (lastGameId === 'flavor_lab' && lastScore >= 80) {
    unlocked.add('rew-utensil-mortar');
  }
  if (
    (lastGameId === 'gastro_detective' || lastGameId === 'technique_duel') &&
    lastScore >= 80
  ) {
    unlocked.add('rew-utensil-thermometer');
  }
  if (nextProgress.problemSolvesCount >= 3) {
    unlocked.add('rew-badge-rescue');
  }
  if (nextProgress.completedScenarioIds.length >= 4) {
    unlocked.add('rew-special-three-course');
  }
  if (
    (nextProgress.bestScoreByGame.time_attack ?? 0) >= 80 &&
    nextProgress.totalGameXp >= 150
  ) {
    unlocked.add('rew-title-sous');
  }
  const distinctGamesPlayed = Object.keys(nextProgress.bestScoreByGame).length;
  if (distinctGamesPlayed >= 6) {
    unlocked.add('rew-title-polyvalent');
  }

  return Array.from(unlocked);
}

export function getRecommendedDifficulty(
  gameId: GameId,
  gameProgress: GameProgress,
  userProgress: UserProgress
): GameDifficulty {
  const bestScore = gameProgress.bestScoreByGame[gameId] ?? 0;
  const masteredCount = userProgress.passedEvaluationRecipeIds.length;
  const completedLessons = userProgress.completedLessonIds.length;

  if (bestScore >= 82 || masteredCount >= 5) {
    return 'experto';
  }
  if (bestScore >= 60 || completedLessons >= 4 || masteredCount >= 2) {
    return 'intermedio';
  }
  return 'principiante';
}

export function recordGameOutcome(
  prev: GameProgress,
  params: {
    gameId: GameId;
    scenarioId: string;
    difficulty: GameDifficulty;
    breakdown: GameScoreBreakdown;
    isDailyChallenge: boolean;
    discoveredFlavorIds?: string[];
  }
): {
  nextProgress: GameProgress;
  xpAwarded: number;
  isNewRecord: boolean;
  newlyUnlockedRewards: GameReward[];
} {
  const todayKey = getTodayKey();
  const prevRecord = prev.recordsByScenario[params.scenarioId];
  const alreadyCompletedToday = prev.completedDailyKeys.includes(todayKey);

  const xpAwarded = calculateNonFarmableXp(
    prevRecord?.xpEarnedFromScenario ?? 0,
    params.difficulty,
    params.breakdown.total,
    params.isDailyChallenge,
    alreadyCompletedToday
  );

  const prevGameBest = prev.bestScoreByGame[params.gameId] ?? 0;
  const beatPreviousAttempt = Boolean(
    prevRecord && params.breakdown.total > prevRecord.bestScore
  );
  const isNewRecord = !prevRecord || beatPreviousAttempt;

  const updatedScenarioRecord = {
    bestScore: Math.max(prevRecord?.bestScore ?? 0, params.breakdown.total),
    bestBreakdown:
      !prevRecord || params.breakdown.total >= prevRecord.bestScore
        ? params.breakdown
        : prevRecord.bestBreakdown,
    attempts: (prevRecord?.attempts ?? 0) + 1,
    xpEarnedFromScenario:
      (prevRecord?.xpEarnedFromScenario ?? 0) +
      Math.max(
        0,
        xpAwarded -
          (params.isDailyChallenge && !alreadyCompletedToday && params.breakdown.total >= 50
            ? DAILY_CHALLENGE_BONUS_XP
            : 0)
      ),
    lastPlayedAt: new Date().toISOString(),
  };

  let nextDailyStreak = prev.dailyStreak;
  let nextLastDailyDate = prev.lastDailyDate;
  const nextDailyKeys = [...prev.completedDailyKeys];

  if (params.isDailyChallenge && !alreadyCompletedToday && params.breakdown.total >= 45) {
    nextDailyKeys.push(todayKey);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    nextDailyStreak = prev.lastDailyDate === yKey ? prev.dailyStreak + 1 : 1;
    nextLastDailyDate = todayKey;
  }

  const completedScenarioIds =
    params.breakdown.total >= 50 && !prev.completedScenarioIds.includes(params.scenarioId)
      ? [...prev.completedScenarioIds, params.scenarioId]
      : prev.completedScenarioIds;

  const discoveredFlavorIngredients = params.discoveredFlavorIds?.length
    ? Array.from(
        new Set([...prev.discoveredFlavorIngredients, ...params.discoveredFlavorIds])
      )
    : prev.discoveredFlavorIngredients;

  const isTechOrChef =
    params.gameId === 'chef_challenge' || params.gameId === 'technique_duel';
  const isProblemSolve =
    params.gameId === 'rescue_dish' || params.gameId === 'gastro_detective';

  const draft: GameProgress = {
    ...prev,
    totalGameXp: prev.totalGameXp + xpAwarded,
    gamesPlayed: prev.gamesPlayed + 1,
    completedScenarioIds,
    recordsByScenario: {
      ...prev.recordsByScenario,
      [params.scenarioId]: updatedScenarioRecord,
    },
    bestScoreByGame: {
      ...prev.bestScoreByGame,
      [params.gameId]: Math.max(prevGameBest, params.breakdown.total),
    },
    completedDailyKeys: nextDailyKeys,
    dailyBestScore: params.isDailyChallenge
      ? Math.max(prev.dailyBestScore, params.breakdown.total)
      : prev.dailyBestScore,
    dailyStreak: nextDailyStreak,
    lastDailyDate: nextLastDailyDate,
    discoveredFlavorIngredients,
    techniqueRunsCount:
      prev.techniqueRunsCount +
      (isTechOrChef && params.breakdown.total >= 50 ? 1 : 0),
    problemSolvesCount:
      prev.problemSolvesCount +
      (isProblemSolve && params.breakdown.total >= 50 ? 1 : 0),
    recordsBrokenCount:
      prev.recordsBrokenCount + (beatPreviousAttempt ? 1 : 0),
  };

  const nextUnlockedIds = evaluateUnlockedRewards(
    draft,
    params.gameId,
    params.breakdown.total
  );

  const newlyUnlockedRewards = GAME_REWARDS.filter(
    (r) =>
      nextUnlockedIds.includes(r.id) && !prev.unlockedRewardIds.includes(r.id)
  );

  return {
    nextProgress: {
      ...draft,
      unlockedRewardIds: nextUnlockedIds,
    },
    xpAwarded,
    isNewRecord,
    newlyUnlockedRewards,
  };
}
