import React, { useState } from 'react';
import { CategoryId, DishIllustrationKey } from '../types/culina';
import { Utensils } from 'lucide-react';

interface DishMediaProps {
  image?: string;
  illustrationKey?: DishIllustrationKey;
  category: CategoryId;
  alt: string;
  className?: string;
}

const CATEGORY_TINTS: Record<CategoryId, { bg: string; stroke: string; accent: string }> = {
  argentina: { bg: '#F3EFE6', stroke: '#3F5234', accent: '#DCE3D3' },
  italiana: { bg: '#EEF1EA', stroke: '#3F5234', accent: '#D5DEC9' },
  mexicana: { bg: '#F7EFE2', stroke: '#8C5B23', accent: '#EDD8B4' },
  reposteria: { bg: '#F7ECEA', stroke: '#8E4A45', accent: '#EBD1CD' },
  panaderia: { bg: '#F6EFE1', stroke: '#7A5428', accent: '#E8D5B5' },
  saludable: { bg: '#EEF2EC', stroke: '#365540', accent: '#D3E0D4' },
};

function renderCulinarySvg(key: DishIllustrationKey | undefined, category: CategoryId) {
  const palette = CATEGORY_TINTS[category];
  switch (key) {
    case 'milanesa':
    case 'salmon':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-20" aria-hidden="true">
          <ellipse cx="60" cy="48" rx="44" ry="26" fill="#FAF7F1" stroke={palette.stroke} strokeWidth="1.8" />
          <path
            d="M32 48 C34 34, 64 28, 86 40 C94 45, 88 62, 62 62 C40 62, 30 56, 32 48 Z"
            fill={palette.accent}
            stroke={palette.stroke}
            strokeWidth="1.8"
          />
          <circle cx="78" cy="36" r="7" fill="#E8D5B5" stroke={palette.stroke} strokeWidth="1.4" />
          <path d="M44 45 L50 49 M58 43 L64 47 M70 48 L76 52" stroke={palette.stroke} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'locro':
    case 'crema':
    case 'risotto':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-20" aria-hidden="true">
          <path d="M24 44 H96 C94 68, 78 76, 60 76 C42 76, 26 68, 24 44 Z" fill="#FAF7F1" stroke={palette.stroke} strokeWidth="1.8" />
          <ellipse cx="60" cy="44" rx="36" ry="9" fill={palette.accent} stroke={palette.stroke} strokeWidth="1.8" />
          <path d="M46 28 C44 22, 48 18, 46 12 M60 26 C58 20, 62 16, 60 10 M74 28 C72 22, 76 18, 74 12" stroke={palette.stroke} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'focaccia':
    case 'baguette':
    case 'medialunas':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-20" aria-hidden="true">
          <rect x="24" y="30" width="72" height="34" rx="14" fill={palette.accent} stroke={palette.stroke} strokeWidth="1.8" />
          <path d="M38 42 L48 52 M56 40 L66 50 M74 42 L84 52" stroke={palette.stroke} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="44" cy="38" r="2" fill={palette.stroke} />
          <circle cx="62" cy="54" r="2" fill={palette.stroke} />
          <circle cx="80" cy="38" r="2" fill={palette.stroke} />
        </svg>
      );
    case 'volcan':
    case 'flan':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-20" aria-hidden="true">
          <ellipse cx="60" cy="68" rx="38" ry="8" fill="#FAF7F1" stroke={palette.stroke} strokeWidth="1.8" />
          <path d="M38 66 L44 34 C44 28, 76 28, 76 34 L82 66 Z" fill={palette.accent} stroke={palette.stroke} strokeWidth="1.8" />
          <path d="M44 36 C50 42, 70 42, 76 36" stroke={palette.stroke} strokeWidth="1.8" fill="none" />
        </svg>
      );
    case 'guacamole':
    case 'mole':
    default:
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-20" aria-hidden="true">
          <path d="M28 42 H92 C90 62, 76 72, 60 72 C44 72, 30 62, 28 42 Z" fill={palette.accent} stroke={palette.stroke} strokeWidth="1.8" />
          <path d="M46 72 L42 78 H78 L74 72" fill="#FAF7F1" stroke={palette.stroke} strokeWidth="1.8" />
          <circle cx="50" cy="39" r="5" fill="#FAF7F1" stroke={palette.stroke} strokeWidth="1.4" />
          <circle cx="65" cy="37" r="6" fill="#FAF7F1" stroke={palette.stroke} strokeWidth="1.4" />
          <path d="M75 30 L88 20" stroke={palette.stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

export const DishMedia: React.FC<DishMediaProps> = ({
  image,
  illustrationKey,
  category,
  alt,
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);
  const palette = CATEGORY_TINTS[category];

  if (image && !hasError) {
    return (
      <div className={`relative overflow-hidden bg-[var(--culina-bg-surface)] ${className}`}>
        <img
          src={image}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-[var(--culina-bg-surface)] ${className}`}
      aria-label={alt}
    >
      {illustrationKey ? (
        renderCulinarySvg(illustrationKey, category)
      ) : (
        <Utensils className="h-9 w-9" style={{ color: palette.stroke }} />
      )}
    </div>
  );
};

interface TechniqueDiagramProps {
  diagram: 'emulsion' | 'repulgue' | 'autolisis' | 'escalfado' | 'nixtamal' | 'merengue';
}

export const TechniqueDiagram: React.FC<TechniqueDiagramProps> = ({ diagram }) => {
  switch (diagram) {
    case 'repulgue':
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full max-w-[220px]" aria-hidden="true">
          <path d="M30 68 C45 26, 175 26, 190 68 Z" fill="#F3EFE6" stroke="#7A5428" strokeWidth="1.8" />
          <path
            d="M32 68 Q44 58 54 68 Q66 58 76 68 Q88 58 98 68 Q110 58 120 68 Q132 58 142 68 Q154 58 164 68 Q176 58 188 68"
            fill="none"
            stroke="#8C5B23"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'emulsion':
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full max-w-[220px]" aria-hidden="true">
          <circle cx="65" cy="48" r="18" fill="#E8D5B5" stroke="#7A5428" strokeWidth="1.8" />
          <path d="M92 48 H128" stroke="#3F5234" strokeWidth="2.2" strokeDasharray="4 4" />
          <circle cx="155" cy="48" r="22" fill="#DCE3D3" stroke="#3F5234" strokeWidth="1.8" />
          <circle cx="148" cy="42" r="4" fill="#9A6B25" />
          <circle cx="161" cy="52" r="5" fill="#9A6B25" />
          <circle cx="154" cy="36" r="3" fill="#9A6B25" />
        </svg>
      );
    case 'autolisis':
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full max-w-[220px]" aria-hidden="true">
          <path d="M40 34 H180 C176 70, 148 80, 110 80 C72 80, 44 70, 40 34 Z" fill="#FAF7F1" stroke="#7A5428" strokeWidth="1.8" />
          <path d="M56 54 Q110 46 164 54" stroke="#3F5234" strokeWidth="1.8" fill="none" />
          <ellipse cx="110" cy="60" rx="44" ry="12" fill="#E8D5B5" stroke="#7A5428" strokeWidth="1.5" />
        </svg>
      );
    case 'merengue':
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full max-w-[220px]" aria-hidden="true">
          <path d="M46 72 H174" stroke="#857E73" strokeWidth="1.8" />
          <path d="M62 66 C66 44, 154 44, 158 66 Z" fill="#FAF7F1" stroke="#8E4A45" strokeWidth="1.8" />
          <path d="M96 48 Q110 14 126 48" fill="#F7ECEA" stroke="#8E4A45" strokeWidth="1.8" />
          <path d="M84 82 Q92 75 100 82 Q110 75 120 82 Q130 75 138 82" stroke="#3F5234" strokeWidth="1.6" fill="none" />
        </svg>
      );
    case 'escalfado':
    default:
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full max-w-[220px]" aria-hidden="true">
          <rect x="44" y="28" width="132" height="50" rx="8" fill="#EEF1EA" stroke="#3F5234" strokeWidth="1.8" />
          <ellipse cx="110" cy="52" rx="22" ry="14" fill="#FAF7F1" stroke="#3F5234" strokeWidth="1.6" />
          <circle cx="110" cy="52" r="7" fill="#C98D3B" />
          <circle cx="72" cy="70" r="2.5" fill="#3F5234" />
          <circle cx="146" cy="68" r="2.5" fill="#3F5234" />
        </svg>
      );
  }
};
