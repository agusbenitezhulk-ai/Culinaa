import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Play,
  Plus,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { AsyncChallengeDefinition } from '../data/asyncChallengesData';
import { CATEGORY_LABELS } from '../data/culinaData';
import { AcademyState } from '../types/academy';
import {
  CategoryId,
  CommunityChannel,
  CommunityQuestion,
  CommunityRecipe,
  Lesson,
  Recipe,
  UserProgress,
} from '../types/culina';
import { CompetitiveHubPanel } from './CompetitiveHubPanel';

interface CommunityViewProps {
  channels: CommunityChannel[];
  userName: string;
  userProgress: UserProgress;
  academyState: AcademyState;
  soundEnabled: boolean;
  answeredQuestionIds: string[];
  completedLessonIds: string[];
  onToggleJoinChannel: (channelId: string) => void;
  onCreateChannel: (channel: CommunityChannel) => void;
  onAddRecipeToChannel: (channelId: string, recipe: CommunityRecipe) => void;
  onAddQuestionToChannel: (channelId: string, question: CommunityQuestion) => void;
  onAddLessonToChannel: (channelId: string, lesson: Lesson) => void;
  onAnswerQuestion: (questionId: string, isCorrect: boolean) => void;
  onStartLesson: (lesson: Lesson) => void;
  onOpenCommunityRecipe: (recipe: Recipe) => void;
  onTogglePublicRankingOptIn: () => void;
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

type ChannelTab = 'recetas' | 'preguntas' | 'lecciones';
type FilterMode = 'all' | 'joined';

const CATEGORY_OPTIONS: CategoryId[] = [
  'argentina',
  'italiana',
  'mexicana',
  'reposteria',
  'panaderia',
  'saludable',
];

export const CommunityView: React.FC<CommunityViewProps> = ({
  channels,
  userName,
  userProgress,
  academyState,
  soundEnabled,
  answeredQuestionIds,
  completedLessonIds,
  onToggleJoinChannel,
  onCreateChannel,
  onAddRecipeToChannel,
  onAddQuestionToChannel,
  onAddLessonToChannel,
  onAnswerQuestion,
  onStartLesson,
  onOpenCommunityRecipe,
  onTogglePublicRankingOptIn,
  onCompleteAsyncChallenge,
}) => {
  const [communitySubTab, setCommunitySubTab] = useState<'canales' | 'competitivo'>('canales');
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [channelTab, setChannelTab] = useState<ChannelTab>('recetas');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create Channel form state
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelDesc, setNewChannelDesc] = useState('');
  const [newChannelCat, setNewChannelCat] = useState<CategoryId>('argentina');

  // Add Recipe inside channel
  const [showAddRecipe, setShowAddRecipe] = useState(false);
  const [recTitle, setRecTitle] = useState('');
  const [recDesc, setRecDesc] = useState('');
  const [recTime, setRecTime] = useState('25');
  const [recIngredients, setRecIngredients] = useState('');
  const [recSteps, setRecSteps] = useState('');

  // Add Question inside channel
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [qText, setQText] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qExplanation, setQExplanation] = useState('');

  // Add Lesson inside channel
  const [showAddLesson, setShowAddLesson] = useState(false);
  const [lesTitle, setLesTitle] = useState('');
  const [lesSubtitle, setLesSubtitle] = useState('');
  const [lesPrompt, setLesPrompt] = useState('');
  const [lesOpt1, setLesOpt1] = useState('');
  const [lesOpt2, setLesOpt2] = useState('');
  const [lesOpt3, setLesOpt3] = useState('');
  const [lesCorrectIdx, setLesCorrectIdx] = useState(0);
  const [lesExplanation, setLesExplanation] = useState('');

  const [localQuestionSelections, setLocalQuestionSelections] = useState<Record<string, number>>({});

  const selectedChannel = useMemo(
    () => channels.find((c) => c.id === selectedChannelId) || null,
    [channels, selectedChannelId]
  );

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return channels.filter((ch) => {
      if (filterMode === 'joined' && !ch.isJoined) return false;
      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.description.toLowerCase().includes(q) ||
        CATEGORY_LABELS[ch.category].toLowerCase().includes(q)
      );
    });
  }, [channels, filterMode, searchQuery]);

  const handleCreateChannelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim() || !newChannelDesc.trim()) return;
    const created: CommunityChannel = {
      id: `ch-${Date.now()}`,
      name: newChannelName.trim(),
      description: newChannelDesc.trim(),
      category: newChannelCat,
      authorName: userName,
      memberCount: 1,
      isJoined: true,
      recipes: [],
      questions: [],
      lessons: [],
      createdAt: 'Recién creado',
    };
    onCreateChannel(created);
    setNewChannelName('');
    setNewChannelDesc('');
    setShowCreateChannel(false);
    setSelectedChannelId(created.id);
  };

  const handleAddRecipeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChannel || !recTitle.trim() || !recIngredients.trim() || !recSteps.trim()) {
      return;
    }
    const newRecipe: CommunityRecipe = {
      id: `cr-${Date.now()}`,
      authorName: userName,
      title: recTitle.trim(),
      prepTimeMin: Math.max(5, Number(recTime) || 20),
      servings: 4,
      description: recDesc.trim() || 'Receta compartida por la comunidad Culina.',
      ingredients: recIngredients
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      steps: recSteps
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      createdAt: 'Ahora',
    };
    onAddRecipeToChannel(selectedChannel.id, newRecipe);
    setRecTitle('');
    setRecDesc('');
    setRecIngredients('');
    setRecSteps('');
    setShowAddRecipe(false);
  };

  const handleAddQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChannel || !qText.trim() || !qOpt1.trim() || !qOpt2.trim()) return;
    const options = [qOpt1.trim(), qOpt2.trim(), qOpt3.trim()].filter(Boolean);
    const created: CommunityQuestion = {
      id: `cq-${Date.now()}`,
      authorName: userName,
      question: qText.trim(),
      options,
      correctIndex: Math.min(qCorrectIdx, options.length - 1),
      explanation:
        qExplanation.trim() || 'Buen punto culinario aportado por la comunidad.',
      createdAt: 'Ahora',
    };
    onAddQuestionToChannel(selectedChannel.id, created);
    setQText('');
    setQOpt1('');
    setQOpt2('');
    setQOpt3('');
    setQExplanation('');
    setShowAddQuestion(false);
  };

  const handleAddLessonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !selectedChannel ||
      !lesTitle.trim() ||
      !lesPrompt.trim() ||
      !lesOpt1.trim() ||
      !lesOpt2.trim()
    ) {
      return;
    }
    const options = [lesOpt1.trim(), lesOpt2.trim(), lesOpt3.trim()].filter(Boolean);
    const newLesson: Lesson = {
      id: `cl-${Date.now()}`,
      bookId: 'community',
      title: lesTitle.trim(),
      subtitle: lesSubtitle.trim() || `Lección de comunidad por ${userName}`,
      category: selectedChannel.category,
      xpReward: 25,
      estimatedMinutes: 2,
      exercises: [
        {
          id: `cex-${Date.now()}`,
          type: 'multiple_choice',
          prompt: lesPrompt.trim(),
          options,
          correctIndex: Math.min(lesCorrectIdx, options.length - 1),
          explanation:
            lesExplanation.trim() || 'Excelente respuesta verificada por el canal.',
        },
      ],
    };
    onAddLessonToChannel(selectedChannel.id, newLesson);
    setLesTitle('');
    setLesSubtitle('');
    setLesPrompt('');
    setLesOpt1('');
    setLesOpt2('');
    setLesOpt3('');
    setLesExplanation('');
    setShowAddLesson(false);
  };

  const openCommunityRecipeAsSheet = (cr: CommunityRecipe, category: CategoryId) => {
    const mapped: Recipe = {
      id: cr.id,
      bookId: 'community',
      category,
      title: cr.title,
      subtitle: `Compartida por ${cr.authorName}`,
      prepTimeMin: cr.prepTimeMin,
      cookTimeMin: 0,
      servings: cr.servings,
      difficulty: 'Intermedio',
      illustrationKey: 'risotto',
      description: cr.description,
      ingredients: cr.ingredients.map((line) => ({
        name: line,
        amount: 1,
        unit: 'porción',
      })),
      steps: cr.steps,
      culinaryTip: `Aporte original de ${cr.authorName} en Comunidad Culina.`,
      lessonId: '',
    };
    onOpenCommunityRecipe(mapped);
  };

  // Channel Detail View
  if (selectedChannel) {
    return (
      <div className="space-y-8">
        <button
          type="button"
          onClick={() => setSelectedChannelId(null)}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a Comunidad</span>
        </button>

        {/* Channel Editorial Header */}
        <section className="space-y-6 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/80 p-5 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)] tabular-nums">
                {CATEGORY_LABELS[selectedChannel.category]} · {selectedChannel.memberCount} miembros · Por{' '}
                {selectedChannel.authorName}
              </p>
              <h1 className="font-display text-3xl font-semibold text-[var(--culina-text-primary)]">
                {selectedChannel.name}
              </h1>
              <p className="max-w-2xl text-[15px] leading-relaxed text-[var(--culina-text-secondary)]">
                {selectedChannel.description}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onToggleJoinChannel(selectedChannel.id)}
              className={`min-h-[44px] shrink-0 rounded-2xl px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                selectedChannel.isJoined
                  ? 'border border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                  : 'culina-btn-primary'
              }`}
            >
              {selectedChannel.isJoined ? 'Miembro' : 'Unirse al canal'}
            </button>
          </div>

          <div className="inline-flex w-full items-center gap-1 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-1 sm:w-auto">
            {(
              [
                { id: 'recetas', label: `Recetas (${selectedChannel.recipes.length})` },
                { id: 'preguntas', label: `Preguntas (${selectedChannel.questions.length})` },
                { id: 'lecciones', label: `Lecciones (${selectedChannel.lessons.length})` },
              ] as { id: ChannelTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChannelTab(tab.id)}
                className={`min-h-[40px] flex-1 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors sm:flex-initial sm:text-sm whitespace-nowrap ${
                  channelTab === tab.id
                    ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                    : 'text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {/* TAB 1: RECETAS DEL CANAL */}
        {channelTab === 'recetas' && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                Recetas compartidas
              </h2>
              <button
                type="button"
                onClick={() => setShowAddRecipe((v) => !v)}
                className="culina-btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Aportar receta</span>
              </button>
            </div>

            {showAddRecipe && (
              <form
                onSubmit={handleAddRecipeSubmit}
                className="culina-card-elevated space-y-3 rounded-2xl border p-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--culina-text-primary)]">Nueva receta comunitaria</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddRecipe(false)}
                    className="text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Nombre del plato"
                    value={recTitle}
                    onChange={(e) => setRecTitle(e.target.value)}
                    className="h-11 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] sm:col-span-2 focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={5}
                    max={240}
                    placeholder="Minutos"
                    value={recTime}
                    onChange={(e) => setRecTime(e.target.value)}
                    className="h-11 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Breve descripción o secreto de la receta"
                  value={recDesc}
                  onChange={(e) => setRecDesc(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <textarea
                    required
                    rows={4}
                    placeholder="Ingredientes (uno por línea)"
                    value={recIngredients}
                    onChange={(e) => setRecIngredients(e.target.value)}
                    className="rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                  <textarea
                    required
                    rows={4}
                    placeholder="Pasos de preparación (uno por línea)"
                    value={recSteps}
                    onChange={(e) => setRecSteps(e.target.value)}
                    className="rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="culina-btn-primary min-h-[42px] rounded-xl px-5 py-2 text-xs font-semibold"
                >
                  Publicar receta
                </button>
              </form>
            )}

            {selectedChannel.recipes.length === 0 ? (
              <div className="culina-card-elevated rounded-2xl border p-8 text-center">
                <p className="text-sm text-[var(--culina-text-secondary)]">
                  Aún no hay recetas publicadas en este canal. Anímate a compartir la primera.
                </p>
              </div>
            ) : (
              <div className="culina-card-elevated divide-y divide-[var(--culina-border)] overflow-hidden rounded-2xl border">
                {selectedChannel.recipes.map((cr) => (
                  <article
                    key={cr.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[var(--culina-text-muted)] tabular-nums">
                        {cr.authorName} · {cr.prepTimeMin} min · {cr.ingredients.length} ingredientes
                      </p>
                      <h3 className="mt-1 font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                        {cr.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
                        {cr.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openCommunityRecipeAsSheet(cr, selectedChannel.category)}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)] whitespace-nowrap"
                    >
                      <BookOpen className="h-4 w-4 text-[var(--culina-accent-primary)]" />
                      <span>Ver receta</span>
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: PREGUNTAS DEL CANAL */}
        {channelTab === 'preguntas' && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                Preguntas y desafíos
              </h2>
              <button
                type="button"
                onClick={() => setShowAddQuestion((v) => !v)}
                className="culina-btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Publicar pregunta</span>
              </button>
            </div>

            {showAddQuestion && (
              <form
                onSubmit={handleAddQuestionSubmit}
                className="culina-card-elevated space-y-3 rounded-2xl border p-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--culina-text-primary)]">Nueva pregunta</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddQuestion(false)}
                    className="text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Escribe la pregunta culinaria..."
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Opción 1"
                    value={qOpt1}
                    onChange={(e) => setQOpt1(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Opción 2"
                    value={qOpt2}
                    onChange={(e) => setQOpt2(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Opción 3 (opcional)"
                    value={qOpt3}
                    onChange={(e) => setQOpt3(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <select
                    value={qCorrectIdx}
                    onChange={(e) => setQCorrectIdx(Number(e.target.value))}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  >
                    <option value={0}>Correcta: Opción 1</option>
                    <option value={1}>Correcta: Opción 2</option>
                    <option value={2}>Correcta: Opción 3</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Explicación breve de la respuesta"
                    value={qExplanation}
                    onChange={(e) => setQExplanation(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] sm:col-span-2 focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="culina-btn-primary min-h-[42px] rounded-xl px-5 py-2 text-xs font-semibold"
                >
                  Publicar pregunta
                </button>
              </form>
            )}

            {selectedChannel.questions.length === 0 ? (
              <div className="culina-card-elevated rounded-2xl border p-8 text-center">
                <p className="text-sm text-[var(--culina-text-secondary)]">
                  Todavía no hay preguntas en este canal. Crea la primera trivia culinaria.
                </p>
              </div>
            ) : (
              <div className="culina-card-elevated divide-y divide-[var(--culina-border)] overflow-hidden rounded-2xl border">
                {selectedChannel.questions.map((q) => {
                  const selectedOpt = localQuestionSelections[q.id];
                  const isAnswered =
                    selectedOpt !== undefined || answeredQuestionIds.includes(q.id);
                  const answeredCorrectly =
                    selectedOpt !== undefined
                      ? selectedOpt === q.correctIndex
                      : answeredQuestionIds.includes(q.id);

                  return (
                    <article key={q.id} className="p-5 sm:p-6">
                      <p className="text-xs text-[var(--culina-text-muted)]">
                        {q.authorName} · {q.createdAt} · <span className="text-[var(--culina-accent-primary)]">+10 XP</span>
                      </p>
                      <h3 className="mt-1.5 font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                        {q.question}
                      </h3>

                      <div className="mt-4 space-y-2">
                        {q.options.map((opt, idx) => {
                          const isThisSelected = selectedOpt === idx;
                          const isRightOpt = idx === q.correctIndex;
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={isAnswered}
                              onClick={() => {
                                setLocalQuestionSelections((prev) => ({
                                  ...prev,
                                  [q.id]: idx,
                                }));
                                onAnswerQuestion(q.id, idx === q.correctIndex);
                              }}
                              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${
                                isAnswered && isRightOpt
                                  ? 'border-[var(--culina-accent-primary)] bg-[var(--culina-bg-accent-soft)] font-semibold text-[var(--culina-accent-primary)]'
                                  : isAnswered && isThisSelected && !isRightOpt
                                  ? 'border-[var(--culina-accent-danger)] bg-[var(--culina-bg-danger-soft)] text-[var(--culina-accent-danger-text)]'
                                  : 'border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/70 text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                              }`}
                            >
                              <span>{opt}</span>
                              {isAnswered && isRightOpt && (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--culina-accent-primary)]" />
                              )}
                              {isAnswered && isThisSelected && !isRightOpt && (
                                <XCircle className="h-4 w-4 shrink-0 text-[var(--culina-accent-danger)]" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {isAnswered && (
                        <p
                          className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            answeredCorrectly
                              ? 'bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                              : 'bg-[var(--culina-bg-surface)] text-[var(--culina-text-secondary)]'
                          }`}
                        >
                          {q.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: LECCIONES DEL CANAL */}
        {channelTab === 'lecciones' && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                Lecciones del canal
              </h2>
              <button
                type="button"
                onClick={() => setShowAddLesson((v) => !v)}
                className="culina-btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Crear lección</span>
              </button>
            </div>

            {showAddLesson && (
              <form
                onSubmit={handleAddLessonSubmit}
                className="culina-card-elevated space-y-3 rounded-2xl border p-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--culina-text-primary)]">Crear mini lección</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddLesson(false)}
                    className="text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="Título de la lección"
                    value={lesTitle}
                    onChange={(e) => setLesTitle(e.target.value)}
                    className="h-11 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Subtítulo breve"
                    value={lesSubtitle}
                    onChange={(e) => setLesSubtitle(e.target.value)}
                    className="h-11 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Pregunta del ejercicio interactivo"
                  value={lesPrompt}
                  onChange={(e) => setLesPrompt(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Opción 1"
                    value={lesOpt1}
                    onChange={(e) => setLesOpt1(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Opción 2"
                    value={lesOpt2}
                    onChange={(e) => setLesOpt2(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Opción 3 (opcional)"
                    value={lesOpt3}
                    onChange={(e) => setLesOpt3(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <select
                    value={lesCorrectIdx}
                    onChange={(e) => setLesCorrectIdx(Number(e.target.value))}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  >
                    <option value={0}>Correcta: Opción 1</option>
                    <option value={1}>Correcta: Opción 2</option>
                    <option value={2}>Correcta: Opción 3</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Explicación para quien responde"
                    value={lesExplanation}
                    onChange={(e) => setLesExplanation(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] sm:col-span-2 focus:border-[var(--culina-accent-primary)] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="culina-btn-primary min-h-[42px] rounded-xl px-5 py-2 text-xs font-semibold"
                >
                  Publicar lección (+25 XP)
                </button>
              </form>
            )}

            {selectedChannel.lessons.length === 0 ? (
              <div className="culina-card-elevated rounded-2xl border p-8 text-center">
                <p className="text-sm text-[var(--culina-text-secondary)]">
                  Aún no hay lecciones en este canal. Crea la primera para que otros aprendan.
                </p>
              </div>
            ) : (
              <div className="culina-card-elevated divide-y divide-[var(--culina-border)] overflow-hidden rounded-2xl border">
                {selectedChannel.lessons.map((lesson) => {
                  const isDone = completedLessonIds.includes(lesson.id);
                  return (
                    <article
                      key={lesson.id}
                      className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-[var(--culina-text-muted)] tabular-nums">
                          {lesson.exercises.length} ejercicios ·{' '}
                          <span className="text-[var(--culina-accent-primary)]">+{lesson.xpReward} XP</span>
                          {isDone ? ' · Completada' : ''}
                        </p>
                        <h3 className="mt-1 font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                          {lesson.title}
                        </h3>
                        <p className="mt-1 text-sm text-[var(--culina-text-secondary)]">{lesson.subtitle}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onStartLesson(lesson)}
                        className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap ${
                          isDone
                            ? 'border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                            : 'culina-btn-primary'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{isDone ? 'Repasar' : 'Iniciar'}</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    );
  }

  // Channels Directory View: Simple Visual List
  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)]/80 p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--culina-text-primary)]">
              Comunidad
            </h1>
            <p className="mt-1.5 text-[15px] text-[var(--culina-text-secondary)]">
              Canales de aprendizaje, tablas académicas y desafíos asincrónicos verificables.
            </p>
          </div>

          {communitySubTab === 'canales' && (
            <button
              type="button"
              onClick={() => setShowCreateChannel((v) => !v)}
              className="culina-btn-primary inline-flex min-h-[46px] items-center justify-center gap-2 self-start rounded-2xl px-5 py-2.5 text-sm font-semibold sm:self-auto whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Crear canal</span>
            </button>
          )}
        </div>

        <div className="mt-5 inline-flex rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-1">
          <button
            type="button"
            onClick={() => setCommunitySubTab('canales')}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-sm font-semibold transition-colors ${
              communitySubTab === 'canales'
                ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                : 'text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
            }`}
          >
            Canales de estudio
          </button>
          <button
            type="button"
            onClick={() => setCommunitySubTab('competitivo')}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-sm font-semibold transition-colors ${
              communitySubTab === 'competitivo'
                ? 'bg-[var(--culina-accent-primary)] text-[var(--culina-accent-on-primary)]'
                : 'text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]'
            }`}
          >
            Rankings y Desafíos
          </button>
        </div>
      </div>

      {communitySubTab === 'competitivo' ? (
        <CompetitiveHubPanel
          userName={userName}
          userProgress={userProgress}
          academyState={academyState}
          soundEnabled={soundEnabled}
          onTogglePublicOptIn={onTogglePublicRankingOptIn}
          onCompleteAsyncChallenge={onCompleteAsyncChallenge}
        />
      ) : (
        <>

      {/* Create Channel Form */}
      {showCreateChannel && (
        <form
          onSubmit={handleCreateChannelSubmit}
          className="culina-card-elevated space-y-4 rounded-3xl border p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
              Nuevo canal educativo
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateChannel(false)}
              className="text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Nombre del canal (ej. Fermentos Caseros)"
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              className="h-11 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] sm:col-span-2 focus:border-[var(--culina-accent-primary)] focus:outline-none"
            />
            <select
              value={newChannelCat}
              onChange={(e) => setNewChannelCat(e.target.value as CategoryId)}
              className="h-11 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <textarea
            required
            rows={2}
            placeholder="Describe qué van a aprender quienes se sumen al canal..."
            value={newChannelDesc}
            onChange={(e) => setNewChannelDesc(e.target.value)}
            className="w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-3 text-sm text-[var(--culina-text-primary)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateChannel(false)}
              className="min-h-[42px] rounded-xl px-4 py-2 text-xs font-medium text-[var(--culina-text-secondary)] hover:text-[var(--culina-text-primary)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="culina-btn-primary min-h-[42px] rounded-xl px-5 py-2 text-xs font-semibold"
            >
              Crear canal
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--culina-text-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar canales..."
            className="h-11 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] pl-10 pr-4 text-sm text-[var(--culina-text-primary)] placeholder:text-[var(--culina-text-muted)] focus:border-[var(--culina-accent-primary)] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 self-start rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-1 sm:self-auto">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              filterMode === 'all'
                ? 'bg-[var(--culina-bg-elevated)] font-semibold text-[var(--culina-text-primary)] shadow-xs'
                : 'text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]'
            }`}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('joined')}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              filterMode === 'joined'
                ? 'bg-[var(--culina-bg-elevated)] font-semibold text-[var(--culina-text-primary)] shadow-xs'
                : 'text-[var(--culina-text-muted)] hover:text-[var(--culina-text-primary)]'
            }`}
          >
            Mis canales
          </button>
        </div>
      </div>

      {/* Clean Visual List of Channels */}
      {filteredChannels.length === 0 ? (
        <div className="culina-card-elevated rounded-3xl border p-10 text-center">
          <p className="text-base text-[var(--culina-text-muted)]">
            No encontramos canales con ese criterio.
          </p>
        </div>
      ) : (
        <div className="culina-card-elevated divide-y divide-[var(--culina-border)] overflow-hidden rounded-3xl border">
          {filteredChannels.map((ch) => (
            <div
              key={ch.id}
              className="flex flex-col gap-4 p-5 transition-colors hover:bg-[var(--culina-bg-surface)]/60 sm:flex-row sm:items-center sm:justify-between sm:p-6"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedChannelId(ch.id);
                  setChannelTab('recetas');
                }}
                className="min-w-0 flex-1 text-left"
              >
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-primary)] tabular-nums">
                  {CATEGORY_LABELS[ch.category]} · {ch.memberCount} miembros
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-[var(--culina-text-primary)]">
                  {ch.name}
                </h2>
                <p className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-[var(--culina-text-secondary)]">
                  {ch.description}
                </p>
                <p className="mt-2.5 text-xs font-semibold text-[var(--culina-text-muted)] tabular-nums">
                  {ch.recipes.length} recetas · {ch.questions.length} preguntas · {ch.lessons.length} lecciones
                </p>
              </button>

              <div className="flex shrink-0 items-center gap-2 sm:pl-4">
                <button
                  type="button"
                  onClick={() => onToggleJoinChannel(ch.id)}
                  className={`min-h-[42px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                    ch.isJoined
                      ? 'border-[var(--culina-border-accent)] bg-[var(--culina-bg-accent-soft)] text-[var(--culina-accent-primary)]'
                      : 'border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] text-[var(--culina-text-primary)] hover:border-[var(--culina-accent-primary)]'
                  }`}
                >
                  {ch.isJoined ? 'Unido' : 'Unirse'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedChannelId(ch.id);
                    setChannelTab('recetas');
                  }}
                  aria-label={`Abrir canal ${ch.name}`}
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--culina-text-muted)] hover:bg-[var(--culina-bg-surface)] hover:text-[var(--culina-text-primary)]"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
};
