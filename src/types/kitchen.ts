import { BadgeRarity } from './academy';
import { CulinarySkillId } from './professor';

/**
 * Perfil de orientación inicial.
 * REGLA FUNDAMENTAL: Solo guía recomendaciones visuales iniciales.
 * Nunca restringe estilos, niveles ni objetos disponibles para ningún usuario.
 */
export type KitchenProfilePreference =
  | 'hogar'
  | 'chef_profesional'
  | 'estudiante'
  | 'profesor'
  | 'comercio'
  | 'creador_contenido';

export type KitchenStyleId =
  | 'hogarena'
  | 'profesional'
  | 'moderna'
  | 'rustica'
  | 'estudio'
  | 'educativa'
  | 'comercial';

export type KitchenLevel = 1 | 2 | 3;

export type KitchenItemCategory =
  | 'ambientes'
  | 'muebles'
  | 'electrodomesticos'
  | 'utensilios'
  | 'decoracion'
  | 'iluminacion'
  | 'coleccionables'
  | 'especiales'
  | 'premium';

export type KitchenItemRarity = BadgeRarity;

export type KitchenUnlockMethod =
  | 'starter'
  | 'culicoins'
  | 'premium_payment'
  | 'academic_achievement'
  | 'professor_reward'
  | 'game_challenge';

export type KitchenZoneId =
  | 'wall_back'
  | 'counter_left'
  | 'counter_center'
  | 'counter_right'
  | 'ceiling_center'
  | 'shelf_main'
  | 'floor_left'
  | 'island_center'
  | 'island_edge'
  | 'shelf_upper'
  | 'wall_side'
  | 'studio_corner'
  | 'pantry_alcove'
  | 'trophy_display'
  | 'ceiling_accent';

export type KitchenModelBlueprintKey =
  | 'env_hogarena'
  | 'env_profesional'
  | 'env_moderna'
  | 'env_rustica'
  | 'env_estudio'
  | 'env_educativa'
  | 'env_comercial'
  | 'counter_oak_island'
  | 'counter_steel_prep'
  | 'shelf_floating_herbs'
  | 'stool_bistro'
  | 'pantry_cabinet'
  | 'stove_vintage_range'
  | 'espresso_station'
  | 'stand_mixer'
  | 'induction_pro'
  | 'oven_brick_dome'
  | 'knife_block_olive'
  | 'knife_forged_damascus'
  | 'copper_pot_set'
  | 'mortar_marble'
  | 'cutting_board_engraved'
  | 'herb_planter_terracotta'
  | 'cookbook_stand_culina'
  | 'ceramic_pitcher'
  | 'framed_culinary_chart'
  | 'pendant_brass_lamp'
  | 'warm_track_lights'
  | 'studio_ring_light'
  | 'trophy_book_master'
  | 'trophy_golden_whisk'
  | 'trophy_professor_laurel'
  | 'trophy_guide_compendium'
  | 'trophy_game_champion'
  | 'studio_camera_rig'
  | 'commercial_display_case';

export interface KitchenItemVariant {
  id: string;
  label: string;
  colorHex: string;
  accentHex: string;
  finish: 'matte' | 'satin' | 'metallic' | 'wood' | 'stone' | 'glass';
}

export type KitchenUnlockCondition =
  | { type: 'starter' }
  | { type: 'passed_recipes'; minCount: number }
  | { type: 'passed_books'; minCount: number }
  | { type: 'passed_certifications'; minCount: number }
  | { type: 'skill_mastery'; skillId: CulinarySkillId; minPct: number }
  | { type: 'professor_interactions'; minMasteredOrNotes: number }
  | { type: 'guide_tutorials'; minCompleted: number }
  | { type: 'games_played'; minGames: number; minBestScore?: number }
  | { type: 'journal_entries'; minEntries: number }
  | { type: 'streak_days'; minDays: number }
  | { type: 'shop_culicoins' }
  | { type: 'shop_premium' };

export interface KitchenCatalogItem {
  id: string;
  name: string;
  description: string;
  category: KitchenItemCategory;
  rarity: KitchenItemRarity;
  compatibleStyles: KitchenStyleId[];
  recommendedProfiles: KitchenProfilePreference[];
  unlockMethod: KitchenUnlockMethod;
  unlockRequirementLabel: string;
  unlockCondition: KitchenUnlockCondition;
  /** Precio centralizado en Culicoins (0 si no se compra con monedas) */
  priceCulicoins: number;
  /** Referencia de pago real para artículos premium (requiere pasarela externa configurada) */
  premiumPriceUsd?: number;
  /** Nivel mínimo de cocina recomendado o zonas que expanden su colocación */
  minLevelHint: KitchenLevel;
  allowedZones: KitchenZoneId[];
  rotatable: boolean;
  variants: KitchenItemVariant[];
  defaultVariantId: string;
  modelKey: KitchenModelBlueprintKey;
  /** Si es un ambiente, aplica este estilo visual al equiparse */
  appliesStyleId?: KitchenStyleId;
  /** Si es exclusivo estético; siempre true para garantizar cero ventajas académicas */
  isPurelyAesthetic: true;
}

export interface KitchenStyleDefinition {
  id: KitchenStyleId;
  name: string;
  subtitle: string;
  description: string;
  recommendedProfiles: KitchenProfilePreference[];
  palette: {
    wallHex: string;
    floorHex: string;
    counterHex: string;
    accentHex: string;
    lightHex: string;
  };
  environmentItemId: string;
}

export interface KitchenLevelDefinition {
  level: KitchenLevel;
  name: string;
  subtitle: string;
  description: string;
  unlockCostCulicoins: number;
  dimensionsLabel: string;
  maxPlacedObjects: number;
  unlockedZones: KitchenZoneId[];
}

export interface KitchenZoneDefinition {
  id: KitchenZoneId;
  label: string;
  minLevel: KitchenLevel;
  anchorPosition: [number, number, number];
  defaultRotationDeg: number;
}

export interface PlacedKitchenObject {
  instanceId: string;
  itemId: string;
  zoneId: KitchenZoneId;
  variantId: string;
  rotationDeg: number;
  offsetX: number;
  offsetZ: number;
  placedAt: string;
}

export interface KitchenState {
  schemaVersion: 1;
  updatedAt: string;
  profilePreference: KitchenProfilePreference;
  activeStyleId: KitchenStyleId;
  level: KitchenLevel;
  /** Objetos desbloqueados por mérito académico, profesor, juegos o iniciales */
  unlockedItemIds: string[];
  /** Objetos adquiridos en la tienda (Culicoins o pasarela real), conservados de forma persistente */
  purchasedItemIds: string[];
  /** Objetos actualmente colocados en el espacio 3D */
  placedObjects: PlacedKitchenObject[];
  favoriteItemIds: string[];
  /** Metadatos preparados para futura sincronización en la nube */
  cloudSyncRevision: number;
}

export interface KitchenPurchaseResult {
  nextKitchenState: KitchenState;
  nextCulicoinsBalance: number;
  success: boolean;
  error?: string;
}

/** Contrato desacoplado para pasarela real de pagos (sin simulación) */
export interface KitchenPaymentAdapter {
  readonly isConfigured: boolean;
  readonly providerLabel: string;
  initiatePremiumCheckout?: (item: KitchenCatalogItem) => Promise<{
    started: boolean;
    message: string;
  }>;
}

/** Contrato preparado para futura sincronización remota multi-dispositivo */
export interface RemoteKitchenSyncAdapter {
  readonly isRemoteConnected: boolean;
  pullKitchenState?: () => Promise<KitchenState | null>;
  pushKitchenState?: (state: KitchenState) => Promise<void>;
}
