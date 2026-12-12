import React, { useState } from 'react';
import { ChefHat } from 'lucide-react';

export const PROFESSOR_PORTRAIT_URL =
  '/src/assets/images/professor_culina_portrait_1796766321471.jpg';

interface ProfessorAvatarProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ProfessorAvatarProps['size']>, string> = {
  xs: 'h-9 w-9 rounded-xl',
  sm: 'h-11 w-11 rounded-2xl',
  md: 'h-14 w-14 rounded-2xl',
  lg: 'h-20 w-20 rounded-3xl',
  xl: 'h-28 w-28 rounded-3xl',
};

export const ProfessorAvatar: React.FC<ProfessorAvatarProps> = ({
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] shadow-[0_2px_6px_rgba(31,29,26,0.06)] ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgError ? (
        <img
          src={PROFESSOR_PORTRAIT_URL}
          alt="El Profesor de Culina"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]">
          <ChefHat className="h-6 w-6" />
        </div>
      )}
    </div>
  );
};
