import React, { useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle2, Clock, Play, Sparkles, Timer } from 'lucide-react';
import {
  GameScoreBreakdown,
  SurpriseEvent,
  TimeAttackScenario,
} from '../../types/games';
import { CulinaCoachMessage, pickCulinaMessage } from '../../utils/culinaFeedback';
import { playGameCue } from '../../utils/gameAudio';
import { computeScoreBreakdown } from '../../utils/gameStorage';
import { SurpriseEventCard } from './GameFeedbackWidgets';
import { GameStageShell, StageDefinition } from './GameStageShell';

interface TimeAttackKitchenGameProps {
  scenario: TimeAttackScenario;
  surpriseEvent?: SurpriseEvent;
  variationSeed: number;
  potentialXp: number;
  soundEnabled: boolean;
  onFinish: (
    breakdown: GameScoreBreakdown,
    headline: string,
    takeaways: string[]
  ) => void;
}

export const TimeAttackKitchenGame: React.FC<TimeAttackKitchenGameProps> = ({
  scenario,
  surpriseEvent,
  variationSeed,
  potentialXp,
  soundEnabled,
  onFinish,
}) => {
  const stages = useMemo<StageDefinition[]>(() => {
    const list: StageDefinition[] = [
      { id: 'intro', label: 'Comanda' },
      { id: 'plan', label: 'Orden de marcha' },
      { id: 'service', label: 'En cocina' },
    ];
    if (surpriseEvent) {
      list.push({ id: 'surprise', label: 'Imprevisto' });
    }
    list.push({ id: 'summary', label: 'Cierre' });
    return list;
  }, [surpriseEvent]);

  const [stageIdx, setStageIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next');

  const presentedTasks = useMemo(() => {
    const list = [...scenario.tasks];
    if (variationSeed > 0 && list.length > 1) {
      const shift = variationSeed % list.length;
      return [...list.slice(shift), ...list.slice(0, shift)];
    }
    return list;
  }, [scenario.tasks, variationSeed]);

  const [assignedPhase, setAssignedPhase] = useState<Record<string, 1 | 2 | 3>>(() => {
    const initial: Record<string, 1 | 2 | 3> = {};
    scenario.tasks.forEach((t, idx) => {
      initial[t.id] = (((idx + variationSeed) % 3) + 1) as 1 | 2 | 3;
    });
    return initial;
  });

  const [planTimeLeft, setPlanTimeLeft] = useState(scenario.planningTimeLimitSec);
  const [activeServicePhase, setActiveServicePhase] = useState<1 | 2 | 3>(1);
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([]);
  const [popTaskId, setPopTaskId] = useState<string | null>(null);
  const [surpriseChoiceId, setSurpriseChoiceId] = useState<string | null>(null);
  const [surpriseOptimal, setSurpriseOptimal] = useState<boolean | null>(null);
  const [coachMessage, setCoachMessage] = useState<CulinaCoachMessage | null>(null);

  const currentStageId = stages[stageIdx]?.id;

  useEffect(() => {
    if (currentStageId !== 'plan') return;
    const timer = window.setInterval(() => {
      setPlanTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [currentStageId]);

  const tasksInCurrentPhase = useMemo(
    () =>
      presentedTasks.filter(
        (t) => assignedPhase[t.id] === activeServicePhase
      ),
    [activeServicePhase, assignedPhase, presentedTasks]
  );

  const goToStage = (nextIdx: number, dir: 'next' | 'prev') => {
    playGameCue('action', soundEnabled);
    setSlideDir(dir);
    setStageIdx(nextIdx);
  };

  const handleAssignPhase = (taskId: string, phase: 1 | 2 | 3) => {
    playGameCue('select', soundEnabled);
    setPopTaskId(taskId);
    setAssignedPhase((prev) => ({
      ...prev,
      [taskId]: phase,
    }));
  };

  const handleStartService = () => {
    playGameCue('action', soundEnabled);
    const firstNonEmpty =
      ([1, 2, 3] as const).find((p) =>
        scenario.tasks.some((t) => assignedPhase[t.id] === p)
      ) || 1;
    setActiveServicePhase(firstNonEmpty);
    setCompletedTaskIds([]);
    setCoachMessage({ text: 'Brigada en marcha: despachá cada estación.', tone: 'positive' });
    setSlideDir('next');
    setStageIdx(2);
  };

  const allServed = completedTaskIds.length === scenario.tasks.length;

  const handleCompleteTask = (taskId: string) => {
    if (completedTaskIds.includes(taskId)) return;
    playGameCue('success', soundEnabled);
    setPopTaskId(taskId);
    const nextCompleted = [...completedTaskIds, taskId];
    setCompletedTaskIds(nextCompleted);

    const remainingInPhase = scenario.tasks.some(
      (t) =>
        assignedPhase[t.id] === activeServicePhase && !nextCompleted.includes(t.id)
    );
    if (!remainingInPhase) {
      const nextPhase = ([1, 2, 3] as const).find(
        (p) =>
          p > activeServicePhase &&
          scenario.tasks.some(
            (t) => assignedPhase[t.id] === p && !nextCompleted.includes(t.id)
          )
      );
      if (nextPhase) {
        setActiveServicePhase(nextPhase);
        setCoachMessage(pickCulinaMessage('positive', nextCompleted.length));
      }
    }
  };

  const handleEvaluateService = () => {
    let exactMatches = 0;
    let heatSafetyHits = 0;
    let heatSensitiveTotal = 0;

    for (const task of scenario.tasks) {
      const chosen = assignedPhase[task.id];
      if (chosen === task.idealPhase) {
        exactMatches += 1;
      }
      if (task.heatSensitive) {
        heatSensitiveTotal += 1;
        if (chosen >= task.idealPhase) {
          heatSafetyHits += 1;
        }
      }
    }

    const orgRatio = exactMatches / scenario.tasks.length;
    const heatRatio =
      heatSensitiveTotal > 0 ? heatSafetyHits / heatSensitiveTotal : 1;

    const pacingBonus = planTimeLeft > 0 ? 12 : 4;
    const surpriseBoost =
      surpriseEvent && surpriseOptimal === true
        ? 8
        : surpriseEvent && surpriseOptimal === false
        ? -6
        : 0;

    const precision = Math.min(100, Math.round(orgRatio * 100 + surpriseBoost));
    const technique = Math.round(heatRatio * 75 + orgRatio * 25);
    const efficiency = Math.min(100, Math.round(orgRatio * 88 + pacingBonus));
    const knowledge = Math.round(orgRatio * 60 + heatRatio * 40);

    const breakdown = computeScoreBreakdown(
      precision,
      technique,
      efficiency,
      knowledge
    );

    const takeaways = [
      ...scenario.tasks.map((t) => `${t.title}: ${t.tip}`),
      scenario.organizationLesson,
    ];

    const headline =
      breakdown.total >= 85
        ? '¡Servicio sincronizado y caliente!'
        : breakdown.total >= 65
        ? 'Buena organización con pequeños ajustes'
        : 'Revisá qué componentes salen al último instante';

    playGameCue('complete', soundEnabled);
    onFinish(breakdown, headline, takeaways);
  };

  if (currentStageId === 'intro') {
    return (
      <GameStageShell
        gameId="time_attack"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Comanda del servicio"
        title={scenario.serviceOrder}
        subtitle="La clave no es apurarse sino iniciar primero las cocciones largas y dejar para el cierre los puntos delicados."
        titleIcon={<Timer className="h-5 w-5" />}
        primaryAction={{
          label: 'Planificar orden de marcha',
          onClick: () => goToStage(1, 'next'),
        }}
      >
        <div className="flex items-center justify-between gap-4 rounded-3xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
              Tiempo sugerido de armado
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
              {scenario.planningTimeLimitSec} segundos
            </p>
          </div>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--culina-bg-gold-soft)] text-[var(--culina-accent-gold-text)]">
            <Clock className="h-6 w-6" />
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
          Vas a asignar cada tarea a uno de 3 momentos (Inicio, Mitad o Final) y luego despachar las estaciones en orden.
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'plan') {
    return (
      <GameStageShell
        gameId="time_attack"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Consigna 1 · Planificación"
        title="Asigná el momento ideal para cada tarea"
        subtitle="Organizá qué arranca primero y qué sale justo antes de servir."
        titleIcon={<Clock className="h-5 w-5" />}
        statusRight={
          <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--culina-bg-elevated)] px-2.5 py-1 text-xs font-bold text-[var(--culina-accent-gold-text)] tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            <span>{planTimeLeft}s</span>
          </span>
        }
        onBack={() => goToStage(0, 'prev')}
        primaryAction={{
          label: 'Lanzar servicio en cocina',
          icon: <Play className="h-4 w-4 fill-current" />,
          onClick: handleStartService,
        }}
      >
        <div className="space-y-3">
          {presentedTasks.map((task) => {
            const phase = assignedPhase[task.id];
            return (
              <div
                key={task.id}
                className={`rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4 ${
                  popTaskId === task.id ? 'animate-culina-pop' : ''
                }`}
              >
                <p className="text-xs font-semibold text-[var(--culina-accent-gold-text)] tabular-nums">
                  {task.stationLabel} · {task.durationSec} min reales aprox.
                </p>
                <p className="mt-1 text-[15px] font-semibold text-[var(--culina-text-primary)]">
                  {task.title}
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(
                    [
                      { p: 1, label: '1. Inicio' },
                      { p: 2, label: '2. Mitad' },
                      { p: 3, label: '3. Final' },
                    ] as const
                  ).map((slot) => (
                    <button
                      key={slot.p}
                      type="button"
                      onClick={() => handleAssignPhase(task.id, slot.p)}
                      className={`min-h-[42px] rounded-xl px-2 py-1.5 text-xs font-bold transition-colors ${
                        phase === slot.p
                          ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                          : 'bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'service') {
    const hasSurpriseNext = Boolean(surpriseEvent);
    return (
      <GameStageShell
        gameId="time_attack"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker={`Consigna 2 · Momento ${activeServicePhase} de 3`}
        title={allServed ? '¡Todas las estaciones listas!' : 'Despachá las tareas en curso'}
        subtitle={
          allServed
            ? 'Completaste tu orden de marcha. Avanzá al siguiente paso.'
            : 'Tocá cada estación para completar las preparaciones de esta fase.'
        }
        titleIcon={<Play className="h-5 w-5" />}
        coachMessage={coachMessage}
        statusRight={
          <span className="text-xs font-bold text-[var(--culina-text-primary)] tabular-nums">
            {completedTaskIds.length}/{scenario.tasks.length}
          </span>
        }
        onBack={() => goToStage(1, 'prev')}
        primaryAction={{
          label: hasSurpriseNext ? 'Continuar servicio' : 'Cerrar comanda',
          disabled: !allServed,
          onClick: () => {
            if (hasSurpriseNext) {
              setCoachMessage(pickCulinaMessage('surprise', variationSeed));
              goToStage(3, 'next');
            } else {
              goToStage(stages.length - 1, 'next');
            }
          },
        }}
      >
        <div className="grid grid-cols-3 gap-2.5">
          {([1, 2, 3] as const).map((p) => {
            const phaseTasks = scenario.tasks.filter((t) => assignedPhase[t.id] === p);
            const doneInPhase = phaseTasks.filter((t) =>
              completedTaskIds.includes(t.id)
            ).length;
            const isCurrent = activeServicePhase === p && !allServed;
            return (
              <div
                key={p}
                className={`rounded-2xl border p-3 text-center transition-colors ${
                  isCurrent
                    ? 'animate-culina-pop border-[var(--culina-accent-gold)] bg-[var(--culina-bg-gold-soft)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                }`}
              >
                <p className="text-sm font-bold text-[var(--culina-text-primary)]">
                  {p === 1 ? 'Inicio' : p === 2 ? 'Mitad' : 'Final'}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--culina-text-secondary)] tabular-nums">
                  {doneInPhase}/{phaseTasks.length} listas
                </p>
              </div>
            );
          })}
        </div>

        <div className="space-y-3">
          {tasksInCurrentPhase.map((task) => {
            const done = completedTaskIds.includes(task.id);
            return (
              <button
                key={task.id}
                type="button"
                disabled={done}
                onClick={() => handleCompleteTask(task.id)}
                className={`flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                  popTaskId === task.id ? 'animate-culina-pop' : ''
                } ${
                  done
                    ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] hover:bg-[var(--culina-bg-canvas)]'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--culina-accent-gold-text)]">
                    {task.stationLabel}
                  </p>
                  <p className="mt-0.5 text-[15px] font-semibold text-[var(--culina-text-primary)]">
                    {task.title}
                  </p>
                </div>
                <span
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold ${
                    done
                      ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                      : 'bg-[var(--culina-bg-gold-soft)] text-[var(--culina-accent-gold-text)]'
                  }`}
                >
                  {done ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Listo</span>
                    </>
                  ) : (
                    <span>Completar</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </GameStageShell>
    );
  }

  if (currentStageId === 'surprise') {
    return (
      <GameStageShell
        gameId="time_attack"
        stages={stages}
        currentStage={stageIdx}
        slideDirection={slideDir}
        potentialXp={potentialXp}
        kicker="Etapa sorpresa · En el pase"
        title="Imprevisto de coordinación"
        subtitle="Resolvé este cambio antes del cierre final de la comanda."
        titleIcon={<Sparkles className="h-5 w-5" />}
        coachMessage={coachMessage}
        onBack={() => goToStage(2, 'prev')}
        primaryAction={{
          label: 'Ir al cierre',
          disabled: Boolean(surpriseEvent && surpriseChoiceId === null),
          onClick: () => goToStage(stages.length - 1, 'next'),
        }}
      >
        {surpriseEvent && (
          <SurpriseEventCard
            event={surpriseEvent}
            selectedChoiceId={surpriseChoiceId}
            soundEnabled={soundEnabled}
            onSelectChoice={(choiceId, isOptimal) => {
              setSurpriseChoiceId(choiceId);
              setSurpriseOptimal(isOptimal);
              setCoachMessage(
                pickCulinaMessage(isOptimal ? 'positive' : 'coaching', 4)
              );
            }}
          />
        )}
      </GameStageShell>
    );
  }

  // Final Stage: Summary before Score
  return (
    <GameStageShell
      gameId="time_attack"
      stages={stages}
      currentStage={stageIdx}
      slideDirection={slideDir}
      potentialXp={potentialXp}
      kicker="Cierre del servicio"
      title="¡Servicio completo!"
      subtitle="Todos los componentes pasaron por sus estaciones en el orden que planificaste."
      titleIcon={<CheckCircle2 className="h-5 w-5" />}
      primaryAction={{
        label: 'Evaluar coordinación de servicio',
        onClick: handleEvaluateService,
      }}
    >
      <div className="animate-culina-celebrate rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] p-5 text-[15px] font-medium leading-relaxed text-[var(--culina-accent-primary-dark)]">
        {scenario.organizationLesson}
      </div>
    </GameStageShell>
  );
};
