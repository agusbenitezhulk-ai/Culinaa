import { personalStorage } from '../../lib/sync/personalStorage';
import { RecipeAudioProgress } from './types';

const AUDIO_PROGRESS_STORAGE_KEY = 'culina_audio_progress_v1';

type ProgressMap = Record<string, RecipeAudioProgress>;

function readAllProgress(): ProgressMap {
  try {
    const raw = personalStorage.getItem(AUDIO_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as ProgressMap;
  } catch {
    return {};
  }
}

function writeAllProgress(map: ProgressMap): void {
  try {
    personalStorage.setItem(AUDIO_PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadRecipeAudioProgress(
  recipeId: string,
  maxChapters: number
): RecipeAudioProgress | null {
  const map = readAllProgress();
  const entry = map[recipeId];
  if (!entry || typeof entry.chapterIndex !== 'number') return null;
  if (entry.chapterIndex < 0 || entry.chapterIndex >= maxChapters) return null;
  return entry;
}

export function saveRecipeAudioProgress(
  recipeId: string,
  chapterIndex: number,
  stepIndex: number | null
): void {
  const map = readAllProgress();
  map[recipeId] = {
    chapterIndex,
    stepIndex,
    updatedAt: Date.now(),
  };
  writeAllProgress(map);
}

export function clearRecipeAudioProgress(recipeId: string): void {
  const map = readAllProgress();
  if (recipeId in map) {
    delete map[recipeId];
    writeAllProgress(map);
  }
}
