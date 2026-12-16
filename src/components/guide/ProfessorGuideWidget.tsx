import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  ExternalLink,
  HelpCircle,
  Loader2,
  Lock,
  MessageCircle,
  Minimize2,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CULINA_TUTORIALS,
  getTutorialById,
  getTutorialReward,
} from '../../data/guideTutorialsData';
import {
  GuideAssistanceLevel,
  GuideAuthorizedAction,
  GuideChatMessage,
  GuideCompanionSuggestion,
  GuideLiveContextSnapshot,
  GuideMemoryState,
  GuideMode,
  GuideTutorialDefinition,
  ProfessorOperationMode,
} from '../../types/guide';
import {
  detectProfessorOperationMode,
  resolveLocalGuideAnswer,
} from '../../utils/guideKnowledge';
import {
  buildLiveGuideContextSummary,
  computeAdaptiveUserLevel,
  computeFamiliarityLabel,
  getCompanionRecommendations,
  SECTION_LABELS,
} from '../../utils/guideStorage';
import { askProfessorChat } from '../../utils/professorApi';
import { getCulinaTtsProvider } from '../../utils/tts/neuralTtsAdapter';
import { NarrationPreferences, SpeechSegment } from '../../utils/tts/types';
import { ProfessorAvatar } from '../ProfessorAvatar';
import { GuideSpotlightOverlay } from './GuideSpotlightOverlay';

interface ProfessorGuideWidgetProps {
  memory: GuideMemoryState;
  snapshot: GuideLiveContextSnapshot;
  pedagogicalSummary: string;
  activeBooksSummary: string;
  skillMapSummary: string;
  narrationPrefs: NarrationPreferences;
  isKitchenOpen: boolean;
  onSelectMode?: (mode: GuideMode) => void;
  onStartTutorial: (tutorialId: string) => void;
  onStepChange: (tutorialId: string, stepIndex: number) => void;
  onPauseTutorial: (tutorialId: string, stepIndex: number) => void;
  onCompleteTutorial: (tutorialId: string) => void;
  onSkipTutorial: (tutorialId: string) => void;
  onDismissSectionTip: () => void;
  onUpdatePreferences: (patch: Partial<GuideMemoryState['preferences']>) => void;
  onAppendChatMessage: (msg: GuideChatMessage) => void;
  onClearChatHistory: () => void;
  onExecuteAuthorizedAction: (action: GuideAuthorizedAction) => void;
  onOpenProfessorStudio: () => void;
}

const QUICK_QUESTIONS: { label: string; query: string }[] = [
  { label: 'Recorrido inicial', query: '¿Cómo funciona el recorrido inicial y sus recompensas?' },
  { label: 'Tema Cristo', query: '¿Cómo cambio el tema visual Cristo o los ornamentos?' },
  { label: '¿Cómo gano Culicoins?', query: '¿Cómo gano Culicoins y para qué sirven?' },
  { label: 'XP vs Prestigio', query: '¿Cuál es la diferencia entre XP y Prestigio Académico?' },
  { label: '¿Por qué se corta una salsa?', query: '¿Por qué se corta una emulsión o salsa y cómo se evita?' },
  { label: 'Cocina 3D', query: '¿Cómo funciona Mi Cocina 3D y sus niveles?' },
];

export const ProfessorGuideWidget: React.FC<ProfessorGuideWidgetProps> = ({
  memory,
  snapshot,
  pedagogicalSummary,
  activeBooksSummary,
  skillMapSummary,
  narrationPrefs,
  isKitchenOpen,
  onStartTutorial,
  onStepChange,
  onPauseTutorial,
  onCompleteTutorial,
  onSkipTutorial,
  onDismissSectionTip,
  onUpdatePreferences,
  onAppendChatMessage,
  onClearChatHistory,
  onExecuteAuthorizedAction,
  onOpenProfessorStudio,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<GuideMode>('aprender');
  const [activeTutorialId, setActiveTutorialId] = useState<string | null>(
    memory.lastActiveTutorialId || null
  );
  const [activeStepIdx, setActiveStepIdx] = useState<number>(
    memory.lastActiveStepIndex || 0
  );
  const [pendingConfirmation, setPendingConfirmation] =
    useState<GuideAuthorizedAction | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [lastOperationMode, setLastOperationMode] =
    useState<ProfessorOperationMode>('guia');
  const [actionDetectedNotice, setActionDetectedNotice] = useState<string | null>(null);
  const [tutorialAnswers, setTutorialAnswers] = useState<Record<string, number>>({});
  const [chatError, setChatError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [dismissedBannerSection, setDismissedBannerSection] = useState<string | null>(
    null
  );

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const isLocked = snapshot.isEvaluationLocked || snapshot.isTimedGameLocked;

  const adaptiveProfile = useMemo(
    () => computeAdaptiveUserLevel(snapshot, memory),
    [snapshot, memory]
  );

  const activeTutorial: GuideTutorialDefinition | null = useMemo(
    () => (activeTutorialId ? getTutorialById(activeTutorialId) || null : null),
    [activeTutorialId]
  );

  const activeStep = useMemo(() => {
    if (!activeTutorial) return null;
    return activeTutorial.steps[activeStepIdx] || activeTutorial.steps[0] || null;
  }, [activeTutorial, activeStepIdx]);

  const pausedTutorial: GuideTutorialDefinition | null = useMemo(() => {
    if (!memory.lastActiveTutorialId || activeTutorialId) return null;
    return getTutorialById(memory.lastActiveTutorialId) || null;
  }, [memory.lastActiveTutorialId, activeTutorialId]);

  const tutorialPathSections = useMemo(() => {
    const sectionOrder = ['inicio', 'libros', 'gimnasio', 'jugar', 'comunidad', 'perfil'] as const;
    return sectionOrder
      .map((section) => ({
        section,
        title: SECTION_LABELS[section],
        tutorials: sortedTutorials.filter((tutorial) => tutorial.section === section),
      }))
      .filter((group) => group.tutorials.length > 0);
  }, [sortedTutorials]);

  const companionSuggestions: GuideCompanionSuggestion[] = useMemo(
    () => getCompanionRecommendations(memory, snapshot),
    [memory, snapshot]
  );

  const firstVisitPrompt = useMemo(() => {
    if (
      isLocked ||
      isOpen ||
      !memory.preferences.autoSuggestionsEnabled ||
      memory.preferences.muted ||
      adaptiveProfile.level === 'recurrente' ||
      dismissedBannerSection === snapshot.currentSection
    ) {
      return null;
    }
    return companionSuggestions.find((s) => s.kind === 'first_visit') || null;
  }, [
    isLocked,
    isOpen,
    memory.preferences.autoSuggestionsEnabled,
    memory.preferences.muted,
    adaptiveProfile.level,
    dismissedBannerSection,
    snapshot.currentSection,
    companionSuggestions,
  ]);

  const familiarityLabel = useMemo(
    () => computeFamiliarityLabel(memory.familiarityScore),
    [memory.familiarityScore]
  );

  const sortedTutorials = useMemo(() => {
    const completedSet = new Set(memory.completedTutorialIds);
    return [...CULINA_TUTORIALS].sort((a, b) => {
      if (a.id === 'tut-recorrido-inicial' && !completedSet.has(a.id)) return -1;
      if (b.id === 'tut-recorrido-inicial' && !completedSet.has(b.id)) return 1;
      const aMatch = a.section === snapshot.currentSection ? 1 : 0;
      const bMatch = b.section === snapshot.currentSection ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      const aDone = completedSet.has(a.id) ? 1 : 0;
      const bDone = completedSet.has(b.id) ? 1 : 0;
      return aDone - bDone;
    });
  }, [memory.completedTutorialIds, snapshot.currentSection]);

  // Auto-pause active tutorial & close expanded window cleanly if evaluation/timed game starts
  useEffect(() => {
    if (isLocked && isOpen) {
      setIsOpen(false);
    }
  }, [isLocked, isOpen]);

  useEffect(() => {
    if (activeMode === 'consultar' && isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [memory.guideChatHistory.length, activeMode, isOpen]);

  // Stop speech when muted or closed
  useEffect(() => {
    if (memory.preferences.muted || !isOpen) {
      getCulinaTtsProvider().stop();
      setIsSpeaking(false);
    }
  }, [memory.preferences.muted, isOpen]);

  const handleOpenGuide = (preferredMode?: GuideMode) => {
    if (preferredMode) setActiveMode(preferredMode);
    setIsOpen(true);
    onUpdatePreferences({ minimized: false });
  };

  const handleMinimize = () => {
    if (activeTutorialId) {
      onPauseTutorial(activeTutorialId, activeStepIdx);
    }
    setIsOpen(false);
    onUpdatePreferences({ minimized: true });
  };

  const handlePauseTutorial = () => {
    if (activeTutorialId) {
      onPauseTutorial(activeTutorialId, activeStepIdx);
    }
    setActiveTutorialId(null);
    setIsOpen(false);
    onUpdatePreferences({ minimized: true });
  };

  const handleBeginTutorial = (tutorialId: string, startIndex = 0) => {
    setActiveTutorialId(tutorialId);
    setActiveStepIdx(startIndex);
    setActiveMode('aprender');
    setIsOpen(true);
    setPendingConfirmation(null);
    setActionDetectedNotice(null);
    if (startIndex > 0) {
      onStepChange(tutorialId, startIndex);
    } else {
      onStartTutorial(tutorialId);
    }
  };

  const handleNextStep = () => {
    if (!activeTutorial) return;
    if (activeStep?.knowledgeCheck && tutorialAnswers[activeStep.id] !== activeStep.knowledgeCheck.correctIndex) return;
    if (activeStepIdx < activeTutorial.steps.length - 1) {
      const next = activeStepIdx + 1;
      setActiveStepIdx(next);
      onStepChange(activeTutorial.id, next);
      setPendingConfirmation(null);
    } else {
      onCompleteTutorial(activeTutorial.id);
      setActiveTutorialId(null);
      setActiveStepIdx(0);
      setPendingConfirmation(null);
    }
  };

  const handlePrevStep = () => {
    if (!activeTutorial || activeStepIdx <= 0) return;
    const prev = activeStepIdx - 1;
    setActiveStepIdx(prev);
    onStepChange(activeTutorial.id, prev);
    setPendingConfirmation(null);
  };

  const handleSkipCurrentTutorial = () => {
    if (!activeTutorial) return;
    onSkipTutorial(activeTutorial.id);
    setActiveTutorialId(null);
    setActiveStepIdx(0);
    setPendingConfirmation(null);
  };

  // Auto-advance interactive tutorials when the user performs the requested real action
  useEffect(() => {
    if (!isOpen || isLocked || activeMode !== 'aprender' || !activeTutorial || !activeStep?.actionTrigger) {
      return;
    }

    const trigger = activeStep.actionTrigger;
    let advanceTimer: number | undefined;

    const triggerAutoAdvance = (label: string) => {
      setActionDetectedNotice(label);
      advanceTimer = window.setTimeout(() => {
        setActionDetectedNotice(null);
        if (activeStepIdx < activeTutorial.steps.length - 1) {
          const next = activeStepIdx + 1;
          setActiveStepIdx(next);
          onStepChange(activeTutorial.id, next);
          setPendingConfirmation(null);
        } else {
          onCompleteTutorial(activeTutorial.id);
          setActiveTutorialId(null);
          setActiveStepIdx(0);
          setPendingConfirmation(null);
        }
      }, 360);
    };

    if (trigger.type === 'enter_section' && trigger.section) {
      if (snapshot.currentSection === trigger.section) {
        triggerAutoAdvance(`Sección "${SECTION_LABELS[trigger.section]}" abierta ✓`);
        return () => {
          if (advanceTimer) window.clearTimeout(advanceTimer);
        };
      }
      return;
    }

    if (trigger.type === 'click_target' && trigger.targetKey) {
      const handleDomClick = (ev: MouseEvent) => {
        const el = ev.target as HTMLElement | null;
        if (!el) return;
        const matched = el.closest(`[data-guide-target="${trigger.targetKey}"]`);
        if (matched) {
          triggerAutoAdvance('Acción completada ✓');
        }
      };
      document.addEventListener('click', handleDomClick, true);
      return () => {
        if (advanceTimer) window.clearTimeout(advanceTimer);
        document.removeEventListener('click', handleDomClick, true);
      };
    }

    return () => {
      if (advanceTimer) window.clearTimeout(advanceTimer);
    };
  }, [
    isOpen,
    isLocked,
    activeMode,
    activeTutorial,
    activeStep,
    activeStepIdx,
    snapshot.currentSection,
    onStepChange,
    onCompleteTutorial,
  ]);

  const requestActionWithConfirmation = (action: GuideAuthorizedAction) => {
    if (action.kind === 'start_tutorial' && action.tutorialId) {
      handleBeginTutorial(action.tutorialId);
      return;
    }
    if (action.requiresConfirmation !== false) {
      setPendingConfirmation(action);
      return;
    }
    onExecuteAuthorizedAction(action);
  };

  const handleSpeakMessage = (msgId: string, text: string) => {
    if (memory.preferences.muted) return;
    const tts = getCulinaTtsProvider();
    if (isSpeaking) {
      tts.stop();
      setIsSpeaking(false);
      return;
    }
    if (!tts.isSupported()) return;

    const seg: SpeechSegment = {
      id: `guide-${msgId}`,
      text,
      section: 'tip',
      stepIndex: null,
      pauseAfterMs: 0,
    };

    setIsSpeaking(true);
    tts.speak(
      [seg],
      {
        voiceId: narrationPrefs.voiceId,
        rate: narrationPrefs.rate,
        speedPreset: narrationPrefs.speedPreset,
      },
      {
        onSegmentStart: () => {},
        onStateChange: (state) => {
          if (state === 'idle') setIsSpeaking(false);
        },
        onComplete: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      }
    );
  };

  const handleSendQuery = async (overrideQuery?: string) => {
    const trimmed = (overrideQuery ?? chatInput).trim();
    if (!trimmed || isSendingChat) return;

    if (isLocked) {
      onAppendChatMessage({
        id: `gm-${Date.now()}`,
        role: 'professor',
        text: 'Hay una evaluación o partida en curso. Cuando finalice, retomamos cualquier duda sobre Culina.',
        source: 'system_guard',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    if (!overrideQuery) setChatInput('');
    setChatError(null);

    const detectedMode = detectProfessorOperationMode(trimmed, snapshot);
    setLastOperationMode(detectedMode);

    const userMsg: GuideChatMessage = {
      id: `gu-${Date.now()}`,
      role: 'user',
      text: trimmed,
      source: 'local_knowledge',
      operationMode: detectedMode,
      timestamp: new Date().toISOString(),
    };
    onAppendChatMessage(userMsg);

    // 1. Try deterministic real-data knowledge first (zero Gemini cost for Modo Guía UI facts)
    const local = resolveLocalGuideAnswer(trimmed, snapshot, memory);
    if (local.handledLocally) {
      onAppendChatMessage({
        id: `gp-${Date.now() + 1}`,
        role: 'professor',
        text: local.text,
        source: 'local_knowledge',
        operationMode: local.operationMode,
        suggestedAction: local.suggestedAction,
        suggestedTutorialId: local.suggestedTutorialId,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // 2. Escalate culinary science (Modo Docente) or open strategy questions (Modo Guía) to Gemini live
    setIsSendingChat(true);
    try {
      const reply = await askProfessorChat({
        mode: detectedMode === 'docente' ? 'free' : 'guide',
        message: trimmed,
        context: {
          userName: snapshot.userName,
          currentSectionLabel: SECTION_LABELS[snapshot.currentSection],
          guideScreenContext: buildLiveGuideContextSummary(snapshot, memory),
          activeThemeName: snapshot.activeThemeName,
          adaptiveLevel: adaptiveProfile.label,
          preferredProfessorMode: detectedMode,
          pedagogicalSummary,
          activeBooksSummary,
          skillMapSummary,
        },
        history: memory.guideChatHistory.slice(-6).map((m) => ({
          role: m.role,
          text: m.text,
        })),
      });

      onAppendChatMessage({
        id: `gp-${Date.now() + 2}`,
        role: 'professor',
        text: reply,
        source: 'gemini_live',
        operationMode: detectedMode,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'No se pudo consultar al Profesor en este momento.'
      );
    } finally {
      setIsSendingChat(false);
    }
  };

  // Determine whether spotlight should highlight a real DOM target
  const showSpotlight = Boolean(
    isOpen &&
      !isLocked &&
      activeMode === 'aprender' &&
      activeStep?.targetKey
  );

  // Safe offset above mobile BottomNav (60px) and Kitchen Studio bottom bar
  const launcherBottomClass = isKitchenOpen
    ? 'bottom-4 right-3 md:bottom-5 md:right-5'
    : 'bottom-[82px] right-3 md:bottom-5 md:right-5';

  return (
    <>
      <GuideSpotlightOverlay
        visible={showSpotlight}
        targetKey={activeStep?.targetKey}
        stepTitle={activeStep?.title}
        arrowDirection={activeStep?.arrowDirection}
      />

      {/* Non-intrusive first-visit pill (never during locked evaluations/games or muted) */}
      {firstVisitPrompt && !isOpen && (
        <div
          role="status"
          className={`fixed z-[60] right-3 max-w-[290px] rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] p-3.5 shadow-[0_8px_24px_rgba(31,29,26,0.14)] md:right-5 ${
            isKitchenOpen ? 'bottom-16 md:bottom-20' : 'bottom-[128px] md:bottom-20'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <ProfessorAvatar size="xs" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                Acompañamiento · {SECTION_LABELS[snapshot.currentSection]}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[var(--culina-text-primary)]">
                {firstVisitPrompt.title}
              </p>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--culina-text-secondary)]">
                {firstVisitPrompt.message}
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                {firstVisitPrompt.tutorialId && (
                  <button
                    type="button"
                    onClick={() => handleBeginTutorial(firstVisitPrompt.tutorialId!)}
                    className="rounded-xl bg-[var(--culina-accent-primary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
                  >
                    Ver guía
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDismissedBannerSection(snapshot.currentSection);
                    onDismissSectionTip();
                  }}
                  className="rounded-xl px-2 py-1 text-[11px] font-semibold text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                >
                  Ahora no
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Floating Launcher */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => handleOpenGuide()}
          aria-label="Abrir Profesor Guía Interactivo"
          data-guide-target="guide-launcher"
          className={`fixed z-[60] ${launcherBottomClass} flex min-h-[66px] w-[174px] items-center gap-2.5 rounded-2xl border p-3 backdrop-blur-md ${
            isLocked
              ? 'border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] text-[var(--culina-text-secondary)]'
              : 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary-dark)] text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]'
          } shadow-[0_12px_30px_rgba(20,25,22,0.24)] ring-1 ring-white/10 transition-all duration-200 hover:-translate-y-1 active:scale-[0.97]`}
        >
          <span className="relative shrink-0">
            <ProfessorAvatar size="xs" className="!h-10 !w-10 !rounded-xl" />
            <span className={`absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-[var(--culina-accent-primary-dark)] ${isLocked ? "bg-amber-400" : "bg-emerald-400"}`} />
          </span>
          <div className="min-w-0 flex-1 text-left leading-tight">
            <span className="block text-[9px] font-bold uppercase tracking-[0.12em] opacity-75">
              Tu asistente
            </span>
            <span className="mt-0.5 block truncate text-xs font-extrabold">
              {isLocked ? 'Guía en pausa' : 'Profesor IA'}
            </span>
            {!isLocked && (
              <span className="mt-0.5 block truncate text-[10px] opacity-80">
                {SECTION_LABELS[snapshot.currentSection]} · Estoy acá
              </span>
            )}
          </div>
          {!isLocked &&
            companionSuggestions.length > 0 &&
            memory.preferences.autoSuggestionsEnabled &&
            !memory.preferences.muted && (
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-[var(--culina-bg-gold-soft)] ring-2 ring-[var(--culina-accent-primary)]"
              />
            )}
          {isLocked && <Lock className="h-3.5 w-3.5 text-[var(--culina-accent-gold-text)]" />}
        </button>
      )}

      {/* Expanded Floating Guide Window (stays anchored on current screen without navigating away) */}
      {isOpen && (
        <aside
          role="dialog"
          aria-label="Profesor Guía Interactivo de Culina"
          className={`fixed z-[65] ${launcherBottomClass} flex max-h-[76vh] w-[calc(100vw-24px)] max-w-[410px] flex-col overflow-hidden rounded-3xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] shadow-[0_18px_46px_rgba(31,29,26,0.24)]`}
        >
          {/* Compact Professor Header */}
          <header className="flex items-center justify-between gap-2 border-b border-[var(--culina-border)] bg-[var(--culina-accent-primary-dark)] px-4 py-3 text-[var(--culina-accent-on-primary)]">
            <div className="flex min-w-0 items-center gap-2.5">
              <ProfessorAvatar size="sm" className="!h-10 !w-10 !rounded-2xl" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-display text-base font-semibold text-[var(--culina-accent-on-primary)]">
                    Profesor Guía
                  </p>
                  <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-[var(--culina-accent-on-primary)] tabular-nums">
                    {memory.familiarityScore}%
                  </span>
                </div>
                <p className="truncate text-[11px] text-[var(--culina-accent-on-primary)]">
                  {SECTION_LABELS[snapshot.currentSection]} · {adaptiveProfile.label}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onUpdatePreferences({ muted: !memory.preferences.muted })
                }
                aria-label={
                  memory.preferences.muted
                    ? 'Activar avisos y voz del guía'
                    : 'Silenciar profesor guía'
                }
                title={
                  memory.preferences.muted
                    ? 'Guía silenciado (tocar para activar)'
                    : 'Silenciar profesor guía'
                }
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--culina-accent-on-primary)] hover:bg-white/15 hover:text-[var(--culina-accent-on-primary)]"
              >
                {memory.preferences.muted ? (
                  <VolumeX className="h-4 w-4 text-[var(--culina-accent-on-primary)]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={handleMinimize}
                aria-label="Minimizar Profesor Guía"
                title="Minimizar"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--culina-accent-on-primary)] hover:bg-white/15 hover:text-[var(--culina-accent-on-primary)]"
              >
                <Minimize2 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleMinimize}
                aria-label="Cerrar ventana del guía"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--culina-accent-on-primary)] hover:bg-white/15 hover:text-[var(--culina-accent-on-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Locked Evaluation / Timed Game Notice */}
          {isLocked ? (
            <div className="space-y-4 p-5 text-sm">
              <div className="flex items-start gap-3 rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-4">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--culina-accent-gold-text)]" />
                <div>
                  <p className="font-semibold text-[var(--culina-text-primary)]">
                    {snapshot.isEvaluationLocked
                      ? 'Evaluación formal en curso'
                      : 'Partida cronometrada en curso'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                    {snapshot.isEvaluationLocked
                      ? 'Por rigor académico, el Profesor Guía no brinda respuestas, pistas ni asistencia mientras estés rindiendo un examen o certificación.'
                      : 'El Profesor Guía permanece en pausa durante el juego para no tapar tus decisiones ni interrumpir el tiempo.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleMinimize}
                className="w-full min-h-[42px] rounded-xl bg-[var(--culina-accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
              >
                Volver a mi actividad
              </button>
            </div>
          ) : (
            <>
              {/* 3 Assistance Mode Tabs */}
              <nav
                aria-label="Modalidades del Profesor Guía"
                className="grid grid-cols-3 gap-1 border-b border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] p-1.5"
              >
                {(
                  [
                    { id: 'aprender', label: 'Aprender', icon: BookOpen },
                    { id: 'consultar', label: 'Consultar', icon: HelpCircle },
                    { id: 'acompanar', label: 'Acompañar', icon: Compass },
                  ] as {
                    id: GuideMode;
                    label: string;
                    icon: React.ComponentType<{ className?: string }>;
                  }[]
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveMode(tab.id)}
                      className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] shadow-xs'
                          : 'text-[var(--culina-text-secondary)] hover:bg-[var(--culina-bg-elevated)] hover:text-[var(--culina-text-primary)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Explicit Confirmation Banner before any state-changing/navigation action */}
              {pendingConfirmation && (
                <div className="border-b border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] px-4 py-3 text-xs">
                  <p className="font-bold text-[var(--culina-accent-gold-text)]">
                    Confirmar acción sugerida
                  </p>
                  <p className="mt-0.5 text-[var(--culina-text-secondary)]">
                    ¿Querés que te lleve a &ldquo;{pendingConfirmation.label}&rdquo;? No se realizarán compras ni cambios en tu perfil.
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const action = pendingConfirmation;
                        setPendingConfirmation(null);
                        onExecuteAuthorizedAction(action);
                      }}
                      className="rounded-xl bg-[var(--culina-accent-primary)] px-3 py-1.5 text-[11px] font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
                    >
                      Confirmar: {pendingConfirmation.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingConfirmation(null)}
                      className="rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--culina-text-secondary)]"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-4">
                {/* MODE 1: APRENDER (Step-by-step interactive tutorials) */}
                {activeMode === 'aprender' && (
                  <div className="space-y-4">
                    {activeTutorial && activeStep ? (
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTutorialId(null);
                              setActiveStepIdx(0);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Todos los tutoriales</span>
                          </button>

                          <span className="text-[11px] font-bold text-[var(--culina-accent-primary)] tabular-nums">
                            Paso {activeStepIdx + 1} / {activeTutorial.steps.length}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                            <span>Tu recorrido</span>
                            <span>{Math.round(((activeStepIdx + 1) / activeTutorial.steps.length) * 100)}% completado</span>
                          </div>
                          <div className="flex gap-1.5" aria-label={`Progreso: paso ${activeStepIdx + 1} de ${activeTutorial.steps.length}`}>
                            {activeTutorial.steps.map((step, index) => (
                              <div key={step.id} className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
                                <div className={`h-full rounded-full transition-all duration-300 ${index <= activeStepIdx ? 'w-full bg-[var(--culina-accent-primary)]' : 'w-0'}`} />
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="relative overflow-hidden rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-canvas)] p-4 space-y-3 shadow-sm">
                          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--culina-accent-primary)] via-[var(--culina-accent-gold-text)] to-transparent" />
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <p className="text-[10px] font-extrabold uppercase tracking-wide text-[var(--culina-accent-primary)]">
                              {activeTutorial.shortTitle || activeTutorial.title}
                            </p>
                            <span className="shrink-0 rounded-full bg-[var(--culina-bg-accent-soft)] px-2 py-1 text-[9px] font-bold text-[var(--culina-accent-primary-dark)]">MICROLECCIÓN</span>
                          </div>
                          <h3 className="font-display text-lg font-semibold leading-snug text-[var(--culina-text-primary)]">
                            {activeStep.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                            {activeStep.explanation}
                          </p>

                          {activeStep.actionTrigger && (
                            <div className="rounded-xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--culina-accent-gold-text)]">
                              {actionDetectedNotice || activeStep.actionTrigger.instructionLabel}
                            </div>
                          )}

                          {activeStep.knowledgeCheck && (
                            <div className="space-y-2.5 rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] p-3">
                              <div className="flex items-center gap-2">
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary-dark)]">
                                  <Sparkles className="h-4 w-4" />
                                </span>
                                <p className="text-xs font-extrabold text-[var(--culina-text-primary)]">Comprobá lo aprendido</p>
                              </div>
                              <p className="text-xs font-semibold leading-relaxed text-[var(--culina-text-primary)]">{activeStep.knowledgeCheck.question}</p>
                              <div className="space-y-2">
                                {activeStep.knowledgeCheck.options.map((option, index) => {
                                  const selected = tutorialAnswers[activeStep.id] === index;
                                  const answeredCorrectly = tutorialAnswers[activeStep.id] === activeStep.knowledgeCheck!.correctIndex;
                                  const isCorrectOption = index === activeStep.knowledgeCheck!.correctIndex;
                                  return (
                                    <button
                                      key={option}
                                      type="button"
                                      onClick={() => setTutorialAnswers((previous) => ({ ...previous, [activeStep.id]: index }))}
                                      className={`w-full rounded-xl border px-3 py-2.5 text-left text-[11px] font-semibold transition-colors ${
                                        selected && isCorrectOption
                                          ? 'border-emerald-500 bg-emerald-500/10 text-[var(--culina-text-primary)]'
                                          : selected
                                          ? 'border-amber-500 bg-amber-500/10 text-[var(--culina-text-primary)]'
                                          : 'border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] text-[var(--culina-text-secondary)] hover:border-[var(--culina-accent-primary)]'
                                      }`}
                                    >
                                      <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full border border-current text-[9px]">{String.fromCharCode(65 + index)}</span>
                                      {option}
                                    </button>
                                  );
                                })}
                              </div>
                              {tutorialAnswers[activeStep.id] !== undefined && (
                                <div role="status" className={`rounded-xl p-2.5 text-[11px] leading-relaxed ${
                                  tutorialAnswers[activeStep.id] === activeStep.knowledgeCheck.correctIndex
                                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-amber-500/10 text-[var(--culina-accent-gold-text)]'
                                }`}>
                                  <strong>{tutorialAnswers[activeStep.id] === activeStep.knowledgeCheck.correctIndex ? '¡Muy bien!' : 'Casi. Volvé a intentarlo.'}</strong>
                                  {tutorialAnswers[activeStep.id] === activeStep.knowledgeCheck.correctIndex && <span> {activeStep.knowledgeCheck.explanation}</span>}
                                </div>
                              )}
                            </div>
                          )}

                          {activeStep.detailNote &&
                            (adaptiveProfile.level === 'principiante' ||
                              memory.preferences.assistanceLevel === 'detallado') && (
                              <p className="rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-2.5 text-[11px] leading-relaxed text-[var(--culina-text-secondary)]">
                                <strong className="text-[var(--culina-text-primary)]">Paso a paso detallado: </strong>
                                {activeStep.detailNote}
                              </p>
                            )}

                          {activeStep.advancedTip &&
                            adaptiveProfile.level === 'avanzado' && (
                              <p className="rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)] p-2.5 text-[11px] leading-relaxed text-[var(--culina-accent-primary-dark)]">
                                <strong>Consejo avanzado: </strong>
                                {activeStep.advancedTip}
                              </p>
                            )}

                          {memory.preferences.assistanceLevel !== 'esencial' &&
                            adaptiveProfile.level !== 'recurrente' && (
                              <div className="rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]/65 p-2.5 text-[11px] leading-relaxed text-[var(--culina-accent-primary-dark)]">
                                <strong>Ejemplo práctico: </strong>
                                {activeStep.practicalExample}
                              </div>
                            )}

                          {activeStep.authorizedAction && (
                            <button
                              type="button"
                              onClick={() =>
                                requestActionWithConfirmation(activeStep.authorizedAction!)
                              }
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--culina-accent-primary)] bg-[var(--culina-bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--culina-accent-primary-dark)] hover:bg-[var(--culina-bg-accent-soft)]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>{activeStep.authorizedAction.label}</span>
                            </button>
                          )}

                          {activeTutorial.reward && (
                            <div className="flex items-center justify-between gap-2 border-t border-[var(--culina-border)] pt-2 text-[10px] font-semibold text-[var(--culina-accent-gold-text)]">
                              <span className="inline-flex items-center gap-1">
                                <Trophy className="h-3 w-3" />
                                Recompensa: {activeTutorial.reward.summaryLabel}
                              </span>
                              <span>0 Prestigio</span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            disabled={activeStepIdx === 0}
                            onClick={handlePrevStep}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--culina-text-secondary)] disabled:opacity-45"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Anterior</span>
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handlePauseTutorial}
                              className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                            >
                              <PauseCircle className="h-3.5 w-3.5" />
                              <span>Pausar</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleSkipCurrentTutorial}
                              className="px-2 py-1.5 text-[11px] font-semibold text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]"
                            >
                              Omitir
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={Boolean(activeStep.knowledgeCheck && tutorialAnswers[activeStep.id] !== activeStep.knowledgeCheck.correctIndex)}
                            onClick={handleNextStep}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[var(--culina-accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <span>
                              {activeStep.knowledgeCheck && tutorialAnswers[activeStep.id] !== activeStep.knowledgeCheck.correctIndex
                                ? 'Respondé para seguir'
                                : activeStepIdx === activeTutorial.steps.length - 1
                                ? 'Finalizar'
                                : 'Siguiente'}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {pausedTutorial && (
                          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-gold-soft)] p-3 text-xs">
                            <div className="min-w-0">
                              <p className="font-bold text-[var(--culina-accent-gold-text)]">
                                Recorrido pausado · Paso {(memory.lastActiveStepIndex || 0) + 1}/{pausedTutorial.steps.length}
                              </p>
                              <p className="truncate font-semibold text-[var(--culina-text-primary)]">
                                {pausedTutorial.title}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleBeginTutorial(
                                  pausedTutorial.id,
                                  memory.lastActiveStepIndex || 0
                                )
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--culina-accent-primary)] px-3 py-1.5 text-[11px] font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                              <span>Retomar</span>
                            </button>
                          </div>
                        )}

                        <section className="space-y-3">
                          <div className="flex items-end justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[var(--culina-accent-primary)]">Tu aventura en Culina</p>
                              <h3 className="font-display text-base font-semibold text-[var(--culina-text-primary)]">
                                Camino de aprendizaje
                              </h3>
                              <p className="text-[11px] text-[var(--culina-text-secondary)]">
                                {memory.completedTutorialIds.length} de {CULINA_TUTORIALS.length} misiones completadas
                              </p>
                            </div>
                            <div className="rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] px-2.5 py-1.5 text-right">
                              <p className="text-lg font-extrabold leading-none text-[var(--culina-accent-primary)] tabular-nums">
                                {Math.round((memory.completedTutorialIds.length / Math.max(1, CULINA_TUTORIALS.length)) * 100)}%
                              </p>
                              <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-[var(--culina-text-secondary)]">Progreso</p>
                            </div>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-[var(--culina-bg-surface)]">
                            <div
                              className="h-full rounded-full bg-[var(--culina-accent-primary)] transition-all duration-500"
                              style={{ width: `${(memory.completedTutorialIds.length / Math.max(1, CULINA_TUTORIALS.length)) * 100}%` }}
                            />
                          </div>
                        </section>

                        {tutorialPathSections.map((group, groupIndex) => {
                          const completedInGroup = group.tutorials.filter((tutorial) =>
                            memory.completedTutorialIds.includes(tutorial.id)
                          ).length;
                          const nextTutorial = group.tutorials.find((tutorial) =>
                            !memory.completedTutorialIds.includes(tutorial.id)
                          );
                          return (
                            <section key={group.section} className="relative space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]">
                                    {groupIndex === 0 ? <Compass className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                                  </span>
                                  <div>
                                    <h4 className="text-xs font-extrabold text-[var(--culina-text-primary)]">Unidad {groupIndex + 1} · {group.title}</h4>
                                    <p className="text-[10px] text-[var(--culina-text-secondary)]">
                                      {completedInGroup}/{group.tutorials.length} misiones
                                    </p>
                                  </div>
                                </div>
                                {completedInGroup === group.tutorials.length && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--culina-accent-primary)]">
                                    <CheckCircle2 className="h-3.5 w-3.5" /> Unidad completa
                                  </span>
                                )}
                              </div>

                              <div className="relative ml-4 space-y-2 border-l-2 border-dashed border-[var(--culina-border-accent)] py-1 pl-5">
                                {group.tutorials.map((tut) => {
                                  const isDone = memory.completedTutorialIds.includes(tut.id);
                                  const isRewarded = memory.rewardedTutorialIds.includes(tut.id);
                                  const reward = getTutorialReward(tut.id);
                                  const isHere = tut.section === snapshot.currentSection;
                                  const isNext = nextTutorial?.id === tut.id;
                                  return (
                                    <button
                                      key={tut.id}
                                      type="button"
                                      onClick={() => handleBeginTutorial(tut.id)}
                                      className={`relative flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--culina-accent-primary)] ${
                                        isNext
                                          ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] shadow-sm'
                                          : isDone
                                          ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-elevated)]'
                                          : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)]'
                                      }`}
                                    >
                                      <span className={`absolute -left-[29px] flex h-7 w-7 items-center justify-center rounded-full border-2 bg-[var(--culina-bg-canvas)] ${
                                        isDone
                                          ? 'border-[var(--culina-accent-primary)] text-[var(--culina-accent-primary)]'
                                          : isNext
                                          ? 'border-[var(--culina-accent-primary)] text-[var(--culina-accent-primary)]'
                                          : 'border-[var(--culina-border)] text-[var(--culina-text-muted)]'
                                      }`}>
                                        {isDone ? <CheckCircle2 className="h-4 w-4" /> : <span className="text-[10px] font-extrabold">{group.tutorials.indexOf(tut) + 1}</span>}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="text-[9px] font-bold uppercase tracking-wide text-[var(--culina-text-secondary)]">{tut.categoryLabel} · {tut.steps.length} pasos</span>
                                          {isNext && (
                                            <span className="rounded-md bg-[var(--culina-accent-primary)] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[var(--culina-accent-on-primary)]">Continuar</span>
                                          )}
                                          {isHere && !isNext && (
                                            <span className="rounded-md bg-[var(--culina-bg-accent-soft)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--culina-accent-primary-dark)]">Sección actual</span>
                                          )}
                                        </div>
                                        <p className="mt-0.5 text-xs font-bold text-[var(--culina-text-primary)]">{tut.shortTitle || tut.title}</p>
                                        <p className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed text-[var(--culina-text-secondary)]">{tut.summary}</p>
                                        {!isRewarded && (
                                          <p className="mt-1 text-[10px] font-semibold text-[var(--culina-accent-gold-text)]">Recompensa: {reward.summaryLabel}</p>
                                        )}
                                      </div>
                                      <span className="shrink-0">
                                        {isDone ? (
                                          <span className="text-[10px] font-bold text-[var(--culina-accent-primary)]">Repetir</span>
                                        ) : (
                                          <ChevronRight className="h-4 w-4 text-[var(--culina-text-secondary)]" />
                                        )}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </section>
                          );
                        })}
                      </>
                    )}
                  </div>
                )}

                {/* MODE 2: CONSULTAR (Local QA + Gemini Live Guide) */}
                {activeMode === 'consultar' && (
                  <div className="flex h-full flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[var(--culina-text-secondary)]">
                        Detección automática de contexto:
                      </span>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                          lastOperationMode === 'docente'
                            ? 'bg-[var(--culina-bg-gold-soft)] text-[var(--culina-accent-gold-text)] border border-[var(--culina-border-gold)]'
                            : 'bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary-dark)] border border-[var(--culina-border-accent)]'
                        }`}
                      >
                        {lastOperationMode === 'docente'
                          ? 'Modo Docente (Gastronomía)'
                          : 'Modo Guía (Culina)'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_QUESTIONS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => void handleSendQuery(item.query)}
                          className="rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    <div className="min-h-[160px] max-h-[260px] flex-1 space-y-2.5 overflow-y-auto rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] p-3">
                      {memory.guideChatHistory.length === 0 ? (
                        <div className="space-y-2 text-xs leading-relaxed text-[var(--culina-text-secondary)]">
                          <p className="font-semibold text-[var(--culina-text-primary)]">
                            Preguntame sobre Culina o sobre gastronomía:
                          </p>
                          <p>
                            Detecto automáticamente si necesitás <strong>Modo Guía</strong> (XP {snapshot.xp}, Prestigio {snapshot.academicPrestige}, Culicoins {snapshot.culicoins}, Cocina 3D o Tema {snapshot.activeThemeName}) o <strong>Modo Docente</strong> (ciencia culinaria, técnicas y cocciones).
                          </p>
                        </div>
                      ) : (
                        memory.guideChatHistory.map((msg) => (
                          <div
                            key={msg.id}
                            className={`rounded-2xl p-3 text-xs leading-relaxed ${
                              msg.role === 'user'
                                ? 'ml-6 bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                                : 'mr-4 border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)]'
                            }`}
                          >
                            {msg.role === 'professor' && msg.operationMode && (
                              <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[var(--culina-text-muted)]">
                                {msg.operationMode === 'docente'
                                  ? 'Modo Docente · Gastronomía'
                                  : 'Modo Guía · Culina'}
                              </p>
                            )}
                            <p className="whitespace-pre-line">{msg.text}</p>
                            {msg.role === 'professor' && (
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                {!memory.preferences.muted && (
                                  <button
                                    type="button"
                                    onClick={() => handleSpeakMessage(msg.id, msg.text)}
                                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--culina-accent-primary)] hover:underline"
                                  >
                                    <Volume2 className="h-3 w-3" />
                                    <span>Escuchar</span>
                                  </button>
                                )}
                                {msg.suggestedTutorialId && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleBeginTutorial(msg.suggestedTutorialId!)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--culina-bg-accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--culina-accent-primary-dark)]"
                                  >
                                    <BookOpen className="h-3 w-3" />
                                    <span>Ver tutorial</span>
                                  </button>
                                )}
                                {msg.suggestedAction && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      requestActionWithConfirmation(msg.suggestedAction!)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--culina-border-accent)] bg-[var(--culina-bg-canvas)] px-2 py-0.5 text-[10px] font-bold text-[var(--culina-accent-primary-dark)]"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    <span>{msg.suggestedAction.label}</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                      {isSendingChat && (
                        <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3 py-2 text-xs text-[var(--culina-text-secondary)]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--culina-accent-primary)]" />
                          <span>El Profesor está consultando el estado de Culina...</span>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {chatError && (
                      <p className="rounded-xl bg-[var(--culina-bg-danger-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--culina-accent-danger-text)]">
                        {chatError}
                      </p>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSendQuery();
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Preguntá cómo funciona Culina..."
                        maxLength={400}
                        className="h-10 flex-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-3 text-xs text-[var(--culina-text-primary)] placeholder:text-[var(--culina-text-muted)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!chatInput.trim() || isSendingChat}
                        aria-label="Enviar consulta"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)] disabled:opacity-45"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>

                    <div className="flex items-center justify-between border-t border-[var(--culina-border)] pt-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          requestActionWithConfirmation({
                            kind: 'open_professor_studio',
                            label: 'Abrir Estudio Científico del Profesor',
                            requiresConfirmation: true,
                          })
                        }
                        className="inline-flex items-center gap-1 font-semibold text-[var(--culina-accent-primary)] hover:underline"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>¿Duda de cocina o ciencia? Ir al Estudio</span>
                      </button>

                      {memory.guideChatHistory.length > 0 && (
                        <button
                          type="button"
                          onClick={onClearChatHistory}
                          className="text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]"
                        >
                          Limpiar
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* MODE 3: ACOMPAÑAMIENTO (Suggestions, familiarity & guide preferences) */}
                {activeMode === 'acompanar' && (
                  <div className="space-y-4">
                    {/* Familiarity Card */}
                    <section className="rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)]/55 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[var(--culina-accent-primary-dark)]">
                          Dominio de la plataforma · {familiarityLabel}
                        </p>
                        <span className="text-xs font-bold text-[var(--culina-accent-primary)] tabular-nums">
                          {memory.familiarityScore}%
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--culina-bg-elevated)]">
                        <div
                          className="h-full rounded-full bg-[var(--culina-accent-primary)] transition-all"
                          style={{ width: `${Math.max(5, memory.familiarityScore)}%` }}
                        />
                      </div>
                      <p className="mt-2 text-[11px] text-[var(--culina-text-secondary)] tabular-nums">
                        {memory.completedTutorialIds.length}/{CULINA_TUTORIALS.length} tutoriales completados · {memory.visitedSections.length} secciones exploradas
                      </p>
                    </section>

                    {/* Companion Suggestions */}
                    <section className="space-y-2">
                      <h3 className="font-display text-sm font-semibold text-[var(--culina-text-primary)]">
                        Sugerencias para vos ahora
                      </h3>

                      {companionSuggestions.length === 0 ? (
                        <div className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] p-3.5 text-xs text-[var(--culina-text-secondary)]">
                          Ya conocés lo esencial de esta sección. Podés repetir cualquier tutorial desde la pestaña Aprender cuando quieras.
                        </div>
                      ) : (
                        companionSuggestions.map((sug) => (
                          <div
                            key={sug.id}
                            className="rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-3.5 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-[var(--culina-text-primary)]">
                                {sug.title}
                              </p>
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--culina-accent-gold-text)]" />
                            </div>
                            <p className="text-[11px] leading-relaxed text-[var(--culina-text-secondary)]">
                              {sug.message}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              {sug.tutorialId && (
                                <button
                                  type="button"
                                  onClick={() => handleBeginTutorial(sug.tutorialId!)}
                                  className="rounded-xl bg-[var(--culina-accent-primary)] px-3 py-1.5 text-[11px] font-semibold text-[var(--culina-accent-on-primary)] hover:bg-[var(--culina-accent-primary-hover)]"
                                >
                                  Ver tutorial
                                </button>
                              )}
                              {sug.action && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    requestActionWithConfirmation(sug.action!)
                                  }
                                  className="rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--culina-text-primary)]"
                                >
                                  {sug.action.label}
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </section>

                    {/* User Controls & Preferences */}
                    <section className="space-y-2.5 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] p-3.5">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--culina-text-secondary)]">
                        Preferencias del guía
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePreferences({
                            autoSuggestionsEnabled:
                              !memory.preferences.autoSuggestionsEnabled,
                          })
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--culina-text-primary)]"
                      >
                        <span className="inline-flex items-center gap-2">
                          {memory.preferences.autoSuggestionsEnabled ? (
                            <Bell className="h-3.5 w-3.5 text-[var(--culina-accent-primary)]" />
                          ) : (
                            <BellOff className="h-3.5 w-3.5 text-[var(--culina-text-muted)]" />
                          )}
                          <span>Sugerencias automáticas</span>
                        </span>
                        <span
                          className={
                            memory.preferences.autoSuggestionsEnabled
                              ? 'text-[var(--culina-accent-primary)]'
                              : 'text-[var(--culina-text-muted)]'
                          }
                        >
                          {memory.preferences.autoSuggestionsEnabled
                            ? 'Activadas'
                            : 'Desactivadas'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePreferences({ muted: !memory.preferences.muted })
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--culina-text-primary)]"
                      >
                        <span className="inline-flex items-center gap-2">
                          {memory.preferences.muted ? (
                            <VolumeX className="h-3.5 w-3.5 text-[var(--culina-accent-danger-text)]" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5 text-[var(--culina-accent-primary)]" />
                          )}
                          <span>Silenciar profesor guía</span>
                        </span>
                        <span
                          className={
                            memory.preferences.muted
                              ? 'text-[var(--culina-accent-danger-text)]'
                              : 'text-[var(--culina-accent-primary)]'
                          }
                        >
                          {memory.preferences.muted ? 'Silenciado' : 'Activo'}
                        </span>
                      </button>

                      <div className="space-y-1.5 pt-1">
                        <p className="text-[11px] font-semibold text-[var(--culina-text-secondary)]">
                          Nivel de detalle de explicaciones:
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: 'esencial', label: 'Esencial' },
                              { id: 'equilibrado', label: 'Equilibrado' },
                              { id: 'detallado', label: 'Detallado' },
                            ] as { id: GuideAssistanceLevel; label: string }[]
                          ).map((lvl) => (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() =>
                                onUpdatePreferences({ assistanceLevel: lvl.id })
                              }
                              className={`rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                                memory.preferences.assistanceLevel === lvl.id
                                  ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-secondary)]'
                              }`}
                            >
                              {lvl.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-[var(--culina-border)] pt-2.5">
                        <button
                          type="button"
                          onClick={() => setActiveMode('aprender')}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--culina-accent-primary)] hover:underline"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Repetir tutoriales</span>
                        </button>
                        <button
                          type="button"
                          onClick={onOpenProfessorStudio}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
                        >
                          <span>Estudio culinario</span>
                          <ChevronDown className="h-3 w-3 -rotate-90" />
                        </button>
                      </div>
                    </section>

                    {/* Permissions & Safety Guarantee */}
                    <div className="flex items-start gap-2 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-3 text-[11px] leading-relaxed text-[var(--culina-text-secondary)]">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--culina-accent-primary)]" />
                      <span>
                        El guía nunca gasta Culicoins, no cambia tu perfil ni altera exámenes. Cualquier acción fuera de esta ventana requiere tu confirmación.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </aside>
      )}
    </>
  );
};
