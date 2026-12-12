import { personalStorage } from '../lib/sync/personalStorage';
import {
  getKitchenItemById,
  getKitchenLevelDef,
  getKitchenStyleById,
  getKitchenZoneById,
  KITCHEN_CATALOG,
  KITCHEN_ECONOMY_CONFIG,
  KITCHEN_STYLES,
} from '../data/kitchenCatalogData';
import { AcademyState } from '../types/academy';
import { UserProgress } from '../types/culina';
import { GameProgress } from '../types/games';
import { GymProgress } from '../types/gym';
import {
  KitchenCatalogItem,
  KitchenLevel,
  KitchenPaymentAdapter,
  KitchenProfilePreference,
  KitchenPurchaseResult,
  KitchenState,
  KitchenStyleId,
  KitchenZoneId,
  PlacedKitchenObject,
  RemoteKitchenSyncAdapter,
} from '../types/kitchen';
import { PedagogicalMemory } from '../types/professor';

const KITCHEN_STORAGE_KEY = 'culina_kitchen_3d_v1';

const VALID_PROFILES: KitchenProfilePreference[] = [
  'hogar',
  'chef_profesional',
  'estudiante',
  'profesor',
  'comercio',
  'creador_contenido',
];

export const CULINA_KITCHEN_PAYMENT_ADAPTER: KitchenPaymentAdapter = {
  isConfigured: false,
  providerLabel: 'Pasarela externa pendiente de configuración',
  async initiatePremiumCheckout(item: KitchenCatalogItem) {
    return {
      started: false,
      message: `El artículo "${item.name}" requiere una pasarela de pago real configurada (no se simulan pagos).`,
    };
  },
};

export const CULINA_KITCHEN_REMOTE_ADAPTER: RemoteKitchenSyncAdapter = {
  isRemoteConnected: false,
};

function getStarterItemIds(): string[] {
  return KITCHEN_CATALOG.filter((item) => item.unlockMethod === 'starter').map(
    (item) => item.id
  );
}

function createStarterPlacedObjects(nowIso: string): PlacedKitchenObject[] {
  const starters: {
    instanceId: string;
    itemId: string;
    zoneId: KitchenZoneId;
    offsetX: number;
    offsetZ: number;
    rotationDeg: number;
  }[] = [
    {
      instanceId: 'starter-stove',
      itemId: 'app-stove-classic',
      zoneId: 'counter_center',
      offsetX: 0,
      offsetZ: 0,
      rotationDeg: 0,
    },
    {
      instanceId: 'starter-knives',
      itemId: 'uten-knife-block',
      zoneId: 'counter_left',
      offsetX: -0.22,
      offsetZ: -0.08,
      rotationDeg: 15,
    },
    {
      instanceId: 'starter-board',
      itemId: 'uten-cutting-board',
      zoneId: 'counter_left',
      offsetX: 0.24,
      offsetZ: 0.08,
      rotationDeg: 0,
    },
    {
      instanceId: 'starter-herbs',
      itemId: 'decor-herb-planter',
      zoneId: 'counter_right',
      offsetX: 0.12,
      offsetZ: -0.05,
      rotationDeg: 0,
    },
    {
      instanceId: 'starter-shelf',
      itemId: 'furn-shelf-herbs',
      zoneId: 'shelf_main',
      offsetX: 0,
      offsetZ: 0,
      rotationDeg: 0,
    },
    {
      instanceId: 'starter-lamp',
      itemId: 'light-pendant-brass',
      zoneId: 'ceiling_center',
      offsetX: 0,
      offsetZ: 0,
      rotationDeg: 0,
    },
  ];

  return starters
    .map((entry) => {
      const def = getKitchenItemById(entry.itemId);
      if (!def) return null;
      return {
        instanceId: entry.instanceId,
        itemId: entry.itemId,
        zoneId: entry.zoneId,
        variantId: def.defaultVariantId,
        rotationDeg: entry.rotationDeg,
        offsetX: entry.offsetX,
        offsetZ: entry.offsetZ,
        placedAt: nowIso,
      };
    })
    .filter((obj): obj is PlacedKitchenObject => obj !== null);
}

export function createDefaultKitchenState(): KitchenState {
  const nowIso = new Date().toISOString();
  return {
    schemaVersion: 1,
    updatedAt: nowIso,
    profilePreference: 'hogar',
    activeStyleId: 'hogarena',
    level: 1,
    unlockedItemIds: getStarterItemIds(),
    purchasedItemIds: [],
    placedObjects: createStarterPlacedObjects(nowIso),
    favoriteItemIds: [],
    cloudSyncRevision: 0,
  };
}

function clampOffset(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(-0.35, Math.min(0.35, Number(value.toFixed(3))));
}

function normalizeRotation(deg: unknown): number {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return 0;
  const mod = ((Math.round(deg) % 360) + 360) % 360;
  return mod;
}

export function sanitizeKitchenState(raw: unknown): KitchenState {
  const defaults = createDefaultKitchenState();
  if (!raw || typeof raw !== 'object') return defaults;

  const parsed = raw as Partial<KitchenState>;
  const validItemIds = new Set(KITCHEN_CATALOG.map((item) => item.id));
  const starterIds = getStarterItemIds();

  const level: KitchenLevel =
    parsed.level === 1 || parsed.level === 2 || parsed.level === 3 ? parsed.level : 1;

  const profilePreference: KitchenProfilePreference =
    parsed.profilePreference && VALID_PROFILES.includes(parsed.profilePreference)
      ? parsed.profilePreference
      : defaults.profilePreference;

  const validStyleIds = new Set(KITCHEN_STYLES.map((s) => s.id));
  const rawStyleId =
    parsed.activeStyleId && validStyleIds.has(parsed.activeStyleId)
      ? parsed.activeStyleId
      : defaults.activeStyleId;

  const unlockedSet = new Set<string>(starterIds);
  if (Array.isArray(parsed.unlockedItemIds)) {
    parsed.unlockedItemIds.forEach((id) => {
      if (typeof id === 'string' && validItemIds.has(id)) {
        unlockedSet.add(id);
      }
    });
  }

  const purchasedSet = new Set<string>();
  if (Array.isArray(parsed.purchasedItemIds)) {
    parsed.purchasedItemIds.forEach((id) => {
      if (typeof id === 'string' && validItemIds.has(id)) {
        purchasedSet.add(id);
      }
    });
  }

  // Ensure active style belongs to an owned environment or fall back safely to hogarena
  const requestedStyleDef = getKitchenStyleById(rawStyleId);
  const ownsStyleEnv =
    unlockedSet.has(requestedStyleDef.environmentItemId) ||
    purchasedSet.has(requestedStyleDef.environmentItemId);
  const activeStyleId: KitchenStyleId = ownsStyleEnv ? rawStyleId : 'hogarena';

  const placedObjects: PlacedKitchenObject[] = [];
  if (Array.isArray(parsed.placedObjects)) {
    parsed.placedObjects.forEach((obj) => {
      if (!obj || typeof obj !== 'object') return;
      const itemDef = getKitchenItemById(obj.itemId);
      const zoneDef = getKitchenZoneById(obj.zoneId);
      if (!itemDef || !zoneDef) return;
      if (zoneDef.minLevel > level) return;
      if (!itemDef.allowedZones.includes(obj.zoneId)) return;
      if (!unlockedSet.has(obj.itemId) && !purchasedSet.has(obj.itemId)) return;

      const validVariant = itemDef.variants.some((v) => v.id === obj.variantId)
        ? obj.variantId
        : itemDef.defaultVariantId;

      placedObjects.push({
        instanceId:
          typeof obj.instanceId === 'string' && obj.instanceId.trim()
            ? obj.instanceId
            : `inst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemId: itemDef.id,
        zoneId: zoneDef.id,
        variantId: validVariant,
        rotationDeg: itemDef.rotatable ? normalizeRotation(obj.rotationDeg) : 0,
        offsetX: clampOffset(obj.offsetX),
        offsetZ: clampOffset(obj.offsetZ),
        placedAt:
          typeof obj.placedAt === 'string' ? obj.placedAt : defaults.updatedAt,
      });
    });
  } else {
    placedObjects.push(...defaults.placedObjects);
  }

  const favoriteItemIds = Array.isArray(parsed.favoriteItemIds)
    ? Array.from(
        new Set(
          parsed.favoriteItemIds.filter(
            (id): id is string => typeof id === 'string' && validItemIds.has(id)
          )
        )
      )
    : [];

  return {
    schemaVersion: 1,
    updatedAt:
      typeof parsed.updatedAt === 'string' ? parsed.updatedAt : defaults.updatedAt,
    profilePreference,
    activeStyleId,
    level,
    unlockedItemIds: Array.from(unlockedSet),
    purchasedItemIds: Array.from(purchasedSet),
    placedObjects,
    favoriteItemIds,
    cloudSyncRevision:
      typeof parsed.cloudSyncRevision === 'number' &&
      Number.isFinite(parsed.cloudSyncRevision)
        ? parsed.cloudSyncRevision
        : 0,
  };
}

export function loadKitchenState(): KitchenState {
  try {
    const raw = personalStorage.getItem(KITCHEN_STORAGE_KEY);
    if (!raw) return createDefaultKitchenState();
    return sanitizeKitchenState(JSON.parse(raw));
  } catch {
    return createDefaultKitchenState();
  }
}

export function saveKitchenState(state: KitchenState): void {
  try {
    personalStorage.setItem(KITCHEN_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetKitchenState(): KitchenState {
  const fresh = createDefaultKitchenState();
  saveKitchenState(fresh);
  return fresh;
}

export function isKitchenItemOwned(state: KitchenState, itemId: string): boolean {
  return (
    state.unlockedItemIds.includes(itemId) ||
    state.purchasedItemIds.includes(itemId)
  );
}

export interface KitchenUnlockEvaluationContext {
  userProgress: UserProgress;
  gymProgress: GymProgress;
  gameProgress: GameProgress;
  academyState: AcademyState;
  pedagogicalMemory: PedagogicalMemory;
  journalCount: number;
  completedGuideTutorialsCount?: number;
}

function checkUnlockCondition(
  item: KitchenCatalogItem,
  ctx: KitchenUnlockEvaluationContext
): boolean {
  const cond = item.unlockCondition;
  switch (cond.type) {
    case 'starter':
      return true;
    case 'passed_recipes':
      return ctx.userProgress.passedEvaluationRecipeIds.length >= cond.minCount;
    case 'passed_books':
      return ctx.academyState.passedBookExamIds.length >= cond.minCount;
    case 'passed_certifications':
      return ctx.academyState.passedCertificationIds.length >= cond.minCount;
    case 'skill_mastery':
      return (
        (ctx.gymProgress.skillStats[cond.skillId]?.masteryPct || 0) >= cond.minPct
      );
    case 'professor_interactions': {
      const consolidatedCount =
        ctx.pedagogicalMemory.masteredTechniques.length +
        ctx.pedagogicalMemory.demonstratedKnowledge.length +
        ctx.pedagogicalMemory.gapInterventionsCompleted;
      return consolidatedCount >= cond.minMasteredOrNotes;
    }
    case 'guide_tutorials':
      return (ctx.completedGuideTutorialsCount || 0) >= cond.minCompleted;
    case 'games_played': {
      const bestGameScore = Math.max(
        0,
        ...Object.values(ctx.gameProgress.bestScoreByGame).filter(
          (v): v is number => typeof v === 'number'
        )
      );
      const meetsScore =
        typeof cond.minBestScore === 'number'
          ? bestGameScore >= cond.minBestScore
          : true;
      return ctx.gameProgress.gamesPlayed >= cond.minGames && meetsScore;
    }
    case 'journal_entries':
      return ctx.journalCount >= cond.minEntries;
    case 'streak_days':
      return ctx.userProgress.bestStreakDays >= cond.minDays;
    case 'shop_culicoins':
    case 'shop_premium':
      return false;
  }
}

/**
 * Evalúa logros reales en Culina para desbloquear objetos académicos, del Profesor IA o de Juegos.
 * Nunca otorga Culicoins, XP ni ventajas académicas; nunca elimina compras ni desbloqueos previos.
 */
export function evaluateKitchenUnlocks(
  prevState: KitchenState,
  ctx: KitchenUnlockEvaluationContext
): { nextState: KitchenState; newlyUnlockedItems: KitchenCatalogItem[] } {
  const unlockedSet = new Set(prevState.unlockedItemIds);
  const newlyUnlockedItems: KitchenCatalogItem[] = [];

  for (const item of KITCHEN_CATALOG) {
    if (unlockedSet.has(item.id)) continue;
    if (
      item.unlockMethod !== 'starter' &&
      item.unlockMethod !== 'academic_achievement' &&
      item.unlockMethod !== 'professor_reward' &&
      item.unlockMethod !== 'game_challenge'
    ) {
      continue;
    }

    if (checkUnlockCondition(item, ctx)) {
      unlockedSet.add(item.id);
      newlyUnlockedItems.push(item);
    }
  }

  if (newlyUnlockedItems.length === 0) {
    return { nextState: prevState, newlyUnlockedItems: [] };
  }

  return {
    nextState: {
      ...prevState,
      updatedAt: new Date().toISOString(),
      unlockedItemIds: Array.from(unlockedSet),
    },
    newlyUnlockedItems,
  };
}

/**
 * Compra un objeto de la tienda usando Culicoins existentes.
 * Valida saldo y evita compras duplicadas o sobreescritura de inventario.
 */
export function purchaseKitchenItemWithCulicoins(
  state: KitchenState,
  culicoinsBalance: number,
  itemId: string
): KitchenPurchaseResult {
  const item = getKitchenItemById(itemId);
  if (!item) {
    return {
      nextKitchenState: state,
      nextCulicoinsBalance: culicoinsBalance,
      success: false,
      error: 'Artículo no encontrado en el catálogo.',
    };
  }

  if (isKitchenItemOwned(state, item.id)) {
    return {
      nextKitchenState: state,
      nextCulicoinsBalance: culicoinsBalance,
      success: false,
      error: 'Ya tenés este artículo en tu inventario.',
    };
  }

  if (item.unlockMethod === 'premium_payment') {
    return {
      nextKitchenState: state,
      nextCulicoinsBalance: culicoinsBalance,
      success: false,
      error:
        'Artículo de edición premium: requiere una pasarela de pago real configurada.',
    };
  }

  if (item.unlockMethod !== 'culicoins') {
    return {
      nextKitchenState: state,
      nextCulicoinsBalance: culicoinsBalance,
      success: false,
      error: `Este artículo se desbloquea por mérito: ${item.unlockRequirementLabel}.`,
    };
  }

  if (culicoinsBalance < item.priceCulicoins) {
    return {
      nextKitchenState: state,
      nextCulicoinsBalance: culicoinsBalance,
      success: false,
      error: `Necesitás ${item.priceCulicoins} Culicoins para adquirir "${item.name}".`,
    };
  }

  const nextPurchased = Array.from(new Set([...state.purchasedItemIds, item.id]));
  const nextStyleId = item.appliesStyleId ? item.appliesStyleId : state.activeStyleId;

  return {
    nextKitchenState: {
      ...state,
      updatedAt: new Date().toISOString(),
      purchasedItemIds: nextPurchased,
      activeStyleId: nextStyleId,
    },
    nextCulicoinsBalance: culicoinsBalance - item.priceCulicoins,
    success: true,
  };
}

/**
 * Amplía visualmente la cocina (Nivel 1 -> 2 -> 3).
 * Conserva absolutamente todos los objetos colocados, estilo y personalizaciones previas.
 */
export function upgradeKitchenLevel(
  state: KitchenState,
  culicoinsBalance: number
): KitchenPurchaseResult {
  if (state.level >= 3) {
    return {
      nextKitchenState: state,
      nextCulicoinsBalance: culicoinsBalance,
      success: false,
      error: 'Tu cocina ya alcanzó el máximo nivel visual (Nivel 3).',
    };
  }

  const nextLevel = (state.level + 1) as KitchenLevel;
  const cost = KITCHEN_ECONOMY_CONFIG.levelUpgradeCostCulicoins[nextLevel];

  if (culicoinsBalance < cost) {
    return {
      nextKitchenState: state,
      nextCulicoinsBalance: culicoinsBalance,
      success: false,
      error: `Necesitás ${cost} Culicoins para ampliar tu cocina al Nivel ${nextLevel}.`,
    };
  }

  return {
    nextKitchenState: {
      ...state,
      updatedAt: new Date().toISOString(),
      level: nextLevel,
      // Conservamos íntegramente placedObjects, unlockedItemIds, purchasedItemIds y activeStyleId
    },
    nextCulicoinsBalance: culicoinsBalance - cost,
    success: true,
  };
}

export function changeKitchenStyle(
  state: KitchenState,
  styleId: KitchenStyleId
): { nextState: KitchenState; success: boolean; error?: string } {
  const styleDef = getKitchenStyleById(styleId);
  if (!isKitchenItemOwned(state, styleDef.environmentItemId)) {
    return {
      nextState: state,
      success: false,
      error: `Adquirí primero "${styleDef.name}" en la tienda de aspectos.`,
    };
  }
  return {
    nextState: {
      ...state,
      updatedAt: new Date().toISOString(),
      activeStyleId: styleDef.id,
    },
    success: true,
  };
}

export function changeKitchenProfilePreference(
  state: KitchenState,
  profilePreference: KitchenProfilePreference
): KitchenState {
  if (!VALID_PROFILES.includes(profilePreference)) return state;
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    profilePreference,
  };
}

export function placeKitchenItem(
  state: KitchenState,
  params: {
    itemId: string;
    zoneId: KitchenZoneId;
    variantId?: string;
    rotationDeg?: number;
    offsetX?: number;
    offsetZ?: number;
  }
): { nextState: KitchenState; success: boolean; error?: string } {
  const item = getKitchenItemById(params.itemId);
  if (!item) {
    return { nextState: state, success: false, error: 'Objeto no encontrado.' };
  }
  if (!isKitchenItemOwned(state, item.id)) {
    return {
      nextState: state,
      success: false,
      error: 'Todavía no tenés este objeto en tu inventario.',
    };
  }
  if (item.category === 'ambientes' && item.appliesStyleId) {
    const res = changeKitchenStyle(state, item.appliesStyleId);
    return { nextState: res.nextState, success: res.success, error: res.error };
  }

  const zone = getKitchenZoneById(params.zoneId);
  if (!zone) {
    return { nextState: state, success: false, error: 'Zona de cocina inválida.' };
  }
  if (zone.minLevel > state.level) {
    return {
      nextState: state,
      success: false,
      error: `La zona "${zone.label}" se habilita en Cocina Nivel ${zone.minLevel}.`,
    };
  }
  if (!item.allowedZones.includes(zone.id)) {
    return {
      nextState: state,
      success: false,
      error: `"${item.name}" no puede ubicarse en "${zone.label}".`,
    };
  }

  const levelDef = getKitchenLevelDef(state.level);
  if (state.placedObjects.length >= levelDef.maxPlacedObjects) {
    return {
      nextState: state,
      success: false,
      error: `Alcanzaste el límite visual de ${levelDef.maxPlacedObjects} objetos para el Nivel ${state.level}.`,
    };
  }

  const variantId =
    params.variantId && item.variants.some((v) => v.id === params.variantId)
      ? params.variantId
      : item.defaultVariantId;

  const newInstance: PlacedKitchenObject = {
    instanceId: `kobj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    itemId: item.id,
    zoneId: zone.id,
    variantId,
    rotationDeg: item.rotatable
      ? normalizeRotation(params.rotationDeg ?? zone.defaultRotationDeg)
      : 0,
    offsetX: clampOffset(params.offsetX ?? 0),
    offsetZ: clampOffset(params.offsetZ ?? 0),
    placedAt: new Date().toISOString(),
  };

  return {
    nextState: {
      ...state,
      updatedAt: new Date().toISOString(),
      placedObjects: [...state.placedObjects, newInstance],
    },
    success: true,
  };
}

export function moveKitchenItem(
  state: KitchenState,
  instanceId: string,
  updates: {
    zoneId?: KitchenZoneId;
    offsetX?: number;
    offsetZ?: number;
  }
): { nextState: KitchenState; success: boolean; error?: string } {
  const existing = state.placedObjects.find((o) => o.instanceId === instanceId);
  if (!existing) {
    return { nextState: state, success: false, error: 'Objeto colocado no encontrado.' };
  }
  const item = getKitchenItemById(existing.itemId);
  if (!item) {
    return { nextState: state, success: false, error: 'Definición de objeto inválida.' };
  }

  const targetZoneId = updates.zoneId ?? existing.zoneId;
  const zone = getKitchenZoneById(targetZoneId);
  if (!zone || zone.minLevel > state.level || !item.allowedZones.includes(zone.id)) {
    return {
      nextState: state,
      success: false,
      error: 'La zona seleccionada no está disponible para este objeto o nivel.',
    };
  }

  return {
    nextState: {
      ...state,
      updatedAt: new Date().toISOString(),
      placedObjects: state.placedObjects.map((obj) =>
        obj.instanceId === instanceId
          ? {
              ...obj,
              zoneId: targetZoneId,
              offsetX:
                typeof updates.offsetX === 'number'
                  ? clampOffset(updates.offsetX)
                  : obj.offsetX,
              offsetZ:
                typeof updates.offsetZ === 'number'
                  ? clampOffset(updates.offsetZ)
                  : obj.offsetZ,
            }
          : obj
      ),
    },
    success: true,
  };
}

export function rotateKitchenItem(
  state: KitchenState,
  instanceId: string,
  angleDeg: number,
  mode: 'delta' | 'absolute' = 'delta'
): KitchenState {
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    placedObjects: state.placedObjects.map((obj) => {
      if (obj.instanceId !== instanceId) return obj;
      const item = getKitchenItemById(obj.itemId);
      if (!item || !item.rotatable) return obj;
      const nextDeg =
        mode === 'delta'
          ? normalizeRotation(obj.rotationDeg + angleDeg)
          : normalizeRotation(angleDeg);
      return { ...obj, rotationDeg: nextDeg };
    }),
  };
}

export function changeKitchenItemVariant(
  state: KitchenState,
  instanceId: string,
  variantId: string
): KitchenState {
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    placedObjects: state.placedObjects.map((obj) => {
      if (obj.instanceId !== instanceId) return obj;
      const item = getKitchenItemById(obj.itemId);
      if (!item || !item.variants.some((v) => v.id === variantId)) return obj;
      return { ...obj, variantId };
    }),
  };
}

export function removeKitchenItem(
  state: KitchenState,
  instanceId: string
): KitchenState {
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    placedObjects: state.placedObjects.filter((obj) => obj.instanceId !== instanceId),
  };
}

export function toggleFavoriteKitchenItem(
  state: KitchenState,
  itemId: string
): KitchenState {
  if (!getKitchenItemById(itemId)) return state;
  const exists = state.favoriteItemIds.includes(itemId);
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    favoriteItemIds: exists
      ? state.favoriteItemIds.filter((id) => id !== itemId)
      : [...state.favoriteItemIds, itemId],
  };
}
