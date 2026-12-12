/** Todos los estados personales de Culina que se sincronizan con la cuenta. */
import { createDefaultAcademyState } from '../../utils/academyStorage';
import { createDefaultGameProgress } from '../../utils/gameStorage';
import { createDefaultGuideMemory } from '../../utils/guideStorage';
import { createDefaultGymProgress } from '../../utils/gymStorage';
import { createDefaultKitchenState } from '../../utils/kitchenStorage';
import { createDefaultPedagogicalMemory } from '../../utils/professorStorage';
import { createDefaultProgress } from '../../utils/storage';
import { createDefaultThemePreferences } from '../../utils/themeStorage';
import { DEFAULT_NARRATION_PREFERENCES } from '../../utils/tts/neuralTtsAdapter';
import type { DocSpec } from './engine';

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Objeto cuyos campos tienen el tipo esperado. */
const shape =
  (fields: Record<string, 'number' | 'string' | 'array' | 'object'>) => (data: unknown) =>
    isObj(data) &&
    Object.entries(fields).every(([name, type]) => {
      const value = data[name];
      if (type === 'array') return Array.isArray(value);
      if (type === 'object') return isObj(value);
      if (type === 'number') return typeof value === 'number' && Number.isFinite(value);
      return typeof value === 'string';
    });

export const SYNC_SPECS: DocSpec[] = [
  {
    name: 'progress',
    storageKey: 'culina_user_progress_v1',
    createDefault: createDefaultProgress,
    validate: shape({ userName: 'string', xp: 'number', completedLessonIds: 'array' }),
    guardEmpty: true,
    meaningful: true,
  },
  {
    name: 'academy',
    storageKey: 'culina_academy_state_v1',
    createDefault: () => createDefaultAcademyState(),
    validate: shape({ academicPrestige: 'number', culicoins: 'number' }),
    guardEmpty: true,
    meaningful: true,
  },
  {
    name: 'gym',
    storageKey: 'culina_gym_progress_v1',
    createDefault: createDefaultGymProgress,
    validate: shape({ gymXp: 'number', completedDrillIds: 'array', skillStats: 'object' }),
    guardEmpty: true,
    meaningful: true,
  },
  {
    name: 'games',
    storageKey: 'culina_games_progress_v1',
    createDefault: createDefaultGameProgress,
    validate: shape({ totalGameXp: 'number', gamesPlayed: 'number' }),
    guardEmpty: true,
    meaningful: true,
  },
  {
    name: 'kitchen',
    storageKey: 'culina_kitchen_3d_v1',
    createDefault: createDefaultKitchenState,
    validate: shape({ level: 'number', placedObjects: 'array', purchasedItemIds: 'array' }),
    guardEmpty: true,
    meaningful: true,
  },
  {
    name: 'pedagogical',
    storageKey: 'culina_pedagogical_memory_v1',
    createDefault: createDefaultPedagogicalMemory,
    validate: shape({ masteredTechniques: 'array', frequentErrors: 'array' }),
    guardEmpty: true,
    meaningful: true,
  },
  {
    name: 'journal',
    storageKey: 'culina_cooking_journal_v1',
    createDefault: () => [],
    validate: (data) => Array.isArray(data) && data.every((e) => isObj(e) && typeof e.id === 'string'),
    guardEmpty: true,
    meaningful: true,
  },
  {
    name: 'guide',
    storageKey: 'culina_guide_memory_v1',
    createDefault: createDefaultGuideMemory,
    validate: shape({ completedTutorialIds: 'array', rewardedTutorialIds: 'array' }),
    guardEmpty: true,
    meaningful: false,
  },
  {
    name: 'theme',
    storageKey: 'culina_theme_prefs_v1',
    createDefault: createDefaultThemePreferences,
    validate: shape({ activeThemeId: 'string' }),
    guardEmpty: false,
    meaningful: true,
  },
  {
    name: 'narration',
    storageKey: 'culina_tts_prefs_v1',
    createDefault: () => DEFAULT_NARRATION_PREFERENCES,
    validate: shape({ speedPreset: 'string', rate: 'number' }),
    guardEmpty: false,
    meaningful: true,
  },
  {
    name: 'dish_of_day',
    storageKey: 'culina_dish_of_day_v1',
    createDefault: () => ({ lastCookedRecipeId: null, historyByDate: {} }),
    validate: shape({ historyByDate: 'object' }),
    guardEmpty: false,
    meaningful: false,
  },
  {
    name: 'shopping',
    storageKey: 'culina_shopping_list_v1',
    createDefault: () => ({ selectedServingsByRecipe: {}, checkedItemKeys: [] }),
    validate: shape({ selectedServingsByRecipe: 'object', checkedItemKeys: 'array' }),
    guardEmpty: false,
    meaningful: true,
  },
  {
    name: 'audio_progress',
    storageKey: 'culina_audio_progress_v1',
    createDefault: () => ({}),
    validate: isObj,
    guardEmpty: false,
    meaningful: false,
  },
];

/**
 * Se separan por cuenta en el dispositivo pero NO se suben: los canales y
 * libros comunitarios quedan para una versión futura.
 */
export const LOCAL_ONLY_KEYS = ['culina_community_channels_v1'];
