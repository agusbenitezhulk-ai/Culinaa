import React from 'react';
import { Box, Check, Lock, Palette, Sparkles } from 'lucide-react';
import {
  CULINA_THEMES,
  FUTURE_THEME_SLOTS,
  getCulinaThemeById,
} from '../../data/themesData';
import {
  CulinaThemeDefinition,
  CulinaThemeId,
  CulinaThemePreferences,
} from '../../types/theme';

interface ThemeSelectorPanelProps {
  prefs: CulinaThemePreferences;
  onSelectTheme: (themeId: CulinaThemeId) => void;
  onToggleOrnaments: () => void;
  onToggleAnimations: () => void;
}

const ThemeLiveMiniPreview: React.FC<{ theme: CulinaThemeDefinition }> = ({ theme }) => {
  const t = theme.tokens;
  const k = theme.kitchen3d;
  const isCyber = theme.id === 'cyberpunk';

  return (
    <div
      className="relative overflow-hidden rounded-2xl border p-3 transition-transform duration-200"
      style={{
        backgroundColor: t.bgCanvas,
        borderColor: isCyber ? 'rgba(34, 211, 238, 0.35)' : t.border,
        boxShadow: isCyber
          ? 'inset 0 0 24px rgba(34, 211, 238, 0.08)'
          : 'inset 0 1px 0 rgba(255,255,255,0.6)',
      }}
      aria-hidden="true"
    >
      {isCyber && (
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(rgba(34,211,238,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.18) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />
      )}

      {/* Mini Navigation Strip */}
      <div
        className="relative flex items-center justify-between rounded-xl border px-2.5 py-1.5"
        style={{
          backgroundColor: t.bgElevated,
          borderColor: t.border,
        }}
      >
        <span
          className="text-xs font-bold tracking-tight"
          style={{ color: t.textPrimary, fontFamily: t.fontDisplay }}
        >
          Culina
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className="h-1.5 w-6 rounded-full"
            style={{ backgroundColor: t.accentPrimary }}
          />
          <span
            className="h-1.5 w-4 rounded-full"
            style={{ backgroundColor: t.accentGold }}
          />
        </div>
      </div>

      {/* Mini Hero + Cards + 3D Kitchen Strip */}
      <div className="relative mt-2 grid grid-cols-3 gap-2">
        <div
          className="col-span-2 rounded-xl p-2.5"
          style={{
            backgroundImage: `linear-gradient(135deg, ${t.heroBgFrom} 0%, ${t.heroBgVia} 55%, ${t.heroBgTo} 100%)`,
            color: t.heroText,
          }}
        >
          <p
            className="text-[9px] font-bold uppercase tracking-wider"
            style={{ color: t.heroHighlight }}
          >
            {isCyber ? 'Academia Neo-Tech' : 'Mesa y Oficio'}
          </p>
          <p
            className="mt-0.5 truncate text-xs font-semibold"
            style={{ fontFamily: t.fontDisplay }}
          >
            {isCyber ? 'Modo Futurista' : 'Luz y Sabiduría'}
          </p>
          <span
            className="mt-2 inline-block rounded-md px-2 py-0.5 text-[9px] font-bold"
            style={{
              backgroundColor: t.accentPrimary,
              color: t.accentOnPrimary,
            }}
          >
            Continuar
          </span>
        </div>

        {/* Mini 3D Kitchen Mood Card */}
        <div
          className="flex flex-col justify-between rounded-xl border p-2"
          style={{
            backgroundColor: k.sceneBgHex,
            borderColor: isCyber ? k.emissiveLedHex : t.border,
          }}
        >
          <div className="flex items-center justify-between">
            <Box
              className="h-3.5 w-3.5"
              style={{ color: isCyber ? k.emissiveLedHex : k.trimAccentHex }}
            />
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: isCyber ? k.holoHex : k.trimAccentHex,
                boxShadow: isCyber ? `0 0 8px ${k.holoHex}` : 'none',
              }}
            />
          </div>
          <div>
            <div
              className="h-1.5 w-full rounded-full"
              style={{ backgroundColor: k.cabinetColorHex }}
            />
            <div
              className="mt-1 h-1 w-3/4 rounded-full"
              style={{ backgroundColor: isCyber ? k.emissiveLedHex : k.counterColorHex }}
            />
          </div>
          <span
            className="text-[8px] font-bold uppercase tracking-wide"
            style={{ color: isCyber ? k.emissiveLedHex : t.textSecondary }}
          >
            3D
          </span>
        </div>
      </div>
    </div>
  );
};

export const ThemeSelectorPanel: React.FC<ThemeSelectorPanelProps> = ({
  prefs,
  onSelectTheme,
  onToggleOrnaments,
  onToggleAnimations,
}) => {
  const activeTheme = getCulinaThemeById(prefs.activeThemeId);

  return (
    <section
      data-guide-target="profile-themes-panel"
      className="space-y-5 rounded-3xl border p-5 sm:p-6 culina-card-elevated"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
            <Palette className="h-4 w-4" />
            Configuración de Apariencia
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
            Apariencia y temas
          </h2>
          <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">
            Cambiá la identidad visual completa de Culina y tu Cocina 3D al instante, conservando intactos tu progreso, libros, recetas, monedas e inventario.
          </p>
        </div>

        <div className="shrink-0 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-4 py-2.5 text-left sm:text-right">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
            Tema activo
          </p>
          <p className="font-display text-base font-semibold text-[var(--culina-text-primary)]">
            {activeTheme.shortName}
          </p>
        </div>
      </div>

      {/* Active & Available Themes with Real Live Mini Previews */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CULINA_THEMES.map((theme) => {
          const isSelected = prefs.activeThemeId === theme.id;
          return (
            <article
              key={theme.id}
              className={`flex flex-col justify-between rounded-3xl border p-4 sm:p-5 transition-all ${
                isSelected
                  ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {theme.previewSwatches.map((hex) => (
                      <span
                        key={hex}
                        aria-hidden="true"
                        className="h-4 w-4 rounded-full border border-black/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      isSelected
                        ? 'text-[var(--culina-accent-primary)]'
                        : 'text-[var(--culina-text-muted)]'
                    }`}
                  >
                    {isSelected ? 'Activo ahora' : 'Disponible'}
                  </span>
                </div>

                {/* Miniature Interactive UI Preview */}
                <ThemeLiveMiniPreview theme={theme} />

                <div>
                  <h3 className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                    {theme.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--culina-accent-gold-text)]">
                    {theme.tagline}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                    {theme.description}
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-[var(--culina-text-muted)]">
                    {theme.previewLabels.join(' · ')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isSelected}
                onClick={() => onSelectTheme(theme.id)}
                className={`mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'cursor-default bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] opacity-95'
                    : 'border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                }`}
              >
                {isSelected && <Check className="h-3.5 w-3.5" />}
                <span>{isSelected ? 'Tema aplicado en toda Culina' : `Aplicar tema ${theme.shortName}`}</span>
              </button>
            </article>
          );
        })}
      </div>

      {/* Theme Visual Toggles */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={onToggleOrnaments}
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3 text-left text-xs font-semibold text-[var(--culina-text-primary)] transition-colors hover:border-[var(--culina-accent-primary)]"
        >
          <span>
            <span className="block font-semibold">Detalles decorativos del tema</span>
            <span className="mt-0.5 block text-[11px] font-normal text-[var(--culina-text-muted)]">
              Filetes dorados en Cristo o separadores holográficos en Cyberpunk
            </span>
          </span>
          <span
            className={`shrink-0 font-bold ${
              prefs.ornamentsEnabled
                ? 'text-[var(--culina-accent-primary)]'
                : 'text-[var(--culina-text-muted)]'
            }`}
          >
            {prefs.ornamentsEnabled ? 'Activados' : 'Desactivados'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleAnimations}
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3 text-left text-xs font-semibold text-[var(--culina-text-primary)] transition-colors hover:border-[var(--culina-accent-primary)]"
        >
          <span>
            <span className="block font-semibold">Transiciones y fluidez visual</span>
            <span className="mt-0.5 block text-[11px] font-normal text-[var(--culina-text-muted)]">
              Podés reducir animaciones si preferís lectura estática
            </span>
          </span>
          <span
            className={`shrink-0 font-bold ${
              prefs.animationsEnabled
                ? 'text-[var(--culina-accent-primary)]'
                : 'text-[var(--culina-text-muted)]'
            }`}
          >
            {prefs.animationsEnabled ? 'Suaves' : 'Reducidas'}
          </span>
        </button>
      </div>

      {/* Scalable Registry for Future Themes */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="flex items-center gap-1.5 font-display text-lg font-semibold text-[var(--culina-text-primary)]">
            <Sparkles className="h-4 w-4 text-[var(--culina-accent-gold)]" />
            Espacio preparado para futuros temas
          </h3>
          <span className="text-xs font-medium text-[var(--culina-text-muted)]">
            Arquitectura de tokens lista para sumar nuevas estéticas
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FUTURE_THEME_SLOTS.map((slot) => (
            <article
              key={slot.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {slot.previewSwatches.map((hex) => (
                      <span
                        key={hex}
                        aria-hidden="true"
                        className="h-3.5 w-3.5 rounded-full border border-black/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--culina-text-muted)]">
                    <Lock className="h-3 w-3" />
                    Próximamente
                  </span>
                </div>
                <p className="mt-2.5 font-display text-base font-semibold text-[var(--culina-text-primary)]">
                  {slot.name}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--culina-text-secondary)]">
                  {slot.description}
                </p>
              </div>
              <p className="mt-3 border-t border-[var(--culina-border)] pt-2 text-[11px] font-semibold text-[var(--culina-accent-gold-text)]">
                {slot.plannedUnlockChannel === 'culicoins' && slot.plannedCulicoins
                  ? `Planificado: ${slot.plannedCulicoins} Culicoins`
                  : slot.plannedUnlockChannel === 'iap' && slot.plannedUsd
                  ? `Edición especial · USD $${slot.plannedUsd}`
                  : 'Rotación estacional gratuita'}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
