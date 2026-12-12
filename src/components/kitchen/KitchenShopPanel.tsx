import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  CreditCard,
  Eye,
  Filter,
  Heart,
  Lock,
  Search,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { BADGE_RARITY_LABELS, BADGE_RARITY_STYLES } from '../../data/badgesData';
import {
  getKitchenZoneById,
  KITCHEN_CATALOG,
  KITCHEN_CATEGORY_LABELS,
  KITCHEN_STYLES,
  KITCHEN_UNLOCK_METHOD_LABELS,
} from '../../data/kitchenCatalogData';
import {
  KitchenCatalogItem,
  KitchenItemCategory,
  KitchenItemRarity,
  KitchenState,
  KitchenStyleId,
  KitchenZoneId,
} from '../../types/kitchen';
import {
  CULINA_KITCHEN_PAYMENT_ADAPTER,
  isKitchenItemOwned,
} from '../../utils/kitchenStorage';

export type PriceFilterId =
  | 'todos'
  | 'logros_y_gratis'
  | 'hasta_100'
  | 'mas_100'
  | 'premium';

interface KitchenShopPanelProps {
  kitchenState: KitchenState;
  culicoinsBalance: number;
  previewTryOnItem: {
    item: KitchenCatalogItem;
    zoneId: KitchenZoneId;
    variantId: string;
  } | null;
  previewStyleId: KitchenStyleId | null;
  onStartTryOnItem: (item: KitchenCatalogItem) => void;
  onStopTryOn: () => void;
  onPurchaseItem: (itemId: string) => { success: boolean; error?: string };
  onToggleFavorite: (itemId: string) => void;
  onQuickPlaceOwned: (item: KitchenCatalogItem) => void;
  onNotify: (msg: { ok: boolean; text: string }) => void;
}

const RARITY_OPTIONS: KitchenItemRarity[] = [
  'comun',
  'poco_comun',
  'rara',
  'epica',
  'legendaria',
  'mitica',
];

export const KitchenShopPanel: React.FC<KitchenShopPanelProps> = ({
  kitchenState,
  culicoinsBalance,
  previewTryOnItem,
  previewStyleId,
  onStartTryOnItem,
  onStopTryOn,
  onPurchaseItem,
  onToggleFavorite,
  onQuickPlaceOwned,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<KitchenItemCategory | 'todas'>(
    'todas'
  );
  const [priceFilter, setPriceFilter] = useState<PriceFilterId>('todos');
  const [rarityFilter, setRarityFilter] = useState<KitchenItemRarity | 'todas'>(
    'todas'
  );
  const [styleFilter, setStyleFilter] = useState<KitchenStyleId | 'todos'>('todos');
  const [showFilters, setShowFilters] = useState(true);
  const [busyPremiumId, setBusyPremiumId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return KITCHEN_CATALOG.filter((item) => {
      if (categoryFilter !== 'todas' && item.category !== categoryFilter) {
        return false;
      }
      if (rarityFilter !== 'todas' && item.rarity !== rarityFilter) {
        return false;
      }
      if (styleFilter !== 'todos' && !item.compatibleStyles.includes(styleFilter)) {
        return false;
      }

      if (priceFilter === 'logros_y_gratis') {
        if (
          item.unlockMethod === 'culicoins' ||
          item.unlockMethod === 'premium_payment'
        ) {
          return false;
        }
      } else if (priceFilter === 'hasta_100') {
        if (item.unlockMethod !== 'culicoins' || item.priceCulicoins > 100) {
          return false;
        }
      } else if (priceFilter === 'mas_100') {
        if (item.unlockMethod !== 'culicoins' || item.priceCulicoins <= 100) {
          return false;
        }
      } else if (priceFilter === 'premium') {
        if (item.unlockMethod !== 'premium_payment') {
          return false;
        }
      }

      if (q) {
        const hay =
          `${item.name} ${item.description} ${item.unlockRequirementLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, categoryFilter, rarityFilter, styleFilter, priceFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'todas' ||
    priceFilter !== 'todos' ||
    rarityFilter !== 'todas' ||
    styleFilter !== 'todos';

  const handleResetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('todas');
    setPriceFilter('todos');
    setRarityFilter('todas');
    setStyleFilter('todos');
  };

  const handlePremiumAction = async (item: KitchenCatalogItem) => {
    setBusyPremiumId(item.id);
    try {
      if (CULINA_KITCHEN_PAYMENT_ADAPTER.initiatePremiumCheckout) {
        const res = await CULINA_KITCHEN_PAYMENT_ADAPTER.initiatePremiumCheckout(item);
        onNotify({ ok: res.started, text: res.message });
      } else {
        onNotify({
          ok: false,
          text: `Artículo "${item.name}" reservado para pasarela real de pagos.`,
        });
      }
    } finally {
      setBusyPremiumId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Purely Aesthetic Guarantee + Search */}
      <div className="rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-3 text-[11px] leading-relaxed text-[var(--culina-text-secondary)]">
        <span className="font-bold text-[var(--culina-accent-gold-text)]">Tienda de Aspectos 3D:</span>{' '}
        todos los estilos y artículos son puramente estéticos (cero ventajas académicas o competitivas) y podés{' '}
        <strong>probarlos en tu cocina 3D</strong> antes de adquirirlos.
      </div>

      {/* Search & Filter Toggle */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--culina-text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar mueble, estilo, trofeo..."
            aria-label="Buscar en tienda de aspectos 3D"
            className="h-9 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] pl-8 pr-3 text-xs text-[var(--culina-text-primary)] placeholder:text-[var(--culina-text-muted)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((s) => !s)}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
            showFilters || hasActiveFilters
              ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
              : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)]'
          }`}
        >
          <Filter className="h-3.5 w-3.5" />
          <span>Filtros</span>
        </button>
      </div>

      {/* 4 Filter Dimensions: Category, Price, Rarity, Style */}
      {showFilters && (
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
              Categoría
            </label>
            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as KitchenItemCategory | 'todas')
              }
              className="mt-1 h-8 w-full rounded-lg border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-2 text-[11px] font-semibold text-[var(--culina-text-primary)]"
            >
              <option value="todas">Todas</option>
              {(Object.keys(KITCHEN_CATEGORY_LABELS) as KitchenItemCategory[]).map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {KITCHEN_CATEGORY_LABELS[cat]}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
              Precio / Acceso
            </label>
            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as PriceFilterId)}
              className="mt-1 h-8 w-full rounded-lg border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-2 text-[11px] font-semibold text-[var(--culina-text-primary)]"
            >
              <option value="todos">Todos</option>
              <option value="logros_y_gratis">Logros / Incluidos</option>
              <option value="hasta_100">Hasta 100 Culicoins</option>
              <option value="mas_100">+100 Culicoins</option>
              <option value="premium">Edición Premium</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
              Rareza
            </label>
            <select
              value={rarityFilter}
              onChange={(e) =>
                setRarityFilter(e.target.value as KitchenItemRarity | 'todas')
              }
              className="mt-1 h-8 w-full rounded-lg border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-2 text-[11px] font-semibold text-[var(--culina-text-primary)]"
            >
              <option value="todas">Todas</option>
              {RARITY_OPTIONS.map((rar) => (
                <option key={rar} value={rar}>
                  {BADGE_RARITY_LABELS[rar]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
              Estilo compatible
            </label>
            <select
              value={styleFilter}
              onChange={(e) =>
                setStyleFilter(e.target.value as KitchenStyleId | 'todos')
              }
              className="mt-1 h-8 w-full rounded-lg border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-2 text-[11px] font-semibold text-[var(--culina-text-primary)]"
            >
              <option value="todos">Todos los estilos</option>
              {KITCHEN_STYLES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="col-span-2 mt-0.5 text-right text-[11px] font-semibold text-[var(--culina-accent-primary)] underline"
            >
              Limpiar filtros ({filteredItems.length} resultados)
            </button>
          )}
        </div>
      )}

      {/* Catalog Items List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5 text-center text-xs text-[var(--culina-text-muted)]">
          No encontramos objetos con esos filtros. Probá ampliar tu búsqueda.
        </div>
      ) : (
        <div data-guide-target="kitchen-shop-catalog" className="space-y-2.5">
          {filteredItems.map((item) => {
            const owned = isKitchenItemOwned(kitchenState, item.id);
            const placedCount = kitchenState.placedObjects.filter(
              (o) => o.itemId === item.id
            ).length;
            const isFavorite = kitchenState.favoriteItemIds.includes(item.id);
            const rarityStyle = BADGE_RARITY_STYLES[item.rarity];
            const isPreviewingThis =
              previewTryOnItem?.item.id === item.id ||
              (item.appliesStyleId && previewStyleId === item.appliesStyleId);

            const canAfford = culicoinsBalance >= item.priceCulicoins;
            const isPremium = item.unlockMethod === 'premium_payment';
            const isAchievement =
              item.unlockMethod === 'academic_achievement' ||
              item.unlockMethod === 'professor_reward' ||
              item.unlockMethod === 'game_challenge';

            const ownershipLabel = owned
              ? placedCount > 0
                ? `En propiedad · Colocado (${placedCount})`
                : item.category === 'ambientes' &&
                  kitchenState.activeStyleId === item.appliesStyleId
                ? 'En propiedad · Activo'
                : 'En tu inventario'
              : isPremium
              ? 'Edición Premium'
              : isAchievement
              ? 'Por mérito en Culina'
              : 'Disponible en tienda';

            const firstZoneName =
              getKitchenZoneById(item.allowedZones[0])?.label || 'Cocina';

            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-3.5 transition-colors ${
                  isPreviewingThis
                    ? 'border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)]'
                    : owned
                    ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                }`}
              >
                {/* Top Meta Row: Category + Rarity + Favorite */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                      {KITCHEN_CATEGORY_LABELS[item.category]}
                    </span>
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${rarityStyle.border} ${rarityStyle.bg} ${rarityStyle.text}`}
                    >
                      {BADGE_RARITY_LABELS[item.rarity]}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id)}
                    aria-label={
                      isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'
                    }
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      isFavorite
                        ? 'bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger)]'
                        : 'text-[var(--culina-text-muted)] hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-text-primary)]'
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`}
                    />
                  </button>
                </div>

                {/* Title, Swatches & Description */}
                <div className="mt-1.5 flex items-start gap-2.5">
                  <div className="mt-0.5 flex shrink-0 flex-col gap-1">
                    {item.variants.slice(0, 3).map((v) => (
                      <span
                        key={v.id}
                        title={v.label}
                        className="h-3.5 w-3.5 rounded-full border border-black/20 shadow-xs"
                        style={{
                          background: `linear-gradient(135deg, ${v.colorHex} 55%, ${v.accentHex} 55%)`,
                        }}
                      />
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-[var(--culina-text-primary)] sm:text-sm">
                      {item.name}
                    </h4>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--culina-text-secondary)]">
                      {item.description}
                    </p>
                  </div>
                </div>

                {/* Obtainment Method, Price & Ownership Status */}
                <div className="mt-2.5 space-y-1 rounded-xl bg-[var(--culina-bg-surface)] px-2.5 py-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--culina-text-muted)]">Obtención:</span>
                    <span className="text-right font-semibold text-[var(--culina-text-primary)]">
                      {KITCHEN_UNLOCK_METHOD_LABELS[item.unlockMethod]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--culina-text-muted)]">Requisito / Precio:</span>
                    <span className="text-right font-bold text-[var(--culina-accent-gold-text)] tabular-nums">
                      {item.unlockMethod === 'culicoins'
                        ? `${item.priceCulicoins} Culicoins`
                        : isPremium && item.premiumPriceUsd
                        ? `USD $${item.premiumPriceUsd.toFixed(2)}`
                        : item.unlockRequirementLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--culina-text-muted)]">Estado:</span>
                    <span
                      className={`font-bold ${
                        owned
                          ? 'text-[var(--culina-accent-primary)]'
                          : 'text-[var(--culina-text-muted)]'
                      }`}
                    >
                      {ownershipLabel}
                    </span>
                  </div>
                  <p className="text-[10px] text-[var(--culina-text-muted)]">
                    Ubicación sugerida: {firstZoneName} (Nivel {item.minLevelHint}+)
                  </p>
                </div>

                {/* Actions: Always allow Live 3D Try-On + Purchase / Place */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      isPreviewingThis ? onStopTryOn() : onStartTryOnItem(item)
                    }
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                      isPreviewingThis
                        ? 'border-[var(--culina-accent-gold-bg)] bg-[var(--culina-accent-gold-bg)] text-[var(--culina-accent-on-gold)]'
                        : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{isPreviewingThis ? 'Quitar prueba' : 'Probar en 3D'}</span>
                  </button>

                  {owned ? (
                    item.category !== 'ambientes' ? (
                      <button
                        type="button"
                        onClick={() => onQuickPlaceOwned(item)}
                        className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--culina-accent-primary)] px-3 py-1.5 text-[11px] font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Colocar en cocina</span>
                      </button>
                    ) : (
                      <span className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] px-3 py-1.5 text-[11px] font-bold text-[var(--culina-accent-primary)]">
                        <Check className="h-3.5 w-3.5" />
                        <span>Ambiente adquirido</span>
                      </span>
                    )
                  ) : item.unlockMethod === 'culicoins' ? (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        const res = onPurchaseItem(item.id);
                        onNotify({
                          ok: res.success,
                          text: res.success
                            ? `"${item.name}" adquirido. Ya podés colocarlo en tu cocina.`
                            : res.error || 'No se pudo completar la compra.',
                        });
                        if (res.success && isPreviewingThis) {
                          onStopTryOn();
                        }
                      }}
                      className={`inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                        canAfford
                          ? 'bg-[var(--culina-accent-gold-bg)] text-[var(--culina-accent-on-gold)] hover:opacity-95'
                          : 'cursor-not-allowed bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span>
                        {canAfford
                          ? `Comprar (${item.priceCulicoins})`
                          : `Faltan ${item.priceCulicoins - culicoinsBalance}`}
                      </span>
                    </button>
                  ) : isPremium ? (
                    <button
                      type="button"
                      disabled={busyPremiumId === item.id}
                      onClick={() => handlePremiumAction(item)}
                      className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-purple-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--culina-accent-purple-text)] hover:opacity-90"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>
                        {busyPremiumId === item.id
                          ? 'Verificando...'
                          : `Adquirir (USD $${item.premiumPriceUsd?.toFixed(2)})`}
                      </span>
                    </button>
                  ) : (
                    <span className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--culina-text-muted)]">
                      {item.unlockMethod === 'professor_reward' ? (
                        <Sparkles className="h-3.5 w-3.5 text-[var(--culina-accent-primary)]" />
                      ) : item.unlockMethod === 'academic_achievement' ? (
                        <Award className="h-3.5 w-3.5 text-[var(--culina-accent-gold-text)]" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                      <span className="truncate">{item.unlockRequirementLabel}</span>
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Footer note when browsing */}
      <div className="flex items-center justify-between rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3 py-2 text-[11px] text-[var(--culina-text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <ShoppingBag className="h-3.5 w-3.5 text-[var(--culina-accent-primary)]" />
          <span>{filteredItems.length} artículos mostrados</span>
        </span>
        <span className="font-semibold text-[var(--culina-accent-gold-text)] tabular-nums">
          Saldo: {culicoinsBalance} Culicoins
        </span>
      </div>
    </div>
  );
};
