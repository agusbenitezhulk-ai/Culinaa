import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Eye,
  Heart,
  Layers,
  Lock,
  Move,
  Palette,
  RotateCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  getKitchenItemById,
  getKitchenLevelDef,
  getKitchenStyleById,
  getKitchenZoneById,
  getZonesUnlockedForLevel,
  KITCHEN_CATALOG,
  KITCHEN_ECONOMY_CONFIG,
  KITCHEN_LEVELS,
  KITCHEN_PROFILES,
  KITCHEN_STYLES,
} from '../../data/kitchenCatalogData';
import {
  KitchenCatalogItem,
  KitchenLevel,
  KitchenProfilePreference,
  KitchenState,
  KitchenStyleId,
  KitchenZoneId,
} from '../../types/kitchen';
import { CulinaThemeId } from '../../types/theme';
import { isKitchenItemOwned } from '../../utils/kitchenStorage';
import {
  KitchenCameraPreset,
  KitchenSceneCanvas,
} from './KitchenSceneCanvas';
import { KitchenShopPanel } from './KitchenShopPanel';

type StudioTabId = 'espacio' | 'inventario' | 'tienda';
type InventoryFilterId = 'todos' | 'colocados' | 'guardados' | 'favoritos';

interface KitchenStudioModalProps {
  kitchenState: KitchenState;
  culicoinsBalance: number;
  activeThemeId?: CulinaThemeId;
  onChangeStyle: (styleId: KitchenStyleId) => { success: boolean; error?: string };
  onChangeProfile: (profile: KitchenProfilePreference) => void;
  onUpgradeLevel: () => { success: boolean; error?: string };
  onPlaceItem: (params: {
    itemId: string;
    zoneId: KitchenZoneId;
    variantId?: string;
  }) => { success: boolean; error?: string };
  onMoveItem: (
    instanceId: string,
    zoneId: KitchenZoneId
  ) => { success: boolean; error?: string };
  onRotateItem: (instanceId: string, deltaDeg: number) => void;
  onChangeVariant: (instanceId: string, variantId: string) => void;
  onRemoveItem: (instanceId: string) => void;
  onPurchaseItem: (itemId: string) => { success: boolean; error?: string };
  onToggleFavorite: (itemId: string) => void;
  initialTab?: StudioTabId;
  onStudioTabChange?: (tab: StudioTabId) => void;
  onClose: () => void;
}

function suggestCameraForZone(zoneId: KitchenZoneId): KitchenCameraPreset {
  if (zoneId === 'island_center' || zoneId === 'island_edge') return 'isla';
  if (
    zoneId === 'shelf_main' ||
    zoneId === 'shelf_upper' ||
    zoneId === 'trophy_display'
  ) {
    return 'estante';
  }
  if (
    zoneId === 'counter_left' ||
    zoneId === 'counter_center' ||
    zoneId === 'counter_right'
  ) {
    return 'mesada';
  }
  return 'general';
}

export const KitchenStudioModal: React.FC<KitchenStudioModalProps> = ({
  kitchenState,
  culicoinsBalance,
  activeThemeId = 'cristo',
  onChangeStyle,
  onChangeProfile,
  onUpgradeLevel,
  onPlaceItem,
  onMoveItem,
  onRotateItem,
  onChangeVariant,
  onRemoveItem,
  onPurchaseItem,
  onToggleFavorite,
  initialTab = 'espacio',
  onStudioTabChange,
  onClose,
}) => {
  const [studioTab, setStudioTab] = useState<StudioTabId>(initialTab);

  useEffect(() => {
    setStudioTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    onStudioTabChange?.(studioTab);
  }, [studioTab, onStudioTabChange]);
  const [inventoryFilter, setInventoryFilter] =
    useState<InventoryFilterId>('todos');
  const [cameraPreset, setCameraPreset] = useState<KitchenCameraPreset>('general');
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [placingItem, setPlacingItem] = useState<KitchenCatalogItem | null>(null);
  const [movingInstanceId, setMovingInstanceId] = useState<string | null>(null);
  const [previewStyleId, setPreviewStyleId] = useState<KitchenStyleId | null>(null);
  const [previewLevel, setPreviewLevel] = useState<KitchenLevel | null>(null);
  const [previewTryOnItem, setPreviewTryOnItem] = useState<{
    item: KitchenCatalogItem;
    zoneId: KitchenZoneId;
    variantId: string;
  } | null>(null);
  const [drawerCollapsed, setDrawerCollapsed] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const activeStyleDef = getKitchenStyleById(kitchenState.activeStyleId);
  const currentLevelDef = getKitchenLevelDef(kitchenState.level);
  const unlockedZones = useMemo(
    () => getZonesUnlockedForLevel(kitchenState.level),
    [kitchenState.level]
  );

  const selectedPlacedObj = useMemo(
    () =>
      kitchenState.placedObjects.find(
        (obj) => obj.instanceId === selectedInstanceId
      ) || null,
    [kitchenState.placedObjects, selectedInstanceId]
  );

  const selectedItemDef = useMemo(
    () =>
      selectedPlacedObj ? getKitchenItemById(selectedPlacedObj.itemId) : undefined,
    [selectedPlacedObj]
  );

  const movingItemDef = useMemo(() => {
    if (!movingInstanceId) return null;
    const obj = kitchenState.placedObjects.find(
      (o) => o.instanceId === movingInstanceId
    );
    return obj ? getKitchenItemById(obj.itemId) || null : null;
  }, [kitchenState.placedObjects, movingInstanceId]);

  const ownedPlaceableItems = useMemo(
    () =>
      KITCHEN_CATALOG.filter(
        (item) =>
          item.category !== 'ambientes' && isKitchenItemOwned(kitchenState, item.id)
      ),
    [kitchenState]
  );

  const filteredInventoryItems = useMemo(() => {
    const placedItemIds = new Set(kitchenState.placedObjects.map((o) => o.itemId));
    const favSet = new Set(kitchenState.favoriteItemIds);
    return ownedPlaceableItems.filter((item) => {
      if (inventoryFilter === 'colocados') return placedItemIds.has(item.id);
      if (inventoryFilter === 'guardados') return !placedItemIds.has(item.id);
      if (inventoryFilter === 'favoritos') return favSet.has(item.id);
      return true;
    });
  }, [
    ownedPlaceableItems,
    inventoryFilter,
    kitchenState.placedObjects,
    kitchenState.favoriteItemIds,
  ]);

  const activePlacementTarget = placingItem || movingItemDef;

  const handleStopTryOn = () => {
    setPreviewTryOnItem(null);
    setPreviewStyleId(null);
    setPreviewLevel(null);
  };

  const handleStartTryOnItem = (item: KitchenCatalogItem) => {
    setSelectedInstanceId(null);
    setPlacingItem(null);
    setMovingInstanceId(null);

    if (item.category === 'ambientes' && item.appliesStyleId) {
      setPreviewTryOnItem(null);
      setPreviewStyleId(item.appliesStyleId);
      setCameraPreset('general');
      return;
    }

    setPreviewStyleId(null);
    const unlockedZoneSet = new Set(unlockedZones.map((z) => z.id));
    const preferredZone =
      item.allowedZones.find((z) => unlockedZoneSet.has(z)) || item.allowedZones[0];
    const zoneDef = getKitchenZoneById(preferredZone);

    if (zoneDef && zoneDef.minLevel > kitchenState.level) {
      setPreviewLevel(zoneDef.minLevel);
    } else {
      setPreviewLevel(null);
    }

    setPreviewTryOnItem({
      item,
      zoneId: preferredZone,
      variantId: item.defaultVariantId,
    });
    setCameraPreset(suggestCameraForZone(preferredZone));
  };

  const handleZoneSelected = (zoneId: KitchenZoneId) => {
    if (placingItem) {
      const res = onPlaceItem({ itemId: placingItem.id, zoneId });
      setFeedback({
        ok: res.success,
        text: res.success
          ? `"${placingItem.name}" colocado en ${getKitchenZoneById(zoneId)?.label || zoneId}.`
          : res.error || 'No se pudo colocar el objeto.',
      });
      if (res.success) {
        setPlacingItem(null);
      }
      return;
    }

    if (movingInstanceId) {
      const res = onMoveItem(movingInstanceId, zoneId);
      setFeedback({
        ok: res.success,
        text: res.success
          ? `Objeto movido a ${getKitchenZoneById(zoneId)?.label || zoneId}.`
          : res.error || 'No se pudo mover.',
      });
      if (res.success) {
        setMovingInstanceId(null);
      }
    }
  };

  const nextLevel =
    kitchenState.level < 3 ? ((kitchenState.level + 1) as KitchenLevel) : null;
  const nextLevelCost = nextLevel
    ? KITCHEN_ECONOMY_CONFIG.levelUpgradeCostCulicoins[nextLevel]
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[var(--culina-bg-canvas)] text-[var(--culina-text-primary)]"
      role="dialog"
      aria-modal="true"
      aria-label="Estudio de Cocina 3D"
    >
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-hero-from)] text-[var(--culina-hero-highlight)]">
            <Box className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate font-display text-base font-semibold text-[var(--culina-text-primary)] sm:text-lg">
                Mi Cocina 3D
              </h2>
              <span className="rounded-md bg-[var(--culina-bg-accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--culina-accent-primary)] tabular-nums">
                Nivel {kitchenState.level}
              </span>
            </div>
            <p className="truncate text-[11px] font-medium text-[var(--culina-text-muted)]">
              {activeStyleDef.name} · {kitchenState.placedObjects.length}/
              {currentLevelDef.maxPlacedObjects} objetos
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--culina-accent-gold-text)] tabular-nums">
            <Coins className="h-3.5 w-3.5" />
            <span>{culicoinsBalance}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar estudio 3D"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] hover:border-[var(--culina-accent-primary)] hover:text-[var(--culina-text-primary)]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-12">
        {/* 3D Viewport */}
        <div className="relative min-h-[260px] flex-1 bg-[var(--culina-bg-surface)] lg:col-span-7 lg:h-full xl:col-span-8">
          <KitchenSceneCanvas
            kitchenState={kitchenState}
            cameraPreset={cameraPreset}
            selectedInstanceId={selectedInstanceId}
            activePlacementItem={activePlacementTarget}
            activeThemeId={activeThemeId}
            previewStyleId={previewStyleId}
            previewLevel={previewLevel}
            previewTryOnItem={previewTryOnItem}
            onSelectInstance={(id) => {
              setSelectedInstanceId(id);
              setPlacingItem(null);
              setMovingInstanceId(null);
            }}
            onSelectZone={handleZoneSelected}
          />

          {/* Camera Preset Strip (Solid opaque surface, zero backdrop-filter over WebGL) */}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
            <div
              data-guide-target="kitchen-camera-bar"
              className="pointer-events-auto inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-1 shadow-sm"
            >
              {(
                [
                  { id: 'general', label: 'General' },
                  { id: 'mesada', label: 'Mesada' },
                  ...(kitchenState.level >= 2 ||
                  previewLevel === 2 ||
                  previewLevel === 3
                    ? [{ id: 'isla' as KitchenCameraPreset, label: 'Isla' }]
                    : []),
                  { id: 'estante', label: 'Estante' },
                ] as { id: KitchenCameraPreset; label: string }[]
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraPreset(cam.id)}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    cameraPreset === cam.id
                      ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                      : 'text-[var(--culina-text-secondary)] hover:bg-[var(--culina-bg-surface)]'
                  }`}
                >
                  <Camera className="h-3 w-3" />
                  <span>{cam.label}</span>
                </button>
              ))}
            </div>

            {(previewStyleId || previewLevel) && !previewTryOnItem && (
              <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--culina-accent-gold-text)] shadow-sm">
                <Eye className="h-3.5 w-3.5" />
                <span>
                  Vista previa:{' '}
                  {previewStyleId
                    ? getKitchenStyleById(previewStyleId).name
                    : `Nivel ${previewLevel}`}
                </span>
                <button
                  type="button"
                  onClick={handleStopTryOn}
                  className="ml-1 rounded-lg bg-[var(--culina-bg-elevated)] px-2 py-0.5 text-[11px] font-bold text-[var(--culina-text-primary)] hover:bg-[var(--culina-bg-accent-soft)]"
                >
                  Salir
                </button>
              </div>
            )}
          </div>

          {/* Interactive Placement / Selected Object / Live Try-On Banner */}
          {(activePlacementTarget ||
            previewTryOnItem ||
            (selectedPlacedObj && selectedItemDef)) && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center">
              <div className="pointer-events-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] px-3.5 py-2.5 shadow-md">
                {activePlacementTarget ? (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                        {movingInstanceId ? 'Mover objeto' : 'Colocar objeto'}
                      </p>
                      <p className="truncate text-xs font-semibold text-[var(--culina-text-primary)]">
                        Tocá uno de los marcadores para ubicar &ldquo;
                        {activePlacementTarget.name}&rdquo;
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPlacingItem(null);
                        setMovingInstanceId(null);
                      }}
                      className="rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--culina-text-secondary)]"
                    >
                      Cancelar
                    </button>
                  </>
                ) : previewTryOnItem ? (
                  <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                        <Eye className="h-3 w-3" />
                        <span>
                          Prueba en vivo 3D
                          {previewLevel ? ` (requiere Nivel ${previewLevel})` : ''}
                        </span>
                      </p>
                      <p className="truncate text-xs font-bold text-[var(--culina-text-primary)]">
                        {previewTryOnItem.item.name} ·{' '}
                        {getKitchenZoneById(previewTryOnItem.zoneId)?.label}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {/* Variant swatches in Try-On */}
                      {previewTryOnItem.item.variants.length > 1 &&
                        previewTryOnItem.item.variants.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            title={v.label}
                            aria-label={`Probar color ${v.label}`}
                            onClick={() =>
                              setPreviewTryOnItem((curr) =>
                                curr ? { ...curr, variantId: v.id } : null
                              )
                            }
                            className={`h-6 w-6 rounded-full border-2 ${
                              previewTryOnItem.variantId === v.id
                                ? 'scale-110 border-[var(--culina-accent-primary)]'
                                : 'border-[var(--culina-border)]'
                            }`}
                            style={{ backgroundColor: v.colorHex }}
                          />
                        ))}

                      {/* Cycle compatible zone */}
                      {previewTryOnItem.item.allowedZones.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const zones = previewTryOnItem.item.allowedZones;
                            const idx = zones.indexOf(previewTryOnItem.zoneId);
                            const nextZone = zones[(idx + 1) % zones.length];
                            const zDef = getKitchenZoneById(nextZone);
                            setPreviewLevel(
                              zDef && zDef.minLevel > kitchenState.level
                                ? zDef.minLevel
                                : null
                            );
                            setPreviewTryOnItem((curr) =>
                              curr ? { ...curr, zoneId: nextZone } : null
                            );
                            setCameraPreset(suggestCameraForZone(nextZone));
                          }}
                          className="rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--culina-text-primary)]"
                        >
                          Otra zona
                        </button>
                      )}

                      {!isKitchenItemOwned(kitchenState, previewTryOnItem.item.id) &&
                        previewTryOnItem.item.unlockMethod === 'culicoins' && (
                          <button
                            type="button"
                            disabled={
                              culicoinsBalance < previewTryOnItem.item.priceCulicoins
                            }
                            onClick={() => {
                              const item = previewTryOnItem.item;
                              const res = onPurchaseItem(item.id);
                              setFeedback({
                                ok: res.success,
                                text: res.success
                                  ? `"${item.name}" adquirido. Podés colocarlo desde Inventario.`
                                  : res.error || 'No se pudo comprar.',
                              });
                              if (res.success) handleStopTryOn();
                            }}
                            className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold ${
                              culicoinsBalance >= previewTryOnItem.item.priceCulicoins
                                ? 'bg-[var(--culina-accent-gold-bg)] text-[var(--culina-accent-on-gold)]'
                                : 'cursor-not-allowed bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                            }`}
                          >
                            Comprar ({previewTryOnItem.item.priceCulicoins})
                          </button>
                        )}

                      <button
                        type="button"
                        onClick={handleStopTryOn}
                        className="rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--culina-text-secondary)]"
                      >
                        Salir
                      </button>
                    </div>
                  </div>
                ) : (
                  selectedPlacedObj &&
                  selectedItemDef && (
                    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[var(--culina-text-primary)]">
                          {selectedItemDef.name}
                        </p>
                        <p className="text-[11px] text-[var(--culina-text-muted)]">
                          {getKitchenZoneById(selectedPlacedObj.zoneId)?.label} ·{' '}
                          {selectedPlacedObj.rotationDeg}°
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {selectedItemDef.rotatable && (
                          <button
                            type="button"
                            onClick={() =>
                              onRotateItem(selectedPlacedObj.instanceId, 45)
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]"
                          >
                            <RotateCw className="h-3 w-3" />
                            <span>45°</span>
                          </button>
                        )}

                        {selectedItemDef.variants.length > 1 &&
                          selectedItemDef.variants.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              title={v.label}
                              aria-label={`Color ${v.label}`}
                              onClick={() =>
                                onChangeVariant(selectedPlacedObj.instanceId, v.id)
                              }
                              className={`h-6 w-6 rounded-full border-2 ${
                                selectedPlacedObj.variantId === v.id
                                  ? 'scale-110 border-[var(--culina-accent-primary)]'
                                  : 'border-[var(--culina-border)]'
                              }`}
                              style={{ backgroundColor: v.colorHex }}
                            />
                          ))}

                        {selectedItemDef.allowedZones.filter((z) =>
                          unlockedZones.some((uz) => uz.id === z)
                        ).length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setMovingInstanceId(selectedPlacedObj.instanceId)
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--culina-accent-primary)]"
                          >
                            <Move className="h-3 w-3" />
                            <span>Mover</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            onRemoveItem(selectedPlacedObj.instanceId);
                            setSelectedInstanceId(null);
                            setFeedback({
                              ok: true,
                              text: `"${selectedItemDef.name}" guardado nuevamente en tu inventario.`,
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--culina-accent-danger-text)]"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Guardar</span>
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {/* Control Drawer (Collapsible on Mobile, Docked Sidebar on Desktop) */}
        <aside
          className={`flex flex-col border-t border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] lg:col-span-5 lg:h-full lg:overflow-hidden lg:border-l lg:border-t-0 xl:col-span-4 ${
            drawerCollapsed ? 'h-auto' : 'max-h-[48vh] lg:max-h-none'
          }`}
        >
          {/* Mobile Collapse Handle + Studio Section Switcher */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--culina-border)] px-3 py-2">
            <div className="flex flex-1 items-center gap-1.5 overflow-x-auto">
              {(
                [
                  { id: 'espacio', label: 'Estilos y Nivel', icon: Palette },
                  { id: 'inventario', label: 'Inventario', icon: Layers },
                  { id: 'tienda', label: 'Tienda', icon: ShoppingBag },
                ] as {
                  id: StudioTabId;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                }[]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = studioTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-guide-target={`kitchen-tab-${tab.id}`}
                    onClick={() => {
                      setStudioTab(tab.id);
                      setDrawerCollapsed(false);
                    }}
                    className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                        : 'bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setDrawerCollapsed((c) => !c)}
              aria-label={drawerCollapsed ? 'Expandir panel' : 'Contraer panel'}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--culina-border)] text-[var(--culina-text-secondary)] lg:hidden"
            >
              {drawerCollapsed ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>

          {!drawerCollapsed && (
            <div className="flex-1 space-y-5 overflow-y-auto p-4">
              {feedback && (
                <div
                  className={`flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-semibold ${
                    feedback.ok
                      ? 'bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                      : 'bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]'
                  }`}
                >
                  <span>{feedback.text}</span>
                  <button
                    type="button"
                    onClick={() => setFeedback(null)}
                    className="shrink-0 text-[11px] underline"
                  >
                    Cerrar
                  </button>
                </div>
              )}

              {/* TAB 1: ESTILOS, NIVEL Y PERFIL ORIENTATIVO */}
              {studioTab === 'espacio' && (
                <div className="space-y-5">
                  <section className="space-y-2 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--culina-accent-primary)]">
                      <Compass className="h-3.5 w-3.5" />
                      <span>Orientación inicial (sin restricciones)</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[var(--culina-text-muted)]">
                      Elegí tu perfil para destacar recomendaciones iniciales. Todos los estilos y objetos están disponibles para cualquier usuario.
                    </p>
                    <select
                      value={kitchenState.profilePreference}
                      onChange={(e) =>
                        onChangeProfile(e.target.value as KitchenProfilePreference)
                      }
                      aria-label="Perfil orientativo de cocina"
                      className="mt-1 h-9 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-2.5 text-xs font-semibold text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                    >
                      {KITCHEN_PROFILES.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </section>

                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-semibold text-[var(--culina-text-primary)]">
                        Tamaño y Nivel Visual
                      </h3>
                      <span className="text-xs font-bold text-[var(--culina-accent-primary)]">
                        Nivel {kitchenState.level} / 3
                      </span>
                    </div>

                    <div className="space-y-2">
                      {KITCHEN_LEVELS.map((lvl) => {
                        const isCurrent = kitchenState.level === lvl.level;
                        const isReached = kitchenState.level >= lvl.level;
                        const isNext = nextLevel === lvl.level;
                        const isPreviewing = previewLevel === lvl.level;

                        return (
                          <div
                            key={lvl.level}
                            className={`rounded-2xl border p-3 ${
                              isCurrent
                                ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                                : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-xs font-bold text-[var(--culina-text-primary)]">
                                  {lvl.name}
                                </p>
                                <p className="text-[11px] text-[var(--culina-text-muted)]">
                                  {lvl.dimensionsLabel}
                                </p>
                              </div>
                              {isReached ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--culina-accent-primary)]">
                                  <Check className="h-3 w-3" />
                                  {isCurrent ? 'Actual' : 'Desbloqueado'}
                                </span>
                              ) : (
                                <span className="text-[11px] font-bold text-[var(--culina-accent-gold-text)] tabular-nums">
                                  {lvl.unlockCostCulicoins} Culicoins
                                </span>
                              )}
                            </div>

                            <p className="mt-1 text-[11px] leading-relaxed text-[var(--culina-text-secondary)]">
                              {lvl.description}
                            </p>

                            {!isReached && (
                              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPreviewTryOnItem(null);
                                    setPreviewLevel(isPreviewing ? null : lvl.level);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--culina-text-primary)]"
                                >
                                  <Eye className="h-3 w-3" />
                                  <span>
                                    {isPreviewing ? 'Ocultar vista' : 'Probar 3D'}
                                  </span>
                                </button>

                                {isNext && (
                                  <button
                                    type="button"
                                    disabled={culicoinsBalance < nextLevelCost}
                                    onClick={() => {
                                      const res = onUpgradeLevel();
                                      setPreviewLevel(null);
                                      setFeedback({
                                        ok: res.success,
                                        text: res.success
                                          ? `Cocina ampliada al Nivel ${lvl.level} conservando todos tus objetos.`
                                          : res.error || 'No se pudo ampliar.',
                                      });
                                    }}
                                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                                      culicoinsBalance >= nextLevelCost
                                        ? 'bg-[var(--culina-accent-gold-bg)] text-[var(--culina-accent-on-gold)] hover:opacity-95'
                                        : 'cursor-not-allowed bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                                    }`}
                                  >
                                    <Sparkles className="h-3 w-3" />
                                    <span>Ampliar ({nextLevelCost})</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <section data-guide-target="kitchen-styles-list" className="space-y-2.5">
                    <h3 className="font-display text-base font-semibold text-[var(--culina-text-primary)]">
                      Estilos de Cocina (7 ambientes)
                    </h3>
                    <div className="space-y-2">
                      {KITCHEN_STYLES.map((style) => {
                        const isOwned = isKitchenItemOwned(
                          kitchenState,
                          style.environmentItemId
                        );
                        const isActive = kitchenState.activeStyleId === style.id;
                        const isSuggested = style.recommendedProfiles.includes(
                          kitchenState.profilePreference
                        );
                        const envItem = getKitchenItemById(style.environmentItemId);
                        const isPreviewing = previewStyleId === style.id;

                        return (
                          <div
                            key={style.id}
                            className={`rounded-2xl border p-3 ${
                              isActive
                                ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                                : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <span
                                className="h-7 w-7 shrink-0 rounded-lg border border-black/15"
                                style={{
                                  background: `linear-gradient(135deg, ${style.palette.wallHex} 50%, ${style.palette.counterHex} 50%)`,
                                }}
                              />
                              <div>
                                <p className="text-xs font-bold text-[var(--culina-text-primary)]">
                                  {style.name}
                                </p>
                                <p className="text-[11px] text-[var(--culina-text-muted)]">
                                  {isSuggested ? 'Sugerido para tu perfil · ' : ''}
                                  {style.subtitle}
                                </p>
                              </div>
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                              {isOwned ? (
                                <button
                                  type="button"
                                  disabled={isActive}
                                  onClick={() => {
                                    setPreviewStyleId(null);
                                    const res = onChangeStyle(style.id);
                                    if (!res.success && res.error) {
                                      setFeedback({ ok: false, text: res.error });
                                    }
                                  }}
                                  className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                                    isActive
                                      ? 'border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] text-[var(--culina-accent-primary)]'
                                      : 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]'
                                  }`}
                                >
                                  {isActive ? 'Estilo activo' : 'Aplicar estilo'}
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPreviewTryOnItem(null);
                                      setPreviewStyleId(
                                        isPreviewing ? null : style.id
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--culina-text-primary)]"
                                  >
                                    <Eye className="h-3 w-3" />
                                    <span>
                                      {isPreviewing ? 'Quitar vista' : 'Probar 3D'}
                                    </span>
                                  </button>

                                  {envItem && (
                                    <button
                                      type="button"
                                      disabled={
                                        culicoinsBalance < envItem.priceCulicoins
                                      }
                                      onClick={() => {
                                        const res = onPurchaseItem(envItem.id);
                                        setPreviewStyleId(null);
                                        setFeedback({
                                          ok: res.success,
                                          text: res.success
                                            ? `Estilo "${style.name}" desbloqueado y aplicado.`
                                            : res.error || 'No se pudo desbloquear.',
                                        });
                                      }}
                                      className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                                        culicoinsBalance >= envItem.priceCulicoins
                                          ? 'bg-[var(--culina-accent-gold-bg)] text-[var(--culina-accent-on-gold)] hover:opacity-95'
                                          : 'cursor-not-allowed bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                                      }`}
                                    >
                                      Desbloquear ({envItem.priceCulicoins} Culicoins)
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
              )}

              {/* TAB 2: INVENTARIO Y EQUIPAMIENTO */}
              {studioTab === 'inventario' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'todos', label: 'Todos' },
                        { id: 'colocados', label: 'Colocados' },
                        { id: 'guardados', label: 'Sin colocar' },
                        { id: 'favoritos', label: 'Favoritos' },
                      ] as { id: InventoryFilterId; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setInventoryFilter(f.id)}
                        className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          inventoryFilter === f.id
                            ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                            : 'bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {/* Quick Selector of Placed Objects (Great for Mobile Android touch) */}
                  {kitchenState.placedObjects.length > 0 && (
                    <section className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                        En escena ({kitchenState.placedObjects.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {kitchenState.placedObjects.map((obj) => {
                          const def = getKitchenItemById(obj.itemId);
                          if (!def) return null;
                          const isSelected = selectedInstanceId === obj.instanceId;
                          return (
                            <button
                              key={obj.instanceId}
                              type="button"
                              onClick={() => {
                                setSelectedInstanceId(obj.instanceId);
                                setPlacingItem(null);
                                setMovingInstanceId(null);
                                setCameraPreset(suggestCameraForZone(obj.zoneId));
                              }}
                              className={`rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                isSelected
                                  ? 'border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] text-[var(--culina-accent-gold-text)]'
                                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] hover:border-[var(--culina-accent-primary)]'
                              }`}
                            >
                              {def.name}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Owned Catalog Items */}
                  <section className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                      Tu inventario ({filteredInventoryItems.length})
                    </p>

                    {filteredInventoryItems.length === 0 ? (
                      <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-4 text-center text-xs text-[var(--culina-text-muted)]">
                        No hay objetos en esta vista de inventario.
                      </div>
                    ) : (
                      filteredInventoryItems.map((item) => {
                        const placedCount = kitchenState.placedObjects.filter(
                          (o) => o.itemId === item.id
                        ).length;
                        const compatibleZones = item.allowedZones.filter((z) =>
                          unlockedZones.some((uz) => uz.id === z)
                        );
                        const isPlacingThis = placingItem?.id === item.id;
                        const isFav = kitchenState.favoriteItemIds.includes(item.id);

                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-3"
                          >
                            <button
                              type="button"
                              onClick={() => onToggleFavorite(item.id)}
                              aria-label="Alternar favorito"
                              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                                isFav
                                  ? 'text-[var(--culina-accent-danger)]'
                                  : 'text-[var(--culina-text-muted)]'
                              }`}
                            >
                              <Heart
                                className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`}
                              />
                            </button>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-[var(--culina-text-primary)]">
                                {item.name}
                              </p>
                              <p className="truncate text-[11px] text-[var(--culina-text-muted)]">
                                {placedCount > 0
                                  ? `Colocado (${placedCount}×)`
                                  : 'En inventario'}
                                {compatibleZones.length === 0
                                  ? ` · Requiere Nivel ${item.minLevelHint}`
                                  : ''}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={compatibleZones.length === 0}
                              onClick={() => {
                                handleStopTryOn();
                                setSelectedInstanceId(null);
                                setMovingInstanceId(null);
                                setPlacingItem(isPlacingThis ? null : item);
                              }}
                              className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                                compatibleZones.length === 0
                                  ? 'cursor-not-allowed bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                                  : isPlacingThis
                                  ? 'bg-[var(--culina-accent-gold-bg)] text-[var(--culina-accent-on-gold)]'
                                  : 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]'
                              }`}
                            >
                              {compatibleZones.length === 0 ? (
                                <span className="inline-flex items-center gap-1">
                                  <Lock className="h-3 w-3" />
                                  Nivel {item.minLevelHint}
                                </span>
                              ) : isPlacingThis ? (
                                'Eligiendo zona...'
                              ) : (
                                'Colocar'
                              )}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </section>
                </div>
              )}

              {/* TAB 3: TIENDA DE ASPECTOS COMPLETA */}
              {studioTab === 'tienda' && (
                <KitchenShopPanel
                  kitchenState={kitchenState}
                  culicoinsBalance={culicoinsBalance}
                  previewTryOnItem={previewTryOnItem}
                  previewStyleId={previewStyleId}
                  onStartTryOnItem={handleStartTryOnItem}
                  onStopTryOn={handleStopTryOn}
                  onPurchaseItem={onPurchaseItem}
                  onToggleFavorite={onToggleFavorite}
                  onQuickPlaceOwned={(item) => {
                    handleStopTryOn();
                    setStudioTab('inventario');
                    setPlacingItem(item);
                  }}
                  onNotify={setFeedback}
                />
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
