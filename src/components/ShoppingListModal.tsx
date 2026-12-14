import { personalStorage } from '../lib/sync/personalStorage';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, RECIPES } from '../data/culinaData';
import { Recipe } from '../types/culina';

const SHOPPING_STORAGE_KEY = 'culina_shopping_list_v1';

interface PersistedShoppingState {
  selectedServingsByRecipe: Record<string, number>;
  checkedItemKeys: string[];
}

interface ShoppingListModalProps {
  passedRecipeIds: string[];
  onClose: () => void;
}

interface ConsolidatedIngredient {
  key: string;
  name: string;
  parts: { amount: number; unit: string }[];
  recipes: string[];
}

function formatQty(val: number): string {
  if (Number.isInteger(val)) return String(val);
  return val.toFixed(1).replace(/\.0$/, '').replace('.', ',');
}

function normalizeIngredientKey(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function loadShoppingState(approvedRecipes: Recipe[]): PersistedShoppingState {
  try {
    const raw = personalStorage.getItem(SHOPPING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedShoppingState>;
      const validIds = new Set(approvedRecipes.map((r) => r.id));
      const cleanSelected: Record<string, number> = {};
      if (parsed.selectedServingsByRecipe) {
        Object.entries(parsed.selectedServingsByRecipe).forEach(([id, srv]) => {
          if (validIds.has(id) && typeof srv === 'number' && srv > 0) {
            cleanSelected[id] = srv;
          }
        });
      }
      return {
        selectedServingsByRecipe: cleanSelected,
        checkedItemKeys: Array.isArray(parsed.checkedItemKeys)
          ? parsed.checkedItemKeys
          : [],
      };
    }
  } catch {
    // ignore storage errors
  }

  // Default: pre-select first 2 approved recipes at default servings
  const initialSelected: Record<string, number> = {};
  approvedRecipes.slice(0, 2).forEach((r) => {
    initialSelected[r.id] = r.servings;
  });
  return {
    selectedServingsByRecipe: initialSelected,
    checkedItemKeys: [],
  };
}

export const ShoppingListModal: React.FC<ShoppingListModalProps> = ({
  passedRecipeIds,
  onClose,
}) => {
  const approvedRecipes = useMemo(() => {
    const passedSet = new Set(passedRecipeIds);
    return RECIPES.filter((r) => passedSet.has(r.id));
  }, [passedRecipeIds]);

  const [state, setState] = useState<PersistedShoppingState>(() =>
    loadShoppingState(approvedRecipes)
  );
  const [copiedNotice, setCopiedNotice] = useState(false);

  useEffect(() => {
    try {
      personalStorage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const consolidated = useMemo<ConsolidatedIngredient[]>(() => {
    const map = new Map<string, ConsolidatedIngredient>();

    approvedRecipes.forEach((recipe) => {
      const targetServings = state.selectedServingsByRecipe[recipe.id];
      if (!targetServings || targetServings <= 0) return;

      recipe.ingredients.forEach((ing) => {
        const normKey = normalizeIngredientKey(ing.name);
        const scaledAmt = (ing.amount * targetServings) / recipe.servings;
        const unitNorm = ing.unit.trim().toLowerCase();

        const existing = map.get(normKey);
        if (!existing) {
          map.set(normKey, {
            key: normKey,
            name: ing.name,
            parts: [{ amount: scaledAmt, unit: ing.unit }],
            recipes: [recipe.title],
          });
        } else {
          const sameUnitPart = existing.parts.find(
            (p) => p.unit.trim().toLowerCase() === unitNorm
          );
          if (sameUnitPart) {
            sameUnitPart.amount += scaledAmt;
          } else {
            existing.parts.push({ amount: scaledAmt, unit: ing.unit });
          }
          if (!existing.recipes.includes(recipe.title)) {
            existing.recipes.push(recipe.title);
          }
        }
      });
    });

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [approvedRecipes, state.selectedServingsByRecipe]);

  const checkedSet = useMemo(() => new Set(state.checkedItemKeys), [state.checkedItemKeys]);

  const toggleRecipeSelection = (recipe: Recipe) => {
    setState((prev) => {
      const nextMap = { ...prev.selectedServingsByRecipe };
      if (nextMap[recipe.id]) {
        delete nextMap[recipe.id];
      } else {
        nextMap[recipe.id] = recipe.servings;
      }
      return { ...prev, selectedServingsByRecipe: nextMap };
    });
  };

  const adjustRecipeServings = (recipeId: string, delta: number) => {
    setState((prev) => {
      const current = prev.selectedServingsByRecipe[recipeId] || 1;
      const next = Math.max(1, Math.min(24, current + delta));
      return {
        ...prev,
        selectedServingsByRecipe: {
          ...prev.selectedServingsByRecipe,
          [recipeId]: next,
        },
      };
    });
  };

  const toggleItemChecked = (key: string) => {
    setState((prev) => {
      const exists = prev.checkedItemKeys.includes(key);
      return {
        ...prev,
        checkedItemKeys: exists
          ? prev.checkedItemKeys.filter((k) => k !== key)
          : [...prev.checkedItemKeys, key],
      };
    });
  };

  const clearChecked = () => {
    setState((prev) => ({
      ...prev,
      checkedItemKeys: [],
    }));
  };

  const handleCopyList = async () => {
    if (consolidated.length === 0) return;
    const lines = consolidated.map((item) => {
      const qtyText = item.parts
        .map((p) => `${formatQty(p.amount)} ${p.unit}`)
        .join(' + ');
      const mark = checkedSet.has(item.key) ? '[x]' : '[ ]';
      return `${mark} ${item.name} — ${qtyText}`;
    });
    const text = `Lista de compras Culina\n\n${lines.join('\n')}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2600);
    } catch {
      // Fallback ignored gracefully
    }
  };

  const selectedCount = Object.keys(state.selectedServingsByRecipe).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Lista de compras consolidada"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-[var(--culina-bg-canvas)] shadow-2xl sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]">
              <ShoppingBasket className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                Lista de compras semanal
              </h1>
              <p className="text-xs text-[var(--culina-text-secondary)] tabular-nums">
                {selectedCount} {selectedCount === 1 ? 'receta seleccionada' : 'recetas seleccionadas'} ·{' '}
                {consolidated.length} ingredientes agrupados
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar lista de compras"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--culina-text-secondary)] hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {approvedRecipes.length === 0 ? (
            <div className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-8 text-center">
              <p className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                Aún no tenés recetas aprobadas
              </p>
              <p className="mt-2 text-sm text-[var(--culina-text-secondary)]">
                Aprobá el examen de al menos una receta en Libros para sumarla a tu planificación semanal y generar la lista de compras automática.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              {/* Left: Approved Recipes Picker */}
              <section className="space-y-3 md:col-span-5">
                <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-secondary)]">
                  Recetas aprobadas para planificar
                </h2>

                <div className="space-y-2.5">
                  {approvedRecipes.map((recipe) => {
                    const selectedServings = state.selectedServingsByRecipe[recipe.id];
                    const isSelected = Boolean(selectedServings);

                    return (
                      <div
                        key={recipe.id}
                        className={`rounded-2xl border p-3.5 transition-colors ${
                          isSelected
                            ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]/55'
                            : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleRecipeSelection(recipe)}
                          className="flex w-full items-start gap-2.5 text-left"
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              isSelected
                                ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                                : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                            }`}
                          >
                            {isSelected && <Check className="h-3.5 w-3.5" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                              {CATEGORY_LABELS[recipe.category]}
                            </p>
                            <p className="text-sm font-semibold leading-snug text-[var(--culina-text-primary)]">
                              {recipe.title}
                            </p>
                          </div>
                        </button>

                        {isSelected && (
                          <div className="mt-3 flex items-center justify-between border-t border-[var(--culina-border-accent)]/70 pt-2.5">
                            <span className="text-xs font-medium text-[var(--culina-text-secondary)]">
                              Porciones
                            </span>
                            <div className="flex items-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]">
                              <button
                                type="button"
                                onClick={() => adjustRecipeServings(recipe.id, -1)}
                                aria-label="Reducir porciones"
                                className="flex h-7 w-7 items-center justify-center text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-7 text-center text-xs font-bold text-[var(--culina-text-primary)] tabular-nums">
                                {selectedServings}
                              </span>
                              <button
                                type="button"
                                onClick={() => adjustRecipeServings(recipe.id, 1)}
                                aria-label="Aumentar porciones"
                                className="flex h-7 w-7 items-center justify-center text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Right: Consolidated Ingredients */}
              <section className="space-y-3 md:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-secondary)]">
                    Ingredientes consolidados
                  </h2>
                  {state.checkedItemKeys.length > 0 && (
                    <button
                      type="button"
                      onClick={clearChecked}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Destildar todo</span>
                    </button>
                  )}
                </div>

                {consolidated.length === 0 ? (
                  <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-6 text-center text-sm text-[var(--culina-text-secondary)]">
                    Marcá al menos una receta de la lista izquierda para agrupar sus ingredientes.
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--culina-border)] overflow-hidden rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]">
                    {consolidated.map((item) => {
                      const isChecked = checkedSet.has(item.key);
                      const qtyText = item.parts
                        .map((p) => `${formatQty(p.amount)} ${p.unit}`)
                        .join(' + ');

                      return (
                        <li key={item.key}>
                          <button
                            type="button"
                            onClick={() => toggleItemChecked(item.key)}
                            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--culina-bg-canvas)]/70"
                          >
                            <div className="flex min-w-0 items-start gap-3">
                              <span
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                  isChecked
                                    ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                                }`}
                              >
                                {isChecked && <Check className="h-3.5 w-3.5" />}
                              </span>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm font-medium ${
                                    isChecked
                                      ? 'text-[var(--culina-text-muted)] line-through'
                                      : 'text-[var(--culina-text-primary)]'
                                  }`}
                                >
                                  {item.name}
                                </p>
                                {item.recipes.length > 1 && (
                                  <p className="truncate text-[11px] text-[var(--culina-text-muted)]">
                                    En {item.recipes.length} recetas
                                  </p>
                                )}
                              </div>
                            </div>

                            <span className="shrink-0 text-sm font-semibold text-[var(--culina-accent-primary-dark)] tabular-nums whitespace-nowrap">
                              {qtyText}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-5 py-3.5 sm:px-6">
          <p className="text-xs text-[var(--culina-text-muted)]">
            {copiedNotice
              ? 'Lista copiada al portapapeles.'
              : 'Tu lista se guarda localmente mientras hacés las compras.'}
          </p>

          <div className="flex items-center gap-2">
            {consolidated.length > 0 && (
              <button
                type="button"
                onClick={handleCopyList}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--culina-accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedNotice ? 'Copiada' : 'Copiar lista'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]"
            >
              Cerrar
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
