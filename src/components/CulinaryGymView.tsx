import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChefHat,
  Clock,
  Dumbbell,
  Flame,
  FlaskConical,
  Loader2,
  MessageSquare,
  Play,
  ShieldCheck,
  Sparkles,
  Thermometer,
  UtensilsCrossed,
  Wheat,
} from 'lucide-react';
import { BOOKS } from '../data/culinaData';
import { CERTIFICATION_MISSIONS } from '../data/certificationsData';
import { CULINARY_SKILLS, GYM_DRILLS } from '../data/culinarySkillsData';
import {
  AcademyState,
  CertificationMission,
} from '../types/academy';
import { Book, UserProgress } from '../types/culina';
import {
  AnyGymDrill,
  CulinarySkillDefinition,
  GymDifficulty,
  GymProgress,
} from '../types/gym';
import { CulinarySkillId, PedagogicalMemory } from '../types/professor';
import {
  ACADEMIC_RANKS,
  CERT_DAILY_MAX_ATTEMPTS,
  getAcademicRankInfo,
  getRemainingCertAttempts,
} from '../utils/academyStorage';
import {
  GYM_ACHIEVEMENTS,
  GYM_DIFFICULTY_LABELS,
  getGymLevelInfo,
  getProfessorRecommendedSkills,
} from '../utils/gymStorage';
import { generateAiGymDrill } from '../utils/professorApi';
import { ProfessorAvatar } from './ProfessorAvatar';

const SKILL_ICON: Record<CulinarySkillId, React.ComponentType<{ className?: string }>> = {
  cortes: UtensilsCrossed,
  coccion: Flame,
  ciencia: FlaskConical,
  ingredientes: ChefHat,
  salsas_emulsiones: Sparkles,
  masas_pastas: Wheat,
  temperaturas: Thermometer,
  organizacion: Clock,
  seguridad: ShieldCheck,
};

interface CulinaryGymViewProps {
  userProgress: UserProgress;
  gymProgress: GymProgress;
  academyState: AcademyState;
  memory: PedagogicalMemory;
  onStartDrill: (drill: AnyGymDrill) => void;
  onStartCertification: (mission: CertificationMission) => void;
  onOpenProfessor: (initialPrompt?: string) => void;
  onOpenBook: (book: Book) => void;
}

export const CulinaryGymView: React.FC<CulinaryGymViewProps> = ({
  userProgress,
  gymProgress,
  academyState,
  memory,
  onStartDrill,
  onStartCertification,
  onOpenProfessor,
  onOpenBook,
}) => {
  const [gymSubTab, setGymSubTab] = useState<'entrenamiento' | 'certificaciones'>('entrenamiento');
  const [expandedReportIdx, setExpandedReportIdx] = useState<number | null>(null);
  const [selectedSkillId, setSelectedSkillId] = useState<CulinarySkillId | null>(null);
  const [difficultyOverride, setDifficultyOverride] = useState<GymDifficulty | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const gymLevel = useMemo(() => getGymLevelInfo(gymProgress.gymXp), [gymProgress.gymXp]);

  const recommendedSkills = useMemo(
    () => getProfessorRecommendedSkills(userProgress, gymProgress, memory),
    [userProgress, gymProgress, memory]
  );

  const activeSkillsCount = useMemo(
    () =>
      CULINARY_SKILLS.filter((s) => gymProgress.skillStats[s.id].drillsCompleted > 0)
        .length,
    [gymProgress.skillStats]
  );

  const selectedSkill: CulinarySkillDefinition | null = useMemo(
    () => CULINARY_SKILLS.find((s) => s.id === selectedSkillId) || null,
    [selectedSkillId]
  );

  const handleSelectSkill = (id: CulinarySkillId) => {
    setSelectedSkillId(id);
    setDifficultyOverride(null);
    setAiError(null);
  };

  const handleGenerateAiVariant = async (skill: CulinarySkillDefinition) => {
    if (isGeneratingAi) return;
    setIsGeneratingAi(true);
    setAiError(null);
    const adaptiveDiff =
      difficultyOverride || gymProgress.skillStats[skill.id].currentDifficulty;

    try {
      const drill = await generateAiGymDrill({
        skillId: skill.id,
        skillTitle: skill.title,
        scienceFocus: skill.scienceFocus,
        difficulty: adaptiveDiff,
      });
      onStartDrill(drill);
    } catch (err: unknown) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'No pudimos generar un experimento nuevo en este momento.'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  if (selectedSkill) {
    const stat = gymProgress.skillStats[selectedSkill.id];
    const effectiveDiff = difficultyOverride || stat.currentDifficulty;
    const skillDrills = GYM_DRILLS.filter((d) => d.skillId === selectedSkill.id);
    const linkedBooks = BOOKS.filter((b) =>
      selectedSkill.relatedBookIds.includes(b.id)
    );
    const Icon = SKILL_ICON[selectedSkill.id];

    return (
      <div className="space-y-8">
        <button
          type="button"
          onClick={() => setSelectedSkillId(null)}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
        >
          <span>← Volver al Mapa de Habilidades</span>
        </button>

        {/* Skill Station Header */}
        <section className={`rounded-3xl border ${selectedSkill.borderTintClass} ${selectedSkill.softBgClass} p-5 sm:p-7`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] shadow-sm">
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className={`text-xs font-bold uppercase tracking-wide ${selectedSkill.accentTextClass}`}>
                  Estación de entrenamiento · Nivel {GYM_DIFFICULTY_LABELS[stat.currentDifficulty]}
                </p>
                <h1 className="mt-0.5 font-display text-2xl font-semibold text-[var(--culina-text-primary)] sm:text-3xl">
                  {selectedSkill.title}
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                  {selectedSkill.description}
                </p>
              </div>
            </div>

            <div className="shrink-0 rounded-2xl bg-[var(--culina-bg-elevated)] px-4 py-3 text-right shadow-sm">
              <p className="text-xs font-semibold text-[var(--culina-text-muted)]">Dominio técnico</p>
              <p className={`font-display text-2xl font-semibold ${selectedSkill.accentTextClass} tabular-nums`}>
                {stat.masteryPct}%
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-[var(--culina-bg-elevated)]/90 p-4 text-sm text-[var(--culina-text-secondary)]">
            <p>
              <strong className="text-[var(--culina-text-primary)]">Fundamento científico: </strong>
              {selectedSkill.scienceFocus}
            </p>
            <p className="mt-1.5 text-xs text-[var(--culina-text-muted)]">
              <strong className="text-[var(--culina-accent-primary)]">Transferencia: </strong>
              {selectedSkill.transferableNote}
            </p>
          </div>
        </section>

        {/* Linked Books (non-unlocking cross-reference) */}
        {linkedBooks.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
              Libros donde aplicás esta habilidad
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {linkedBooks.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => onOpenBook(book)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-2 text-sm font-semibold text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]"
                >
                  <BookOpen className="h-4 w-4 text-[var(--culina-accent-primary)]" />
                  <span>{book.title}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Adaptive Difficulty + AI Variant Generator */}
        <section className="space-y-4 rounded-3xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)]/75 p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                Práctica adaptativa con IA
              </p>
              <h2 className="mt-0.5 font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                Experimento dinámico de {selectedSkill.shortTitle}
              </h2>
              <p className="mt-1 text-xs text-[var(--culina-text-muted)]">
                Generá un escenario científico inédito calibrado a tu dificultad elegida.
              </p>
            </div>

            <button
              type="button"
              disabled={isGeneratingAi}
              onClick={() => void handleGenerateAiVariant(selectedSkill)}
              className="culina-btn-primary inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {isGeneratingAi ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Diseñando práctica...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Generar experimento con IA</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              ['principiante', 'basico', 'intermedio', 'avanzado', 'profesional'] as GymDifficulty[]
            ).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficultyOverride(diff)}
                className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-semibold transition-colors ${
                  effectiveDiff === diff
                    ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)]'
                }`}
              >
                {GYM_DIFFICULTY_LABELS[diff]}
              </button>
            ))}
          </div>

          {aiError && (
            <div className="flex items-start gap-2 rounded-2xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] p-3.5 text-xs text-[var(--culina-accent-danger-text)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}
        </section>

        {/* Curated Drills */}
        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
            Entrenamientos disponibles
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {skillDrills.map((drill) => {
              const done = gymProgress.completedDrillIds.includes(drill.id);
              return (
                <div
                  key={drill.id}
                  className="culina-card-elevated flex flex-col justify-between rounded-3xl border p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className={selectedSkill.accentTextClass}>
                        {GYM_DIFFICULTY_LABELS[drill.difficulty]}
                      </span>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-[var(--culina-accent-primary)]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Entrenado
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                      {drill.title}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--culina-text-muted)]">{drill.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartDrill(drill)}
                    className="culina-btn-primary mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{done ? 'Volver a entrenar' : 'Entrenar'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Gimnasio Header & Independent Level */}
      <section className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/80 p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
              <Dumbbell className="h-3.5 w-3.5" />
              <span>Entrenamiento técnico independiente</span>
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[var(--culina-text-primary)] sm:text-4xl">
              Gimnasio Culinario
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
              Fortalecé habilidades universales de cocina sin afectar evaluaciones ni depender de una sola receta.
            </p>
          </div>

          <div className="shrink-0 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3 text-left sm:text-right">
            <p className="text-xs font-bold text-[var(--culina-accent-gold-text)]">
              Nivel {gymLevel.level} · {gymLevel.title}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[var(--culina-text-primary)] tabular-nums">
              {gymProgress.gymXp} XP Gimnasio · {activeSkillsCount}/9 áreas
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--culina-border)] pt-4">
          <div className="flex items-center gap-3">
            <ProfessorAvatar size="sm" />
            <p className="text-xs font-medium leading-snug text-[var(--culina-text-secondary)] sm:text-sm">
              ¿Dudas sobre cortes, emulsiones o temperaturas? Consultale directo al Profesor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenProfessor()}
            className="culina-btn-primary inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Conversar con el Profesor</span>
          </button>
        </div>

        {/* Sub-navigation: Training vs Official Certifications */}
        <div
          data-guide-target="gym-subtabs"
          className="mt-5 inline-flex rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-1"
        >
          <button
            type="button"
            onClick={() => setGymSubTab('entrenamiento')}
            className={`min-h-[40px] rounded-xl px-4 py-1.5 text-sm font-semibold transition-colors ${
              gymSubTab === 'entrenamiento'
                ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                : 'text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
            }`}
          >
            Entrenamiento libre
          </button>
          <button
            type="button"
            onClick={() => setGymSubTab('certificaciones')}
            className={`min-h-[40px] rounded-xl px-4 py-1.5 text-sm font-semibold transition-colors ${
              gymSubTab === 'certificaciones'
                ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                : 'text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
            }`}
          >
            Certificaciones oficiales ({academyState.passedCertificationIds.length}/{CERTIFICATION_MISSIONS.length})
          </button>
        </div>
      </section>

      {gymSubTab === 'certificaciones' ? (
        <div className="space-y-8">
          <section className="rounded-3xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)]/75 p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                  Exámenes de especialidad con límite diario
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
                  Misiones de Certificación
                </h2>
                <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">
                  Cada misión evalúa criterio real bajo presión y tiene un máximo de{' '}
                  <strong>{CERT_DAILY_MAX_ATTEMPTS} intentos diarios</strong>. Entrenar en el Gimnasio sigue siendo ilimitado.
                </p>
              </div>
              <div className="shrink-0 rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-elevated)] px-4 py-2.5 text-left sm:text-right">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                  Tu rango actual
                </p>
                <p className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                  {getAcademicRankInfo(academyState.academicPrestige).current.title}
                </p>
                <p className="text-xs font-semibold text-[var(--culina-text-muted)] tabular-nums">
                  {academyState.academicPrestige} Prestigio académico
                </p>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {CERTIFICATION_MISSIONS.map((mission) => {
              const remaining = getRemainingCertAttempts(academyState, mission.id);
              const isPassed = academyState.passedCertificationIds.includes(mission.id);
              const userRankIdx = ACADEMIC_RANKS.findIndex(
                (r) => r.id === getAcademicRankInfo(academyState.academicPrestige).current.id
              );
              const reqRankIdx = ACADEMIC_RANKS.findIndex(
                (r) => r.id === mission.minAcademicRank
              );
              const rankMet = userRankIdx >= reqRankIdx;
              const reqRankTitle =
                ACADEMIC_RANKS.find((r) => r.id === mission.minAcademicRank)?.title ||
                'Aspirante';

              return (
                <article
                  key={mission.id}
                  className={`culina-card-elevated flex flex-col justify-between rounded-3xl border p-5 sm:p-6 ${
                    isPassed
                      ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]/55'
                      : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                      <span className="uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
                        {mission.difficulty} · {mission.steps.length} situaciones
                      </span>
                      <span
                        className={`tabular-nums ${
                          remaining > 0 ? 'text-[var(--culina-accent-primary)]' : 'text-[var(--culina-accent-danger-text)]'
                        }`}
                      >
                        {remaining}/{CERT_DAILY_MAX_ATTEMPTS} intentos hoy
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                        {mission.title}
                      </h3>
                      <p className="mt-1 text-xs font-semibold text-[var(--culina-text-muted)]">
                        {mission.specialty}
                      </p>
                    </div>

                    <p className="text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                      {mission.briefing}
                    </p>

                    <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-3 text-xs text-[var(--culina-text-secondary)] tabular-nums">
                      <p className="font-semibold text-[var(--culina-text-primary)]">
                        Requisito de rango: {reqRankTitle}
                      </p>
                      <p className="mt-0.5">
                        Recompensa: +{mission.prestigeReward} Prestigio · +{mission.xpReward} XP · +{mission.culicoinsReward} Culicoins
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--culina-border)] pt-4">
                    {isPassed ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--culina-accent-primary)]">
                        <CheckCircle2 className="h-4 w-4" />
                        Certificada
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[var(--culina-text-muted)]">
                        Mín. 75/100 + 0 fallos inocuidad
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={!rankMet || remaining <= 0}
                      onClick={() => onStartCertification(mission)}
                      className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                        !rankMet || remaining <= 0
                          ? 'cursor-not-allowed bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                          : isPassed
                          ? 'border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] text-[var(--culina-accent-primary)] hover:border-[var(--culina-accent-primary)]'
                          : 'culina-btn-primary'
                      }`}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>
                        {!rankMet
                          ? `Requiere ${reqRankTitle}`
                          : remaining <= 0
                          ? 'Sin intentos hoy'
                          : isPassed
                          ? 'Revalidar'
                          : 'Rendir misión'}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>

          {academyState.certificationReports.length > 0 && (
            <section className="culina-card-elevated space-y-4 rounded-3xl border p-5 sm:p-6">
              <h3 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                Historial de Informes de Certificación
              </h3>
              <div className="divide-y divide-[var(--culina-border)]">
                {academyState.certificationReports.slice(0, 6).map((rep, idx) => {
                  const isExpanded = expandedReportIdx === idx;
                  return (
                    <div key={`${rep.certificationId}-${rep.completedAt}`} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedReportIdx(isExpanded ? null : idx)
                        }
                        className="flex w-full items-center justify-between gap-3 text-left"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[var(--culina-text-primary)]">
                            {rep.missionTitle}
                          </p>
                          <p className="text-xs text-[var(--culina-text-muted)] tabular-nums">
                            {new Date(rep.completedAt).toLocaleDateString()} · {rep.overallScore}/100 ·{' '}
                            {rep.passed ? 'Aprobada' : 'No aprobada'}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[var(--culina-accent-primary)]">
                          {isExpanded ? 'Ocultar informe' : 'Ver informe'}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="mt-3 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-4 text-xs text-[var(--culina-text-secondary)] space-y-2">
                          <p>
                            <strong className="text-[var(--culina-text-primary)]">Competencias dominadas:</strong>{' '}
                            {rep.masteredCompetencies.join(', ') || 'Ninguna'}
                          </p>
                          <p>
                            <strong className="text-[var(--culina-text-primary)]">Áreas a mejorar:</strong>{' '}
                            {rep.areasToImprove.join(', ') || 'Sin pendientes'}
                          </p>
                          <p>
                            <strong className="text-[var(--culina-text-primary)]">Recomendación del Profesor:</strong>{' '}
                            {rep.professorRecommendations[0]}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      ) : (
        <>

      {/* Hybrid Mode 1: Guided Recommendations by Professor */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
            Recomendado por el Profesor
          </h2>
          <p className="mt-1 text-sm text-[var(--culina-text-muted)]">
            Priorizado según tus libros en curso y puntos técnicos para reforzar.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {recommendedSkills.map((rec) => {
            const Icon = SKILL_ICON[rec.skill.id];
            return (
              <div
                key={rec.skill.id}
                className={`culina-card-elevated flex flex-col justify-between rounded-3xl border ${rec.skill.borderTintClass} p-5`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${rec.skill.accentTextClass}`}>
                      <Icon className="h-4 w-4" />
                      {rec.skill.shortTitle}
                    </span>
                    <span className="rounded-lg bg-[var(--culina-bg-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--culina-text-muted)]">
                      {GYM_DIFFICULTY_LABELS[rec.suggestedDrill.difficulty]}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                    {rec.suggestedDrill.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--culina-text-muted)]">
                    {rec.reason}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartDrill(rec.suggestedDrill)}
                    className="culina-btn-primary inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold sm:text-sm"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Entrenar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSkill(rec.skill.id)}
                    className="min-h-[42px] rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                  >
                    Ver área
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hybrid Mode 2: Full 9-Category Skill Map (Free Choice) */}
      <section data-guide-target="gym-skills-map" className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
            Mapa de habilidades · Elección libre
          </h2>
          <p className="mt-1 text-sm text-[var(--culina-text-muted)]">
            Elegí cualquiera de las 9 disciplinas culinarias para entrenar a tu ritmo.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CULINARY_SKILLS.map((skill) => {
            const Icon = SKILL_ICON[skill.id];
            const stat = gymProgress.skillStats[skill.id];
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => handleSelectSkill(skill.id)}
                className={`culina-card-elevated group flex flex-col justify-between rounded-3xl border ${skill.borderTintClass} p-5 text-left transition-colors hover:border-[var(--culina-accent-primary)]`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${skill.softBgClass} ${skill.accentTextClass}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-lg bg-[var(--culina-bg-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--culina-text-secondary)]">
                      {GYM_DIFFICULTY_LABELS[stat.currentDifficulty]}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-semibold text-[var(--culina-text-primary)] group-hover:text-[var(--culina-accent-primary)]">
                    {skill.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-muted)]">
                    {skill.tagline}
                  </p>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-[var(--culina-border)] pt-3">
                  <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                    <span className="text-[var(--culina-text-muted)]">
                      {stat.drillsCompleted} {stat.drillsCompleted === 1 ? 'práctica' : 'prácticas'}
                    </span>
                    <span className={skill.accentTextClass}>{stat.masteryPct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
                    <div
                      className={`h-full rounded-full transition-all ${skill.progressFillClass}`}
                      style={{ width: `${Math.max(4, stat.masteryPct)}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Gym Achievements */}
      <section className="culina-card-elevated space-y-4 rounded-3xl border p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
            Logros del Gimnasio
          </h2>
          <span className="text-sm font-bold text-[var(--culina-accent-gold-text)] tabular-nums">
            {gymProgress.unlockedAchievementIds.length}/{GYM_ACHIEVEMENTS.length}
          </span>
        </div>

        <div className="divide-y divide-[var(--culina-border)]">
          {GYM_ACHIEVEMENTS.map((ach) => {
            const unlocked = gymProgress.unlockedAchievementIds.includes(ach.id);
            return (
              <div
                key={ach.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className={`text-sm font-semibold ${unlocked ? 'text-[var(--culina-text-primary)]' : 'text-[var(--culina-text-muted)]'}`}>
                    {ach.title}
                  </p>
                  <p className="text-xs text-[var(--culina-text-muted)]">{ach.description}</p>
                </div>
                <span className={`shrink-0 text-xs font-bold whitespace-nowrap ${unlocked ? 'text-[var(--culina-accent-primary)]' : 'text-[var(--culina-text-muted)]'}`}>
                  {unlocked ? 'Logrado' : ach.requirementLabel}
                </span>
              </div>
            );
          })}
        </div>
      </section>
        </>
      )}
    </div>
  );
};
