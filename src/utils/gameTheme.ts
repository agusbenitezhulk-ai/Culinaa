import { CategoryId } from '../types/culina';
import { GameId } from '../types/games';

export interface GameVisualTheme {
  accentHex: string;
  accentDarkHex: string;
  softBgClass: string;
  bandBgClass: string;
  borderTintClass: string;
  iconBgClass: string;
  iconTextClass: string;
  accentTextClass: string;
  buttonBgClass: string;
  buttonHoverClass: string;
  progressFillClass: string;
  kickerLabel: string;
}

export const GAME_VISUAL_THEMES: Record<GameId, GameVisualTheme> = {
  chef_challenge: {
    accentHex: 'var(--culina-accent-danger)',
    accentDarkHex: 'var(--culina-accent-danger-text)',
    softBgClass: 'bg-[var(--culina-bg-danger-soft)]',
    bandBgClass: 'bg-[var(--culina-bg-danger-soft)]',
    borderTintClass: 'border-[var(--culina-border-danger)]',
    iconBgClass: 'bg-[var(--culina-bg-surface)]',
    iconTextClass: 'text-[var(--culina-accent-danger-text)]',
    accentTextClass: 'text-[var(--culina-accent-danger-text)]',
    buttonBgClass: 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]',
    buttonHoverClass: 'hover:bg-[var(--culina-accent-primary-hover)]',
    progressFillClass: 'bg-[var(--culina-accent-danger)]',
    kickerLabel: 'Cocina y sartén',
  },
  rescue_dish: {
    accentHex: 'var(--culina-accent-gold)',
    accentDarkHex: 'var(--culina-accent-gold-bg)',
    softBgClass: 'bg-[var(--culina-bg-gold-soft)]',
    bandBgClass: 'bg-[var(--culina-bg-gold-soft)]',
    borderTintClass: 'border-[var(--culina-border-gold)]',
    iconBgClass: 'bg-[var(--culina-bg-surface)]',
    iconTextClass: 'text-[var(--culina-accent-gold-text)]',
    accentTextClass: 'text-[var(--culina-accent-gold-text)]',
    buttonBgClass: 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]',
    buttonHoverClass: 'hover:bg-[var(--culina-accent-primary-hover)]',
    progressFillClass: 'bg-[var(--culina-accent-gold)]',
    kickerLabel: 'Diagnóstico y rescate',
  },
  flavor_lab: {
    accentHex: 'var(--culina-accent-purple-text)',
    accentDarkHex: 'var(--culina-accent-purple-text)',
    softBgClass: 'bg-[var(--culina-bg-purple-soft)]',
    bandBgClass: 'bg-[var(--culina-bg-purple-soft)]',
    borderTintClass: 'border-[var(--culina-border-gold)]',
    iconBgClass: 'bg-[var(--culina-bg-surface)]',
    iconTextClass: 'text-[var(--culina-accent-purple-text)]',
    accentTextClass: 'text-[var(--culina-accent-purple-text)]',
    buttonBgClass: 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]',
    buttonHoverClass: 'hover:bg-[var(--culina-accent-primary-hover)]',
    progressFillClass: 'bg-[var(--culina-accent-gold)]',
    kickerLabel: 'Laboratorio de sabores',
  },
  technique_duel: {
    accentHex: 'var(--culina-accent-info-text)',
    accentDarkHex: 'var(--culina-accent-info-text)',
    softBgClass: 'bg-[var(--culina-bg-info-soft)]',
    bandBgClass: 'bg-[var(--culina-bg-info-soft)]',
    borderTintClass: 'border-[var(--culina-border-accent)]',
    iconBgClass: 'bg-[var(--culina-bg-surface)]',
    iconTextClass: 'text-[var(--culina-accent-info-text)]',
    accentTextClass: 'text-[var(--culina-accent-info-text)]',
    buttonBgClass: 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]',
    buttonHoverClass: 'hover:bg-[var(--culina-accent-primary-hover)]',
    progressFillClass: 'bg-[var(--culina-accent-primary)]',
    kickerLabel: 'Duelo de técnicas',
  },
  time_attack: {
    accentHex: 'var(--culina-accent-gold)',
    accentDarkHex: 'var(--culina-accent-gold-bg)',
    softBgClass: 'bg-[var(--culina-bg-gold-soft)]',
    bandBgClass: 'bg-[var(--culina-bg-gold-soft)]',
    borderTintClass: 'border-[var(--culina-border-gold)]',
    iconBgClass: 'bg-[var(--culina-bg-surface)]',
    iconTextClass: 'text-[var(--culina-accent-gold-text)]',
    accentTextClass: 'text-[var(--culina-accent-gold-text)]',
    buttonBgClass: 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]',
    buttonHoverClass: 'hover:bg-[var(--culina-accent-primary-hover)]',
    progressFillClass: 'bg-[var(--culina-accent-gold)]',
    kickerLabel: 'Brigada contrarreloj',
  },
  gastro_detective: {
    accentHex: 'var(--culina-accent-danger)',
    accentDarkHex: 'var(--culina-accent-danger-text)',
    softBgClass: 'bg-[var(--culina-bg-danger-soft)]',
    bandBgClass: 'bg-[var(--culina-bg-danger-soft)]',
    borderTintClass: 'border-[var(--culina-border-danger)]',
    iconBgClass: 'bg-[var(--culina-bg-surface)]',
    iconTextClass: 'text-[var(--culina-accent-danger-text)]',
    accentTextClass: 'text-[var(--culina-accent-danger-text)]',
    buttonBgClass: 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]',
    buttonHoverClass: 'hover:bg-[var(--culina-accent-primary-hover)]',
    progressFillClass: 'bg-[var(--culina-accent-danger)]',
    kickerLabel: 'Auditoría culinaria',
  },
};

export interface CategoryVisualTheme {
  surfaceBg: string;
  accentBar: string;
  accentText: string;
  borderTint: string;
}

export const CATEGORY_VISUAL_THEMES: Record<CategoryId, CategoryVisualTheme> = {
  argentina: {
    surfaceBg: 'bg-[var(--culina-bg-accent-soft)]',
    accentBar: 'bg-[var(--culina-accent-primary)]',
    accentText: 'text-[var(--culina-accent-primary)]',
    borderTint: 'border-[var(--culina-border-accent)]',
  },
  italiana: {
    surfaceBg: 'bg-[var(--culina-bg-danger-soft)]',
    accentBar: 'bg-[var(--culina-accent-danger)]',
    accentText: 'text-[var(--culina-accent-danger-text)]',
    borderTint: 'border-[var(--culina-border-danger)]',
  },
  mexicana: {
    surfaceBg: 'bg-[var(--culina-bg-gold-soft)]',
    accentBar: 'bg-[var(--culina-accent-gold)]',
    accentText: 'text-[var(--culina-accent-gold-text)]',
    borderTint: 'border-[var(--culina-border-gold)]',
  },
  reposteria: {
    surfaceBg: 'bg-[var(--culina-bg-purple-soft)]',
    accentBar: 'bg-[var(--culina-accent-danger)]',
    accentText: 'text-[var(--culina-accent-purple-text)]',
    borderTint: 'border-[var(--culina-border-danger)]',
  },
  panaderia: {
    surfaceBg: 'bg-[var(--culina-bg-gold-soft)]',
    accentBar: 'bg-[var(--culina-accent-gold)]',
    accentText: 'text-[var(--culina-accent-gold-text)]',
    borderTint: 'border-[var(--culina-border-gold)]',
  },
  saludable: {
    surfaceBg: 'bg-[var(--culina-bg-info-soft)]',
    accentBar: 'bg-[var(--culina-accent-primary)]',
    accentText: 'text-[var(--culina-accent-info-text)]',
    borderTint: 'border-[var(--culina-border-accent)]',
  },
};
