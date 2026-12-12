import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  ChefHat,
  Flame,
  FlaskConical,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  UtensilsCrossed,
  Wheat,
} from 'lucide-react';
import {
  BADGE_CATEGORY_LABELS,
  BADGE_RANK_LABELS,
  BADGE_RANK_SHORT,
  BADGE_RARITY_LABELS,
  BADGE_RARITY_STYLES,
  COLLECTIBLE_BADGES,
  EVOLUTIVE_BADGES,
} from '../data/badgesData';
import {
  AcademyState,
  BadgeCategory,
  BadgeRank,
  BadgeRarity,
} from '../types/academy';
import { UserProgress } from '../types/culina';
import { GymProgress } from '../types/gym';

interface BadgeCollectionPanelProps {
  academyState: AcademyState;
  userProgress: UserProgress;
  gymProgress: GymProgress;
}

const RANK_ORDER: BadgeRank[] = ['bronce', 'plata', 'oro', 'platino'];

const EVO_ICON = {
  knife: UtensilsCrossed,
  flame: Flame,
  flask: FlaskConical,
  wheat: Wheat,
  shield: ShieldCheck,
};

const COL_ICON = {
  award: Award,
  star: Star,
  sparkles: Sparkles,
  book: BookOpen,
  chef: ChefHat,
  lock: Lock,
};

export const BadgeCollectionPanel: React.FC<BadgeCollectionPanelProps> = ({
  academyState,
  userProgress,
  gymProgress,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<BadgeCategory | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<BadgeRarity | 'all'>('all');

  const totalPassedAcademic =
    userProgress.passedEvaluationRecipeIds.length +
    academyState.passedCertificationIds.length;

  const filteredEvolutive = useMemo(
    () =>
      EVOLUTIVE_BADGES.filter(
        (b) =>
          (categoryFilter === 'all' || b.category === categoryFilter) &&
          (rarityFilter === 'all' || b.rarity === rarityFilter)
      ),
    [categoryFilter, rarityFilter]
  );

  const filteredCollectibles = useMemo(
    () =>
      COLLECTIBLE_BADGES.filter(
        (b) =>
          (categoryFilter === 'all' || b.category === categoryFilter) &&
          (rarityFilter === 'all' || b.rarity === rarityFilter)
      ),
    [categoryFilter, rarityFilter]
  );

  const unlockedEvoCount = EVOLUTIVE_BADGES.filter(
    (b) => Boolean(academyState.evolutiveBadgeRanks[b.id])
  ).length;
  const unlockedColCount = academyState.unlockedCollectibleIds.length;

  return (
    <div className="space-y-8">
      {/* Header & Summary */}
      <section className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/80 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
              Vitrina de Reconocimientos
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
              Insignias Evolutivas y Coleccionables
            </h2>
            <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">
              El entrenamiento del Gimnasio prepara tus habilidades, pero las evoluciones de rango exigen aprobar exámenes y certificaciones reales.
            </p>
          </div>
          <div className="shrink-0 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-2.5 text-left sm:text-right">
            <p className="text-xs font-semibold text-[var(--culina-text-muted)]">Desbloqueadas</p>
            <p className="font-display text-xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
              {unlockedEvoCount + unlockedColCount} /{' '}
              {EVOLUTIVE_BADGES.length + COLLECTIBLE_BADGES.length}
            </p>
          </div>
        </div>

        {/* Category & Rarity Filters */}
        <div className="mt-5 space-y-2.5 border-t border-[var(--culina-border)] pt-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-semibold transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                  : 'bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
              }`}
            >
              Todas las categorías
            </button>
            {(Object.keys(BADGE_CATEGORY_LABELS) as BadgeCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-semibold transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                    : 'bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                }`}
              >
                {BADGE_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setRarityFilter('all')}
              className={`min-h-[32px] rounded-xl border px-3 py-1 text-xs font-semibold transition-colors ${
                rarityFilter === 'all'
                  ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-muted)]'
              }`}
            >
              Todas las rarezas
            </button>
            {(Object.keys(BADGE_RARITY_LABELS) as BadgeRarity[]).map((rar) => (
              <button
                key={rar}
                type="button"
                onClick={() => setRarityFilter(rar)}
                className={`min-h-[32px] rounded-xl border px-3 py-1 text-xs font-semibold transition-colors ${
                  rarityFilter === rar
                    ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-muted)]'
                }`}
              >
                {BADGE_RARITY_LABELS[rar]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Evolutive Badges */}
      <section className="space-y-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
            Insignias Evolutivas (Bronce → Platino)
          </h3>
          <p className="mt-0.5 text-xs text-[var(--culina-text-muted)]">
            Cada evolución combina práctica en el Gimnasio con evaluaciones aprobadas en la academia.
          </p>
        </div>

        {filteredEvolutive.length === 0 ? (
          <p className="culina-card-elevated rounded-2xl border p-6 text-sm text-[var(--culina-text-muted)]">
            No hay insignias evolutivas que coincidan con ese filtro.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredEvolutive.map((badge) => {
              const Icon = EVO_ICON[badge.iconKey];
              const currentRank = academyState.evolutiveBadgeRanks[badge.id] || null;
              const currentRankIdx = currentRank ? RANK_ORDER.indexOf(currentRank) : -1;
              const nextRank =
                currentRankIdx + 1 < RANK_ORDER.length
                  ? RANK_ORDER[currentRankIdx + 1]
                  : null;
              const nextReq = nextRank ? badge.rankRequirements[nextRank] : null;
              const skillMastery =
                gymProgress.skillStats[badge.skillId]?.masteryPct || 0;
              const rarityStyle = BADGE_RARITY_STYLES[badge.rarity];

              return (
                <article
                  key={badge.id}
                  className={`flex flex-col justify-between rounded-3xl border p-5 ${
                    currentRank
                      ? `culina-card-elevated ${rarityStyle.border}`
                      : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/65'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                            currentRank
                              ? `${rarityStyle.bg} ${rarityStyle.text}`
                              : 'bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                            {BADGE_CATEGORY_LABELS[badge.category]} · {BADGE_RARITY_LABELS[badge.rarity]}
                          </p>
                          <h4 className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                            {badge.name}
                          </h4>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 text-xs font-bold ${
                          currentRank ? rarityStyle.text : 'text-[var(--culina-text-muted)]'
                        }`}
                      >
                        {currentRank ? BADGE_RANK_SHORT[currentRank] : 'Bloqueada'}
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                      {badge.description}
                    </p>
                    <p className="mt-1.5 text-[11px] font-semibold text-[var(--culina-accent-primary)]">
                      {currentRank
                        ? `Rango actual: ${BADGE_RANK_LABELS[currentRank]}`
                        : 'Aún sin rango inicial'}
                    </p>
                  </div>

                  {nextReq ? (
                    <div className="mt-4 space-y-2 border-t border-[var(--culina-border)] pt-3 text-xs">
                      <p className="font-bold text-[var(--culina-text-primary)]">
                        Siguiente ascenso ({BADGE_RANK_SHORT[nextRank!]}):{' '}
                        <span className="font-normal text-[var(--culina-text-muted)]">{nextReq.label}</span>
                      </p>
                      <div className="grid grid-cols-2 gap-2 tabular-nums">
                        <div className="rounded-xl bg-[var(--culina-bg-surface)] px-3 py-1.5">
                          <span className="text-[11px] text-[var(--culina-text-muted)]">Gimnasio</span>
                          <p className="font-bold text-[var(--culina-text-primary)]">
                            {Math.min(skillMastery, nextReq.minGymMasteryPct)}% /{' '}
                            {nextReq.minGymMasteryPct}%
                          </p>
                        </div>
                        <div className="rounded-xl bg-[var(--culina-bg-accent-soft)] px-3 py-1.5">
                          <span className="text-[11px] text-[var(--culina-accent-primary)]">Exámenes/Certs</span>
                          <p className="font-bold text-[var(--culina-accent-primary)]">
                            {Math.min(totalPassedAcademic, nextReq.minPassedExamsOrCerts)} /{' '}
                            {nextReq.minPassedExamsOrCerts}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-4 border-t border-[var(--culina-border)] pt-3 text-xs font-bold text-[var(--culina-accent-gold-text)]">
                      Rango máximo Platino alcanzado
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Collectible & Secret Badges */}
      <section className="space-y-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
            Insignias Coleccionables y Secretas
          </h3>
          <p className="mt-0.5 text-xs text-[var(--culina-text-muted)]">
            Incluye insignias ocultas que solo revelan su identidad cuando las conquistas por mérito propio.
          </p>
        </div>

        {filteredCollectibles.length === 0 ? (
          <p className="culina-card-elevated rounded-2xl border p-6 text-sm text-[var(--culina-text-muted)]">
            No hay insignias coleccionables que coincidan con ese filtro.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCollectibles.map((badge) => {
              const isUnlocked = academyState.unlockedCollectibleIds.includes(badge.id);
              const isHiddenSecret = badge.isSecret && !isUnlocked;
              const Icon = isHiddenSecret ? Lock : COL_ICON[badge.iconKey];
              const rarityStyle = BADGE_RARITY_STYLES[badge.rarity];

              return (
                <article
                  key={badge.id}
                  className={`flex flex-col justify-between rounded-3xl border p-5 ${
                    isUnlocked
                      ? `culina-card-elevated ${rarityStyle.border}`
                      : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/65'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                          isUnlocked
                            ? `${rarityStyle.bg} ${rarityStyle.text}`
                            : 'bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wide ${
                          isUnlocked ? rarityStyle.text : 'text-[var(--culina-text-muted)]'
                        }`}
                      >
                        {BADGE_RARITY_LABELS[badge.rarity]}
                      </span>
                    </div>

                    <p className="mt-3 text-[11px] font-semibold text-[var(--culina-text-muted)]">
                      {BADGE_CATEGORY_LABELS[badge.category]}
                    </p>
                    <h4 className="mt-0.5 font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                      {isHiddenSecret ? 'Insignia secreta' : badge.name}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                      {isHiddenSecret
                        ? 'Permanece oculta hasta descubrirla mediante un logro extraordinario en la academia.'
                        : badge.description}
                    </p>
                  </div>

                  <p
                    className={`mt-4 border-t border-[var(--culina-border)] pt-3 text-xs font-semibold ${
                      isUnlocked ? 'text-[var(--culina-accent-primary)]' : 'text-[var(--culina-text-muted)]'
                    }`}
                  >
                    {isUnlocked
                      ? 'Desbloqueada'
                      : isHiddenSecret
                      ? 'Criterio confidencial'
                      : `Requisito: ${badge.requirementLabel}`}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Unlock History */}
      {academyState.badgeHistory.length > 0 && (
        <section className="culina-card-elevated space-y-3 rounded-3xl border p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
            Historial de Obtención
          </h3>
          <div className="divide-y divide-[var(--culina-border)]">
            {academyState.badgeHistory.slice(0, 10).map((entry, idx) => {
              const evo = EVOLUTIVE_BADGES.find((b) => b.id === entry.badgeId);
              const col = COLLECTIBLE_BADGES.find((b) => b.id === entry.badgeId);
              const title = evo
                ? `${evo.name} · ${entry.rank ? BADGE_RANK_SHORT[entry.rank] : ''}`
                : col?.name || entry.badgeId;

              return (
                <div
                  key={`${entry.badgeId}-${entry.unlockedAt}-${idx}`}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs first:pt-0 last:pb-0"
                >
                  <span className="font-semibold text-[var(--culina-text-primary)]">{title}</span>
                  <span className="text-[var(--culina-text-muted)] tabular-nums">
                    {new Date(entry.unlockedAt).toLocaleDateString()}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
