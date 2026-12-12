import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ListChecks,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { Recipe } from '../types/culina';
import { playGameCue } from '../utils/gameAudio';
import {
  extractStepTimers,
  formatTimerSeconds,
  ParsedStepTimer,
} from '../utils/kitchenTimers';
import { buildRecipeChapters } from '../utils/tts/culinaScriptFormatter';
import { getCulinaTtsProvider } from '../utils/tts/neuralTtsAdapter';
import { NarrationPreferences } from '../utils/tts/types';

interface ActiveTimer {
  uid: string;
  label: string;
  stepNumber: number;
  totalSec: number;
  remainingSec: number;
  running: boolean;
  finished: boolean;
}

interface GuidedKitchenModeModalProps {
  recipe: Recipe;
  servings: number;
  soundEnabled: boolean;
  narrationPrefs: NarrationPreferences;
  isCooked: boolean;
  onFinishCooking: (recipeId: string, openJournalAfter?: boolean) => void;
  onClose: () => void;
}

function formatScaledAmount(
  amount: number,
  baseServings: number,
  targetServings: number
): string {
  const scaled = (amount * targetServings) / baseServings;
  if (Number.isInteger(scaled)) return String(scaled);
  return scaled.toFixed(1).replace(/\.0$/, '').replace('.', ',');
}

export const GuidedKitchenModeModal: React.FC<GuidedKitchenModeModalProps> = ({
  recipe,
  servings,
  soundEnabled,
  narrationPrefs,
  isCooked,
  onFinishCooking,
  onClose,
}) => {
  const ttsProvider = useMemo(() => getCulinaTtsProvider(), []);
  const chapters = useMemo(
    () => buildRecipeChapters(recipe, servings),
    [recipe, servings]
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [showIngredientsDrawer, setShowIngredientsDrawer] = useState(false);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [isSpeakingStep, setIsSpeakingStep] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockUnsupported, setWakeLockUnsupported] = useState(false);

  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const totalSteps = recipe.steps.length;
  const currentStepText = recipe.steps[stepIdx] || '';
  const detectedTimers = useMemo(
    () => extractStepTimers(currentStepText, stepIdx),
    [currentStepText, stepIdx]
  );

  // Stop TTS on unmount
  useEffect(() => {
    return () => {
      ttsProvider.stop();
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [ttsProvider]);

  // Tick active timers every second
  useEffect(() => {
    const hasRunning = timers.some((t) => t.running && !t.finished);
    if (!hasRunning) return;

    const interval = window.setInterval(() => {
      let justFinishedAny = false;
      setTimers((prev) =>
        prev.map((timer) => {
          if (!timer.running || timer.finished) return timer;
          const nextRemaining = timer.remainingSec - 1;
          if (nextRemaining <= 0) {
            justFinishedAny = true;
            return {
              ...timer,
              remainingSec: 0,
              running: false,
              finished: true,
            };
          }
          return {
            ...timer,
            remainingSec: nextRemaining,
          };
        })
      );

      if (justFinishedAny) {
        playGameCue('reward', soundEnabled);
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [soundEnabled, timers]);

  const toggleWakeLock = async () => {
    if (wakeLockActive && wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {
        // ignore
      }
      wakeLockRef.current = null;
      setWakeLockActive(false);
      return;
    }

    const navWithWakeLock = navigator as Navigator & {
      wakeLock?: {
        request: (type: 'screen') => Promise<{ release: () => Promise<void> }>;
      };
    };

    if (!navWithWakeLock.wakeLock) {
      setWakeLockUnsupported(true);
      return;
    }

    try {
      const sentinel = await navWithWakeLock.wakeLock.request('screen');
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      setWakeLockUnsupported(false);
    } catch {
      setWakeLockUnsupported(true);
    }
  };

  const handleSpeakCurrentStep = () => {
    if (!ttsProvider.isSupported()) return;

    if (isSpeakingStep) {
      ttsProvider.stop();
      setIsSpeakingStep(false);
      return;
    }

    const chapterIdx = Math.min(chapters.length - 1, stepIdx + 1);
    ttsProvider.speakChapters(
      chapters,
      chapterIdx,
      {
        voiceId: narrationPrefs.voiceId,
        speedPreset: narrationPrefs.speedPreset,
        singleChapterOnly: true,
      },
      {
        onChapterChange: () => {},
        onStateChange: (state) => {
          setIsSpeakingStep(state === 'speaking' || state === 'preparing');
        },
        onComplete: () => {
          setIsSpeakingStep(false);
        },
        onError: () => {
          setIsSpeakingStep(false);
        },
      }
    );
  };

  const goToStep = (nextIdx: number) => {
    ttsProvider.stop();
    setIsSpeakingStep(false);
    setStepIdx(Math.max(0, Math.min(totalSteps - 1, nextIdx)));
  };

  const startTimer = (preset: ParsedStepTimer | { id: string; label: string; durationSec: number }) => {
    playGameCue('action', soundEnabled);
    const uid = `${preset.id}-${Date.now()}`;
    setTimers((prev) => [
      {
        uid,
        label: preset.label,
        stepNumber: stepIdx + 1,
        totalSec: preset.durationSec,
        remainingSec: preset.durationSec,
        running: true,
        finished: false,
      },
      ...prev,
    ]);
  };

  const toggleTimerRunning = (uid: string) => {
    setTimers((prev) =>
      prev.map((t) =>
        t.uid === uid && !t.finished ? { ...t, running: !t.running } : t
      )
    );
  };

  const addOneMinuteToTimer = (uid: string) => {
    setTimers((prev) =>
      prev.map((t) =>
        t.uid === uid
          ? {
              ...t,
              totalSec: t.totalSec + 60,
              remainingSec: t.remainingSec + 60,
              finished: false,
            }
          : t
      )
    );
  };

  const resetTimerItem = (uid: string) => {
    setTimers((prev) =>
      prev.map((t) =>
        t.uid === uid
          ? {
              ...t,
              remainingSec: t.totalSec,
              running: false,
              finished: false,
            }
          : t
      )
    );
  };

  const removeTimer = (uid: string) => {
    setTimers((prev) => prev.filter((t) => t.uid !== uid));
  };

  const finishedTimers = timers.filter((t) => t.finished);
  const progressPct = totalSteps > 0 ? Math.round(((stepIdx + 1) / totalSteps) * 100) : 100;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[var(--culina-bg-canvas)] text-[var(--culina-text-primary)]"
      role="dialog"
      aria-modal="true"
      aria-label={`Modo Cocina: ${recipe.title}`}
    >
      {/* Top Countertop Bar */}
      <header className="border-b border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-accent-primary)] tabular-nums">
              Modo Cocina · Paso {stepIdx + 1} de {totalSteps} · {servings}{' '}
              {servings === 1 ? 'porción' : 'porciones'}
            </p>
            <h1 className="truncate font-display text-lg font-semibold text-[var(--culina-text-primary)] sm:text-xl">
              {recipe.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleWakeLock}
              title={
                wakeLockUnsupported
                  ? 'Tu navegador no soporta bloqueo de reposo automático'
                  : 'Evitar que la pantalla se apague mientras cocinás'
              }
              className={`hidden min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors sm:inline-flex whitespace-nowrap ${
                wakeLockActive
                  ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>
                {wakeLockActive ? 'Pantalla activa' : 'Mantener encendida'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowIngredientsDrawer((v) => !v)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                showIngredientsDrawer
                  ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
              }`}
            >
              <ListChecks className="h-4 w-4" />
              <span>Ingredientes</span>
            </button>

            <button
              type="button"
              onClick={() => {
                ttsProvider.stop();
                onClose();
              }}
              aria-label="Salir del Modo Cocina"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--culina-text-secondary)] hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Step progress bar */}
        <div className="mx-auto mt-3 h-1.5 max-w-4xl overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
          <div
            className="h-full rounded-full bg-[var(--culina-accent-primary)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {wakeLockUnsupported && (
          <p className="mx-auto mt-2 max-w-4xl text-[11px] font-medium text-[var(--culina-accent-gold-text)]">
            Este navegador no permite mantener la pantalla encendida automáticamente; revisá el tiempo de reposo de tu dispositivo.
          </p>
        )}
      </header>

      {/* Finished Timer Alert Banner */}
      {finishedTimers.length > 0 && (
        <div className="border-b border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--culina-accent-gold-text)]">
              <Bell className="h-4 w-4 shrink-0" />
              <span>
                Tiempo cumplido ({finishedTimers[0].label} · Paso {finishedTimers[0].stepNumber})
              </span>
            </div>
            <button
              type="button"
              onClick={() => removeTimer(finishedTimers[0].uid)}
              className="rounded-lg border border-[var(--culina-border-gold)] bg-[var(--culina-bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--culina-accent-gold-text)]"
            >
              Silenciar
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Active Step Stage */}
          <div className="space-y-6 lg:col-span-8">
            <section className="culina-card-elevated rounded-3xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--culina-accent-primary)] text-sm font-bold text-[var(--culina-accent-on-primary)] tabular-nums">
                  {stepIdx + 1}
                </span>

                <button
                  type="button"
                  onClick={handleSpeakCurrentStep}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isSpeakingStep
                      ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                      : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                  }`}
                >
                  {isSpeakingStep ? (
                    <>
                      <Pause className="h-4 w-4" />
                      <span>Detener audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-4 w-4 text-[var(--culina-accent-primary)]" />
                      <span>Escuchar paso</span>
                    </>
                  )}
                </button>
              </div>

              <p className="mt-6 font-display text-2xl font-medium leading-snug text-[var(--culina-text-primary)] sm:text-[28px]">
                {currentStepText}
              </p>

              {/* Step Timers (Auto-detected + Quick Add) */}
              <div className="mt-7 border-t border-[var(--culina-border)] pt-5">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                  <Clock className="h-3.5 w-3.5 text-[var(--culina-accent-primary)]" />
                  <span>
                    {detectedTimers.length > 0
                      ? 'Temporizadores detectados en este paso'
                      : 'Temporizador rápido para este paso'}
                  </span>
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {detectedTimers.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => startTimer(preset)}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[var(--culina-accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)] tabular-nums"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Iniciar {preset.label}</span>
                    </button>
                  ))}

                  {[
                    { id: 'quick-3m', label: '3 min', durationSec: 180 },
                    { id: 'quick-5m', label: '5 min', durationSec: 300 },
                    { id: 'quick-10m', label: '10 min', durationSec: 600 },
                  ].map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => startTimer(q)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)] tabular-nums"
                    >
                      <Plus className="h-3.5 w-3.5 text-[var(--culina-accent-primary)]" />
                      <span>{q.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Step Jump Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {recipe.steps.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goToStep(i)}
                  className={`flex h-9 min-w-[36px] items-center justify-center rounded-xl px-2.5 text-xs font-bold tabular-nums transition-colors ${
                    i === stepIdx
                      ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                      : i < stepIdx
                      ? 'border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                      : 'border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Right Column: Active Timers & Collapsible Ingredients */}
          <div className="space-y-5 lg:col-span-4">
            {/* Active Timers List */}
            <section className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                  Cronómetros activos
                </h2>
                <span className="text-xs font-semibold text-[var(--culina-accent-primary)] tabular-nums">
                  {timers.length}
                </span>
              </div>

              {timers.length === 0 ? (
                <p className="mt-3 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                  Tocá cualquier tiempo detectado o agregá un temporizador rápido para controlar cocciones en paralelo.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {timers.map((timer) => (
                    <div
                      key={timer.uid}
                      className={`rounded-2xl border p-3.5 ${
                        timer.finished
                          ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]'
                          : timer.running
                          ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]'
                          : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-text-secondary)] tabular-nums">
                          Paso {timer.stepNumber} · {timer.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeTimer(timer.uid)}
                          aria-label="Eliminar cronómetro"
                          className="text-[var(--culina-text-muted)] hover:text-[var(--culina-accent-danger-text)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span
                          className={`font-display text-2xl font-semibold tabular-nums ${
                            timer.finished ? 'text-[var(--culina-accent-danger-text)]' : 'text-[var(--culina-text-primary)]'
                          }`}
                        >
                          {timer.finished ? '00:00' : formatTimerSeconds(timer.remainingSec)}
                        </span>

                        <div className="flex items-center gap-1">
                          {!timer.finished && (
                            <button
                              type="button"
                              onClick={() => toggleTimerRunning(timer.uid)}
                              aria-label={timer.running ? 'Pausar' : 'Reanudar'}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)]"
                            >
                              {timer.running ? (
                                <Pause className="h-3.5 w-3.5" />
                              ) : (
                                <Play className="h-3.5 w-3.5 fill-current" />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => addOneMinuteToTimer(timer.uid)}
                            title="Sumar 1 minuto"
                            className="h-8 rounded-lg border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-2 text-[11px] font-bold text-[var(--culina-text-primary)] tabular-nums"
                          >
                            +1m
                          </button>
                          <button
                            type="button"
                            onClick={() => resetTimerItem(timer.uid)}
                            aria-label="Reiniciar cronómetro"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Quick Ingredients Checklist (always visible on desktop or toggled on mobile) */}
            <section
              className={`rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5 ${
                showIngredientsDrawer ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                  Ingredientes ({servings} porc.)
                </h2>
              </div>

              <ul className="mt-3 divide-y divide-[var(--culina-border)]">
                {recipe.ingredients.map((ing, idx) => {
                  const checked = Boolean(checkedIngredients[idx]);
                  return (
                    <li key={ing.name}>
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedIngredients((prev) => ({
                            ...prev,
                            [idx]: !prev[idx],
                          }))
                        }
                        className="flex w-full items-center justify-between gap-2 py-2.5 text-left"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              checked
                                ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                                : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)]'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                          <span
                            className={`truncate text-xs ${
                              checked ? 'text-[var(--culina-text-muted)] line-through' : 'text-[var(--culina-text-primary)]'
                            }`}
                          >
                            {ing.name}
                          </span>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-[var(--culina-accent-primary)] tabular-nums">
                          {formatScaledAmount(ing.amount, recipe.servings, servings)} {ing.unit}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>
      </div>

      {/* Bottom Step Controls */}
      <footer className="border-t border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => goToStep(stepIdx - 1)}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)] disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Anterior</span>
          </button>

          {stepIdx < totalSteps - 1 ? (
            <button
              type="button"
              onClick={() => goToStep(stepIdx + 1)}
              className="inline-flex min-h-[48px] max-w-xs flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--culina-accent-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
            >
              <span>Siguiente paso</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  ttsProvider.stop();
                  onFinishCooking(recipe.id, true);
                }}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[var(--culina-accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isCooked ? 'Registrar en bitácora' : 'Finalizar y anotar en bitácora'}</span>
              </button>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
};
