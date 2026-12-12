import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  FlaskConical,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { CULINARY_SKILLS } from '../data/culinarySkillsData';
import {
  AnyGymDrill,
  GymAchievement,
  GymMechanic,
} from '../types/gym';
import { playGameCue } from '../utils/gameAudio';
import { GYM_DIFFICULTY_LABELS } from '../utils/gymStorage';
import { ProfessorAvatar } from './ProfessorAvatar';

const MECHANIC_LABELS: Record<GymMechanic, string> = {
  sequence: 'Secuencia técnica',
  association: 'Asociación científica',
  error_detection: 'Detección de errores',
  simulation: 'Simulación de variables',
  experimentation: 'Experimentación',
  technique_combo: 'Combinación de técnicas',
};

function shuffleDeterministic<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.every((v, idx) => v === items[idx])) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

interface GymDrillPlayerProps {
  drill: AnyGymDrill;
  soundEnabled: boolean;
  onComplete: (
    drill: AnyGymDrill,
    accuracyPct: number
  ) => { xpAwarded: number; newAchievements: GymAchievement[] };
  onAskProfessor: (topicPrompt: string) => void;
  onClose: () => void;
}

export const GymDrillPlayer: React.FC<GymDrillPlayerProps> = ({
  drill,
  soundEnabled,
  onComplete,
  onAskProfessor,
  onClose,
}) => {
  const skill = CULINARY_SKILLS.find((s) => s.id === drill.skillId)!;

  // Mechanic states
  const [orderedSteps, setOrderedSteps] = useState<string[]>(() =>
    drill.mechanic === 'sequence'
      ? shuffleDeterministic(drill.correctSteps, drill.id)
      : []
  );

  const rightOptions = useMemo(
    () =>
      drill.mechanic === 'association'
        ? shuffleDeterministic(
            drill.pairs.map((p) => p.rightLabel),
            `${drill.id}-assoc`
          )
        : [],
    [drill]
  );
  const [activeLeftId, setActiveLeftId] = useState<string | null>(null);
  const [pairMatches, setPairMatches] = useState<Record<string, string>>({});

  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [selectedFixId, setSelectedFixId] = useState<string | null>(null);

  const [simSelections, setSimSelections] = useState<Record<string, string>>({});
  const [selectedExpId, setSelectedExpId] = useState<string | null>(null);
  const [selectedTechIds, setSelectedTechIds] = useState<string[]>([]);

  const [checked, setChecked] = useState(false);
  const [accuracyPct, setAccuracyPct] = useState(0);
  const [outcomeMeta, setOutcomeMeta] = useState<{
    xpAwarded: number;
    newAchievements: GymAchievement[];
  } | null>(null);

  const canEvaluate = useMemo(() => {
    if (checked) return false;
    switch (drill.mechanic) {
      case 'sequence':
        return orderedSteps.length > 0;
      case 'association':
        return Object.keys(pairMatches).length === drill.pairs.length;
      case 'error_detection':
        return Boolean(selectedLineId && selectedFixId);
      case 'simulation':
        return drill.variables.every((v) => Boolean(simSelections[v.id]));
      case 'experimentation':
        return Boolean(selectedExpId);
      case 'technique_combo':
        return selectedTechIds.length === drill.requiredCount;
    }
  }, [
    checked,
    drill,
    orderedSteps.length,
    pairMatches,
    selectedLineId,
    selectedFixId,
    simSelections,
    selectedExpId,
    selectedTechIds.length,
  ]);

  const evaluateDrill = () => {
    let score = 0;

    if (drill.mechanic === 'sequence') {
      const exactMatches = drill.correctSteps.filter(
        (step, idx) => orderedSteps[idx] === step
      ).length;
      score = Math.round((exactMatches / drill.correctSteps.length) * 100);
    } else if (drill.mechanic === 'association') {
      const correctCount = drill.pairs.filter(
        (p) => pairMatches[p.id] === p.rightLabel
      ).length;
      score = Math.round((correctCount / drill.pairs.length) * 100);
    } else if (drill.mechanic === 'error_detection') {
      const chosenLine = drill.lines.find((l) => l.id === selectedLineId);
      const chosenFix = drill.fixOptions.find((f) => f.id === selectedFixId);
      const linePts = chosenLine?.isError ? 50 : 0;
      const fixPts = chosenFix?.isCorrect ? 50 : 0;
      score = linePts + fixPts;
    } else if (drill.mechanic === 'simulation') {
      const optimalCount = drill.variables.filter((v) => {
        const chosenOpt = v.options.find((o) => o.id === simSelections[v.id]);
        return Boolean(chosenOpt?.isOptimal);
      }).length;
      score = Math.round((optimalCount / drill.variables.length) * 100);
    } else if (drill.mechanic === 'experimentation') {
      const chosen = drill.options.find((o) => o.id === selectedExpId);
      score = chosen?.isCorrect ? 100 : 30;
    } else if (drill.mechanic === 'technique_combo') {
      const requiredIds = drill.techniques
        .filter((t) => t.isRequired)
        .map((t) => t.id);
      const hits = selectedTechIds.filter((id) => requiredIds.includes(id)).length;
      score = Math.round((hits / Math.max(1, requiredIds.length)) * 100);
    }

    setAccuracyPct(score);
    setChecked(true);

    if (score >= 75) {
      playGameCue('complete', soundEnabled);
    } else {
      playGameCue('warn', soundEnabled);
    }

    const res = onComplete(drill, score);
    setOutcomeMeta(res);
  };

  const resetDrill = () => {
    setChecked(false);
    setOutcomeMeta(null);
    setAccuracyPct(0);
    setActiveLeftId(null);
    setPairMatches({});
    setSelectedLineId(null);
    setSelectedFixId(null);
    setSimSelections({});
    setSelectedExpId(null);
    setSelectedTechIds([]);
    if (drill.mechanic === 'sequence') {
      setOrderedSteps(shuffleDeterministic(drill.correctSteps, `${drill.id}-retry`));
    }
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    if (checked) return;
    const target = index + delta;
    if (target < 0 || target >= orderedSteps.length) return;
    const next = [...orderedSteps];
    [next[index], next[target]] = [next[target], next[index]];
    setOrderedSteps(next);
    playGameCue('tap', soundEnabled);
  };

  const handleAssignMatch = (rightLabel: string) => {
    if (checked || !activeLeftId) return;
    playGameCue('select', soundEnabled);
    setPairMatches((prev) => ({
      ...prev,
      [activeLeftId]: rightLabel,
    }));
    setActiveLeftId(null);
  };

  const toggleTechnique = (techId: string, limit: number) => {
    if (checked) return;
    playGameCue('select', soundEnabled);
    setSelectedTechIds((prev) => {
      if (prev.includes(techId)) return prev.filter((id) => id !== techId);
      if (prev.length >= limit) return [...prev.slice(1), techId];
      return [...prev, techId];
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[var(--culina-bg-canvas)] sm:items-center sm:justify-center sm:bg-black/60 sm:p-4 sm:backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={drill.title}
    >
      <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--culina-bg-canvas)] sm:h-[90vh] sm:max-w-2xl sm:rounded-3xl sm:border sm:border-[var(--culina-border)] sm:shadow-2xl">
        {/* Top Stage Header */}
        <header className={`shrink-0 border-b border-[var(--culina-border)] ${skill.softBgClass} px-4 py-3.5 sm:px-6`}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${skill.accentTextClass}`}>
                  {skill.shortTitle} · {MECHANIC_LABELS[drill.mechanic]}
                </span>
                <span className="rounded-lg border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-2 py-0.5 text-[11px] font-bold text-[var(--culina-text-secondary)]">
                  {GYM_DIFFICULTY_LABELS[drill.difficulty]}
                </span>
                {drill.isAiGenerated && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--culina-bg-gold-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--culina-accent-gold-text)]">
                    <Sparkles className="h-3 w-3" />
                    <span>Variante IA</span>
                  </span>
                )}
              </div>
              <h2 className="mt-0.5 truncate font-display text-xl font-semibold text-[var(--culina-text-primary)] sm:text-2xl">
                {drill.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Salir del entrenamiento"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Interactive Stage Canvas */}
        <main className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
          {/* Separated Prompt Card */}
          <div className={`rounded-3xl border ${skill.borderTintClass} bg-[var(--culina-bg-elevated)] p-5 shadow-sm`}>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
              {drill.subtitle} · Priorizá la precisión técnica
            </p>
            <p className="mt-1.5 text-base font-semibold leading-relaxed text-[var(--culina-text-primary)] sm:text-lg">
              {drill.prompt}
            </p>
          </div>

          {/* 1. SEQUENCE */}
          {drill.mechanic === 'sequence' && (
            <div className="space-y-3">
              {orderedSteps.map((step, idx) => {
                const isOk = checked && drill.correctSteps[idx] === step;
                const isBad = checked && drill.correctSteps[idx] !== step;
                return (
                  <div
                    key={step}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 ${
                      isOk
                        ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                        : isBad
                        ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]'
                        : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--culina-bg-surface)] text-sm font-bold text-[var(--culina-accent-primary)] tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="text-sm font-semibold text-[var(--culina-text-primary)]">{step}</span>
                    </div>
                    {!checked && (
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveStep(idx, -1)}
                          aria-label="Subir"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] disabled:opacity-30"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderedSteps.length - 1}
                          onClick={() => moveStep(idx, 1)}
                          aria-label="Bajar"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] disabled:opacity-30"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              {checked && accuracyPct < 100 && (
                <div className="rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-4 text-sm text-[var(--culina-accent-gold-text)]">
                  <p className="font-bold">Secuencia correcta:</p>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-5">
                    {drill.correctSteps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {/* 2. ASSOCIATION */}
          {drill.mechanic === 'association' && (
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[var(--culina-text-secondary)]">
                1) Tocá un fenómeno a la izquierda · 2) Elegí su principio científico abajo.
              </p>
              <div className="space-y-2.5">
                {drill.pairs.map((pair) => {
                  const isActive = activeLeftId === pair.id;
                  const matchedRight = pairMatches[pair.id];
                  const isMatchCorrect = checked && matchedRight === pair.rightLabel;
                  const isMatchWrong = checked && matchedRight !== pair.rightLabel;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      disabled={checked}
                      onClick={() => {
                        playGameCue('tap', soundEnabled);
                        setActiveLeftId(pair.id);
                      }}
                      className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                        isMatchCorrect
                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                          : isMatchWrong
                          ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]'
                          : isActive
                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] ring-2 ring-[var(--culina-accent-primary)]/25'
                          : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                      }`}
                    >
                      <p className="text-sm font-bold text-[var(--culina-text-primary)]">{pair.leftLabel}</p>
                      <p className="mt-1.5 text-xs font-medium text-[var(--culina-text-secondary)]">
                        {matchedRight ? (
                          <span className="text-[var(--culina-accent-primary)]">→ {matchedRight}</span>
                        ) : (
                          'Tocá para asignar explicación...'
                        )}
                      </p>
                      {isMatchWrong && (
                        <p className="mt-1 text-xs font-semibold text-[var(--culina-accent-danger-text)]">
                          Correcto: {pair.rightLabel}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              {!checked && (
                <div className="space-y-2 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                    {activeLeftId ? 'Elegí el fundamento correspondiente' : 'Principios disponibles'}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {rightOptions.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={!activeLeftId}
                        onClick={() => handleAssignMatch(opt)}
                        className="rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--culina-text-primary)] transition-colors hover:border-[var(--culina-accent-primary)] disabled:opacity-50 sm:text-sm"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. ERROR DETECTION */}
          {drill.mechanic === 'error_detection' && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                  Paso 1 · Marcá la línea con el fallo técnico ({drill.scenarioContext})
                </p>
                {drill.lines.map((line) => {
                  const isSel = selectedLineId === line.id;
                  const showOk = checked && line.isError;
                  const showBad = checked && isSel && !line.isError;
                  return (
                    <button
                      key={line.id}
                      type="button"
                      disabled={checked}
                      onClick={() => {
                        playGameCue('select', soundEnabled);
                        setSelectedLineId(line.id);
                      }}
                      className={`w-full rounded-2xl border p-4 text-left text-sm transition-colors ${
                        showOk
                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                          : showBad
                          ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]'
                          : isSel
                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                          : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                      }`}
                    >
                      <p className="font-semibold text-[var(--culina-text-primary)]">{line.text}</p>
                      {checked && (
                        <p className="mt-1.5 text-xs text-[var(--culina-text-secondary)]">{line.reason}</p>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                  Paso 2 · Elegí la corrección adecuada en cocina
                </p>
                {drill.fixOptions.map((fix) => {
                  const isSel = selectedFixId === fix.id;
                  const showOk = checked && fix.isCorrect;
                  const showBad = checked && isSel && !fix.isCorrect;
                  return (
                    <button
                      key={fix.id}
                      type="button"
                      disabled={checked}
                      onClick={() => {
                        playGameCue('select', soundEnabled);
                        setSelectedFixId(fix.id);
                      }}
                      className={`w-full rounded-2xl border p-4 text-left text-sm transition-colors ${
                        showOk
                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                          : showBad
                          ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]'
                          : isSel
                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                          : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                      }`}
                    >
                      <p className="font-semibold text-[var(--culina-text-primary)]">{fix.label}</p>
                      {checked && (
                        <p className="mt-1.5 text-xs text-[var(--culina-text-secondary)]">{fix.feedback}</p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. SIMULATION */}
          {drill.mechanic === 'simulation' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-4 text-sm text-[var(--culina-text-secondary)]">
                <p>
                  <strong className="text-[var(--culina-text-primary)]">Escenario: </strong>
                  {drill.situation}
                </p>
                <p className="mt-1">
                  <strong className="text-[var(--culina-accent-primary)]">Objetivo: </strong>
                  {drill.targetOutcome}
                </p>
              </div>

              {drill.variables.map((variable) => (
                <div
                  key={variable.id}
                  className="space-y-2.5 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4"
                >
                  <p className="text-sm font-bold text-[var(--culina-text-primary)]">{variable.label}</p>
                  <div className="space-y-2">
                    {variable.options.map((opt) => {
                      const isSel = simSelections[variable.id] === opt.id;
                      const showOk = checked && opt.isOptimal;
                      const showBad = checked && isSel && !opt.isOptimal;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={checked}
                          onClick={() => {
                            playGameCue('select', soundEnabled);
                            setSimSelections((prev) => ({
                              ...prev,
                              [variable.id]: opt.id,
                            }));
                          }}
                          className={`w-full rounded-2xl border px-4 py-3 text-left text-sm transition-colors ${
                            showOk
                              ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                              : showBad
                              ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]'
                              : isSel
                              ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                              : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)]'
                          }`}
                        >
                          <p className="font-semibold text-[var(--culina-text-primary)]">{opt.label}</p>
                          {checked && (
                            <p className="mt-1 text-xs text-[var(--culina-text-secondary)]">{opt.effectNote}</p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 5. EXPERIMENTATION */}
          {drill.mechanic === 'experimentation' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--culina-accent-purple-text)]/35 bg-[var(--culina-bg-purple-soft)] p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-purple-text)]">
                  <FlaskConical className="h-4 w-4" />
                  <span>Variable probada: {drill.variableChange}</span>
                </p>
                <p className="mt-1.5 text-sm font-bold text-[var(--culina-text-primary)]">
                  {drill.hypothesisPrompt}
                </p>
              </div>

              <div className="space-y-2.5">
                {drill.options.map((opt) => {
                  const isSel = selectedExpId === opt.id;
                  const showOk = checked && opt.isCorrect;
                  const showBad = checked && isSel && !opt.isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={checked}
                      onClick={() => {
                        playGameCue('select', soundEnabled);
                        setSelectedExpId(opt.id);
                      }}
                      className={`w-full rounded-2xl border p-4 text-left text-sm transition-colors ${
                        showOk
                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                          : showBad
                          ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]'
                          : isSel
                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                          : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--culina-text-primary)]">{opt.label}</span>
                        {showOk && <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--culina-accent-primary)]" />}
                        {showBad && <XCircle className="h-5 w-5 shrink-0 text-[var(--culina-accent-danger)]" />}
                      </div>
                      {checked && (
                        <p className="mt-2 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                          {opt.outcomeExplanation}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. TECHNIQUE COMBO */}
          {drill.mechanic === 'technique_combo' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-4 text-sm text-[var(--culina-text-secondary)]">
                <p className="font-semibold text-[var(--culina-text-primary)]">{drill.goalDescription}</p>
                <p className="mt-1 text-xs">
                  Seleccionadas: <strong className="tabular-nums text-[var(--culina-text-primary)]">{selectedTechIds.length}/{drill.requiredCount}</strong>
                </p>
              </div>

              <div className="space-y-2.5">
                {drill.techniques.map((tech) => {
                  const isSel = selectedTechIds.includes(tech.id);
                  const showOk = checked && tech.isRequired;
                  const showBad = checked && isSel && !tech.isRequired;
                  return (
                    <button
                      key={tech.id}
                      type="button"
                      disabled={checked}
                      onClick={() => toggleTechnique(tech.id, drill.requiredCount)}
                      className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                        showOk
                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                          : showBad
                          ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)]'
                          : isSel
                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                          : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                      }`}
                    >
                      <p className="text-sm font-bold text-[var(--culina-text-primary)]">{tech.name}</p>
                      <p className="mt-1 text-xs text-[var(--culina-text-secondary)]">{tech.role}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Scientific Breakdown + Professor Feedback after evaluation */}
          {checked && outcomeMeta && (
            <div className="animate-culina-enter space-y-4 rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ProfessorAvatar size="sm" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                      Resultado · Precisión {accuracyPct}%
                    </p>
                    <p className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                      {accuracyPct >= 80
                        ? 'Ejecución sólida y fundamentada'
                        : 'Punto detectado para afinar técnica'}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-xl bg-[var(--culina-bg-gold-soft)] px-3 py-1.5 text-sm font-bold text-[var(--culina-accent-gold-text)] tabular-nums">
                  <Award className="h-4 w-4" />
                  +{outcomeMeta.xpAwarded} XP Gimnasio
                </span>
              </div>

              <div className="rounded-2xl bg-[var(--culina-bg-surface)] p-3.5 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                <strong className="text-[var(--culina-text-primary)]">Por qué ocurre en cocina: </strong>
                {drill.scienceWhy}
              </div>

              {outcomeMeta.newAchievements.length > 0 && (
                <div className="rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                    <Trophy className="h-4 w-4" />
                    <span>Hito del Gimnasio desbloqueado</span>
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[var(--culina-text-primary)]">
                    {outcomeMeta.newAchievements.map((a) => a.title).join(' · ')}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  onAskProfessor(
                    `Acabo de entrenar "${drill.title}" (${skill.title}) con ${accuracyPct}% de precisión. ¿Podés profundizar en el principio de "${drill.scienceWhy}"?`
                  )
                }
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--culina-accent-primary)] hover:opacity-90"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Profundizar este concepto con el Profesor</span>
              </button>
            </div>
          )}
        </main>

        {/* Bottom Thumb Action Bar */}
        <footer className="shrink-0 border-t border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3.5 pb-safe sm:px-6">
          {!checked ? (
            <button
              type="button"
              disabled={!canEvaluate}
              onClick={evaluateDrill}
              className="min-h-[48px] w-full rounded-2xl bg-[var(--culina-accent-primary)] px-5 py-3 text-[15px] font-semibold text-[var(--culina-accent-on-primary)] transition-colors hover:bg-[var(--culina-accent-primary-hover)] disabled:opacity-40"
            >
              Comprobar criterio técnico
            </button>
          ) : (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={resetDrill}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--culina-text-primary)]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Practicar otra vez</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] flex-1 rounded-2xl bg-[var(--culina-accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
              >
                Volver al Gimnasio
              </button>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
};
