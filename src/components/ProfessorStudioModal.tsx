import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Brain,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { UserProgress } from '../types/culina';
import { GymProgress } from '../types/gym';
import { PedagogicalMemory, ProfessorChatMessage } from '../types/professor';
import { askProfessorChat } from '../utils/professorApi';
import {
  appendConversationTurn,
  buildActiveBooksSummary,
  buildPedagogicalSummary,
  buildSkillMapSummary,
} from '../utils/professorStorage';
import { getCulinaTtsProvider } from '../utils/tts/neuralTtsAdapter';
import { NarrationPreferences, SpeechSegment } from '../utils/tts/types';
import { ProfessorAvatar } from './ProfessorAvatar';

interface ProfessorStudioModalProps {
  userProgress: UserProgress;
  gymProgress: GymProgress;
  memory: PedagogicalMemory;
  narrationPrefs: NarrationPreferences;
  initialPrompt?: string;
  onUpdateMemory: (next: PedagogicalMemory) => void;
  onOpenGym?: () => void;
  onClose: () => void;
}

const QUICK_FREE_PROMPTS = [
  '¿Qué habilidad del Gimnasio me conviene reforzar según mis libros actuales?',
  '¿Por qué una salsa emulsionada se corta si la caliento demasiado?',
  'Evaluá mi progreso real y mis errores más frecuentes',
  '¿Qué libro me recomendás priorizar y con qué fundamento técnico?',
];

export const ProfessorStudioModal: React.FC<ProfessorStudioModalProps> = ({
  userProgress,
  gymProgress,
  memory,
  narrationPrefs,
  initialPrompt,
  onUpdateMemory,
  onOpenGym,
  onClose,
}) => {
  const [activeView, setActiveView] = useState<'chat' | 'notebook'>('chat');
  const [input, setInput] = useState(initialPrompt || '');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const ttsProvider = useMemo(() => getCulinaTtsProvider(), []);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      ttsProvider.stop();
    };
  }, [ttsProvider]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [memory.conversationHistory.length, isLoading]);

  const handleToggleSpeak = (msgId: string, text: string) => {
    if (speakingMsgId === msgId) {
      ttsProvider.stop();
      setSpeakingMsgId(null);
      return;
    }

    if (!ttsProvider.isSupported()) {
      setErrorMsg('Tu navegador no soporta narración por voz para leer la explicación.');
      return;
    }

    const seg: SpeechSegment = {
      id: `prof-${msgId}`,
      text,
      section: 'tip',
      stepIndex: null,
      pauseAfterMs: 0,
    };

    setSpeakingMsgId(msgId);
    ttsProvider.speak(
      [seg],
      {
        rate: narrationPrefs.rate,
        voiceId: narrationPrefs.voiceId,
        speedPreset: narrationPrefs.speedPreset,
      },
      {
        onSegmentStart: () => {},
        onStateChange: (state) => {
          if (state === 'idle') setSpeakingMsgId(null);
        },
        onComplete: () => {
          setSpeakingMsgId(null);
        },
        onError: (err) => {
          setSpeakingMsgId(null);
          setErrorMsg(err);
        },
      }
    );
  };

  const handleSend = async (customText?: string) => {
    const query = (customText ?? input).trim();
    if (!query || isLoading) return;

    setErrorMsg(null);
    if (!customText) setInput('');
    setIsLoading(true);

    const userMsg: ProfessorChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
      timestamp: new Date().toISOString(),
    };

    const optimisticMemory = appendConversationTurn(memory, [userMsg]);
    onUpdateMemory(optimisticMemory);

    try {
      const reply = await askProfessorChat({
        mode: 'free',
        message: query,
        history: memory.conversationHistory.slice(-8).map((m) => ({
          role: m.role,
          text: m.text,
        })),
        context: {
          userName: userProgress.userName,
          pedagogicalSummary: buildPedagogicalSummary(memory, userProgress),
          activeBooksSummary: buildActiveBooksSummary(userProgress),
          skillMapSummary: buildSkillMapSummary(gymProgress),
        },
      });

      const profMsg: ProfessorChatMessage = {
        id: `p-${Date.now()}`,
        role: 'professor',
        text: reply,
        timestamp: new Date().toISOString(),
      };
      onUpdateMemory(appendConversationTurn(optimisticMemory, [profMsg]));
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No pudimos conectar con el Profesor en este momento.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[var(--culina-bg-canvas)] sm:items-center sm:justify-center sm:bg-black/60 sm:p-4 sm:backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="El Profesor de Culina"
    >
      <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--culina-bg-canvas)] sm:h-[88vh] sm:max-w-2xl sm:rounded-3xl sm:border sm:border-[var(--culina-border)] sm:shadow-2xl">
        {/* Top Editorial Mentor Header */}
        <header className="shrink-0 border-b border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-4 py-3.5 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <ProfessorAvatar size="md" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--culina-accent-primary)]">
                  Mentor culinario · Ciencia y criterio
                </p>
                <h2 className="truncate font-display text-xl font-semibold text-[var(--culina-text-primary)] sm:text-2xl">
                  El Profesor de Culina
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                ttsProvider.stop();
                onClose();
              }}
              aria-label="Cerrar estudio del Profesor"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Mode Tabs: Chat vs Pedagogical Notebook */}
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView('chat')}
              className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                activeView === 'chat'
                  ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                  : 'border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              <span>Conversación libre</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('notebook')}
              className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                activeView === 'notebook'
                  ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                  : 'border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
              }`}
            >
              <Brain className="h-4 w-4" />
              <span>Memoria pedagógica</span>
            </button>
          </div>
        </header>

        {activeView === 'chat' ? (
          <>
            {/* Conversation Stream */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
              {/* Welcome Card */}
              <div className="rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] p-4 sm:p-5">
                <p className="text-sm leading-relaxed text-[var(--culina-text-primary)]">
                  Acá podemos conversar sobre técnica, física y química de los alimentos, dudas de ingredientes, libros o tu evolución real. No regalo aprobaciones ni modifico evaluaciones formales: mi trabajo es que entiendas el porqué de cada paso.
                </p>
                {onOpenGym && (
                  <button
                    type="button"
                    onClick={() => {
                      ttsProvider.stop();
                      onClose();
                      onOpenGym();
                    }}
                    className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--culina-accent-primary)] hover:bg-[var(--culina-bg-surface)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Ir al Gimnasio Culinario</span>
                  </button>
                )}
              </div>

              {memory.conversationHistory.length === 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                    Consultas sugeridas para empezar
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {QUICK_FREE_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={isLoading}
                        onClick={() => void handleSend(prompt)}
                        className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3 text-left text-xs font-semibold leading-relaxed text-[var(--culina-text-primary)] transition-colors hover:border-[var(--culina-accent-primary)] hover:bg-[var(--culina-bg-surface)] sm:text-sm"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {memory.conversationHistory.map((msg) => {
                const isProf = msg.role === 'professor';
                const isSpeaking = speakingMsgId === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isProf ? 'items-start' : 'justify-end'}`}
                  >
                    {isProf && <ProfessorAvatar size="xs" className="mt-1" />}
                    <div
                      className={`max-w-[85%] rounded-3xl px-4 py-3.5 text-sm leading-relaxed sm:text-[15px] ${
                        isProf
                          ? 'border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] shadow-sm'
                          : 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>
                      {isProf && (
                        <div className="mt-2.5 flex items-center justify-between border-t border-[var(--culina-border)] pt-2">
                          <button
                            type="button"
                            onClick={() => handleToggleSpeak(msg.id, msg.text)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--culina-accent-primary)] hover:bg-[var(--culina-bg-accent-soft)]"
                          >
                            {isSpeaking ? (
                              <>
                                <Square className="h-3.5 w-3.5 fill-current" />
                                <span>Detener voz</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3.5 w-3.5" />
                                <span>Escuchar con tu voz</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-start gap-3">
                  <ProfessorAvatar size="xs" className="mt-1" />
                  <div className="inline-flex items-center gap-2 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3 text-sm text-[var(--culina-text-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--culina-accent-primary)]" />
                    <span>El Profesor está analizando tu consulta...</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] p-4 text-sm text-[var(--culina-accent-danger-text)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="shrink-0 border-t border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-4 py-3 pb-safe sm:px-6"
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Preguntá sobre técnicas, ciencia, ingredientes o libros..."
                  maxLength={1000}
                  disabled={isLoading}
                  className="min-h-[46px] flex-1 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-4 text-sm text-[var(--culina-text-primary)] placeholder:text-[var(--culina-text-muted)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  aria-label="Enviar consulta al Profesor"
                  className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-2xl bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] transition-colors hover:bg-[var(--culina-accent-primary-hover)] disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </>
        ) : (
          /* Pedagogical Memory View */
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
            <div className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                <CheckCircle2 className="h-5 w-5 text-[var(--culina-accent-primary)]" />
                <span>Técnicas y conocimientos demostrados</span>
              </h3>
              <p className="mt-1 text-xs text-[var(--culina-text-secondary)]">
                Lo que el Profesor registra a partir de tus lecciones, evaluaciones y prácticas del Gimnasio.
              </p>

              <div className="mt-4 space-y-2">
                {memory.masteredTechniques.map((tech) => (
                  <div
                    key={tech}
                    className="rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] px-3.5 py-2.5 text-sm font-medium text-[var(--culina-accent-primary)]"
                  >
                    {tech}
                  </div>
                ))}
                {memory.demonstratedKnowledge.map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3.5 py-2.5 text-sm text-[var(--culina-text-secondary)]"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-danger-soft)] p-5">
              <h3 className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                Errores frecuentes y puntos a reforzar
              </h3>
              {memory.frequentErrors.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--culina-text-secondary)]">
                  Todavía no acumulaste errores reiterados. A medida que practiques lecciones o experimentos, el Profesor anotará qué conceptos conviene reforzar.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {memory.frequentErrors.map((err) => (
                    <div
                      key={err.id}
                      className="rounded-2xl border border-[var(--culina-border-danger)] bg-[var(--culina-bg-elevated)] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[var(--culina-accent-danger-text)]">
                          {err.topic}
                        </span>
                        <span className="text-xs font-semibold text-[var(--culina-accent-danger-text)] tabular-nums">
                          {err.count} {err.count === 1 ? 'registro' : 'registros'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                        {err.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-5">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                <BookOpen className="h-5 w-5 text-[var(--culina-accent-gold-text)]" />
                <span>Seguimiento del método de enseñanza</span>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                Intervenciones pedagógicas completadas:{' '}
                <strong className="tabular-nums text-[var(--culina-text-primary)]">{memory.gapInterventionsCompleted}</strong> · Refuerzos entregados:{' '}
                <strong className="tabular-nums text-[var(--culina-text-primary)]">{memory.reinforcementsGiven.length}</strong>.
              </p>
              {memory.notes.length > 0 && (
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[var(--culina-text-secondary)]">
                  {memory.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
