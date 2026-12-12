import { personalStorage } from '../lib/sync/personalStorage';

export type CookingOutcomeTag =
  | 'punto_exacto'
  | 'quedo_seca'
  | 'falto_equilibrio'
  | 'se_corto_pego';

export interface CookingJournalEntry {
  id: string;
  recipeId: string;
  recipeTitle: string;
  servingsCooked: number;
  tag: CookingOutcomeTag;
  note: string;
  createdAt: string;
}

export const COOKING_TAG_META: Record<
  CookingOutcomeTag,
  { label: string; isIssue: boolean; professorPromptPrefix: string }
> = {
  punto_exacto: {
    label: 'Punto exacto',
    isIssue: false,
    professorPromptPrefix: 'Logré un punto exacto cocinando',
  },
  quedo_seca: {
    label: 'Me quedó seca',
    isIssue: true,
    professorPromptPrefix: 'Cociné esta receta y me quedó seca',
  },
  falto_equilibrio: {
    label: 'Faltó equilibrio / sal',
    isIssue: true,
    professorPromptPrefix: 'Cociné esta receta y le faltó equilibrio o punto de sal/acidez',
  },
  se_corto_pego: {
    label: 'Se cortó / pegó',
    isIssue: true,
    professorPromptPrefix: 'Cociné esta receta y se cortó la emulsión o se pegó durante la cocción',
  },
};

const JOURNAL_STORAGE_KEY = 'culina_cooking_journal_v1';

export function loadCookingJournal(): CookingJournalEntry[] {
  try {
    const raw = personalStorage.getItem(JOURNAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CookingJournalEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCookingJournal(entries: CookingJournalEntry[]): void {
  try {
    personalStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function addCookingJournalEntry(
  prev: CookingJournalEntry[],
  entry: Omit<CookingJournalEntry, 'id' | 'createdAt'>
): { nextEntries: CookingJournalEntry[]; created: CookingJournalEntry } {
  const created: CookingJournalEntry = {
    ...entry,
    id: `jrn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  const nextEntries = [created, ...prev].slice(0, 60);
  return { nextEntries, created };
}

export function resetCookingJournal(): CookingJournalEntry[] {
  saveCookingJournal([]);
  return [];
}

export interface CulinaBackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  userProgress: unknown;
  channels: unknown;
  gameProgress: unknown;
  gymProgress: unknown;
  pedagogicalMemory: unknown;
  academyState: unknown;
  cookingJournal: CookingJournalEntry[];
  narrationPrefs: unknown;
  kitchenState?: unknown;
  guideMemory?: unknown;
  themePrefs?: unknown;
}

export function isValidCulinaBackup(data: unknown): data is CulinaBackupPayload {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Partial<CulinaBackupPayload>;
  if (obj.schemaVersion !== 1) return false;
  if (!obj.userProgress || typeof obj.userProgress !== 'object') return false;
  const up = obj.userProgress as { xp?: unknown; completedLessonIds?: unknown };
  if (typeof up.xp !== 'number' || !Array.isArray(up.completedLessonIds)) return false;
  if (!obj.academyState || typeof obj.academyState !== 'object') return false;
  if (!obj.gymProgress || typeof obj.gymProgress !== 'object') return false;
  if (!obj.pedagogicalMemory || typeof obj.pedagogicalMemory !== 'object') return false;
  return true;
}
