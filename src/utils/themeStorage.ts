import { personalStorage } from '../lib/sync/personalStorage';
import {
  CULINA_THEMES,
  DEFAULT_CULINA_THEME_ID,
  getCulinaThemeById,
} from '../data/themesData';
import {
  AnyThemeSlotId,
  CulinaThemeId,
  CulinaThemePreferences,
  ThemeRemoteSyncAdapter,
  ThemeShopAdapter,
} from '../types/theme';

const THEME_PREFS_STORAGE_KEY = 'culina_theme_prefs_v1';

const VALID_THEME_IDS: CulinaThemeId[] = CULINA_THEMES.map((t) => t.id);

export const CULINA_THEME_SHOP_ADAPTER: ThemeShopAdapter = {
  isPaymentGatewayConfigured: false,
  providerLabel: 'Pasarela externa pendiente de configuración',
  async requestThemePurchase(themeId: AnyThemeSlotId) {
    return {
      started: false,
      message: `El tema "${themeId}" pertenece a un lanzamiento futuro de la Tienda Culina (sin cobros simulados).`,
    };
  },
};

export const CULINA_THEME_REMOTE_ADAPTER: ThemeRemoteSyncAdapter = {
  isRemoteConnected: false,
};

export function createDefaultThemePreferences(): CulinaThemePreferences {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    activeThemeId: DEFAULT_CULINA_THEME_ID,
    ornamentsEnabled: true,
    animationsEnabled: true,
    unlockedThemeIds: ['cristo', 'cyberpunk'],
    cloudSyncMeta: {
      lastLocalChangeAt: now,
      syncStatus: 'local_ready',
      revision: 1,
    },
    updatedAt: now,
  };
}

function isValidThemeId(value: unknown): value is CulinaThemeId {
  return typeof value === 'string' && VALID_THEME_IDS.includes(value as CulinaThemeId);
}

export function sanitizeThemePreferences(raw: unknown): CulinaThemePreferences {
  const defaults = createDefaultThemePreferences();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;

  const unlockedSet = new Set<CulinaThemeId>(defaults.unlockedThemeIds);
  if (Array.isArray(obj.unlockedThemeIds)) {
    obj.unlockedThemeIds.forEach((id) => {
      if (isValidThemeId(id)) unlockedSet.add(id);
    });
  }

  const activeThemeId: CulinaThemeId =
    isValidThemeId(obj.activeThemeId) && unlockedSet.has(obj.activeThemeId)
      ? obj.activeThemeId
      : defaults.activeThemeId;

  const rawSync =
    obj.cloudSyncMeta && typeof obj.cloudSyncMeta === 'object'
      ? (obj.cloudSyncMeta as Record<string, unknown>)
      : {};
  const now = new Date().toISOString();

  return {
    schemaVersion: 1,
    activeThemeId,
    ornamentsEnabled:
      typeof obj.ornamentsEnabled === 'boolean' ? obj.ornamentsEnabled : true,
    animationsEnabled:
      typeof obj.animationsEnabled === 'boolean' ? obj.animationsEnabled : true,
    unlockedThemeIds: Array.from(unlockedSet),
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

export function loadThemePreferences(): CulinaThemePreferences {
  try {
    const raw = personalStorage.getItem(THEME_PREFS_STORAGE_KEY);
    if (!raw) return createDefaultThemePreferences();
    return sanitizeThemePreferences(JSON.parse(raw));
  } catch {
    return createDefaultThemePreferences();
  }
}

export function saveThemePreferences(prefs: CulinaThemePreferences): void {
  try {
    personalStorage.setItem(THEME_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function resetThemePreferences(): CulinaThemePreferences {
  const fresh = createDefaultThemePreferences();
  saveThemePreferences(fresh);
  return fresh;
}

export function updateThemePreferences(
  prev: CulinaThemePreferences,
  patch: Partial<Pick<CulinaThemePreferences, 'activeThemeId' | 'ornamentsEnabled' | 'animationsEnabled'>>
): CulinaThemePreferences {
  const nextThemeId =
    patch.activeThemeId && prev.unlockedThemeIds.includes(patch.activeThemeId)
      ? patch.activeThemeId
      : prev.activeThemeId;
  const now = new Date().toISOString();
  return {
    ...prev,
    activeThemeId: nextThemeId,
    ornamentsEnabled:
      typeof patch.ornamentsEnabled === 'boolean'
        ? patch.ornamentsEnabled
        : prev.ornamentsEnabled,
    animationsEnabled:
      typeof patch.animationsEnabled === 'boolean'
        ? patch.animationsEnabled
        : prev.animationsEnabled,
    cloudSyncMeta: {
      lastLocalChangeAt: now,
      syncStatus: 'local_ready',
      revision: prev.cloudSyncMeta.revision + 1,
    },
    updatedAt: now,
  };
}

export function buildThemeCssVariableMap(
  prefs: CulinaThemePreferences
): Record<string, string> {
  const theme = getCulinaThemeById(prefs.activeThemeId);
  const t = theme.tokens;
  return {
    '--culina-bg-canvas': t.bgCanvas,
    '--culina-bg-surface': t.bgSurface,
    '--culina-bg-elevated': t.bgElevated,
    '--culina-bg-accent-soft': t.bgAccentSoft,
    '--culina-bg-gold-soft': t.bgGoldSoft,
    '--culina-bg-danger-soft': t.bgDangerSoft,
    '--culina-bg-info-soft': t.bgInfoSoft,
    '--culina-bg-purple-soft': t.bgPurpleSoft,
    '--culina-text-primary': t.textPrimary,
    '--culina-text-secondary': t.textSecondary,
    '--culina-text-muted': t.textMuted,
    '--culina-accent-primary': t.accentPrimary,
    '--culina-accent-primary-hover': t.accentPrimaryHover,
    '--culina-accent-primary-dark': t.accentPrimaryDark,
    '--culina-accent-on-primary': t.accentOnPrimary,
    '--culina-accent-gold': t.accentGold,
    '--culina-accent-gold-bg': t.accentGoldBg,
    '--culina-accent-gold-text': t.accentGoldText,
    '--culina-accent-on-gold': t.accentOnGold,
    '--culina-accent-wood': t.accentWood,
    '--culina-accent-danger': t.accentDanger,
    '--culina-accent-danger-text': t.accentDangerText,
    '--culina-accent-on-danger': t.accentOnDanger,
    '--culina-accent-info-text': t.accentInfoText,
    '--culina-accent-purple-text': t.accentPurpleText,
    '--culina-border': t.border,
    '--culina-border-accent': t.borderAccent,
    '--culina-border-gold': t.borderGold,
    '--culina-border-danger': t.borderDanger,
    '--culina-hero-from': t.heroBgFrom,
    '--culina-hero-via': t.heroBgVia,
    '--culina-hero-to': t.heroBgTo,
    '--culina-hero-text': t.heroText,
    '--culina-hero-highlight': t.heroHighlight,
    '--culina-shadow-card': t.shadowCard,
    '--culina-radius-card': t.radiusCard,
    '--culina-font-display': t.fontDisplay,
    '--culina-font-sans': t.fontSans,
    '--culina-font-mono': t.fontMono,
    '--font-display': t.fontDisplay,
    '--font-sans': t.fontSans,
    '--culina-motion-ms': prefs.animationsEnabled ? `${t.motionDurationMs}ms` : '0ms',
  };
}

export function applyThemeToDocument(prefs: CulinaThemePreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const theme = getCulinaThemeById(prefs.activeThemeId);
  const vars = buildThemeCssVariableMap(prefs);

  root.dataset.culinaTheme = theme.id;
  root.dataset.culinaMode = theme.isDark ? 'dark' : 'light';
  root.dataset.culinaOrnaments = prefs.ornamentsEnabled ? theme.id : 'minimal';

  root.classList.toggle('dark', theme.isDark);
  root.style.colorScheme = theme.isDark ? 'dark' : 'light';

  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }

  if (prefs.animationsEnabled) {
    root.classList.remove('culina-reduce-motion');
  } else {
    root.classList.add('culina-reduce-motion');
  }
}
