import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Flame,
  Play,
  ShieldCheck,
  Swords,
  Timer,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  ASYNC_CHALLENGES,
  ASYNC_MODE_LABELS,
  AsyncChallengeDefinition,
} from '../data/asyncChallengesData';
import {
  AcademyState,
  AsyncChallengeResultRecord,
  RankingBoardType,
  RankingTimeframe,
} from '../types/academy';
import { UserProgress } from '../types/culina';
import {
  buildVerifiedRankingEntry,
  createVerifiableChallengeProof,
  parseVerifiableChallengeProof,
} from '../utils/academyStorage';
import { playGameCue } from '../utils/gameAudio';
import { getTodayKey } from '../utils/storage';

interface CompetitiveHubPanelProps {
  userName: string;
  userProgress: UserProgress;
  academyState: AcademyState;
  soundEnabled: boolean;
  onTogglePublicOptIn: () => void;
  onCompleteAsyncChallenge: (params: {
    challenge: AsyncChallengeDefinition;
    score: number;
    accuracyPct: number;
    durationSec: number;
    verificationCode: string;
    opponentReference?: {
      challengerName: string;
      challengerScore: number;
      challengeCode: string;
    };
  }) => { xpAwarded: number; culicoinsAwarded: number };
}

export const CompetitiveHubPanel: React.FC<CompetitiveHubPanelProps> = ({
  userName,
  userProgress,
  academyState,
  soundEnabled,
  onTogglePublicOptIn,
  onCompleteAsyncChallenge,
}) => {
  const [board, setBoard] = useState<RankingBoardType>('prestigio');
  const [timeframe, setTimeframe] = useState<RankingTimeframe>('general');

  // Optional friend code comparison
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [parsedFriend, setParsedFriend] = useState<{
    challengeId: string;
    challengerName: string;
    score: number;
    durationSec: number;
    rawCode: string;
  } | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);

  // Active Challenge Runner State
  const [activeChallenge, setActiveChallenge] =
    useState<AsyncChallengeDefinition | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [submittedQ, setSubmittedQ] = useState(false);
  const [correctTotal, setCorrectTotal] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState(0);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const [finishedRecord, setFinishedRecord] = useState<{
    record: AsyncChallengeResultRecord;
    xpAwarded: number;
    culicoinsAwarded: number;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const todayKey = getTodayKey();

  const verifiedStanding = useMemo(
    () =>
      buildVerifiedRankingEntry({
        board,
        timeframe,
        userName,
        academyState,
        userProgress,
      }),
    [board, timeframe, userName, academyState, userProgress]
  );

  const finalizeChallenge = (
    challenge: AsyncChallengeDefinition,
    finalCorrectCount: number,
    elapsedSec: number
  ) => {
    const accuracyPct = Math.round(
      (finalCorrectCount / Math.max(1, challenge.questions.length)) * 100
    );
    // Speed bonus up to +10 pts on timed mode if accuracy > 0
    const speedBonus =
      challenge.timeLimitSec && finalCorrectCount > 0
        ? Math.max(0, Math.min(10, Math.round((challenge.timeLimitSec - elapsedSec) / 4)))
        : 0;
    const finalScore = Math.min(100, accuracyPct + speedBonus);
    const verificationCode = createVerifiableChallengeProof({
      challengeId: challenge.id,
      challengerName: userName,
      score: finalScore,
      durationSec: elapsedSec,
    });

    const opponentRef =
      parsedFriend && parsedFriend.challengeId === challenge.id
        ? {
            challengerName: parsedFriend.challengerName,
            challengerScore: parsedFriend.score,
            challengeCode: parsedFriend.rawCode,
          }
        : undefined;

    const rewardOutcome = onCompleteAsyncChallenge({
      challenge,
      score: finalScore,
      accuracyPct,
      durationSec: elapsedSec,
      verificationCode,
      opponentReference: opponentRef,
    });

    const record: AsyncChallengeResultRecord = {
      id: `acr-${Date.now()}`,
      challengeId: challenge.id,
      mode: challenge.mode,
      title: challenge.title,
      score: finalScore,
      accuracyPct,
      durationSec: elapsedSec,
      verificationCode,
      createdAt: new Date().toISOString(),
      opponentReference: opponentRef,
    };

    setFinishedRecord({
      record,
      xpAwarded: rewardOutcome.xpAwarded,
      culicoinsAwarded: rewardOutcome.culicoinsAwarded,
    });
    playGameCue(finalScore >= 75 ? 'complete' : 'warn', soundEnabled);
  };

  useEffect(() => {
    if (!activeChallenge || !activeChallenge.timeLimitSec || finishedRecord) {
      setRemainingSec(null);
      return;
    }
    setRemainingSec(activeChallenge.timeLimitSec);
    const interval = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeChallenge, finishedRecord]);

  useEffect(() => {
    if (remainingSec === 0 && activeChallenge && !finishedRecord) {
      const elapsed = activeChallenge.timeLimitSec || 45;
      finalizeChallenge(activeChallenge, correctTotal, elapsed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSec]);

  const startChallenge = (challenge: AsyncChallengeDefinition) => {
    setActiveChallenge(challenge);
    setQIndex(0);
    setPickedOpt(null);
    setSubmittedQ(false);
    setCorrectTotal(0);
    setStartedAtMs(Date.now());
    setFinishedRecord(null);
    playGameCue('action', soundEnabled);
  };

  const handleSubmitQuestion = () => {
    if (!activeChallenge || pickedOpt === null || submittedQ) return;
    const q = activeChallenge.questions[qIndex];
    const ok = pickedOpt === q.correctIndex;
    setSubmittedQ(true);
    if (ok) {
      setCorrectTotal((c) => c + 1);
      playGameCue('success', soundEnabled);
    } else {
      playGameCue('warn', soundEnabled);
    }
  };

  const handleAdvanceQuestion = () => {
    if (!activeChallenge) return;
    if (qIndex + 1 < activeChallenge.questions.length) {
      setQIndex((i) => i + 1);
      setPickedOpt(null);
      setSubmittedQ(false);
      playGameCue('tap', soundEnabled);
    } else {
      const elapsedSec = Math.max(
        1,
        Math.round((Date.now() - startedAtMs) / 1000)
      );
      finalizeChallenge(activeChallenge, correctTotal, elapsedSec);
    }
  };

  const handleVerifyFriendCode = (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError(null);
    const parsed = parseVerifiableChallengeProof(friendCodeInput);
    if (!parsed) {
      setParsedFriend(null);
      setCodeError(
        'Código inválido o alterado. Pide a tu compañero copiar su código oficial CULINA completo.'
      );
      return;
    }
    setParsedFriend({ ...parsed, rawCode: friendCodeInput.trim() });
    playGameCue('success', soundEnabled);
  };

  const handleCopyCode = (code: string, id: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-8">
      {/* Honest Opt-in Rankings Section */}
      <section className="culina-card-elevated rounded-3xl border p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
              <Trophy className="h-3.5 w-3.5" />
              Tablas verificadas de Culina
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
              Rankings y Posición Académica
            </h2>
            <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">
              Participación voluntaria sin bots ni datos inventados. Solo muestra registros reales verificados.
            </p>
          </div>

          <button
            type="button"
            onClick={onTogglePublicOptIn}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              academyState.publicRankingOptIn
                ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
            }`}
          >
            {academyState.publicRankingOptIn ? (
              <>
                <Eye className="h-4 w-4" />
                <span>Visible en rankings</span>
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" />
                <span>Perfil oculto</span>
              </>
            )}
          </button>
        </div>

        {/* Board & Timeframe Controls */}
        <div className="mt-5 flex flex-col gap-3 border-t border-[var(--culina-border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'prestigio', label: 'Prestigio académico' },
                { id: 'especializaciones', label: 'Especializaciones' },
                { id: 'desafios', label: 'Desafíos' },
              ] as { id: RankingBoardType; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setBoard(item.id)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  board === item.id
                    ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                    : 'bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'semanal', label: 'Semanal' },
                { id: 'mensual', label: 'Mensual' },
                { id: 'general', label: 'General' },
              ] as { id: RankingTimeframe; label: string }[]
            ).map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-semibold transition-colors ${
                  timeframe === tf.id
                    ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                    : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-muted)]'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        {/* Honest Verified Row */}
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]/60 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--culina-accent-primary)] text-xs font-bold text-[var(--culina-accent-on-primary)]">
                {verifiedStanding.visible ? '#1' : '—'}
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--culina-text-primary)]">
                  {verifiedStanding.userName} (Tú)
                </p>
                <p className="text-xs text-[var(--culina-text-secondary)]">{verifiedStanding.subtitle}</p>
              </div>
            </div>
            <p className="font-display text-lg font-semibold text-[var(--culina-accent-primary)] tabular-nums">
              {verifiedStanding.scoreLabel}
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-3.5 text-xs text-[var(--culina-text-muted)]">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-[var(--culina-accent-primary)]" />
            <p>
              Esta instancia guarda tus registros verificados localmente y no inventa alumnos ficticios. Para comparar con un compañero ahora mismo, intercambia códigos verificables en los desafíos asincrónicos abajo.
            </p>
          </div>
        </div>
      </section>

      {/* Asynchronous Challenges Section */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-danger-text)]">
              <Swords className="h-3.5 w-3.5" />
              Competencia asincrónica justa
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
              Desafíos Culinarios Asincrónicos
            </h2>
            <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">
              Otorgan XP y Culicoins como máximo 1 vez por día por desafío. Nunca regalan prestigio académico ni consumen intentos de certificación.
            </p>
          </div>
        </div>

        {/* Friend Proof Code Verifier */}
        <form
          onSubmit={handleVerifyFriendCode}
          className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/80 p-4"
        >
          <label className="block text-xs font-bold uppercase tracking-wide text-[var(--culina-text-secondary)]">
            ¿Te enviaron un código de desafío (CULINA-...)? Pégalo aquí para competir contra esa marca:
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={friendCodeInput}
              onChange={(e) => setFriendCodeInput(e.target.value)}
              placeholder="Ej: CULINA-4812-eyJjIjoiYXN5bmMt..."
              className="h-11 flex-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3.5 text-xs font-medium text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
            />
            <button
              type="submit"
              className="culina-btn-primary h-11 shrink-0 rounded-xl px-4 text-xs font-semibold"
            >
              Verificar código
            </button>
          </div>

          {codeError && (
            <p className="mt-2 text-xs font-semibold text-[var(--culina-accent-danger-text)]">{codeError}</p>
          )}
          {parsedFriend && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] px-3.5 py-2 text-xs text-[var(--culina-accent-primary)]">
              <span>
                Rival verificado: <strong>{parsedFriend.challengerName}</strong> ·{' '}
                {parsedFriend.score} pts ({parsedFriend.durationSec}s) en{' '}
                {ASYNC_CHALLENGES.find((c) => c.id === parsedFriend.challengeId)?.title ||
                  parsedFriend.challengeId}
              </span>
              <button
                type="button"
                onClick={() => {
                  setParsedFriend(null);
                  setFriendCodeInput('');
                }}
                className="font-semibold text-[var(--culina-accent-danger-text)] hover:underline"
              >
                Quitar
              </button>
            </div>
          )}
        </form>

        {/* Challenge Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {ASYNC_CHALLENGES.map((challenge) => {
            const doneToday =
              academyState.completedChallengeDates[challenge.id] === todayKey;
            const bestScore = academyState.asyncChallengeResults
              .filter((r) => r.challengeId === challenge.id)
              .reduce((max, r) => Math.max(max, r.score), 0);
            const hasMatchingRival = parsedFriend?.challengeId === challenge.id;

            return (
              <article
                key={challenge.id}
                className={`culina-card-elevated flex flex-col justify-between rounded-3xl border p-5 ${
                  hasMatchingRival ? 'border-[var(--culina-accent-danger)]' : 'border-[var(--culina-border)]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="uppercase tracking-wide text-[var(--culina-accent-danger-text)]">
                      {ASYNC_MODE_LABELS[challenge.mode]}
                    </span>
                    {challenge.timeLimitSec && (
                      <span className="inline-flex items-center gap-1 text-[var(--culina-accent-gold-text)]">
                        <Timer className="h-3.5 w-3.5" />
                        {challenge.timeLimitSec}s
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                    {challenge.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--culina-text-muted)]">
                    {challenge.subtitle}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-[var(--culina-border)] pt-3">
                  <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                    <span className="text-[var(--culina-text-muted)]">
                      {bestScore > 0 ? `Récord: ${bestScore} pts` : 'Sin marca aún'}
                    </span>
                    <span className={doneToday ? 'text-[var(--culina-accent-primary)]' : 'text-[var(--culina-accent-gold-text)]'}>
                      {doneToday
                        ? 'Recompensa diaria cobrada'
                        : `+${challenge.xpDailyReward} XP · +${challenge.culicoinsDailyReward} Culicoins`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => startChallenge(challenge)}
                    className="culina-btn-primary inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>
                      {hasMatchingRival
                        ? `Enfrentar marca de ${parsedFriend?.challengerName}`
                        : 'Iniciar desafío'}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Recent Verified Challenge Codes */}
      {academyState.asyncChallengeResults.length > 0 && (
        <section className="culina-card-elevated space-y-3 rounded-3xl border p-5 sm:p-6">
          <h3 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
            Tus marcas verificables recientes
          </h3>
          <div className="divide-y divide-[var(--culina-border)]">
            {academyState.asyncChallengeResults.slice(0, 5).map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--culina-text-primary)]">
                    {rec.title} ·{' '}
                    <span className="text-[var(--culina-accent-primary)] tabular-nums">{rec.score} pts</span>
                  </p>
                  <p className="text-xs text-[var(--culina-text-muted)] tabular-nums">
                    {rec.accuracyPct}% precisión · {rec.durationSec}s
                    {rec.opponentReference &&
                      ` · Frente a ${rec.opponentReference.challengerName} (${rec.opponentReference.challengerScore} pts)`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(rec.verificationCode, rec.id)}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]"
                >
                  {copiedId === rec.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--culina-accent-primary)]" />
                      <span>Código copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copiar código</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active Challenge Modal */}
      {activeChallenge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-5">
          <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] shadow-2xl">
            <header className="flex items-center justify-between border-b border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-danger-text)]">
                  {ASYNC_MODE_LABELS[activeChallenge.mode]}
                </p>
                <h3 className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                  {activeChallenge.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {remainingSec !== null && !finishedRecord && (
                  <span
                    className={`flex items-center gap-1 rounded-xl border px-3 py-1 text-xs font-bold tabular-nums ${
                      remainingSec <= 10
                        ? 'border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]'
                        : 'border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] text-[var(--culina-accent-gold-text)]'
                    }`}
                  >
                    <Timer className="h-3.5 w-3.5" />
                    {remainingSec}s
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setActiveChallenge(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--culina-border)] text-[var(--culina-text-secondary)] hover:bg-[var(--culina-bg-surface)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {!finishedRecord ? (
                (() => {
                  const q = activeChallenge.questions[qIndex];
                  return (
                    <div className="space-y-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                        Pregunta {qIndex + 1} de {activeChallenge.questions.length}
                      </p>
                      <h4 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                        {q.prompt}
                      </h4>

                      <div className="space-y-2.5">
                        {q.options.map((opt, idx) => {
                          const isPicked = pickedOpt === idx;
                          const isRight = idx === q.correctIndex;
                          let style =
                            'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]';
                          if (submittedQ) {
                            if (isRight) {
                              style = 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] font-semibold text-[var(--culina-accent-primary)]';
                            } else if (isPicked) {
                              style = 'border-[var(--culina-accent-danger)] bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]';
                            }
                          } else if (isPicked) {
                            style = 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)]/70 font-semibold';
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={submittedQ}
                              onClick={() => {
                                setPickedOpt(idx);
                                playGameCue('select', soundEnabled);
                              }}
                              className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-sm ${style}`}
                            >
                              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                                {idx + 1}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {submittedQ && (
                        <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-3.5 text-xs text-[var(--culina-text-secondary)]">
                          <strong className="text-[var(--culina-text-primary)]">Explicación técnica: </strong>
                          {q.explanation}
                        </div>
                      )}

                      <div className="flex justify-end pt-2">
                        {!submittedQ ? (
                          <button
                            type="button"
                            disabled={pickedOpt === null}
                            onClick={handleSubmitQuestion}
                            className={`min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold ${
                              pickedOpt !== null
                                ? 'culina-btn-primary'
                                : 'cursor-not-allowed bg-[var(--culina-bg-surface)] text-[var(--culina-text-muted)]'
                            }`}
                          >
                            Responder
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleAdvanceQuestion}
                            className="culina-btn-primary min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold"
                          >
                            {qIndex + 1 < activeChallenge.questions.length
                              ? 'Siguiente'
                              : 'Finalizar desafío'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="space-y-5 text-center">
                  <div className="rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]/75 p-5">
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                      Resultado verificado
                    </p>
                    <p className="mt-1 font-display text-4xl font-semibold text-[var(--culina-text-primary)] tabular-nums">
                      {finishedRecord.record.score} pts
                    </p>
                    <p className="mt-1 text-xs text-[var(--culina-text-secondary)] tabular-nums">
                      {finishedRecord.record.accuracyPct}% precisión ·{' '}
                      {finishedRecord.record.durationSec}s
                    </p>
                    {(finishedRecord.xpAwarded > 0 ||
                      finishedRecord.culicoinsAwarded > 0) && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--culina-accent-gold-text)]">
                        <Flame className="h-3.5 w-3.5" />+{finishedRecord.xpAwarded} XP · +
                        {finishedRecord.culicoinsAwarded} Culicoins
                      </p>
                    )}
                  </div>

                  {finishedRecord.record.opponentReference && (
                    <div className="rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)]/75 p-4 text-sm text-[var(--culina-text-primary)]">
                      <p className="font-bold">
                        Duelo vs {finishedRecord.record.opponentReference.challengerName}:{' '}
                        {finishedRecord.record.score >
                        finishedRecord.record.opponentReference.challengerScore
                          ? 'Superaste su marca'
                          : finishedRecord.record.score ===
                            finishedRecord.record.opponentReference.challengerScore
                          ? 'Empate técnico exacto'
                          : 'Marca rival superior por ahora'}
                      </p>
                      <p className="mt-1 text-xs text-[var(--culina-text-muted)] tabular-nums">
                        Tú: {finishedRecord.record.score} pts · Rival:{' '}
                        {finishedRecord.record.opponentReference.challengerScore} pts
                      </p>
                    </div>
                  )}

                  <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4 text-left">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--culina-accent-primary)]">
                      <ShieldCheck className="h-4 w-4" />
                      Código verificable para retar a otro estudiante:
                    </p>
                    <p className="mt-2 break-all rounded-xl bg-[var(--culina-bg-surface)] p-2.5 font-mono text-[11px] text-[var(--culina-text-secondary)]">
                      {finishedRecord.record.verificationCode}
                    </p>
                    <div className="mt-3 flex flex-wrap justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyCode(
                            finishedRecord.record.verificationCode,
                            'modal'
                          )
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--culina-border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--culina-text-primary)]"
                      >
                        {copiedId === 'modal' ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-[var(--culina-accent-primary)]" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" />
                            <span>Copiar código</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveChallenge(null)}
                        className="culina-btn-primary min-h-[40px] rounded-xl px-5 py-1.5 text-xs font-semibold"
                      >
                        Listo
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
