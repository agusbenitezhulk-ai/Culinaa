import React from 'react';
import { BookOpen, Dumbbell, Gamepad2, Home, User, Users } from 'lucide-react';
import { TabId } from '../types/culina';
import { ProfessorAvatar } from './ProfessorAvatar';

interface NavigationProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  streakDays: number;
  xp: number;
  onQuickPractice: () => void;
  onOpenProfessor: () => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'libros', label: 'Libros', icon: BookOpen },
  { id: 'gimnasio', label: 'Gimnasio', icon: Dumbbell },
  { id: 'jugar', label: 'Jugar', icon: Gamepad2 },
  { id: 'comunidad', label: 'Comunidad', icon: Users },
  { id: 'perfil', label: 'Perfil', icon: User },
];

export const TopNav: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  streakDays,
  xp,
  onQuickPractice,
  onOpenProfessor,
}) => {
  return (
    <>
      {/* Mobile compact sticky top bar (54px) */}
      <header className="culina-nav-bar sticky top-0 z-30 flex h-[54px] items-center justify-between border-b px-4 backdrop-blur-md md:hidden">
        <button
          type="button"
          onClick={() => onSelectTab('inicio')}
          className="font-display text-xl font-semibold tracking-tight text-[var(--culina-text-primary)] whitespace-nowrap shrink-0"
        >
          Culina
        </button>
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-[var(--culina-text-muted)] tabular-nums">
            {streakDays}d · {xp} XP
          </span>
          <button
            type="button"
            onClick={onOpenProfessor}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--culina-accent-primary-dark)]"
          >
            <ProfessorAvatar size="xs" className="!h-6 !w-6 !rounded-lg" />
            <span>Profesor</span>
          </button>
        </div>
      </header>

      {/* Desktop 3-Zone Top Bar Contract */}
      <header className="culina-nav-bar sticky top-0 z-30 hidden border-b backdrop-blur-md md:block">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-6 px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('inicio')}
            className="font-display text-2xl font-semibold tracking-tight text-[var(--culina-text-primary)] whitespace-nowrap shrink-0"
          >
            Culina
          </button>

          {/* Zone 2: Single-line text nav links */}
          <nav
            data-guide-target="nav-main"
            className="flex items-center gap-5 lg:gap-6"
            aria-label="Navegación principal"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-guide-target={`nav-${item.id}`}
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[var(--culina-accent-primary)] font-semibold'
                      : 'text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-[var(--culina-accent-gold)]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Professor + Primary action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenProfessor}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--culina-text-primary)] transition-colors hover:border-[var(--culina-accent-primary)] whitespace-nowrap"
            >
              <ProfessorAvatar size="xs" className="!h-6 !w-6 !rounded-lg" />
              <span>Profesor</span>
            </button>

            <button
              type="button"
              onClick={onQuickPractice}
              className="culina-btn-primary rounded-xl px-4 py-2 text-sm font-semibold active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              Continuar aprendiendo
            </button>
          </div>
        </div>
      </header>
    </>
  );
};

export const BottomNav: React.FC<{
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Navegación inferior"
      data-guide-target="nav-main"
      className="culina-nav-bar fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md pb-safe md:hidden"
    >
      <div className="grid h-[60px] grid-cols-6 items-center px-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-guide-target={`nav-${item.id}`}
              onClick={() => onSelectTab(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive
                  ? 'text-[var(--culina-accent-primary)]'
                  : 'text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]'
              }`}
            >
              <Icon className={`h-[19px] w-[19px] ${isActive ? 'stroke-[2.2]' : 'stroke-[1.7]'}`} />
              <span className={`text-[10px] leading-tight tracking-tight ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
