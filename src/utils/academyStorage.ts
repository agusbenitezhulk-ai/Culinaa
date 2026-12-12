import { personalStorage } from '../lib/sync/personalStorage';
import { BOOKS, RECIPES } from '../data/culinaData';
import {
  COLLECTIBLE_BADGES,
  COSMETIC_CATALOG,
  EVOLUTIVE_BADGES,
} from '../data/badgesData';
import {
  AcademicRankId,
  AcademyState,
  AsyncChallengeResultRecord,
  BadgeRank,
  CertificationFinalReport,
  PrestigeLedgerEntry,
  RankingBoardType,
  RankingTimeframe,
} from '../types/academy';
import { UserProgress } from '../types/culina';
import { GymProgress } from '../types/gym';
import { getBookMasteryStats } from './mastery';
import { getTodayKey } from './storage';

const ACADEMY_STATE_KEY = 'culina_academy_state_v1';

export const CERT_DAILY_MAX_ATTEMPTS = 3;
export const CERT_MIN_OVERALL_SCORE = 75;
export const CERT_MIN_COMPETENCY_SCORE = 70;

export const ACADEMIC_RANKS: {
  id: AcademicRankId;
  title: string;
  minPrestige: number;
  description: string;
}[] = [
  {
    id: 'aspirante',
    title: 'Aspirante de Academia',
    minPrestige: 0,
    description: 'Inicio formal en técnica y fundamentos.',
  },
  {
    id: 'brigada',
    title: 'Estudiante de Brigada',
    minPrestige: 70,
    description: 'Maneja bases de cocina y primeras evaluaciones.',
  },
  {
    id: 'oficial',
    title: 'Oficial Culinario',
    minPrestige: 180,
    description: 'Domina recetas intermedias y criterios de seguridad.',
  },
  {
    id: 'partida',
    title: 'Chef de Partida',
    minPrestige: 340,
    description: 'Aprueba certificaciones y dirige estaciones complejas.',
  },
  {
    id: 'instructor',
    title: 'Maestro Instructor',
    minPrestige: 550,
    description: 'Rigor científico, excelencia académica y especializaciones.',
  },
];

export function getAcademicRankInfo(prestige: number) {
  let current = ACADEMIC_RANKS[0];
  let next: (typeof ACADEMIC_RANKS)[number] | null = ACADEMIC_RANKS[1];

  for (let i = 0; i < ACADEMIC_RANKS.length; i++) {
    if (prestige >= ACADEMIC_RANKS[i].minPrestige) {
      current = ACADEMIC_RANKS[i];
      next = ACADEMIC_RANKS[i + 1] || null;
    }
  }

  const progressPct = next
    ? Math.min(
        100,
        Math.round(
          ((prestige - current.minPrestige) /
            Math.max(1, next.minPrestige - current.minPrestige)) *
            100
        )
      )
    : 100;

  return { current, next, progressPct };
}

export function createDefaultAcademyState(initialPassedRecipeIds: string[] = []): AcademyState {
  const initialPrestige = initialPassedRecipeIds.length * 25;
  const initialLedger: PrestigeLedgerEntry[] = initialPassedRecipeIds.map((recId) => {
    const rec = RECIPES.find((r) => r.id === recId);
    return {
      id: `init-${recId}`,
      source: 'recipe_exam',
      title: `Examen aprobado: ${rec?.title || recId}`,
      points: 25,
      detail: 'Reconocimiento académico inicial conservado',
      earnedAt: new Date().toISOString(),
    };
  });

  return {
    academicPrestige: initialPrestige,
    prestigeLedger: initialLedger,
    culicoins: initialPassedRecipeIds.length * 25,
    unlockedCosmeticIds: [
      'avatar-default',
      'frame-default',
      'banner-default',
      'effect-default',
    ],
    equippedCosmetics: {
      avatarId: 'avatar-default',
      frameId: 'frame-default',
      bannerId: 'banner-default',
      effectId: 'effect-default',
    },
    evolutiveBadgeRanks: {},
    unlockedCollectibleIds: initialPassedRecipeIds.length > 0 ? ['col-first-exam'] : [],
    badgeHistory:
      initialPassedRecipeIds.length > 0
        ? [
            {
              badgeId: 'col-first-exam',
              unlockedAt: new Date().toISOString(),
            },
          ]
        : [],
    recipeExamRecords: {},
    bookExamRecords: {},
    passedBookExamIds: [],
    passedCertificationIds: [],
    certificationReports: [],
    certificationAttempts: {
      dateKey: getTodayKey(),
      failuresUsed: 0,
      attemptsUsedByCert: {},
    },
    publicRankingOptIn: false,
    asyncChallengeResults: [],
    completedChallengeDates: {},
  };
}

export function loadAcademyState(initialPassedRecipeIds: string[] = []): AcademyState {
  try {
    const raw = personalStorage.getItem(ACADEMY_STATE_KEY);
    if (!raw) return createDefaultAcademyState(initialPassedRecipeIds);
    const parsed = JSON.parse(raw) as Partial<AcademyState>;
    const defaults = createDefaultAcademyState(initialPassedRecipeIds);
    const todayKey = getTodayKey();

    const attempts =
      parsed.certificationAttempts?.dateKey === todayKey
        ? {
            dateKey: todayKey,
            failuresUsed: Math.max(
              0,
              Math.min(
                CERT_DAILY_MAX_ATTEMPTS,
                Number(parsed.certificationAttempts.failuresUsed) || 0
              )
            ),
            attemptsUsedByCert: parsed.certificationAttempts.attemptsUsedByCert || {},
          }
        : { dateKey: todayKey, failuresUsed: 0, attemptsUsedByCert: {} };

    return {
      ...defaults,
      ...parsed,
      prestigeLedger: Array.isArray(parsed.prestigeLedger)
        ? parsed.prestigeLedger
        : defaults.prestigeLedger,
      unlockedCosmeticIds: Array.isArray(parsed.unlockedCosmeticIds)
        ? Array.from(new Set([...defaults.unlockedCosmeticIds, ...parsed.unlockedCosmeticIds]))
        : defaults.unlockedCosmeticIds,
      equippedCosmetics: {
        ...defaults.equippedCosmetics,
        ...(parsed.equippedCosmetics || {}),
      },
      evolutiveBadgeRanks: parsed.evolutiveBadgeRanks || {},
      unlockedCollectibleIds: Array.isArray(parsed.unlockedCollectibleIds)
        ? Array.from(new Set(parsed.unlockedCollectibleIds))
        : defaults.unlockedCollectibleIds,
      badgeHistory: Array.isArray(parsed.badgeHistory)
        ? parsed.badgeHistory
        : defaults.badgeHistory,
      recipeExamRecords: parsed.recipeExamRecords || {},
      bookExamRecords: parsed.bookExamRecords || {},
      passedBookExamIds: Array.isArray(parsed.passedBookExamIds)
        ? Array.from(new Set(parsed.passedBookExamIds))
        : [],
      passedCertificationIds: Array.isArray(parsed.passedCertificationIds)
        ? Array.from(new Set(parsed.passedCertificationIds))
        : [],
      certificationReports: Array.isArray(parsed.certificationReports)
        ? parsed.certificationReports
        : [],
      certificationAttempts: attempts,
      publicRankingOptIn:
        typeof parsed.publicRankingOptIn === 'boolean' ? parsed.publicRankingOptIn : false,
      asyncChallengeResults: Array.isArray(parsed.asyncChallengeResults)
        ? parsed.asyncChallengeResults
        : [],
      completedChallengeDates: parsed.completedChallengeDates || {},
    };
  } catch {
    return createDefaultAcademyState(initialPassedRecipeIds);
  }
}

export function saveAcademyState(state: AcademyState): void {
  try {
    personalStorage.setItem(ACADEMY_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function resetAcademyState(initialPassedRecipeIds: string[] = []): AcademyState {
  const fresh = createDefaultAcademyState(initialPassedRecipeIds);
  saveAcademyState(fresh);
  return fresh;
}

export function getRemainingDailyFailures(state: AcademyState): number {
  const todayKey = getTodayKey();
  if (state.certificationAttempts.dateKey !== todayKey) {
    return CERT_DAILY_MAX_ATTEMPTS;
  }
  return Math.max(
    0,
    CERT_DAILY_MAX_ATTEMPTS - (state.certificationAttempts.failuresUsed || 0)
  );
}

/** Backward-compatible name: the remaining count is now shared across all academic exams. */
export function getRemainingCertAttempts(state: AcademyState, _certId?: string): number {
  return getRemainingDailyFailures(state);
}

/** Counts one completed, failed academic assessment. Starting or abandoning an exam is free. */
export function recordAcademicFailure(state: AcademyState): AcademyState {
  const todayKey = getTodayKey();
  const currentFailures =
    state.certificationAttempts.dateKey === todayKey
      ? state.certificationAttempts.failuresUsed || 0
      : 0;
  return {
    ...state,
    certificationAttempts: {
      dateKey: todayKey,
      failuresUsed: Math.min(CERT_DAILY_MAX_ATTEMPTS, currentFailures + 1),
      attemptsUsedByCert: {},
    },
  };
}

const RANK_ORDER: BadgeRank[] = ['bronce', 'plata', 'oro', 'platino'];

/**
 * Evaluates both Evolutive Badges (requiring BOTH Gym skill mastery AND passed academic exams/certs)
 * and Collectible / Secret Badges. Never promotes rank solely from repeating mini-games.
 */
export function evaluateAllBadges(
  prevState: AcademyState,
  userProgress: UserProgress,
  gymProgress: GymProgress,
  completedGuideTutorialIds: string[] = []
): {
  nextState: AcademyState;
  newlyUnlockedNames: string[];
} {
  const passedCount =
    userProgress.passedEvaluationRecipeIds.length +
    prevState.passedBookExamIds.length +
    prevState.passedCertificationIds.length;
  const certifiedBooks = prevState.passedBookExamIds.length;

  const nextRanks: Record<string, BadgeRank | null> = {
    ...prevState.evolutiveBadgeRanks,
  };
  const nextCollectibles = new Set(prevState.unlockedCollectibleIds);
  const nextHistory = [...prevState.badgeHistory];
  const newlyUnlockedNames: string[] = [];

  for (const badge of EVOLUTIVE_BADGES) {
    const skillMastery = gymProgress.skillStats[badge.skillId]?.masteryPct || 0;
    const prevRank = prevState.evolutiveBadgeRanks[badge.id] || null;
    const prevIdx = prevRank ? RANK_ORDER.indexOf(prevRank) : -1;

    let highestEligibleIdx = -1;
    for (let i = 0; i < RANK_ORDER.length; i++) {
      const rank = RANK_ORDER[i];
      const req = badge.rankRequirements[rank];
      if (
        skillMastery >= req.minGymMasteryPct &&
        passedCount >= req.minPassedExamsOrCerts
      ) {
        highestEligibleIdx = i;
      }
    }

    if (highestEligibleIdx > prevIdx) {
      const newRank = RANK_ORDER[highestEligibleIdx];
      nextRanks[badge.id] = newRank;
      nextHistory.unshift({
        badgeId: badge.id,
        rank: newRank,
        unlockedAt: new Date().toISOString(),
      });
      newlyUnlockedNames.push(`${badge.name} (${newRank})`);
    }
  }

  const unlockCollectible = (badgeId: string) => {
    if (nextCollectibles.has(badgeId)) return;
    nextCollectibles.add(badgeId);
    const def = COLLECTIBLE_BADGES.find((b) => b.id === badgeId);
    nextHistory.unshift({
      badgeId,
      unlockedAt: new Date().toISOString(),
    });
    if (def) newlyUnlockedNames.push(def.name);
  };

  if (userProgress.passedEvaluationRecipeIds.length >= 1) {
    unlockCollectible('col-first-exam');
  }
  const hasNinetyExam = Object.values(prevState.recipeExamRecords).some((rec) =>
    Object.values(rec.bestScoreByStage).some((s) => s >= 90)
  );
  const hasNinetyCert = prevState.certificationReports.some(
    (r) => r.passed && r.overallScore >= 90
  );
  const hasNinetyBookExam = Object.values(prevState.bookExamRecords || {}).some((rec) =>
    Object.values(rec.bestScoreByStage).some((s) => s >= 90)
  );
  if (hasNinetyExam || hasNinetyBookExam || hasNinetyCert) {
    unlockCollectible('col-academic-excellence');
  }
  if (certifiedBooks >= 1) {
    unlockCollectible('col-book-master');
  }
  if (prevState.passedCertificationIds.length >= 1) {
    unlockCollectible('col-certified-chef');
  }
  if (prevState.asyncChallengeResults.some((c) => c.score >= 80)) {
    unlockCollectible('col-async-challenger');
  }
  if (completedGuideTutorialIds.includes('tut-recorrido-inicial')) {
    unlockCollectible('col-guide-first-tour');
  }
  if (completedGuideTutorialIds.length >= 4) {
    unlockCollectible('col-guide-explorer');
  }
  // Secret badges
  const hasPerfectCert = prevState.certificationReports.some(
    (r) => r.passed && r.overallScore >= 92 && !r.hasCriticalSafetyError
  );
  if (hasPerfectCert) {
    unlockCollectible('col-secret-chef');
  }
  const scienceMastery = gymProgress.skillStats.ciencia?.masteryPct || 0;
  const emulMastery = gymProgress.skillStats.salsas_emulsiones?.masteryPct || 0;
  const tempMastery = gymProgress.skillStats.temperaturas?.masteryPct || 0;
  if (scienceMastery >= 50 && emulMastery >= 40 && tempMastery >= 40) {
    unlockCollectible('col-secret-scientist');
  }

  return {
    nextState: {
      ...prevState,
      evolutiveBadgeRanks: nextRanks,
      unlockedCollectibleIds: Array.from(nextCollectibles),
      badgeHistory: nextHistory.slice(0, 40),
    },
    newlyUnlockedNames,
  };
}

export function purchaseCosmetic(
  state: AcademyState,
  itemId: string
): { nextState: AcademyState; success: boolean; error?: string } {
  const item = COSMETIC_CATALOG.find((c) => c.id === itemId);
  if (!item) return { nextState: state, success: false, error: 'Artículo no encontrado.' };
  if (state.unlockedCosmeticIds.includes(item.id)) {
    return { nextState: equipCosmetic(state, item.id), success: true };
  }
  if (state.culicoins < item.priceCulicoins) {
    return {
      nextState: state,
      success: false,
      error: `Necesitás ${item.priceCulicoins} Culicoins para este diseño.`,
    };
  }

  const nextUnlocked = [...state.unlockedCosmeticIds, item.id];
  const equipped = { ...state.equippedCosmetics };
  if (item.kind === 'avatar') equipped.avatarId = item.id;
  if (item.kind === 'frame') equipped.frameId = item.id;
  if (item.kind === 'banner') equipped.bannerId = item.id;
  if (item.kind === 'effect') equipped.effectId = item.id;

  return {
    nextState: {
      ...state,
      culicoins: state.culicoins - item.priceCulicoins,
      unlockedCosmeticIds: nextUnlocked,
      equippedCosmetics: equipped,
    },
    success: true,
  };
}

export function equipCosmetic(state: AcademyState, itemId: string): AcademyState {
  const item = COSMETIC_CATALOG.find((c) => c.id === itemId);
  if (!item || !state.unlockedCosmeticIds.includes(itemId)) return state;
  const equipped = { ...state.equippedCosmetics };
  if (item.kind === 'avatar') equipped.avatarId = item.id;
  if (item.kind === 'frame') equipped.frameId = item.id;
  if (item.kind === 'banner') equipped.bannerId = item.id;
  if (item.kind === 'effect') equipped.effectId = item.id;
  return {
    ...state,
    equippedCosmetics: equipped,
  };
}

export function addPrestigeEntry(
  state: AcademyState,
  entry: Omit<PrestigeLedgerEntry, 'id' | 'earnedAt'>
): AcademyState {
  const fullEntry: PrestigeLedgerEntry = {
    ...entry,
    id: `pres-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    earnedAt: new Date().toISOString(),
  };
  return {
    ...state,
    academicPrestige: state.academicPrestige + entry.points,
    prestigeLedger: [fullEntry, ...state.prestigeLedger].slice(0, 50),
  };
}

export function buildVerifiedRankingEntry(params: {
  board: RankingBoardType;
  timeframe: RankingTimeframe;
  userName: string;
  academyState: AcademyState;
  userProgress: UserProgress;
}): {
  visible: boolean;
  userName: string;
  scoreLabel: string;
  numericValue: number;
  subtitle: string;
} {
  if (!params.academyState.publicRankingOptIn) {
    return {
      visible: false,
      userName: params.userName,
      scoreLabel: 'Participación oculta',
      numericValue: 0,
      subtitle: 'Activá la visibilidad pública cuando quieras aparecer en tablas.',
    };
  }

  const now = Date.now();
  const windowDays =
    params.timeframe === 'semanal' ? 7 : params.timeframe === 'mensual' ? 30 : 36500;
  const cutoffMs = now - windowDays * 24 * 60 * 60 * 1000;

  if (params.board === 'prestigio') {
    const value = params.academyState.prestigeLedger
      .filter((e) => new Date(e.earnedAt).getTime() >= cutoffMs)
      .reduce((acc, e) => acc + e.points, 0);
    return {
      visible: true,
      userName: params.userName,
      scoreLabel: `${value} Prestigio`,
      numericValue: value,
      subtitle: `${getAcademicRankInfo(params.academyState.academicPrestige).current.title}`,
    };
  }

  if (params.board === 'especializaciones') {
    const certifiedBooksCount = params.academyState.passedBookExamIds.length;
    const dominatedBooks = BOOKS.filter((b) => {
      const st = getBookMasteryStats(b, params.userProgress);
      return st.totalRecipes > 0 && st.dominatedCount === st.totalRecipes;
    }).length;
    const totalSpecialties =
      certifiedBooksCount + params.academyState.passedCertificationIds.length;
    return {
      visible: true,
      userName: params.userName,
      scoreLabel: `${totalSpecialties} Especializaciones`,
      numericValue: totalSpecialties,
      subtitle: `${params.academyState.passedCertificationIds.length} certificaciones · ${certifiedBooksCount} libros aprobados (${dominatedBooks} al 100%)`,
    };
  }

  // desafios
  const recentChallenges = params.academyState.asyncChallengeResults.filter(
    (r) => new Date(r.createdAt).getTime() >= cutoffMs
  );
  const bestByChallenge = new Map<string, number>();
  recentChallenges.forEach((r) => {
    const prev = bestByChallenge.get(r.challengeId) ?? 0;
    if (r.score > prev) bestByChallenge.set(r.challengeId, r.score);
  });
  const totalChallengePts = Array.from(bestByChallenge.values()).reduce(
    (acc, v) => acc + v,
    0
  );
  return {
    visible: true,
    userName: params.userName,
    scoreLabel: `${totalChallengePts} pts`,
    numericValue: totalChallengePts,
    subtitle: `${bestByChallenge.size} desafíos verificados`,
  };
}

export function createVerifiableChallengeProof(params: {
  challengeId: string;
  challengerName: string;
  score: number;
  durationSec: number;
}): string {
  const payload = {
    c: params.challengeId,
    n: params.challengerName.slice(0, 24),
    s: Math.round(params.score),
    t: Math.round(params.durationSec),
  };
  const json = JSON.stringify(payload);
  let checksum = 0;
  for (let i = 0; i < json.length; i++) {
    checksum = (checksum * 31 + json.charCodeAt(i)) % 9973;
  }
  const encoded = btoa(unescape(encodeURIComponent(json)));
  return `CULINA-${checksum}-${encoded}`;
}

export function parseVerifiableChallengeProof(
  code: string
): { challengeId: string; challengerName: string; score: number; durationSec: number } | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith('CULINA-')) return null;
    const firstDash = trimmed.indexOf('-');
    const secondDash = trimmed.indexOf('-', firstDash + 1);
    if (secondDash === -1) return null;
    const expectedSum = Number(trimmed.slice(firstDash + 1, secondDash));
    const encoded = trimmed.slice(secondDash + 1);
    const json = decodeURIComponent(escape(atob(encoded)));
    let checksum = 0;
    for (let i = 0; i < json.length; i++) {
      checksum = (checksum * 31 + json.charCodeAt(i)) % 9973;
    }
    if (checksum !== expectedSum) return null;
    const parsed = JSON.parse(json) as {
      c?: string;
      n?: string;
      s?: number;
      t?: number;
    };
    if (
      typeof parsed.c !== 'string' ||
      typeof parsed.n !== 'string' ||
      typeof parsed.s !== 'number'
    ) {
      return null;
    }
    return {
      challengeId: parsed.c,
      challengerName: parsed.n,
      score: Math.max(0, Math.min(100, parsed.s)),
      durationSec: typeof parsed.t === 'number' ? parsed.t : 0,
    };
  } catch {
    return null;
  }
}

export function getBookGymBoostPct(
  bookId: string,
  gymProgress: GymProgress
): number {
  const book = BOOKS.find((b) => b.id === bookId);
  if (!book) return 0;
  // Subtle skill contribution from related Culinary Gym skills
  const skillValues = Object.values(gymProgress.skillStats);
  if (skillValues.length === 0) return 0;
  const avgMastery =
    skillValues.reduce((acc, s) => acc + s.masteryPct, 0) / skillValues.length;
  return Math.round(avgMastery);
}
