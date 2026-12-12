import { personalStorage } from '../lib/sync/personalStorage';
import { CommunityChannel, UserProgress } from '../types/culina';
import { INITIAL_COMMUNITY_CHANNELS } from '../data/culinaData';

const PROGRESS_STORAGE_KEY = 'culina_user_progress_v1';
const CHANNELS_STORAGE_KEY = 'culina_community_channels_v1';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildInitialDailyActivity() {
  const days = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  const today = new Date();
  const result = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${d}`;
    result.push({
      dayLabel: days[dt.getDay()],
      dateKey,
      xpEarned: 0,
    });
  }
  return result;
}

export function createDefaultProgress(): UserProgress {
  return {
    userName: 'Chef',
    xp: 0,
    dailyGoalXp: 60,
    todayXp: 0,
    streakDays: 0,
    bestStreakDays: 0,
    lastPracticeDate: '',
    startedLessonIds: [],
    completedLessonIds: [],
    passedEvaluationRecipeIds: [],
    completedRecipeIds: [],
    answeredQuestionIds: [],
    dailyActivity: buildInitialDailyActivity(),
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = personalStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    if (!parsed || typeof parsed.xp !== 'number' || !Number.isFinite(parsed.xp)) {
      return createDefaultProgress();
    }
    const defaults = createDefaultProgress();
    const completedLessonIds = Array.isArray(parsed.completedLessonIds)
      ? Array.from(
          new Set(parsed.completedLessonIds.filter((id): id is string => typeof id === 'string'))
        )
      : [];
    const startedLessonIds = Array.isArray(parsed.startedLessonIds)
      ? Array.from(
          new Set([
            ...parsed.startedLessonIds.filter((id): id is string => typeof id === 'string'),
            ...completedLessonIds,
          ])
        )
      : Array.from(new Set(completedLessonIds));
    const passedEvaluationRecipeIds = Array.isArray(parsed.passedEvaluationRecipeIds)
      ? Array.from(
          new Set(
            parsed.passedEvaluationRecipeIds.filter((id): id is string => typeof id === 'string')
          )
        )
      : [];
    const completedRecipeIds = Array.isArray(parsed.completedRecipeIds)
      ? Array.from(
          new Set(parsed.completedRecipeIds.filter((id): id is string => typeof id === 'string'))
        )
      : [];
    const answeredQuestionIds = Array.isArray(parsed.answeredQuestionIds)
      ? Array.from(
          new Set(parsed.answeredQuestionIds.filter((id): id is string => typeof id === 'string'))
        )
      : [];
    const dailyActivity =
      Array.isArray(parsed.dailyActivity) && parsed.dailyActivity.length > 0
        ? parsed.dailyActivity
        : defaults.dailyActivity;

    return {
      userName:
        typeof parsed.userName === 'string' && parsed.userName.trim()
          ? parsed.userName.trim()
          : defaults.userName,
      xp: Math.max(0, parsed.xp),
      dailyGoalXp:
        typeof parsed.dailyGoalXp === 'number' &&
        Number.isFinite(parsed.dailyGoalXp) &&
        parsed.dailyGoalXp > 0
          ? parsed.dailyGoalXp
          : defaults.dailyGoalXp,
      todayXp:
        typeof parsed.todayXp === 'number' &&
        Number.isFinite(parsed.todayXp) &&
        parsed.todayXp >= 0
          ? parsed.todayXp
          : 0,
      streakDays:
        typeof parsed.streakDays === 'number' &&
        Number.isFinite(parsed.streakDays) &&
        parsed.streakDays >= 0
          ? parsed.streakDays
          : 0,
      bestStreakDays:
        typeof parsed.bestStreakDays === 'number' &&
        Number.isFinite(parsed.bestStreakDays) &&
        parsed.bestStreakDays >= 0
          ? parsed.bestStreakDays
          : 0,
      lastPracticeDate:
        typeof parsed.lastPracticeDate === 'string' ? parsed.lastPracticeDate : '',
      startedLessonIds,
      completedLessonIds,
      passedEvaluationRecipeIds,
      completedRecipeIds,
      answeredQuestionIds,
      dailyActivity,
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    personalStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors in restricted sandboxes
  }
}

export function loadChannels(): CommunityChannel[] {
  try {
    const raw = personalStorage.getItem(CHANNELS_STORAGE_KEY);
    if (!raw) return INITIAL_COMMUNITY_CHANNELS;
    const parsed = JSON.parse(raw) as CommunityChannel[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_COMMUNITY_CHANNELS;
    }
    return parsed;
  } catch {
    return INITIAL_COMMUNITY_CHANNELS;
  }
}

export function saveChannels(channels: CommunityChannel[]): void {
  try {
    personalStorage.setItem(CHANNELS_STORAGE_KEY, JSON.stringify(channels));
  } catch {
    // Ignore quota errors
  }
}

export function resetAllDemoData(): {
  progress: UserProgress;
  channels: CommunityChannel[];
} {
  const progress = createDefaultProgress();
  const channels = INITIAL_COMMUNITY_CHANNELS;
  saveProgress(progress);
  saveChannels(channels);
  return { progress, channels };
}

export interface CulinaryLevelInfo {
  level: number;
  title: string;
  currentLevelMinXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

const LEVEL_TITLES = [
  'Aprendiz de Cocina',
  'Pinche Entusiasta',
  'Cocinero de Estación',
  'Sous Chef',
  'Chef de Partida',
  'Maestro Culinario',
];

export function getLevelInfo(xp: number): CulinaryLevelInfo {
  const xpPerLevel = 120;
  const level = Math.floor(xp / xpPerLevel) + 1;
  const currentLevelMinXp = (level - 1) * xpPerLevel;
  const nextLevelXp = level * xpPerLevel;
  const inLevelXp = xp - currentLevelMinXp;
  const progressPercent = Math.min(100, Math.round((inLevelXp / xpPerLevel) * 100));
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];
  return {
    level,
    title,
    currentLevelMinXp,
    nextLevelXp,
    progressPercent,
  };
}
