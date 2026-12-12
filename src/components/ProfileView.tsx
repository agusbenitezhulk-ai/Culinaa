import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Box,
  Check,
  Coins,
  Download,
  Flag,
  Palette,
  Pencil,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  COLLECTIBLE_BADGES,
  COSMETIC_CATALOG,
  EVOLUTIVE_BADGES,
} from '../data/badgesData';
import { BOOKS } from '../data/culinaData';
import { AcademyState, CosmeticKind } from '../types/academy';
import { UserProgress } from '../types/culina';
import { GymProgress } from '../types/gym';
import { getAcademicRankInfo } from '../utils/academyStorage';
import { COOKING_TAG_META, CookingJournalEntry } from '../utils/journalStorage';
import { getBookMasteryStats, getGlobalMasteryStats } from '../utils/mastery';
import { getLevelInfo } from '../utils/storage';
import { NarrationPreferences } from '../utils/tts/types';
import { AccountCard } from './account/AccountCard';
import { BadgeCollectionPanel } from './BadgeCollectionPanel';
import { VoiceSelectorPanel } from './VoiceSelectorPanel';

import { getKitchenStyleById } from '../data/kitchenCatalogData';
import { KitchenState } from '../types/kitchen';
import { CulinaThemeId, CulinaThemePreferences } from '../types/theme';
import { ThemeOrnamentDivider } from './theme/ThemeOrnamentDivider';
import { ThemeSelectorPanel } from './theme/ThemeSelectorPanel';

interface ProfileViewProps {
  progress: UserProgress;
  gymProgress: GymProgress;
  academyState: AcademyState;
  kitchenState?: KitchenState;
  journalEntries?: CookingJournalEntry[];
  narrationPrefs: NarrationPreferences;
  onUpdateNarrationPrefs: (next: NarrationPreferences) => void;
  onUpdateName: (name: string) => void;
  onUpdateDailyGoal: (goalXp: number) => void;
  onPurchaseOrEquipCosmetic: (itemId: string) => { success: boolean; error?: string };
  onOpenKitchen3D?: () => void;
  requestedSection?: { section: ProfileSectionId; nonce: number } | null;
  themePrefs?: CulinaThemePreferences;
  onSelectTheme?: (themeId: CulinaThemeId) => void;
  onToggleThemeOrnaments?: () => void;
  onToggleThemeAnimations?: () => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => { success: boolean; message: string };
  onResetDemo: () => void;
}

type ProfileSectionId = 'stats' | 'hitos' | 'insignias' | 'cosmeticos' | 'ajustes';

const COSMETIC_KIND_LABELS: Record<CosmeticKind, string> = {
  avatar: 'Emblemas de avatar',
  frame: 'Marcos de perfil',
  banner: 'Fondos de cabecera',
  effect: 'Efectos visuales sutiles',
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  progress,
  gymProgress,
  academyState,
  kitchenState,
  journalEntries = [],
  narrationPrefs,
  onUpdateNarrationPrefs,
  onUpdateName,
  onUpdateDailyGoal,
  onPurchaseOrEquipCosmetic,
  onOpenKitchen3D,
  requestedSection,
  themePrefs,
  onSelectTheme,
  onToggleThemeOrnaments,
  onToggleThemeAnimations,
  onExportBackup,
  onImportBackup,
  onResetDemo,
}) => {
  const [activeSection, setActiveSection] = useState<ProfileSectionId>('stats');

  useEffect(() => {
    if (requestedSection?.section) {
      setActiveSection(requestedSection.section);
    }
  }, [requestedSection]);
  const [cosmeticFeedback, setCosmeticFeedback] = useState<string | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(progress.userName);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const levelInfo = getLevelInfo(progress.xp);
  const rankInfo = getAcademicRankInfo(academyState.academicPrestige);
  const globalStats = getGlobalMasteryStats(progress);
  const bookStatsList = BOOKS.map((book) => getBookMasteryStats(book, progress));

  const equippedAvatar =
    COSMETIC_CATALOG.find((c) => c.id === academyState.equippedCosmetics.avatarId) ||
    COSMETIC_CATALOG[0];
  const equippedFrame =
    COSMETIC_CATALOG.find((c) => c.id === academyState.equippedCosmetics.frameId) ||
    COSMETIC_CATALOG.find((c) => c.kind === 'frame')!;
  const equippedBanner =
    COSMETIC_CATALOG.find((c) => c.id === academyState.equippedCosmetics.bannerId) ||
    COSMETIC_CATALOG.find((c) => c.kind === 'banner')!;
  const equippedEffect =
    COSMETIC_CATALOG.find((c) => c.id === academyState.equippedCosmetics.effectId) ||
    COSMETIC_CATALOG.find((c) => c.kind === 'effect')!;

  const achievements = [
    {
      id: 'ach-first',
      title: 'Primeros pasos',
      desc: 'Completa tu primera lección culinaria',
      unlocked: progress.completedLessonIds.length >= 1,
    },
    {
      id: 'ach-streak3',
      title: 'Constancia',
      desc: 'Alcanza una racha de 3 días seguidos',
      unlocked: progress.bestStreakDays >= 3,
    },
    {
      id: 'ach-master2',
      title: 'Manos expertas',
      desc: 'Domina al menos 2 recetas con evaluación final',
      unlocked: globalStats.dominatedCount >= 2,
    },
    {
      id: 'ach-xp200',
      title: 'Paladar curioso',
      desc: 'Supera los 200 XP acumulados',
      unlocked: progress.xp >= 200,
    },
    {
      id: 'ach-book',
      title: 'Libro maestro',
      desc: 'Aprueba el examen final integrador de un libro completo',
      unlocked: academyState.passedBookExamIds.length >= 1,
    },
  ];

  const unlockedAchievementsCount = achievements.filter((a) => a.unlocked).length;
  const unlockedBadgesCount =
    EVOLUTIVE_BADGES.filter((b) => Boolean(academyState.evolutiveBadgeRanks[b.id])).length +
    academyState.unlockedCollectibleIds.length;
  const totalBadgesCount = EVOLUTIVE_BADGES.length + COLLECTIBLE_BADGES.length;

  const sectionTabs: {
    id: ProfileSectionId;
    label: string;
    meta?: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'stats',
      label: 'Stats generales',
      meta: `${globalStats.dominatedPct}%`,
      icon: BarChart3,
    },
    {
      id: 'hitos',
      label: 'Hitos y bitácora',
      meta: `${unlockedAchievementsCount}/${achievements.length}`,
      icon: Flag,
    },
    {
      id: 'insignias',
      label: 'Insignias',
      meta: `${unlockedBadgesCount}/${totalBadgesCount}`,
      icon: Award,
    },
    {
      id: 'cosmeticos',
      label: 'Personalización',
      meta: `${academyState.culicoins}`,
      icon: Palette,
    },
    {
      id: 'ajustes',
      label: 'Ajustes y temas',
      icon: SlidersHorizontal,
    },
  ];

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (trimmed) {
      onUpdateName(trimmed);
    }
    setEditingName(false);
  };

  return (
    <div className="space-y-6">
      <AccountCard />
      {/* Compact Editorial Profile Header */}
      <section
        data-guide-target="profile-header"
        className={`rounded-3xl border p-5 sm:p-6 ${equippedBanner.previewToken} ${equippedEffect.previewToken}`}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl font-display text-2xl font-semibold ${equippedAvatar.previewToken} ${equippedFrame.previewToken}`}
            >
              {progress.userName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              {editingName ? (
                <form onSubmit={handleSaveName} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    maxLength={28}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3 text-sm font-semibold text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="flex h-10 items-center gap-1 rounded-xl bg-[var(--culina-accent-primary)] px-3 text-xs font-semibold text-[var(--culina-accent-on-primary)]"
                  >
                    <Check className="h-4 w-4" />
                    Guardar
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl font-semibold text-[var(--culina-text-primary)] sm:text-3xl">
                    {progress.userName}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(progress.userName);
                      setEditingName(true);
                    }}
                    aria-label="Editar nombre"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--culina-text-muted)] hover:bg-[var(--culina-bg-elevated)] hover:text-[var(--culina-text-primary)]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
              )}
              <p className="mt-0.5 text-sm font-semibold text-[var(--culina-accent-primary)]">
                {rankInfo.current.title} · Nivel {levelInfo.level} ({levelInfo.title})
              </p>
              <p className="mt-0.5 text-xs font-medium text-[var(--culina-text-muted)] tabular-nums">
                {academyState.academicPrestige} Prestigio académico · {academyState.culicoins}{' '}
                Culicoins
              </p>
            </div>
          </div>

          <div className="w-full space-y-2.5 sm:w-64">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--culina-text-muted)] tabular-nums">
                <span>Nivel {levelInfo.level + 1}</span>
                <span className="font-bold text-[var(--culina-text-primary)]">
                  {progress.xp} / {levelInfo.nextLevelXp} XP
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
                <div
                  className="h-full rounded-full bg-[var(--culina-accent-primary)] transition-all"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>

            {onOpenKitchen3D && (
              <button
                type="button"
                onClick={onOpenKitchen3D}
                className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-hero-from)] px-3.5 py-2 text-xs font-semibold text-[var(--culina-hero-text)] transition-colors hover:opacity-95"
              >
                <Box className="h-3.5 w-3.5 text-[var(--culina-hero-highlight)]" />
                <span>
                  Mi Cocina 3D
                  {kitchenState ? ` · Nivel ${kitchenState.level}` : ''}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Section Separators (Zero-Scroll Tab Bar) */}
      <nav
        aria-label="Secciones del perfil"
        role="tablist"
        data-guide-target="profile-tabs"
        className="flex items-center gap-2 overflow-x-auto border-b border-[var(--culina-border)] pb-3"
      >
        {sectionTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          const targetMap: Record<ProfileSectionId, string> = {
            stats: 'profile-stats-tab',
            hitos: 'profile-hitos-tab',
            insignias: 'profile-badges-tab',
            cosmeticos: 'profile-cosmetics-tab',
            ajustes: 'profile-settings-tab',
          };

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              data-guide-target={targetMap[tab.id]}
              aria-selected={isActive}
              onClick={() => setActiveSection(tab.id)}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                isActive
                  ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] shadow-sm'
                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:border-[var(--culina-accent-primary)] hover:text-[var(--culina-text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.meta && (
                <span
                  className={`text-[11px] font-bold tabular-nums ${
                    isActive ? 'opacity-85' : 'text-[var(--culina-text-muted)]'
                  }`}
                >
                  {tab.meta}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: STATS GENERALES */}
      {activeSection === 'stats' && (
        <div role="tabpanel" aria-label="Stats generales" className="space-y-6">
          {/* Unified 4-KPI Strip */}
          <section
            data-guide-target="profile-stats-kpi"
            className="grid grid-cols-2 divide-y divide-[var(--culina-border)] overflow-hidden rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] shadow-xs sm:grid-cols-4 sm:divide-x sm:divide-y-0"
          >
            <div className="bg-[var(--culina-bg-accent-soft)] p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                Progreso global
              </p>
              <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
                {globalStats.dominatedPct}%
              </p>
            </div>

            <div className="p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                Certificaciones
              </p>
              <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
                {academyState.passedCertificationIds.length} aprobadas
              </p>
            </div>

            <div className="bg-[var(--culina-bg-gold-soft)] p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                Experiencia
              </p>
              <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--culina-accent-gold-text)] tabular-nums">
                {progress.xp} XP
              </p>
            </div>

            <div className="bg-[var(--culina-bg-danger-soft)] p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-danger-text)]">
                Racha actual
              </p>
              <p className="mt-1.5 font-display text-2xl font-semibold text-[var(--culina-accent-danger-text)] tabular-nums">
                {progress.streakDays} {progress.streakDays === 1 ? 'día' : 'días'}
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Academic Prestige Card */}
            <section
              data-guide-target="profile-prestige-card"
              className="flex flex-col justify-between rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] p-5 sm:p-6 lg:col-span-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Prestigio Académico
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
                      {rankInfo.current.title}
                    </h2>
                  </div>
                  <p className="shrink-0 font-display text-2xl font-semibold text-[var(--culina-accent-primary)] tabular-nums">
                    {academyState.academicPrestige} pts
                  </p>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                  {rankInfo.current.description}
                </p>

                <div className="mt-4 space-y-1.5">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--culina-bg-accent-soft)]">
                    <div
                      className="h-full rounded-full bg-[var(--culina-accent-primary)] transition-all"
                      style={{ width: `${rankInfo.progressPct}%` }}
                    />
                  </div>
                  <p className="text-xs font-medium text-[var(--culina-text-muted)] tabular-nums">
                    {rankInfo.next
                      ? `Próximo rango: ${rankInfo.next.title} (${rankInfo.next.minPrestige} pts)`
                      : 'Rango académico máximo'}
                  </p>
                </div>
              </div>

              {academyState.prestigeLedger.length > 0 && (
                <div className="mt-5 border-t border-[var(--culina-border)] pt-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                    Últimos reconocimientos
                  </p>
                  <div className="mt-2 divide-y divide-[var(--culina-border)]">
                    {academyState.prestigeLedger.slice(0, 4).map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 py-2 text-xs first:pt-0 last:pb-0"
                      >
                        <span className="truncate font-medium text-[var(--culina-text-primary)]">
                          {entry.title}
                        </span>
                        <span className="shrink-0 font-bold text-[var(--culina-accent-primary)] tabular-nums">
                          +{entry.points}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Books Mastery Compact Grid */}
            <section className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5 sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                  Progreso por libro
                </h2>
                <p className="text-xs font-medium text-[var(--culina-text-muted)] tabular-nums">
                  {globalStats.dominatedCount}/{globalStats.totalRecipes} dominadas ·{' '}
                  {globalStats.learningCount} en curso
                </p>
              </div>

              <div className="mt-4 divide-y divide-[var(--culina-border)]">
                {bookStatsList.map((stats) => {
                  const bookGraduated = academyState.passedBookExamIds.includes(stats.book.id);
                  return (
                    <div key={stats.book.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-sm font-semibold text-[var(--culina-text-primary)]">
                          {stats.book.title}
                        </span>
                        <span className="text-xs font-bold text-[var(--culina-accent-primary)] tabular-nums whitespace-nowrap">
                          {stats.dominatedPct}% ({stats.dominatedCount}/{stats.totalRecipes})
                          {bookGraduated ? ' · Final aprobado' : ''}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
                        <div
                          className="h-full rounded-full bg-[var(--culina-accent-primary)] transition-all"
                          style={{ width: `${stats.dominatedPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: HITOS Y BITÁCORA */}
      {activeSection === 'hitos' && (
        <div
          role="tabpanel"
          aria-label="Hitos y bitácora"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Hitos Culinarios */}
          <section className="space-y-3 lg:col-span-6">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
                Hitos culinarios
              </h2>
              <span className="text-xs font-bold text-[var(--culina-accent-primary)] tabular-nums">
                {unlockedAchievementsCount}/{achievements.length} logrados
              </span>
            </div>

            <div className="divide-y divide-[var(--culina-border)] overflow-hidden rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]">
              {achievements.map((ach) => (
                <div
                  key={ach.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <p
                      className={`text-[15px] font-semibold ${
                        ach.unlocked
                          ? 'text-[var(--culina-text-primary)]'
                          : 'text-[var(--culina-text-muted)]'
                      }`}
                    >
                      {ach.title}
                    </p>
                    <p className="text-xs text-[var(--culina-text-muted)]">{ach.desc}</p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold whitespace-nowrap ${
                      ach.unlocked
                        ? 'text-[var(--culina-accent-primary)]'
                        : 'text-[var(--culina-text-muted)]'
                    }`}
                  >
                    {ach.unlocked ? 'Logrado' : 'Pendiente'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Bitácora de Cocción Real */}
          <section className="space-y-3 lg:col-span-6">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
                Bitácora de cocción
              </h2>
              <span className="text-xs font-bold text-[var(--culina-accent-primary)] tabular-nums">
                {journalEntries.length}{' '}
                {journalEntries.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>

            {journalEntries.length === 0 ? (
              <div className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-6 text-sm leading-relaxed text-[var(--culina-text-muted)]">
                Todavía no anotaste resultados reales en tu bitácora. Cuando cocines una receta aprobada, abrí su ficha y guardá cómo te salió para seguir tu evolución acá.
              </div>
            ) : (
              <div className="divide-y divide-[var(--culina-border)] overflow-hidden rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]">
                {journalEntries.slice(0, 8).map((entry) => {
                  const meta = COOKING_TAG_META[entry.tag];
                  return (
                    <div key={entry.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[var(--culina-text-primary)]">
                          {entry.recipeTitle}
                        </p>
                        <span
                          className={`text-xs font-bold ${
                            meta.isIssue
                              ? 'text-[var(--culina-accent-danger-text)]'
                              : 'text-[var(--culina-accent-primary)]'
                          }`}
                        >
                          {meta.label} · {entry.servingsCooked} porc.
                        </span>
                      </div>
                      {entry.note && (
                        <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                          {entry.note}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-[var(--culina-text-muted)] tabular-nums">
                        {new Date(entry.createdAt).toLocaleDateString('es-AR')}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: INSIGNIAS */}
      {activeSection === 'insignias' && (
        <div role="tabpanel" aria-label="Insignias">
          <BadgeCollectionPanel
            academyState={academyState}
            userProgress={progress}
            gymProgress={gymProgress}
          />
        </div>
      )}

      {/* TAB 4: PERSONALIZACIÓN */}
      {activeSection === 'cosmeticos' && (
        <div role="tabpanel" aria-label="Personalización" className="space-y-6">
          {themePrefs && (
            <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-elevated)] p-5 sm:flex-row sm:items-center sm:p-6">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                  <Palette className="h-4 w-4" />
                  Tema visual activo: {themePrefs.activeThemeId === 'cyberpunk' ? 'Cyberpunk' : 'Cristo'}
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                  Apariencia y temas globales
                </h2>
                <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">
                  Elegí entre Cristo (marfil, olivo y oro) o Cyberpunk (oscuro futurista y neón) en la sección de Ajustes y temas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('ajustes')}
                className="culina-btn-primary inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold sm:text-sm"
              >
                <span>Ir a Apariencia y temas</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </section>
          )}

          {onOpenKitchen3D && kitchenState && (
            <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] p-5 sm:flex-row sm:items-center sm:p-6">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                  <Box className="h-4 w-4" />
                  Cocina Personalizable 3D · Nivel {kitchenState.level}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
                  {getKitchenStyleById(kitchenState.activeStyleId).name}
                </h2>
                <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">
                  Colocá muebles, electrodomésticos y trofeos en tu cocina 3D o cambiá de estilo visual cuando quieras.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenKitchen3D}
                className="culina-btn-primary inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold"
              >
                <span>Abrir Mi Cocina 3D</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </section>
          )}

          <section
            data-guide-target="profile-culicoins-card"
            className="rounded-3xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-5 sm:p-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                  <Coins className="h-4 w-4" />
                  Personalización visual con Culicoins
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
                  Taller Estético del Perfil
                </h2>
                <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">
                  Los Culicoins solo desbloquean emblemas, marcos, fondos y detalles visuales. Nunca compran XP, insignias académicas, certificaciones ni intentos de examen.
                </p>
              </div>
              <div className="shrink-0 rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-elevated)] px-4 py-2.5 text-left sm:text-right">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                  Saldo disponible
                </p>
                <p className="font-display text-2xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
                  {academyState.culicoins} Culicoins
                </p>
              </div>
            </div>

            {cosmeticFeedback && (
              <p className="mt-3 rounded-xl bg-[var(--culina-bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--culina-accent-primary)]">
                {cosmeticFeedback}
              </p>
            )}
          </section>

          {(['avatar', 'frame', 'banner', 'effect'] as CosmeticKind[]).map((kind) => {
            const items = COSMETIC_CATALOG.filter((c) => c.kind === kind);
            const equippedId =
              kind === 'avatar'
                ? academyState.equippedCosmetics.avatarId
                : kind === 'frame'
                ? academyState.equippedCosmetics.frameId
                : kind === 'banner'
                ? academyState.equippedCosmetics.bannerId
                : academyState.equippedCosmetics.effectId;

            return (
              <section key={kind} className="space-y-3">
                <h3 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                  {COSMETIC_KIND_LABELS[kind]}
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {items.map((item) => {
                    const isUnlocked = academyState.unlockedCosmeticIds.includes(item.id);
                    const isEquipped = equippedId === item.id;
                    const canAfford = academyState.culicoins >= item.priceCulicoins;

                    return (
                      <article
                        key={item.id}
                        className={`flex flex-col justify-between rounded-3xl border p-5 ${
                          isEquipped
                            ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                            : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                              {item.priceCulicoins === 0
                                ? 'Incluido'
                                : `${item.priceCulicoins} Culicoins`}
                            </span>
                            {isEquipped && (
                              <span className="text-xs font-bold text-[var(--culina-accent-primary)]">
                                Equipado
                              </span>
                            )}
                          </div>
                          <h4 className="mt-1.5 font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                            {item.name}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                            {item.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={isEquipped || (!isUnlocked && !canAfford)}
                          onClick={() => {
                            const res = onPurchaseOrEquipCosmetic(item.id);
                            setCosmeticFeedback(
                              res.success
                                ? `Diseño "${item.name}" aplicado a tu perfil.`
                                : res.error || 'No se pudo aplicar.'
                            );
                          }}
                          className={`mt-4 min-h-[40px] w-full rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                            isEquipped
                              ? 'cursor-default border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] text-[var(--culina-accent-primary)]'
                              : isUnlocked
                              ? 'border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                              : canAfford
                              ? 'bg-[var(--culina-accent-gold-bg)] text-[var(--culina-accent-on-gold)] hover:opacity-95'
                              : 'cursor-not-allowed bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                          }`}
                        >
                          {isEquipped
                            ? 'En uso'
                            : isUnlocked
                            ? 'Equipar estilo'
                            : canAfford
                            ? `Desbloquear (${item.priceCulicoins})`
                            : `Faltan ${item.priceCulicoins - academyState.culicoins} Culicoins`}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* TAB 5: AJUSTES, APARIENCIA Y TEMAS, VOZ Y RESPALDO */}
      {activeSection === 'ajustes' && (
        <div role="tabpanel" aria-label="Ajustes y temas" className="space-y-6">
          {/* Global Visual Themes ("Apariencia y temas") */}
          {themePrefs && onSelectTheme && onToggleThemeOrnaments && onToggleThemeAnimations && (
            <>
              <ThemeSelectorPanel
                prefs={themePrefs}
                onSelectTheme={onSelectTheme}
                onToggleOrnaments={onToggleThemeOrnaments}
                onToggleAnimations={onToggleThemeAnimations}
              />
              <ThemeOrnamentDivider prefs={themePrefs} />
            </>
          )}

          {/* Voice Preferences */}
          <section className="space-y-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                Configuración de voz
              </h2>
              <p className="mt-0.5 text-xs text-[var(--culina-text-muted)]">
                La voz y velocidad seleccionadas se aplican automáticamente a todas las recetas y al Profesor.
              </p>
            </div>

            <div className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5 sm:p-6">
              <VoiceSelectorPanel
                preferences={narrationPrefs}
                onUpdatePreferences={onUpdateNarrationPrefs}
              />
            </div>
          </section>

          {/* Portable JSON Backup */}
          <section
            data-guide-target="profile-backup-card"
            className="space-y-4 rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] p-5 sm:p-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                  Respaldo portátil de progreso (.json)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-muted)]">
                  Exportá tu avance académico, bitácora, insignias, temas visuales y memoria pedagógica en un archivo local para llevarlo a otro dispositivo sin necesidad de cuenta en la nube.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onExportBackup();
                    setBackupFeedback({
                      ok: true,
                      text: 'Archivo de respaldo descargado correctamente.',
                    });
                  }}
                  className="culina-btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Exportar progreso</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Importar respaldo</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const text = typeof reader.result === 'string' ? reader.result : '';
                      const res = onImportBackup(text);
                      setBackupFeedback({ ok: res.success, text: res.message });
                    };
                    reader.onerror = () => {
                      setBackupFeedback({
                        ok: false,
                        text: 'No se pudo leer el archivo seleccionado.',
                      });
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            {backupFeedback && (
              <p
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  backupFeedback.ok
                    ? 'bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                    : 'bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]'
                }`}
              >
                {backupFeedback.text}
              </p>
            )}
          </section>

          {/* Daily Goal & Reset Demo */}
          <section className="flex flex-col justify-between gap-6 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-[var(--culina-text-primary)]">Meta diaria</h3>
              <p className="mt-1 text-xs text-[var(--culina-text-muted)]">
                Experiencia objetivo por día en este dispositivo.
              </p>
              <div className="mt-3 flex items-center gap-2">
                {[30, 60, 100].map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => onUpdateDailyGoal(goal)}
                    className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                      progress.dailyGoalXp === goal
                        ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                        : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                    }`}
                  >
                    {goal} XP
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--culina-border)] pt-4 sm:border-t-0 sm:pt-0">
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      setConfirmReset(false);
                    }}
                    className="min-h-[40px] rounded-xl bg-[var(--culina-accent-danger)] px-4 py-2 text-xs font-semibold text-[var(--culina-accent-on-danger)] hover:opacity-90"
                  >
                    Confirmar reinicio
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[40px] rounded-xl px-3 py-2 text-xs font-medium text-[var(--culina-text-muted)]"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-4 py-2 text-xs font-medium text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restablecer datos de demo</span>
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
