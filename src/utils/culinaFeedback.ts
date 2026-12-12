// Culina's concise, encouraging editorial voice during interactive mini-games

export type FeedbackTone = 'positive' | 'coaching' | 'surprise';

export interface CulinaCoachMessage {
  text: string;
  tone: FeedbackTone;
}

const POSITIVE_LINES = [
  '¡Buena decisión, chef!',
  'El secreto está en la técnica.',
  '¡Perfecto! Dominaste el fuego.',
  'Criterio limpio en la mesada.',
  'Buen pulso gastronómico.',
  'Así se cuida textura y sabor.',
];

const COACHING_LINES = [
  'Ese plato todavía se puede salvar.',
  'Un buen chef también aprende de sus errores.',
  'Ajustemos un detalle y sale impecable.',
  'Observá cómo responde el ingrediente al calor.',
  'Cada corrección entrena tu ojo en la cocina.',
];

const SURPRISE_LINES = [
  'Imprevisto en servicio: decidí con calma.',
  'Cambio en la cocina: aplicá tu criterio real.',
  'Situación nueva en marcha: elegí la mejor salida.',
];

export function pickCulinaMessage(
  tone: FeedbackTone,
  seed = 0
): CulinaCoachMessage {
  const pool =
    tone === 'positive'
      ? POSITIVE_LINES
      : tone === 'surprise'
      ? SURPRISE_LINES
      : COACHING_LINES;
  const idx = Math.abs(seed) % pool.length;
  return {
    text: pool[idx],
    tone,
  };
}
