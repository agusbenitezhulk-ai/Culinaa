export type CulinaThemeId = 'cristo' | 'cyberpunk';

export type FutureThemeId =
  | 'academia_clasica'
  | 'cocina_rustica'
  | 'minimalista'
  | 'elegante_premium'
  | 'temporada';

export type AnyThemeSlotId = CulinaThemeId | FutureThemeId;

export type ThemeOrnamentStyle = 'cristo_olive_gold' | 'cyberpunk_holo_hud';

export type ThemeUnlockChannel = 'free' | 'culicoins' | 'iap';

export interface CulinaThemeTokens {
  bgCanvas: string;
  bgSurface: string;
  bgElevated: string;
  bgAccentSoft: string;
  bgGoldSoft: string;
  bgDangerSoft: string;
  bgInfoSoft: string;
  bgPurpleSoft: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentPrimary: string;
  accentPrimaryHover: string;
  accentPrimaryDark: string;
  accentOnPrimary: string;
  accentGold: string;
  accentGoldBg: string;
  accentGoldText: string;
  accentOnGold: string;
  accentWood: string;
  accentDanger: string;
  accentDangerText: string;
  accentOnDanger: string;
  accentInfoText: string;
  accentPurpleText: string;
  border: string;
  borderAccent: string;
  borderGold: string;
  borderDanger: string;
  heroBgFrom: string;
  heroBgVia: string;
  heroBgTo: string;
  heroText: string;
  heroHighlight: string;
  shadowCard: string;
  radiusCard: string;
  fontDisplay: string;
  fontSans: string;
  fontMono: string;
  surfaceTexture: 'parchment_warm' | 'cyber_holo_grid';
  cardStyle: 'editorial_paper' | 'holo_glass_hud';
  buttonStyle: 'classic_solid' | 'neon_bevel';
  motionDurationMs: number;
}

export interface Kitchen3DThemeTokens {
  sceneBgHex: string;
  fogHex: string;
  fogDensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  keyLightHex: string;
  keyLightIntensity: number;
  fillLightHex: string;
  fillLightIntensity: number;
  rimLightHex: string;
  rimLightIntensity: number;
  environmentIntensity: number;
  exposure: number;
  floorColorHex: string;
  floorGroutHex: string;
  floorRoughness: number;
  floorMetalness: number;
  wallColorHex: string;
  backsplashHex: string;
  cabinetColorHex: string;
  cabinetRoughness: number;
  cabinetMetalness: number;
  counterColorHex: string;
  counterWoodGrainHex: string;
  counterRoughness: number;
  counterMetalness: number;
  trimAccentHex: string;
  steelHex: string;
  darkMetalHex: string;
  glassTintHex: string;
  emissiveLedHex: string;
  emissiveLedIntensity: number;
  holoHex: string;
  holoIntensity: number;
  selectionRingHex: string;
  zoneMarkerHex: string;
  zoneRingHex: string;
  windowGlowHex: string;
  rugHex: string;
  hasLedStrips: boolean;
  hasHoloPanels: boolean;
  hasNaturalWoodAndGold: boolean;
  chartBgHex: string;
  chartInkHex: string;
  chartAccentHex: string;
  itemFinishMode: 'natural_warm' | 'cyber_tech';
}

export interface CulinaThemeDefinition {
  id: CulinaThemeId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  isDark: boolean;
  ornamentStyle: ThemeOrnamentStyle;
  unlockChannel: ThemeUnlockChannel;
  priceCulicoins: number;
  isDefault: boolean;
  previewSwatches: [string, string, string, string];
  previewLabels: string[];
  tokens: CulinaThemeTokens;
  kitchen3d: Kitchen3DThemeTokens;
}

export interface FutureThemeSlotDefinition {
  id: FutureThemeId;
  name: string;
  tagline: string;
  description: string;
  plannedUnlockChannel: ThemeUnlockChannel;
  plannedCulicoins?: number;
  plannedUsd?: number;
  previewSwatches: [string, string, string, string];
  availability: 'coming_soon';
}

export interface CulinaThemePreferences {
  schemaVersion: 1;
  activeThemeId: CulinaThemeId;
  ornamentsEnabled: boolean;
  animationsEnabled: boolean;
  unlockedThemeIds: CulinaThemeId[];
  cloudSyncMeta: {
    lastLocalChangeAt: string;
    syncStatus: 'local_ready' | 'exported_ready';
    revision: number;
  };
  updatedAt: string;
}

/** Contrato preparado para futura tienda unificada de temas (Culicoins o IAP real sin simular pagos) */
export interface ThemeShopAdapter {
  readonly isPaymentGatewayConfigured: boolean;
  readonly providerLabel: string;
  requestThemePurchase?: (themeId: AnyThemeSlotId) => Promise<{
    started: boolean;
    message: string;
  }>;
}

/** Contrato preparado para sincronización remota entre dispositivos */
export interface ThemeRemoteSyncAdapter {
  readonly isRemoteConnected: boolean;
  pullThemePreferences?: () => Promise<CulinaThemePreferences | null>;
  pushThemePreferences?: (prefs: CulinaThemePreferences) => Promise<void>;
}
