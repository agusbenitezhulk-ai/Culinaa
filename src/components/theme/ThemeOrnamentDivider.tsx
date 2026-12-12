import React from 'react';
import { getCulinaThemeById } from '../../data/themesData';
import { CulinaThemePreferences } from '../../types/theme';

interface ThemeOrnamentDividerProps {
  prefs: CulinaThemePreferences;
  label?: string;
  className?: string;
}

/**
 * Motivo visual discreto por temática:
 * - Cristo: filete editorial dorado y trazo olivo clásico.
 * - Cyberpunk: trazo holográfico cian/violeta con nodo geométrico.
 */
export const ThemeOrnamentDivider: React.FC<ThemeOrnamentDividerProps> = ({
  prefs,
  label,
  className = '',
}) => {
  const theme = getCulinaThemeById(prefs.activeThemeId);
  if (!prefs.ornamentsEnabled) {
    return null;
  }

  const isCyberpunk = theme.ornamentStyle === 'cyberpunk_holo_hud';

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-3 py-0.5 select-none ${className}`}
    >
      <span
        className="h-px flex-1"
        style={{
          background: isCyberpunk
            ? 'linear-gradient(90deg, transparent 0%, var(--culina-accent-primary) 75%, var(--culina-border-gold) 100%)'
            : 'linear-gradient(90deg, transparent 0%, var(--culina-accent-gold) 70%, var(--culina-border) 100%)',
          opacity: isCyberpunk ? 0.65 : 0.55,
        }}
      />
      <span
        className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em]"
        style={{
          color: isCyberpunk
            ? 'var(--culina-accent-primary)'
            : 'var(--culina-accent-gold-text)',
        }}
      >
        {isCyberpunk ? (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            className="h-3.5 w-3.5 shrink-0"
          >
            <polygon
              points="12,3 20,8 20,16 12,21 4,16 4,8"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <circle cx="12" cy="12" r="2.6" fill="var(--culina-accent-gold)" />
          </svg>
        ) : (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            className="h-3.5 w-3.5 shrink-0"
          >
            <path
              d="M12 3.5V20.5M6.5 9.5H17.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M8.5 16.5C9.4 14.5 10.6 13.5 12 13.5C13.4 13.5 14.6 14.5 15.5 16.5"
              stroke="var(--culina-accent-primary)"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
          </svg>
        )}
        {label && <span>{label}</span>}
      </span>
      <span
        className="h-px flex-1"
        style={{
          background: isCyberpunk
            ? 'linear-gradient(270deg, transparent 0%, var(--culina-accent-primary) 75%, var(--culina-border-gold) 100%)'
            : 'linear-gradient(270deg, transparent 0%, var(--culina-accent-gold) 70%, var(--culina-border) 100%)',
          opacity: isCyberpunk ? 0.65 : 0.55,
        }}
      />
    </div>
  );
};
