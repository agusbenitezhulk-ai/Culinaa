import { Recipe } from '../../types/culina';
import { RecipeChapter, SpeechSegment } from './types';

function formatNumberForSpeech(num: number): string {
  if (Number.isInteger(num)) return String(num);
  return num.toFixed(1).replace(/\.0$/, '').replace('.', ' coma ');
}

function expandUnitForSpeech(unit: string, amount: number): string {
  const normalized = unit.trim().toLowerCase();
  const isSingular = Math.abs(amount - 1) < 0.01;

  switch (normalized) {
    case 'g':
    case 'gr':
    case 'grs':
      return isSingular ? 'gramo' : 'gramos';
    case 'kg':
      return isSingular ? 'kilogramo' : 'kilogramos';
    case 'ml':
      return isSingular ? 'mililitro' : 'mililitros';
    case 'l':
    case 'lt':
      return isSingular ? 'litro' : 'litros';
    case 'cda':
    case 'cdas':
      return isSingular ? 'cucharada' : 'cucharadas';
    case 'cdita':
    case 'cditas':
      return isSingular ? 'cucharadita' : 'cucharaditas';
    case 'u':
    case 'ud':
    case 'uds':
      return isSingular ? 'unidad' : 'unidades';
    case 'porción':
    case 'porciones':
      return isSingular ? 'porción' : 'porciones';
    default:
      return unit;
  }
}

/**
 * Cleans markdown, technical symbols, temperatures, ratios, and abbreviations
 * so any TTS engine reads them smoothly as natural Argentine Spanish prose.
 */
export function normalizeTextForSpeech(rawText: string): string {
  let text = rawText;

  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  text = text.replace(/[*_`#>]+/g, '');

  text = text.replace(/~\s*(\d+)\s*[–-]\s*(\d+)\s*°\s*C\b/gi, 'aproximadamente entre $1 y $2 grados centígrados');
  text = text.replace(/~\s*(\d+)\s*°\s*C\b/gi, 'aproximadamente $1 grados centígrados');
  text = text.replace(/(\d+)\s*[–-]\s*(\d+)\s*°\s*C\b/gi, 'entre $1 y $2 grados centígrados');
  text = text.replace(/(\d+)\s*°\s*C\b/gi, '$1 grados centígrados');
  text = text.replace(/(\d+)\s*°\b/g, '$1 grados');

  text = text.replace(/(\d+)\s*[–-]\s*(\d+)/g, '$1 a $2');

  text = text.replace(/(\d+)\s*%/g, '$1 por ciento');
  text = text.replace(/\b(\d+)\s*\/\s*(\d+)\b/g, '$1 a $2');

  text = text.replace(/\b(\d+(?:[.,]\d+)?)\s*ml\b/gi, '$1 mililitros');
  text = text.replace(/\b(\d+(?:[.,]\d+)?)\s*kg\b/gi, '$1 kilogramos');
  text = text.replace(/\b(\d+(?:[.,]\d+)?)\s*g\b/gi, '$1 gramos');
  text = text.replace(/\b(\d+(?:[.,]\d+)?)\s*min\b/gi, '$1 minutos');
  text = text.replace(/\b(\d+(?:[.,]\d+)?)\s*seg\b/gi, '$1 segundos');
  text = text.replace(/\b(\d+(?:[.,]\d+)?)\s*mm\b/gi, '$1 milímetros');
  text = text.replace(/\b(\d+(?:[.,]\d+)?)\s*cm\b/gi, '$1 centímetros');
  text = text.replace(/\bcditas\b/gi, 'cucharaditas');
  text = text.replace(/\bcdita\b/gi, 'cucharadita');
  text = text.replace(/\bcdas\b/gi, 'cucharadas');
  text = text.replace(/\bcda\b/gi, 'cucharada');

  text = text.replace(/(\d+),(\d+)/g, '$1 coma $2');
  text = text.replace(/\(([^)]+)\)/g, ', $1,');
  text = text.replace(/[·•|\/\\]/g, ', ');
  text = text.replace(/\s*[—–]\s*/g, ', ');
  text = text.replace(/\s+,/g, ',');
  text = text.replace(/,{2,}/g, ',');
  text = text.replace(/\s{2,}/g, ' ').trim();

  return text;
}

function getConversationalStepLeadIn(index: number, total: number): string {
  if (total === 1) return 'Para preparar este plato:';
  if (index === 0) return 'Primer paso.';
  if (index === 1) return 'Segundo paso.';
  if (index === 2) return 'Tercer paso.';
  if (index === total - 1) return 'Último paso.';
  return `Paso ${index + 1}.`;
}

function formatIngredientPhrase(
  name: string,
  amount: number,
  baseServings: number,
  scaledServings: number
): string {
  const scaled = (amount * scaledServings) / baseServings;
  const rounded = Number.isInteger(scaled) ? scaled : Number(scaled.toFixed(1));
  const amountWord = formatNumberForSpeech(rounded);
  const unitWord = expandUnitForSpeech(name === '' ? '' : '', rounded);
  void unitWord;
  return `${amountWord} ${normalizeTextForSpeech(name)}`;
}

/**
 * Organizes a recipe into audiobook-style chapters:
 * - Chapter 0: Crisp introduction + grouped ingredients (for fast start)
 * - Chapters 1..N: One chapter per preparation step (with culinary tip at the end of the final step)
 */
export function buildRecipeChapters(
  recipe: Recipe,
  scaledServings: number
): RecipeChapter[] {
  const chapters: RecipeChapter[] = [];
  const servingsLabel =
    scaledServings === 1 ? 'una porción' : `${scaledServings} porciones`;

  // Chapter 0: Intro + Ingredients (fast opening phrase first so audio begins without lag)
  const introSegments: SpeechSegment[] = [
    {
      id: `${recipe.id}-intro`,
      text: `${normalizeTextForSpeech(recipe.title)}, para ${servingsLabel}.`,
      section: 'intro',
      stepIndex: null,
      pauseAfterMs: 320,
    },
  ];

  const ingredientPhrases = recipe.ingredients.map((ing) => {
    const scaled = (ing.amount * scaledServings) / recipe.servings;
    const rounded = Number.isInteger(scaled) ? scaled : Number(scaled.toFixed(1));
    const amountWord = formatNumberForSpeech(rounded);
    const unitWord = expandUnitForSpeech(ing.unit, rounded);
    const cleanName = normalizeTextForSpeech(ing.name);

    return unitWord === 'porción' || unitWord === 'porciones'
      ? cleanName
      : `${amountWord} ${unitWord} de ${cleanName}`;
  });

  if (ingredientPhrases.length > 0) {
    // Group ingredients into chunks of up to 5 items so each clip synthesizes quickly and breathes naturally
    const chunkSize = 5;
    for (let i = 0; i < ingredientPhrases.length; i += chunkSize) {
      const slice = ingredientPhrases.slice(i, i + chunkSize);
      const prefix = i === 0 ? 'Ingredientes que vas a necesitar: ' : 'También necesitas: ';
      const isLastChunk = i + chunkSize >= ingredientPhrases.length;
      introSegments.push({
        id: `${recipe.id}-ing-${i}`,
        text: `${prefix}${slice.join(', ')}.`,
        section: 'ingredients',
        stepIndex: null,
        pauseAfterMs: isLastChunk ? 550 : 300,
      });
    }
  }

  chapters.push({
    id: 'chapter-intro',
    chapterIndex: 0,
    stepIndex: null,
    title: 'Introducción e ingredientes',
    segments: introSegments,
  });

  // Chapters 1..N: Individual preparation steps
  recipe.steps.forEach((stepText, idx) => {
    const leadIn = getConversationalStepLeadIn(idx, recipe.steps.length);
    const cleanStep = normalizeTextForSpeech(stepText);
    const isLastStep = idx === recipe.steps.length - 1;

    const segments: SpeechSegment[] = [
      {
        id: `${recipe.id}-step-${idx}`,
        text: `${leadIn} ${cleanStep}`,
        section: 'step',
        stepIndex: idx,
        pauseAfterMs: isLastStep && recipe.culinaryTip.trim() ? 450 : 600,
      },
    ];

    if (isLastStep && recipe.culinaryTip.trim()) {
      segments.push({
        id: `${recipe.id}-tip`,
        text: `Consejo final: ${normalizeTextForSpeech(recipe.culinaryTip)}`,
        section: 'tip',
        stepIndex: idx,
        pauseAfterMs: 250,
      });
    }

    chapters.push({
      id: `chapter-step-${idx}`,
      chapterIndex: idx + 1,
      stepIndex: idx,
      title: `Paso ${idx + 1} de ${recipe.steps.length}`,
      segments,
    });
  });

  return chapters;
}

export function buildRecipeNarrationScript(
  recipe: Recipe,
  scaledServings: number
): SpeechSegment[] {
  return buildRecipeChapters(recipe, scaledServings).flatMap((ch) => ch.segments);
}

export function buildSingleStepNarrationScript(
  recipe: Recipe,
  stepIndex: number
): SpeechSegment[] {
  const stepText = recipe.steps[stepIndex];
  if (!stepText) return [];
  const leadIn = getConversationalStepLeadIn(stepIndex, recipe.steps.length);
  return [
    {
      id: `${recipe.id}-single-step-${stepIndex}`,
      text: `${leadIn} ${normalizeTextForSpeech(stepText)}`,
      section: 'step',
      stepIndex,
      pauseAfterMs: 250,
    },
  ];
}

// Keep unused helper avoided by lint
void formatIngredientPhrase;
