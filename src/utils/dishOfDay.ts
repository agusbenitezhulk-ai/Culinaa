import { personalStorage } from '../lib/sync/personalStorage';
import { Recipe } from '../types/culina';
import { getTodayKey } from './storage';

const DISH_OF_DAY_KEY = 'culina_dish_of_day_v1';

export interface DishOfDayState {
  lastCookedRecipeId: string | null;
  historyByDate: Record<string, string>;
  lastPickedContext?: {
    dateKey: string;
    recipeId: string;
    basedOnLastCookedId: string | null;
  };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function loadDishOfDayState(fallbackLastCookedId: string | null = null): DishOfDayState {
  try {
    const raw = personalStorage.getItem(DISH_OF_DAY_KEY);
    if (!raw) {
      return {
        lastCookedRecipeId: fallbackLastCookedId,
        historyByDate: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<DishOfDayState>;
    return {
      lastCookedRecipeId:
        typeof parsed.lastCookedRecipeId === 'string'
          ? parsed.lastCookedRecipeId
          : fallbackLastCookedId,
      historyByDate:
        parsed.historyByDate && typeof parsed.historyByDate === 'object'
          ? parsed.historyByDate
          : {},
      lastPickedContext: parsed.lastPickedContext,
    };
  } catch {
    return {
      lastCookedRecipeId: fallbackLastCookedId,
      historyByDate: {},
    };
  }
}

export function saveDishOfDayState(state: DishOfDayState): void {
  try {
    personalStorage.setItem(DISH_OF_DAY_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetDishOfDayState(fallbackLastCookedId: string | null = null): DishOfDayState {
  const fresh: DishOfDayState = {
    lastCookedRecipeId: fallbackLastCookedId,
    historyByDate: {},
  };
  saveDishOfDayState(fresh);
  return fresh;
}

export function updateLastCookedDish(
  prevState: DishOfDayState,
  recipeId: string
): DishOfDayState {
  const next: DishOfDayState = {
    ...prevState,
    lastCookedRecipeId: recipeId,
  };
  saveDishOfDayState(next);
  return next;
}

/**
 * Selects today's "Plato del día" strictly from learned/approved recipes:
 * - Never repeats the last cooked dish (when at least 2 learned recipes exist).
 * - Never repeats the previous day's dish (when at least 3 learned recipes exist,
 *   or rotates to the other dish when 2 exist).
 * - Rotates deterministically-random per local calendar day and updates immediately
 *   when the user finishes cooking a new dish.
 */
export function resolveDishOfTheDay(
  approvedRecipes: Recipe[],
  state: DishOfDayState,
  todayKey: string = getTodayKey()
): { recipe: Recipe | null; nextState: DishOfDayState } {
  if (approvedRecipes.length === 0) {
    return { recipe: null, nextState: state };
  }

  const approvedIds = new Set(approvedRecipes.map((r) => r.id));

  // Keep today's existing pick if it's still valid and the last cooked dish hasn't changed
  if (
    state.lastPickedContext &&
    state.lastPickedContext.dateKey === todayKey &&
    state.lastPickedContext.basedOnLastCookedId === state.lastCookedRecipeId &&
    approvedIds.has(state.lastPickedContext.recipeId)
  ) {
    const existing = approvedRecipes.find(
      (r) => r.id === state.lastPickedContext?.recipeId
    );
    if (existing) {
      return { recipe: existing, nextState: state };
    }
  }

  // Find the most recent previous calendar day's Dish of the Day
  const previousDateKeys = Object.keys(state.historyByDate)
    .filter((k) => k < todayKey)
    .sort((a, b) => b.localeCompare(a));
  const yesterdayDishId = previousDateKeys[0]
    ? state.historyByDate[previousDateKeys[0]]
    : null;

  const cookedNewDishToday =
    state.lastPickedContext?.dateKey === todayKey &&
    state.lastPickedContext.basedOnLastCookedId !== state.lastCookedRecipeId;

  // Priority 1: Exclude both the last cooked dish AND yesterday's Dish of the Day
  let pool = approvedRecipes.filter(
    (r) => r.id !== state.lastCookedRecipeId && r.id !== yesterdayDishId
  );

  if (pool.length === 0) {
    if (cookedNewDishToday) {
      // User just cooked today: rotate away from the dish they just cooked
      pool = approvedRecipes.filter((r) => r.id !== state.lastCookedRecipeId);
    } else if (yesterdayDishId) {
      // New calendar day: prioritize never repeating yesterday's dish
      pool = approvedRecipes.filter((r) => r.id !== yesterdayDishId);
    } else {
      pool = approvedRecipes.filter((r) => r.id !== state.lastCookedRecipeId);
    }
  }

  // Fallback when only 1 approved recipe exists
  if (pool.length === 0) {
    pool = approvedRecipes;
  }

  const seedStr = `${todayKey}|${state.lastCookedRecipeId || 'none'}|${
    yesterdayDishId || 'none'
  }|${pool.map((r) => r.id).join(',')}`;
  const chosen = pool[hashSeed(seedStr) % pool.length];

  // Keep up to 14 recent days in historyByDate
  const mergedHistory: Record<string, string> = {
    ...state.historyByDate,
    [todayKey]: chosen.id,
  };
  const trimmedHistory: Record<string, string> = {};
  Object.keys(mergedHistory)
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 14)
    .forEach((k) => {
      trimmedHistory[k] = mergedHistory[k];
    });

  const nextState: DishOfDayState = {
    lastCookedRecipeId: state.lastCookedRecipeId,
    historyByDate: trimmedHistory,
    lastPickedContext: {
      dateKey: todayKey,
      recipeId: chosen.id,
      basedOnLastCookedId: state.lastCookedRecipeId,
    },
  };

  return { recipe: chosen, nextState };
}
