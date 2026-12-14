import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface GuideSpotlightOverlayProps {
  targetKey?: string;
  stepTitle?: string;
  arrowDirection?: 'up' | 'down' | 'left' | 'right';
  visible: boolean;
}

function findVisibleTargetElement(targetKey: string): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-guide-target="${targetKey}"]`)
  );
  for (const el of nodes) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return el;
    }
  }
  return null;
}

export const GuideSpotlightOverlay: React.FC<GuideSpotlightOverlayProps> = ({
  targetKey,
  stepTitle,
  arrowDirection = 'down',
  visible,
}) => {
  const [rect, setRect] = useState<TargetRect | null>(null);

  useEffect(() => {
    if (!visible || !targetKey) {
      setRect(null);
      return;
    }

    let rafId = 0;
    let scrolledOnce = false;

    const measure = () => {
      const el = findVisibleTargetElement(targetKey);
      if (!el) {
        setRect(null);
        return;
      }
      if (!scrolledOnce) {
        scrolledOnce = true;
        const r = el.getBoundingClientRect();
        const inView = r.top >= 64 && r.bottom <= window.innerHeight - 80;
        if (!inView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
      }
      const next = el.getBoundingClientRect();
      setRect({
        top: Math.max(4, next.top - 4),
        left: Math.max(4, next.left - 4),
        width: Math.min(window.innerWidth - 8, next.width + 8),
        height: next.height + 8,
      });
    };

    const scheduleMeasure = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };

    measure();
    const timer = window.setTimeout(measure, 320);

    window.addEventListener('scroll', scheduleMeasure, true);
    window.addEventListener('resize', scheduleMeasure);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
      window.removeEventListener('scroll', scheduleMeasure, true);
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [visible, targetKey]);

  if (!visible || !targetKey || !rect) return null;

  const badgeTop =
    rect.top > 56 ? rect.top - 36 : Math.min(window.innerHeight - 48, rect.top + rect.height + 8);
  const badgeLeft = Math.max(8, Math.min(rect.left, window.innerWidth - 220));

  const ArrowIcon =
    arrowDirection === 'up'
      ? ArrowUp
      : arrowDirection === 'left'
      ? ArrowLeft
      : arrowDirection === 'right'
      ? ArrowRight
      : ArrowDown;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[55] overflow-hidden"
    >
      {/* Crisp highlight ring directly around the real UI element */}
      <div
        className="absolute rounded-2xl border-2 border-[var(--culina-accent-gold)] bg-[var(--culina-bg-gold-soft)]/10 shadow-[0_0_0_4px_rgba(212,155,39,0.22)] transition-all duration-200"
        style={{
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        }}
      />

      {/* Directional arrow label */}
      <div
        className="absolute inline-flex max-w-[240px] items-center gap-1.5 rounded-xl border border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary-dark)] px-2.5 py-1 text-[11px] font-semibold text-[var(--culina-accent-on-primary)] shadow-md transition-all duration-200"
        style={{
          top: badgeTop,
          left: badgeLeft,
        }}
      >
        <ArrowIcon className="h-3.5 w-3.5 shrink-0 animate-bounce" />
        <span className="truncate">{stepTitle || 'Elemento señalado'}</span>
      </div>
    </div>
  );
};
