/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useAccount } from './components/account/AccountContext';
import { BookExamModal } from './components/BookExamModal';
import { BooksView } from './components/BooksView';
import { CertificationMissionModal } from './components/CertificationMissionModal';
import { CommunityView } from './components/CommunityView';
import { CulinaryGymView } from './components/CulinaryGymView';
import { GymDrillPlayer } from './components/GymDrillPlayer';
import { HomeView } from './components/HomeView';
import { LessonPlayer } from './components/LessonPlayer';
import { BottomNav, TopNav } from './components/Navigation';
import { PlayView } from './components/PlayView';
import { ProfessorStudioModal } from './components/ProfessorStudioModal';
import { ProfileView } from './components/ProfileView';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { RecipeExamModal } from './components/RecipeExamModal';
import { ShoppingListModal } from './components/ShoppingListModal';
import { GameSessionModal } from './components/games/GameSessionModal';
import { AsyncChallengeDefinition } from './data/asyncChallengesData';
import { LESSONS, RECIPES } from './data/culinaData';
import {
  getBookExamRewards,
  getExamRewardsByDifficulty,
} from './data/recipeExamsData';
import {
  AcademyState,
  CertificationFinalReport,
  CertificationMission,
} from './types/academy';
import {
  Book,
  CommunityChannel,
  CommunityQuestion,
  CommunityRecipe,
  Lesson,
  Recipe,
  TabId,
  UserProgress,
} from './types/culina';
import {
  areRecipeLessonsCompleted,
  EVALUATION_PASS_THRESHOLD_PCT,
  getRecipeMasteryStatus,
} from './utils/mastery';
import {
  getTodayKey,
  loadChannels,
  loadProgress,
  resetAllDemoData,
  saveChannels,
  saveProgress,
} from './utils/storage';
import {
  loadNarrationPreferences,
  saveNarrationPreferences,
} from './utils/tts/neuralTtsAdapter';
import { NarrationPreferences } from './utils/tts/types';
import {
  AnyGameScenario,
  GameDifficulty,
  GameId,
  GameProgress,
  GameScoreBreakdown,
} from './types/games';
import {
  loadGameProgress,
  recordGameOutcome,
  resetGameProgress,
  saveGameProgress,
} from './utils/gameStorage';
import { AnyGymDrill, GymProgress } from './types/gym';
import { PedagogicalMemory, ProfessorInquiryStyle } from './types/professor';
import {
  loadGymProgress,
  recordGymDrillOutcome,
  resetGymProgress,
  saveGymProgress,
} from './utils/gymStorage';
import {
  buildActiveBooksSummary,
  buildPedagogicalSummary,
  buildSkillMapSummary,
  loadPedagogicalMemory,
  recordLessonOrGymError,
  recordMasteredConcept,
  recordReinforcement,
  resetPedagogicalMemory,
  savePedagogicalMemory,
} from './utils/professorStorage';
import {
  addPrestigeEntry,
  evaluateAllBadges,
  getRemainingCertAttempts,
  recordAcademicFailure,
  loadAcademyState,
  purchaseCosmetic,
  resetAcademyState,
  saveAcademyState,
} from './utils/academyStorage';
import {
  addCookingJournalEntry,
  COOKING_TAG_META,
  CookingJournalEntry,
  CookingOutcomeTag,
  CulinaBackupPayload,
  isValidCulinaBackup,
  loadCookingJournal,
  resetCookingJournal,
  saveCookingJournal,
} from './utils/journalStorage';
import {
  DishOfDayState,
  loadDishOfDayState,
  resetDishOfDayState,
  resolveDishOfTheDay,
  saveDishOfDayState,
  updateLastCookedDish,
} from './utils/dishOfDay';
import { KitchenProfilePreference, KitchenState, KitchenStyleId, KitchenZoneId } from './types/kitchen';
import { getKitchenStyleById, KITCHEN_CATALOG } from './data/kitchenCatalogData';
import {
  changeKitchenItemVariant,
  changeKitchenProfilePreference,
  changeKitchenStyle,
  evaluateKitchenUnlocks,
  isKitchenItemOwned,
  loadKitchenState,
  moveKitchenItem,
  placeKitchenItem,
  purchaseKitchenItemWithCulicoins,
  removeKitchenItem,
  resetKitchenState,
  rotateKitchenItem,
  sanitizeKitchenState,
  saveKitchenState,
  toggleFavoriteKitchenItem,
  upgradeKitchenLevel,
} from './utils/kitchenStorage';
import { getAcademicRankInfo } from './utils/academyStorage';
import {
  GuideAuthorizedAction,
  GuideLiveContextSnapshot,
  GuideMemoryState,
  GuideProfileSectionTarget,
  GuideSectionId,
} from './types/guide';
import {
  appendGuideChatMessage,
  clearGuideChatHistory,
  completeTutorial,
  dismissSectionTip,
  loadGuideMemory,
  recordSectionVisit,
  resetGuideMemory,
  sanitizeGuideMemory,
  saveActiveTutorialProgress,
  saveGuideMemory,
  SECTION_LABELS,
  skipTutorial,
  updateGuidePreferences,
} from './utils/guideStorage';
import { ProfessorGuideWidget } from './components/guide/ProfessorGuideWidget';
import { getTutorialReward } from './data/guideTutorialsData';
import { getCulinaThemeById } from './data/themesData';
import { CulinaThemeId, CulinaThemePreferences } from './types/theme';
import {
  applyThemeToDocument,
  loadThemePreferences,
  resetThemePreferences,
  sanitizeThemePreferences,
  saveThemePreferences,
  updateThemePreferences,
} from './utils/themeStorage';

const LazyKitchenStudioModal = React.lazy(() =>
  import('./components/kitchen/KitchenStudioModal').then((mod) => ({
    default: mod.KitchenStudioModal,
  }))
);

interface ActivePlayerSession {
  lesson: Lesson;
  mode: 'lesson' | 'evaluation';
  recipeId?: string;
}

export default function App() {
  const account = useAccount();
  const [activeTab, setActiveTab] = useState<TabId>('inicio');
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [channels, setChannels] = useState<CommunityChannel[]>(() => loadChannels());

  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [activeSession, setActiveSession] = useState<ActivePlayerSession | null>(null);
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [recipeInitialAction, setRecipeInitialAction] = useState<'listen' | 'cook' | null>(
    null
  );
  const [narrationPrefs, setNarrationPrefs] = useState<NarrationPreferences>(() =>
    loadNarrationPreferences()
  );
  const [gameProgress, setGameProgress] = useState<GameProgress>(() =>
    loadGameProgress()
  );
  const [activeGameLaunch, setActiveGameLaunch] = useState<{
    gameId: GameId;
    difficulty?: GameDifficulty;
    fixedScenario?: AnyGameScenario;
    isDailyChallenge: boolean;
  } | null>(null);
  const [gymProgress, setGymProgress] = useState<GymProgress>(() => loadGymProgress());
  const [pedagogicalMemory, setPedagogicalMemory] = useState<PedagogicalMemory>(() =>
    loadPedagogicalMemory()
  );
  const [activeGymDrill, setActiveGymDrill] = useState<AnyGymDrill | null>(null);
  const [showProfessorStudio, setShowProfessorStudio] = useState(false);
  const [professorInitialPrompt, setProfessorInitialPrompt] = useState<string | undefined>(
    undefined
  );
  const [academyState, setAcademyState] = useState<AcademyState>(() =>
    loadAcademyState(progress.passedEvaluationRecipeIds)
  );
  const [activeExamRecipe, setActiveExamRecipe] = useState<Recipe | null>(null);
  const [activeBookExam, setActiveBookExam] = useState<Book | null>(null);
  const [activeCertificationMission, setActiveCertificationMission] =
    useState<CertificationMission | null>(null);
  const [cookingJournal, setCookingJournal] = useState<CookingJournalEntry[]>(() =>
    loadCookingJournal()
  );
  const [dishOfDayState, setDishOfDayState] = useState<DishOfDayState>(() =>
    loadDishOfDayState(
      loadCookingJournal()[0]?.recipeId ||
        progress.completedRecipeIds[progress.completedRecipeIds.length - 1] ||
        null
    )
  );
  const [showShoppingList, setShowShoppingList] = useState(false);
  const [badgeToast, setBadgeToast] = useState<string | null>(null);
  const [kitchenState, setKitchenState] = useState<KitchenState>(() => loadKitchenState());
  const academyStateRef = useRef(academyState);
  const kitchenStateRef = useRef(kitchenState);
  academyStateRef.current = academyState;
  kitchenStateRef.current = kitchenState;
  const [showKitchenStudio, setShowKitchenStudio] = useState(false);
  const [kitchenStudioInitialTab, setKitchenStudioInitialTab] = useState<
    'espacio' | 'inventario' | 'tienda'
  >('espacio');
  const [kitchenActiveTab, setKitchenActiveTab] = useState<
    'espacio' | 'inventario' | 'tienda'
  >('espacio');
  const [profileRequestedSection, setProfileRequestedSection] = useState<{
    section: GuideProfileSectionTarget;
    nonce: number;
  } | null>(null);
  const [guideMemory, setGuideMemory] = useState<GuideMemoryState>(() => loadGuideMemory());
  const [themePrefs, setThemePrefs] = useState<CulinaThemePreferences>(() =>
    loadThemePreferences()
  );
  const awardedGuideTutorialRef = useRef<Set<string>>(
    new Set(guideMemory.rewardedTutorialIds)
  );

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveChannels(channels);
  }, [channels]);

  useEffect(() => {
    saveNarrationPreferences(narrationPrefs);
  }, [narrationPrefs]);

  useEffect(() => {
    saveGameProgress(gameProgress);
  }, [gameProgress]);

  useEffect(() => {
    saveGymProgress(gymProgress);
  }, [gymProgress]);

  useEffect(() => {
    savePedagogicalMemory(pedagogicalMemory);
  }, [pedagogicalMemory]);

  useEffect(() => {
    saveAcademyState(academyState);
  }, [academyState]);

  useEffect(() => {
    saveCookingJournal(cookingJournal);
  }, [cookingJournal]);

  useEffect(() => {
    saveKitchenState(kitchenState);
  }, [kitchenState]);

  useEffect(() => {
    saveGuideMemory(guideMemory);
    awardedGuideTutorialRef.current = new Set(guideMemory.rewardedTutorialIds);
  }, [guideMemory]);

  useEffect(() => {
    saveThemePreferences(themePrefs);
    applyThemeToDocument(themePrefs);
  }, [themePrefs]);

  useEffect(() => {
    setAcademyState((prev) => {
      const evaluated = evaluateAllBadges(
        prev,
        progress,
        gymProgress,
        guideMemory.completedTutorialIds
      );
      if (evaluated.newlyUnlockedNames.length > 0) {
        setBadgeToast(
          (current) =>
            current || `Insignia desbloqueada: ${evaluated.newlyUnlockedNames[0]}`
        );
        return evaluated.nextState;
      }
      return prev;
    });

    setKitchenState((prevKitchen) => {
      const evaluated = evaluateKitchenUnlocks(prevKitchen, {
        userProgress: progress,
        gymProgress,
        gameProgress,
        academyState,
        pedagogicalMemory,
        journalCount: cookingJournal.length,
        completedGuideTutorialsCount: guideMemory.completedTutorialIds.length,
      });
      if (evaluated.newlyUnlockedItems.length > 0) {
        setBadgeToast(
          (current) =>
            current ||
            `Objeto 3D desbloqueado: ${evaluated.newlyUnlockedItems[0].name}`
        );
        return evaluated.nextState;
      }
      return prevKitchen;
    });
  }, [
    progress,
    gymProgress,
    gameProgress,
    pedagogicalMemory,
    cookingJournal.length,
    academyState.passedBookExamIds.length,
    academyState.passedCertificationIds.length,
    academyState.asyncChallengeResults.length,
    guideMemory.completedTutorialIds,
  ]);

  useEffect(() => {
    if (!badgeToast) return;
    const t = window.setTimeout(() => setBadgeToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [badgeToast]);

  const approvedRecipes = useMemo(
    () => RECIPES.filter((r) => getRecipeMasteryStatus(r.id, progress) === 'dominada'),
    [progress]
  );

  const dishOfDayResolution = useMemo(
    () => resolveDishOfTheDay(approvedRecipes, dishOfDayState),
    [approvedRecipes, dishOfDayState]
  );

  useEffect(() => {
    if (dishOfDayResolution.nextState !== dishOfDayState) {
      setDishOfDayState(dishOfDayResolution.nextState);
    }
  }, [dishOfDayResolution.nextState, dishOfDayState]);

  useEffect(() => {
    saveDishOfDayState(dishOfDayState);
  }, [dishOfDayState]);

  const lastCookedRecipe = useMemo(() => {
    const id = dishOfDayState.lastCookedRecipeId;
    if (!id) return null;
    return RECIPES.find((r) => r.id === id) || null;
  }, [dishOfDayState.lastCookedRecipeId]);

  const pedagogicalSummary = useMemo(
    () => buildPedagogicalSummary(pedagogicalMemory, progress),
    [pedagogicalMemory, progress]
  );
  const activeBooksSummary = useMemo(
    () => buildActiveBooksSummary(progress),
    [progress]
  );
  const skillMapSummary = useMemo(
    () => buildSkillMapSummary(gymProgress),
    [gymProgress]
  );

  const isEvaluationLocked = Boolean(
    activeExamRecipe ||
      activeBookExam ||
      activeCertificationMission ||
      activeSession?.mode === 'evaluation'
  );
  const isTimedGameLocked = Boolean(activeGameLaunch);

  const currentGuideSection: GuideSectionId = useMemo(() => {
    if (isEvaluationLocked) return 'examen';
    if (showKitchenStudio) {
      return kitchenActiveTab === 'tienda' ? 'tienda_3d' : 'cocina_3d';
    }
    if (activeSession) return 'leccion';
    if (activeRecipe) return 'receta';
    return activeTab;
  }, [
    isEvaluationLocked,
    showKitchenStudio,
    kitchenActiveTab,
    activeSession,
    activeRecipe,
    activeTab,
  ]);

  useEffect(() => {
    setGuideMemory((prev) => recordSectionVisit(prev, currentGuideSection).nextState);
  }, [currentGuideSection]);

  const guideSnapshot: GuideLiveContextSnapshot = useMemo(() => {
    const rankInfo = getAcademicRankInfo(academyState.academicPrestige);
    const unlockedBadgesCount =
      Object.values(academyState.evolutiveBadgeRanks).filter(Boolean).length +
      academyState.unlockedCollectibleIds.length;
    const kitchenOwnedCount = KITCHEN_CATALOG.filter((item) =>
      isKitchenItemOwned(kitchenState, item.id)
    ).length;

    return {
      currentSection: currentGuideSection,
      currentSectionLabel: SECTION_LABELS[currentGuideSection],
      isEvaluationLocked,
      isTimedGameLocked,
      userName: progress.userName,
      xp: progress.xp,
      streakDays: progress.streakDays,
      academicPrestige: academyState.academicPrestige,
      academicRankTitle: rankInfo.current.title,
      culicoins: academyState.culicoins,
      dominatedRecipesCount: approvedRecipes.length,
      totalRecipesCount: RECIPES.length,
      completedLessonsCount: progress.completedLessonIds.length,
      passedBookExamsCount: academyState.passedBookExamIds.length,
      passedCertificationsCount: academyState.passedCertificationIds.length,
      unlockedBadgesCount,
      gymXp: gymProgress.gymXp,
      kitchenStyleName: getKitchenStyleById(kitchenState.activeStyleId).name,
      kitchenLevel: kitchenState.level,
      kitchenPlacedCount: kitchenState.placedObjects.length,
      kitchenOwnedCount,
      activeThemeId: themePrefs.activeThemeId,
      activeThemeName: getCulinaThemeById(themePrefs.activeThemeId).name,
    };
  }, [
    currentGuideSection,
    isEvaluationLocked,
    isTimedGameLocked,
    progress.userName,
    progress.xp,
    progress.streakDays,
    progress.completedLessonIds.length,
    academyState.academicPrestige,
    academyState.culicoins,
    academyState.evolutiveBadgeRanks,
    academyState.unlockedCollectibleIds.length,
    academyState.passedBookExamIds.length,
    academyState.passedCertificationIds.length,
    approvedRecipes.length,
    gymProgress.gymXp,
    kitchenState,
    themePrefs.activeThemeId,
  ]);

  const handleOpenProfessor = (initialPrompt?: string) => {
    setProfessorInitialPrompt(initialPrompt);
    setShowProfessorStudio(true);
  };

  const addXpToToday = (prev: UserProgress, gainedXp: number): UserProgress => {
    if (gainedXp <= 0) return prev;
    const todayKey = getTodayKey();
    const isSameDay = prev.lastPracticeDate === todayKey;
    const nextStreak = isSameDay ? Math.max(1, prev.streakDays) : prev.streakDays + 1;
    const nextTodayXp = isSameDay ? prev.todayXp + gainedXp : gainedXp;

    const updatedActivity = prev.dailyActivity.map((day) =>
      day.dateKey === todayKey
        ? { ...day, xpEarned: day.xpEarned + gainedXp }
        : day
    );

    return {
      ...prev,
      xp: prev.xp + gainedXp,
      todayXp: nextTodayXp,
      streakDays: nextStreak,
      bestStreakDays: Math.max(prev.bestStreakDays, nextStreak),
      lastPracticeDate: todayKey,
      dailyActivity: updatedActivity,
    };
  };

  const handleMarkLessonStarted = (lessonId: string) => {
    setProgress((prev) => {
      if (prev.startedLessonIds.includes(lessonId)) return prev;
      return {
        ...prev,
        startedLessonIds: [...prev.startedLessonIds, lessonId],
      };
    });
  };

  const handleStartLesson = (lesson: Lesson) => {
    setActiveSession({ lesson, mode: 'lesson', recipeId: lesson.recipeId });
  };

  const handleOpenRecipe = (recipe: Recipe, initialAction: 'listen' | 'cook' | null = null) => {
    setRecipeInitialAction(initialAction);
    setActiveRecipe(recipe);
  };

  const handleStartFinalEvaluation = (recipe: Recipe) => {
    setActiveRecipe(null);
    setRecipeInitialAction(null);
    setActiveSession(null);
    setActiveExamRecipe(recipe);
  };

  const handleCompleteSession = (
    lesson: Lesson,
    earnedXp: number,
    accuracyPct: number
  ) => {
    if (!activeSession) return;

    if (activeSession.mode === 'evaluation' && activeSession.recipeId) {
      const targetRecipeId = activeSession.recipeId;
      const passed = accuracyPct >= EVALUATION_PASS_THRESHOLD_PCT;
      if (!passed) return;

      setProgress((prev) => {
        const alreadyPassed = prev.passedEvaluationRecipeIds.includes(targetRecipeId);
        // Never inflate XP or percentages when repeating an already-passed evaluation
        const updated = alreadyPassed ? prev : addXpToToday(prev, earnedXp);
        return {
          ...updated,
          passedEvaluationRecipeIds: alreadyPassed
            ? prev.passedEvaluationRecipeIds
            : [...prev.passedEvaluationRecipeIds, targetRecipeId],
        };
      });
      setPedagogicalMemory((prev) =>
        recordMasteredConcept(prev, {
          knowledge: `Evaluación aprobada en "${lesson.title}" (${accuracyPct}%)`,
        })
      );
      return;
    }

    // Standard lesson completion
    setProgress((prev) => {
      const alreadyDone = prev.completedLessonIds.includes(lesson.id);
      const updated = alreadyDone ? prev : addXpToToday(prev, earnedXp);
      const startedLessonIds = prev.startedLessonIds.includes(lesson.id)
        ? prev.startedLessonIds
        : [...prev.startedLessonIds, lesson.id];

      return {
        ...updated,
        startedLessonIds,
        completedLessonIds: alreadyDone
          ? prev.completedLessonIds
          : [...prev.completedLessonIds, lesson.id],
      };
    });
    if (accuracyPct >= 75) {
      setPedagogicalMemory((prev) =>
        recordMasteredConcept(prev, {
          technique: lesson.title,
        })
      );
    }
  };

  const handleToggleCookedRecipe = (recipeId: string) => {
    const wasCooked = progress.completedRecipeIds.includes(recipeId);
    setProgress((prev) => {
      const exists = prev.completedRecipeIds.includes(recipeId);
      const nextIds = exists
        ? prev.completedRecipeIds.filter((id) => id !== recipeId)
        : [...prev.completedRecipeIds, recipeId];
      return {
        ...prev,
        completedRecipeIds: nextIds,
      };
    });
    if (!wasCooked) {
      setDishOfDayState((prev) => updateLastCookedDish(prev, recipeId));
    }
  };

  const handleCookedActivity = (recipeId: string) => {
    setDishOfDayState((prev) => updateLastCookedDish(prev, recipeId));
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (tab !== 'libros') {
      setSelectedBook(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBookFromHome = (book: Book) => {
    setSelectedBook(book);
    setActiveTab('libros');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickPractice = () => {
    const doneSet = new Set(progress.completedLessonIds);
    const nextPending = LESSONS.find((l) => !doneSet.has(l.id)) || LESSONS[0];
    handleStartLesson(nextPending);
  };

  const handleToggleJoinChannel = (channelId: string) => {
    setChannels((prev) =>
      prev.map((ch) => {
        if (ch.id !== channelId) return ch;
        const nextJoined = !ch.isJoined;
        return {
          ...ch,
          isJoined: nextJoined,
          memberCount: Math.max(1, ch.memberCount + (nextJoined ? 1 : -1)),
        };
      })
    );
  };

  const handleCreateChannel = (channel: CommunityChannel) => {
    setChannels((prev) => [channel, ...prev]);
  };

  const handleAddRecipeToChannel = (channelId: string, recipe: CommunityRecipe) => {
    setChannels((prev) =>
      prev.map((ch) =>
        ch.id === channelId ? { ...ch, recipes: [recipe, ...ch.recipes] } : ch
      )
    );
  };

  const handleAddQuestionToChannel = (
    channelId: string,
    question: CommunityQuestion
  ) => {
    setChannels((prev) =>
      prev.map((ch) =>
        ch.id === channelId ? { ...ch, questions: [question, ...ch.questions] } : ch
      )
    );
  };

  const handleAddLessonToChannel = (channelId: string, lesson: Lesson) => {
    setChannels((prev) =>
      prev.map((ch) =>
        ch.id === channelId ? { ...ch, lessons: [lesson, ...ch.lessons] } : ch
      )
    );
  };

  const handleAnswerCommunityQuestion = (questionId: string, isCorrect: boolean) => {
    setProgress((prev) => {
      if (prev.answeredQuestionIds.includes(questionId)) return prev;
      const baseUpdated = isCorrect ? addXpToToday(prev, 10) : prev;
      return {
        ...baseUpdated,
        answeredQuestionIds: [...prev.answeredQuestionIds, questionId],
      };
    });
  };

  const handleRecordGameResult = (params: {
    gameId: GameId;
    scenarioId: string;
    difficulty: GameDifficulty;
    breakdown: GameScoreBreakdown;
    isDailyChallenge: boolean;
    discoveredFlavorIds?: string[];
  }) => {
    const outcome = recordGameOutcome(gameProgress, params);
    setGameProgress(outcome.nextProgress);
    if (outcome.xpAwarded > 0) {
      // Integrates XP & daily streak without touching recipe mastery or evaluations
      setProgress((prev) => addXpToToday(prev, outcome.xpAwarded));
    }
    return {
      xpAwarded: outcome.xpAwarded,
      isNewRecord: outcome.isNewRecord,
      newlyUnlockedRewards: outcome.newlyUnlockedRewards,
    };
  };

  const handleCompleteGymDrill = (drill: AnyGymDrill, accuracyPct: number) => {
    const outcome = recordGymDrillOutcome(gymProgress, drill, accuracyPct);
    setGymProgress(outcome.nextProgress);

    if (accuracyPct >= 75) {
      setPedagogicalMemory((prev) =>
        recordMasteredConcept(prev, {
          knowledge: `Práctica de gimnasio: ${drill.title} (${accuracyPct}%)`,
        })
      );
    } else {
      setPedagogicalMemory((prev) =>
        recordLessonOrGymError(prev, {
          topic: drill.title,
          skillId: drill.skillId,
          detail: drill.scienceWhy,
        })
      );
    }

    return {
      xpAwarded: outcome.xpAwarded,
      newAchievements: outcome.newAchievements,
    };
  };

  const handleStageEvaluated = (params: {
    recipe: Recipe;
    stageIndex: number;
    totalStages: number;
    scorePct: number;
    passed: boolean;
    mistakes: { prompt: string; correction: string }[];
  }) => {
    const { recipe, stageIndex, totalStages, scorePct, passed, mistakes } = params;
    if (mistakes.length > 0) {
      setPedagogicalMemory((prev) =>
        recordLessonOrGymError(prev, {
          topic: `${recipe.title} (Etapa ${stageIndex + 1})`,
          detail: mistakes[0].correction,
        })
      );
    }

    const current = academyStateRef.current;
    const prevRecord = current.recipeExamRecords[recipe.id];
    const prevPassedStages = new Set(prevRecord?.passedStageIndices || []);
    const stageWasAlreadyPassed = prevPassedStages.has(stageIndex);
    if (passed) prevPassedStages.add(stageIndex);
    const nextBestByStage = {
      ...(prevRecord?.bestScoreByStage || {}),
      [stageIndex]: Math.max(prevRecord?.bestScoreByStage[stageIndex] || 0, scorePct),
    };
    const allStagesNowPassed = Array.from({ length: totalStages }).every((_, i) =>
      prevPassedStages.has(i)
    );
    const wasAlreadyComplete =
      Array.from({ length: totalStages }).every((_, i) =>
        (prevRecord?.passedStageIndices || []).includes(i)
      );
    const alreadyDominated = progress.passedEvaluationRecipeIds.includes(recipe.id);

    let next: AcademyState = {
      ...current,
      recipeExamRecords: {
        ...current.recipeExamRecords,
        [recipe.id]: {
          recipeId: recipe.id,
          passedStageIndices: Array.from(prevPassedStages),
          bestScoreByStage: nextBestByStage,
          lastAttemptAt: new Date().toISOString(),
        },
      },
    };

    if (!passed && !stageWasAlreadyPassed && !alreadyDominated) {
      next = recordAcademicFailure(next);
    }

    if (allStagesNowPassed && !wasAlreadyComplete && !alreadyDominated) {
      const rewards = getExamRewardsByDifficulty(recipe.difficulty);
      const overallScore = Math.round(
        Array.from({ length: totalStages }, (_, i) => nextBestByStage[i] || 0)
          .reduce((sum, value) => sum + value, 0) / Math.max(1, totalStages)
      );
      next = addPrestigeEntry(next, {
        source: 'recipe_exam',
        title: `Examen aprobado: ${recipe.title}`,
        points: rewards.prestige,
        detail: `Dificultad ${recipe.difficulty} (${totalStages} ${totalStages === 1 ? 'etapa' : 'etapas'})`,
      });
      if (overallScore >= 90) {
        next = addPrestigeEntry(next, {
          source: 'excellence',
          title: `Mención de excelencia: ${recipe.title}`,
          points: 10,
          detail: `Promedio de todas las etapas: ${overallScore}%`,
        });
      }
      next = { ...next, culicoins: next.culicoins + rewards.culicoins };
    }

    academyStateRef.current = next;
    setAcademyState(next);

    if (allStagesNowPassed && !wasAlreadyComplete && !alreadyDominated) {
      const rewards = getExamRewardsByDifficulty(recipe.difficulty);
      setProgress((prev) => {
        if (prev.passedEvaluationRecipeIds.includes(recipe.id)) return prev;
        const withXp = addXpToToday(prev, rewards.xp);
        return {
          ...withXp,
          passedEvaluationRecipeIds: [...withXp.passedEvaluationRecipeIds, recipe.id],
        };
      });
      setPedagogicalMemory((prev) =>
        recordMasteredConcept(prev, {
          knowledge: `Examen completo aprobado en "${recipe.title}" (promedio de etapas)`,
        })
      );
    }
  };

  const handleBookExamStageEvaluated = (params: {
    book: Book;
    stageIndex: number;
    totalStages: number;
    scorePct: number;
    passed: boolean;
    mistakes: { prompt: string; correction: string }[];
  }) => {
    const { book, stageIndex, totalStages, scorePct, passed, mistakes } = params;
    if (mistakes.length > 0) {
      setPedagogicalMemory((prev) =>
        recordLessonOrGymError(prev, {
          topic: `${book.title} · Final del libro (Etapa ${stageIndex + 1})`,
          detail: mistakes[0].correction,
        })
      );
    }

    const current = academyStateRef.current;
    const prevRecord = current.bookExamRecords[book.id];
    const prevPassedStages = new Set(prevRecord?.passedStageIndices || []);
    const stageWasAlreadyPassed = prevPassedStages.has(stageIndex);
    if (passed) prevPassedStages.add(stageIndex);
    const nextBestByStage = {
      ...(prevRecord?.bestScoreByStage || {}),
      [stageIndex]: Math.max(prevRecord?.bestScoreByStage[stageIndex] || 0, scorePct),
    };
    const allStagesNowPassed = Array.from({ length: totalStages }).every((_, i) =>
      prevPassedStages.has(i)
    );
    const wasAlreadyComplete =
      current.passedBookExamIds.includes(book.id) ||
      Array.from({ length: totalStages }, (_, i) => i).every((i) =>
        (prevRecord?.passedStageIndices || []).includes(i)
      );

    let next: AcademyState = {
      ...current,
      bookExamRecords: {
        ...current.bookExamRecords,
        [book.id]: {
          bookId: book.id,
          passedStageIndices: Array.from(prevPassedStages),
          bestScoreByStage: nextBestByStage,
          passedAt:
            allStagesNowPassed && !prevRecord?.passedAt
              ? new Date().toISOString()
              : prevRecord?.passedAt,
          lastAttemptAt: new Date().toISOString(),
        },
      },
    };

    if (!passed && !stageWasAlreadyPassed && !current.passedBookExamIds.includes(book.id)) {
      next = recordAcademicFailure(next);
    }

    if (allStagesNowPassed && !wasAlreadyComplete) {
      const rewards = getBookExamRewards();
      const overallScore = Math.round(
        Array.from({ length: totalStages }, (_, i) => nextBestByStage[i] || 0)
          .reduce((sum, value) => sum + value, 0) / Math.max(1, totalStages)
      );
      next = {
        ...next,
        passedBookExamIds: [...next.passedBookExamIds, book.id],
        culicoins: next.culicoins + rewards.culicoins,
      };
      next = addPrestigeEntry(next, {
        source: 'book_exam',
        title: `Examen final del libro: ${book.title}`,
        points: rewards.prestige,
        detail: `Graduación integradora (${totalStages} etapas)`,
      });
      if (overallScore >= 90) {
        next = addPrestigeEntry(next, {
          source: 'excellence',
          title: `Distinción de tomo: ${book.title}`,
          points: 15,
          detail: `Promedio de todas las etapas: ${overallScore}%`,
        });
      }
    }

    academyStateRef.current = next;
    setAcademyState(next);

    if (allStagesNowPassed && !wasAlreadyComplete) {
      const rewards = getBookExamRewards();
      setProgress((prev) => addXpToToday(prev, rewards.xp));
      setPedagogicalMemory((prev) =>
        recordMasteredConcept(prev, {
          knowledge: `Examen final integrador aprobado: "${book.title}" (promedio de etapas)`,
        })
      );
    }
  };

  const handleFinishCertReport = (
    report: CertificationFinalReport,
    mission: CertificationMission,
    usedHintsCount: number
  ) => {
    const current = academyStateRef.current;
    const alreadyPassed = current.passedCertificationIds.includes(mission.id);
    let next: AcademyState = {
      ...current,
      certificationReports: [report, ...current.certificationReports].slice(0, 20),
    };

    if (!report.passed && !alreadyPassed) {
      next = recordAcademicFailure(next);
    }

    if (report.passed && !alreadyPassed) {
      next = {
        ...next,
        passedCertificationIds: [...next.passedCertificationIds, mission.id],
        culicoins: next.culicoins + mission.culicoinsReward,
      };
      next = addPrestigeEntry(next, {
        source: 'certification',
        title: `Certificación: ${mission.title}`,
        points: mission.prestigeReward,
        detail: `Calificación ${report.overallScore}/100`,
      });
      if (report.overallScore >= 90 && usedHintsCount === 0) {
        next = addPrestigeEntry(next, {
          source: 'excellence',
          title: `Distinción sin pistas: ${mission.title}`,
          points: 15,
          detail: `Aprobación sobresaliente (${report.overallScore}/100)`,
        });
      }
    }

    academyStateRef.current = next;
    setAcademyState(next);

    if (report.passed && !alreadyPassed) {
      setProgress((prev) => addXpToToday(prev, mission.xpReward));
      setPedagogicalMemory((prev) =>
        recordMasteredConcept(prev, {
          knowledge: `Certificación oficial aprobada: ${mission.title} (${report.overallScore}/100)`,
        })
      );
    } else if (!report.passed) {
      setPedagogicalMemory((prev) =>
        recordLessonOrGymError(prev, {
          topic: mission.title,
          skillId: mission.skillFocusIds[0],
          detail: report.mistakesMade[0] || report.professorRecommendations[0],
        })
      );
    }
  };

  const handleCompleteAsyncChallenge = (params: {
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
  }) => {
    const current = academyStateRef.current;
    const todayKey = getTodayKey();
    const alreadyClaimedToday =
      current.completedChallengeDates[params.challenge.id] === todayKey;
    const xpAwarded = alreadyClaimedToday ? 0 : params.challenge.xpDailyReward;
    const culicoinsAwarded = alreadyClaimedToday
      ? 0
      : params.challenge.culicoinsDailyReward;

    const newRecord = {
      id: `acr-${Date.now()}`,
      challengeId: params.challenge.id,
      mode: params.challenge.mode,
      title: params.challenge.title,
      score: params.score,
      accuracyPct: params.accuracyPct,
      durationSec: params.durationSec,
      verificationCode: params.verificationCode,
      createdAt: new Date().toISOString(),
      opponentReference: params.opponentReference,
    };

    const nextAcademyState: AcademyState = {
      ...current,
      culicoins: current.culicoins + culicoinsAwarded,
      asyncChallengeResults: [newRecord, ...current.asyncChallengeResults].slice(0, 30),
      completedChallengeDates: {
        ...current.completedChallengeDates,
        [params.challenge.id]: todayKey,
      },
    };
    academyStateRef.current = nextAcademyState;
    setAcademyState(nextAcademyState);

    if (xpAwarded > 0) {
      setProgress((prev) => addXpToToday(prev, xpAwarded));
    }

    return { xpAwarded, culicoinsAwarded };
  };

  const handlePurchaseOrEquipCosmetic = (itemId: string) => {
    const res = purchaseCosmetic(academyStateRef.current, itemId);
    if (res.success) {
      academyStateRef.current = res.nextState;
      setAcademyState(res.nextState);
    }
    return { success: res.success, error: res.error };
  };

  const handlePurchaseKitchenItem = (itemId: string) => {
    const currentKitchen = kitchenStateRef.current;
    const currentAcademy = academyStateRef.current;
    const res = purchaseKitchenItemWithCulicoins(
      currentKitchen,
      currentAcademy.culicoins,
      itemId
    );
    if (res.success) {
      const nextAcademy = { ...currentAcademy, culicoins: res.nextCulicoinsBalance };
      kitchenStateRef.current = res.nextKitchenState;
      academyStateRef.current = nextAcademy;
      setKitchenState(res.nextKitchenState);
      setAcademyState(nextAcademy);
    }
    return { success: res.success, error: res.error };
  };

  const handleUpgradeKitchenLevel = () => {
    const currentKitchen = kitchenStateRef.current;
    const currentAcademy = academyStateRef.current;
    const res = upgradeKitchenLevel(currentKitchen, currentAcademy.culicoins);
    if (res.success) {
      const nextAcademy = { ...currentAcademy, culicoins: res.nextCulicoinsBalance };
      kitchenStateRef.current = res.nextKitchenState;
      academyStateRef.current = nextAcademy;
      setKitchenState(res.nextKitchenState);
      setAcademyState(nextAcademy);
    }
    return { success: res.success, error: res.error };
  };

  const handleSaveJournalEntry = (entry: {
    recipeId: string;
    recipeTitle: string;
    servingsCooked: number;
    tag: CookingOutcomeTag;
    note: string;
  }) => {
    const res = addCookingJournalEntry(cookingJournal, entry);
    setCookingJournal(res.nextEntries);
    setDishOfDayState((prev) => updateLastCookedDish(prev, entry.recipeId));

    const meta = COOKING_TAG_META[entry.tag];
    if (meta.isIssue) {
      setPedagogicalMemory((prev) =>
        recordLessonOrGymError(prev, {
          topic: `${entry.recipeTitle} (${meta.label})`,
          detail: entry.note || meta.professorPromptPrefix,
        })
      );
    } else {
      setPedagogicalMemory((prev) =>
        recordMasteredConcept(prev, {
          knowledge: `Bitácora real: ${entry.recipeTitle} (${meta.label})`,
        })
      );
    }
  };

  const handleExportBackup = () => {
    const payload: CulinaBackupPayload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      userProgress: progress,
      channels,
      gameProgress,
      gymProgress,
      pedagogicalMemory,
      academyState,
      cookingJournal,
      narrationPrefs,
      kitchenState,
      guideMemory,
      themePrefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `culina-respaldo-${getTodayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (
    jsonText: string
  ): { success: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText) as unknown;
      if (!isValidCulinaBackup(parsed)) {
        return {
          success: false,
          message: 'El archivo no corresponde a un respaldo válido de Culina.',
        };
      }
      setProgress(parsed.userProgress as UserProgress);
      if (Array.isArray(parsed.channels)) {
        setChannels(parsed.channels as CommunityChannel[]);
      }
      if (parsed.gameProgress && typeof parsed.gameProgress === 'object') {
        setGameProgress(parsed.gameProgress as GameProgress);
      }
      setGymProgress(parsed.gymProgress as GymProgress);
      setPedagogicalMemory(parsed.pedagogicalMemory as PedagogicalMemory);
      setAcademyState(parsed.academyState as AcademyState);
      if (Array.isArray(parsed.cookingJournal)) {
        setCookingJournal(parsed.cookingJournal);
      }
      if (parsed.narrationPrefs && typeof parsed.narrationPrefs === 'object') {
        setNarrationPrefs(parsed.narrationPrefs as NarrationPreferences);
      }
      if (parsed.kitchenState && typeof parsed.kitchenState === 'object') {
        setKitchenState(sanitizeKitchenState(parsed.kitchenState));
      }
      if (parsed.guideMemory && typeof parsed.guideMemory === 'object') {
        const sanitizedGuide = sanitizeGuideMemory(parsed.guideMemory);
        awardedGuideTutorialRef.current = new Set(sanitizedGuide.rewardedTutorialIds);
        setGuideMemory(sanitizedGuide);
      }
      if (parsed.themePrefs && typeof parsed.themePrefs === 'object') {
        setThemePrefs(sanitizeThemePreferences(parsed.themePrefs));
      }
      return {
        success: true,
        message: 'Respaldo restaurado correctamente en este dispositivo.',
      };
    } catch {
      return {
        success: false,
        message: 'No se pudo interpretar el archivo JSON.',
      };
    }
  };

  const handleResetDemo = () => {
    account.allowEmptyOnce();
    const fresh = resetAllDemoData();
    setProgress(fresh.progress);
    setChannels(fresh.channels);
    setGameProgress(resetGameProgress());
    setGymProgress(resetGymProgress());
    setPedagogicalMemory(resetPedagogicalMemory());
    setAcademyState(resetAcademyState(fresh.progress.passedEvaluationRecipeIds));
    setCookingJournal(resetCookingJournal());
    setKitchenState(resetKitchenState());
    awardedGuideTutorialRef.current = new Set();
    setGuideMemory(resetGuideMemory());
    setThemePrefs(resetThemePreferences());
    setDishOfDayState(
      resetDishOfDayState(
        fresh.progress.completedRecipeIds[
          fresh.progress.completedRecipeIds.length - 1
        ] || null
      )
    );
  };

  const handleExecuteAuthorizedGuideAction = (action: GuideAuthorizedAction) => {
    if (isEvaluationLocked) return;

    if (action.kind === 'navigate_tab' && action.tabId) {
      setShowKitchenStudio(false);
      setActiveRecipe(null);
      handleSelectTab(action.tabId);
      return;
    }

    if (action.kind === 'open_kitchen_3d') {
      setActiveRecipe(null);
      setKitchenStudioInitialTab('espacio');
      setShowKitchenStudio(true);
      return;
    }

    if (action.kind === 'open_kitchen_shop') {
      setActiveRecipe(null);
      setKitchenStudioInitialTab('tienda');
      setShowKitchenStudio(true);
      return;
    }

    if (action.kind === 'open_profile_section' && action.profileSection) {
      setShowKitchenStudio(false);
      setActiveRecipe(null);
      handleSelectTab('perfil');
      setProfileRequestedSection({
        section: action.profileSection,
        nonce: Date.now(),
      });
      return;
    }

    if (action.kind === 'open_professor_studio') {
      handleOpenProfessor();
    }
  };

  const isSessionAlreadyCompleted = activeSession
    ? activeSession.mode === 'evaluation'
      ? Boolean(
          activeSession.recipeId &&
            progress.passedEvaluationRecipeIds.includes(activeSession.recipeId)
        )
      : progress.completedLessonIds.includes(activeSession.lesson.id)
    : false;

  const shouldOfferEvaluationAfterLesson = Boolean(
    activeSession &&
      activeSession.mode === 'lesson' &&
      activeSession.recipeId &&
      !progress.passedEvaluationRecipeIds.includes(activeSession.recipeId)
  );

  return (
    <div className="min-h-screen culina-canvas">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        streakDays={progress.streakDays}
        xp={progress.xp}
        onQuickPractice={handleQuickPractice}
        onOpenProfessor={() => handleOpenProfessor()}
      />

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 md:pb-16 md:pt-10">
        {activeTab === 'inicio' && (
          <HomeView
            progress={progress}
            gymXp={gymProgress.gymXp}
            academicPrestige={academyState.academicPrestige}
            passedBookExamIds={academyState.passedBookExamIds}
            dishOfTheDay={dishOfDayResolution.recipe}
            lastCookedRecipe={lastCookedRecipe}
            onStartLesson={handleStartLesson}
            onStartFinalEvaluation={handleStartFinalEvaluation}
            onStartBookFinalExam={setActiveBookExam}
            onOpenRecipe={handleOpenRecipe}
            onOpenBook={handleOpenBookFromHome}
            onGoToBooks={() => handleSelectTab('libros')}
            onOpenProfessor={() => handleOpenProfessor()}
            onGoToGym={() => handleSelectTab('gimnasio')}
            onOpenShoppingList={() => setShowShoppingList(true)}
            kitchenStyleName={getKitchenStyleById(kitchenState.activeStyleId).name}
            kitchenLevel={kitchenState.level}
            kitchenObjectsCount={kitchenState.placedObjects.length}
            onOpenKitchen3D={() => {
              setKitchenStudioInitialTab('espacio');
              setShowKitchenStudio(true);
            }}
            themePrefs={themePrefs}
          />
        )}

        {activeTab === 'libros' && (
          <BooksView
            progress={progress}
            gymProgress={gymProgress}
            passedBookExamIds={academyState.passedBookExamIds}
            selectedBook={selectedBook}
            onSelectBook={setSelectedBook}
            onStartLesson={handleStartLesson}
            onStartFinalEvaluation={handleStartFinalEvaluation}
            onStartBookFinalExam={setActiveBookExam}
            onOpenRecipe={setActiveRecipe}
            onGoToGym={() => handleSelectTab('gimnasio')}
            onOpenShoppingList={() => setShowShoppingList(true)}
          />
        )}

        {activeTab === 'gimnasio' && (
          <CulinaryGymView
            userProgress={progress}
            gymProgress={gymProgress}
            academyState={academyState}
            memory={pedagogicalMemory}
            onStartDrill={setActiveGymDrill}
            onStartCertification={setActiveCertificationMission}
            onOpenProfessor={handleOpenProfessor}
            onOpenBook={handleOpenBookFromHome}
          />
        )}

        {activeTab === 'comunidad' && (
          <CommunityView
            channels={channels}
            userName={progress.userName}
            userProgress={progress}
            academyState={academyState}
            soundEnabled={gameProgress.soundEnabled}
            answeredQuestionIds={progress.answeredQuestionIds}
            completedLessonIds={progress.completedLessonIds}
            onToggleJoinChannel={handleToggleJoinChannel}
            onCreateChannel={handleCreateChannel}
            onAddRecipeToChannel={handleAddRecipeToChannel}
            onAddQuestionToChannel={handleAddQuestionToChannel}
            onAddLessonToChannel={handleAddLessonToChannel}
            onAnswerQuestion={handleAnswerCommunityQuestion}
            onStartLesson={handleStartLesson}
            onOpenCommunityRecipe={setActiveRecipe}
            onTogglePublicRankingOptIn={() =>
              setAcademyState((prev) => ({
                ...prev,
                publicRankingOptIn: !prev.publicRankingOptIn,
              }))
            }
            onCompleteAsyncChallenge={handleCompleteAsyncChallenge}
          />
        )}

        {activeTab === 'jugar' && (
          <PlayView
            userProgress={progress}
            gameProgress={gameProgress}
            onToggleSound={() =>
              setGameProgress((prev) => ({
                ...prev,
                soundEnabled: !prev.soundEnabled,
              }))
            }
            onToggleReduceAnimations={() =>
              setGameProgress((prev) => ({
                ...prev,
                reduceAnimations: !prev.reduceAnimations,
              }))
            }
            onStartGame={setActiveGameLaunch}
          />
        )}

        {activeTab === 'perfil' && (
          <ProfileView
            progress={progress}
            gymProgress={gymProgress}
            academyState={academyState}
            kitchenState={kitchenState}
            journalEntries={cookingJournal}
            narrationPrefs={narrationPrefs}
            onUpdateNarrationPrefs={setNarrationPrefs}
            onUpdateName={(userName) => setProgress((p) => ({ ...p, userName }))}
            onUpdateDailyGoal={(dailyGoalXp) =>
              setProgress((p) => ({ ...p, dailyGoalXp }))
            }
            onPurchaseOrEquipCosmetic={handlePurchaseOrEquipCosmetic}
            onOpenKitchen3D={() => {
              setKitchenStudioInitialTab('espacio');
              setShowKitchenStudio(true);
            }}
            requestedSection={profileRequestedSection}
            themePrefs={themePrefs}
            onSelectTheme={(themeId: CulinaThemeId) =>
              setThemePrefs((prev) =>
                updateThemePreferences(prev, { activeThemeId: themeId })
              )
            }
            onToggleThemeOrnaments={() =>
              setThemePrefs((prev) =>
                updateThemePreferences(prev, {
                  ornamentsEnabled: !prev.ornamentsEnabled,
                })
              )
            }
            onToggleThemeAnimations={() =>
              setThemePrefs((prev) =>
                updateThemePreferences(prev, {
                  animationsEnabled: !prev.animationsEnabled,
                })
              )
            }
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetDemo={handleResetDemo}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      {activeSession && (
        <LessonPlayer
          key={`${activeSession.mode}-${activeSession.lesson.id}`}
          lesson={activeSession.lesson}
          mode={activeSession.mode}
          isAlreadyCompleted={isSessionAlreadyCompleted}
          userName={progress.userName}
          pedagogicalSummary={pedagogicalSummary}
          activeBooksSummary={activeBooksSummary}
          skillMapSummary={skillMapSummary}
          narrationPrefs={narrationPrefs}
          onRecordError={(topic, detail) =>
            setPedagogicalMemory((prev) =>
              recordLessonOrGymError(prev, { topic, detail })
            )
          }
          onRecordStyleUsed={(style: ProfessorInquiryStyle, topic: string) =>
            setPedagogicalMemory((prev) =>
              recordReinforcement(prev, { topic, style })
            )
          }
          onRecordMasteryAfterHelp={(technique, style) =>
            setPedagogicalMemory((prev) =>
              recordMasteredConcept(prev, {
                technique,
                lastEffectiveStyle: style,
              })
            )
          }
          onRecordInterventionDone={() =>
            setPedagogicalMemory((prev) => ({
              ...prev,
              gapInterventionsCompleted: prev.gapInterventionsCompleted + 1,
              lastUpdatedAt: new Date().toISOString(),
            }))
          }
          onMarkLessonStarted={handleMarkLessonStarted}
          onClose={() => setActiveSession(null)}
          onComplete={handleCompleteSession}
          onOpenRecipe={setActiveRecipe}
          onStartFinalEvaluation={
            shouldOfferEvaluationAfterLesson ? handleStartFinalEvaluation : undefined
          }
        />
      )}

      {activeRecipe && (
        <RecipeDetailModal
          recipe={activeRecipe}
          isCooked={progress.completedRecipeIds.includes(activeRecipe.id)}
          masteryStatus={
            activeRecipe.bookId === 'community'
              ? 'pendiente'
              : getRecipeMasteryStatus(activeRecipe.id, progress)
          }
          lessonsCompleted={
            activeRecipe.bookId === 'community'
              ? false
              : areRecipeLessonsCompleted(activeRecipe.id, progress)
          }
          soundEnabled={gameProgress.soundEnabled}
          journalEntries={cookingJournal}
          narrationPrefs={narrationPrefs}
          onUpdateNarrationPrefs={setNarrationPrefs}
          onToggleCooked={handleToggleCookedRecipe}
          onCookedActivity={handleCookedActivity}
          onSaveJournalEntry={handleSaveJournalEntry}
          onAskProfessor={(prompt) => handleOpenProfessor(prompt)}
          onStartLesson={handleStartLesson}
          onStartFinalEvaluation={handleStartFinalEvaluation}
          initialAction={recipeInitialAction}
          onClose={() => {
            setActiveRecipe(null);
            setRecipeInitialAction(null);
          }}
        />
      )}

      {showShoppingList && (
        <ShoppingListModal
          passedRecipeIds={progress.passedEvaluationRecipeIds}
          onClose={() => setShowShoppingList(false)}
        />
      )}

      {activeGameLaunch && (
        <GameSessionModal
          gameId={activeGameLaunch.gameId}
          initialDifficulty={activeGameLaunch.difficulty}
          fixedScenario={activeGameLaunch.fixedScenario}
          isDailyChallenge={activeGameLaunch.isDailyChallenge}
          gameProgress={gameProgress}
          userProgress={progress}
          onToggleSound={() =>
            setGameProgress((prev) => ({
              ...prev,
              soundEnabled: !prev.soundEnabled,
            }))
          }
          onToggleReduceAnimations={() =>
            setGameProgress((prev) => ({
              ...prev,
              reduceAnimations: !prev.reduceAnimations,
            }))
          }
          onRecordResult={handleRecordGameResult}
          onOpenRecipe={setActiveRecipe}
          onClose={() => setActiveGameLaunch(null)}
        />
      )}

      {activeGymDrill && (
        <GymDrillPlayer
          drill={activeGymDrill}
          soundEnabled={gameProgress.soundEnabled}
          onComplete={handleCompleteGymDrill}
          onAskProfessor={(prompt) => {
            setActiveGymDrill(null);
            handleOpenProfessor(prompt);
          }}
          onClose={() => setActiveGymDrill(null)}
        />
      )}

      {activeExamRecipe && (
        <RecipeExamModal
          recipe={activeExamRecipe}
          examRecord={academyState.recipeExamRecords[activeExamRecipe.id]}
          isRecipeAlreadyDominated={progress.passedEvaluationRecipeIds.includes(
            activeExamRecipe.id
          )}
          remainingAttempts={getRemainingCertAttempts(academyState)}
          soundEnabled={gameProgress.soundEnabled}
          onStageEvaluated={handleStageEvaluated}
          onGoToGym={() => {
            setActiveExamRecipe(null);
            handleSelectTab('gimnasio');
          }}
          onClose={() => setActiveExamRecipe(null)}
        />
      )}

      {activeBookExam && (
        <BookExamModal
          book={activeBookExam}
          examRecord={academyState.bookExamRecords[activeBookExam.id]}
          isBookAlreadyCertified={academyState.passedBookExamIds.includes(
            activeBookExam.id
          )}
          remainingAttempts={getRemainingCertAttempts(academyState)}
          soundEnabled={gameProgress.soundEnabled}
          onStageEvaluated={handleBookExamStageEvaluated}
          onGoToGym={() => {
            setActiveBookExam(null);
            handleSelectTab('gimnasio');
          }}
          onClose={() => setActiveBookExam(null)}
        />
      )}

      {activeCertificationMission && (
        <CertificationMissionModal
          mission={activeCertificationMission}
          remainingAttempts={getRemainingCertAttempts(
            academyState,
            activeCertificationMission.id
          )}
          alreadyPassed={academyState.passedCertificationIds.includes(
            activeCertificationMission.id
          )}
          soundEnabled={gameProgress.soundEnabled}
          userName={progress.userName}
          pedagogicalSummary={pedagogicalSummary}
          activeBooksSummary={activeBooksSummary}
          skillMapSummary={skillMapSummary}
          onFinishReport={handleFinishCertReport}
          onGoToGymSkill={() => {
            setActiveCertificationMission(null);
            handleSelectTab('gimnasio');
          }}
          onClose={() => setActiveCertificationMission(null)}
        />
      )}

      {showProfessorStudio && (
        <ProfessorStudioModal
          userProgress={progress}
          gymProgress={gymProgress}
          memory={pedagogicalMemory}
          narrationPrefs={narrationPrefs}
          initialPrompt={professorInitialPrompt}
          onUpdateMemory={setPedagogicalMemory}
          onOpenGym={() => handleSelectTab('gimnasio')}
          onClose={() => {
            setShowProfessorStudio(false);
            setProfessorInitialPrompt(undefined);
          }}
        />
      )}

      {showKitchenStudio && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--culina-bg-canvas)] p-6 text-center">
              <div className="space-y-2 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] px-6 py-5 shadow-sm">
                <p className="font-display text-lg font-semibold text-[var(--culina-text-primary)]">
                  Preparando tu Cocina 3D...
                </p>
                <p className="text-xs text-[var(--culina-text-muted)]">
                  Cargando escena arquitectónica y modelos interactivos.
                </p>
              </div>
            </div>
          }
        >
          <LazyKitchenStudioModal
            kitchenState={kitchenState}
            culicoinsBalance={academyState.culicoins}
            activeThemeId={themePrefs.activeThemeId}
            onChangeStyle={(styleId: KitchenStyleId) => {
              const res = changeKitchenStyle(kitchenState, styleId);
              if (res.success) setKitchenState(res.nextState);
              return { success: res.success, error: res.error };
            }}
            onChangeProfile={(profile: KitchenProfilePreference) =>
              setKitchenState((prev) => changeKitchenProfilePreference(prev, profile))
            }
            onUpgradeLevel={handleUpgradeKitchenLevel}
            onPlaceItem={(params: {
              itemId: string;
              zoneId: KitchenZoneId;
              variantId?: string;
            }) => {
              const res = placeKitchenItem(kitchenState, params);
              if (res.success) setKitchenState(res.nextState);
              return { success: res.success, error: res.error };
            }}
            onMoveItem={(instanceId: string, zoneId: KitchenZoneId) => {
              const res = moveKitchenItem(kitchenState, instanceId, { zoneId });
              if (res.success) setKitchenState(res.nextState);
              return { success: res.success, error: res.error };
            }}
            onRotateItem={(instanceId: string, deltaDeg: number) =>
              setKitchenState((prev) =>
                rotateKitchenItem(prev, instanceId, deltaDeg, 'delta')
              )
            }
            onChangeVariant={(instanceId: string, variantId: string) =>
              setKitchenState((prev) =>
                changeKitchenItemVariant(prev, instanceId, variantId)
              )
            }
            onRemoveItem={(instanceId: string) =>
              setKitchenState((prev) => removeKitchenItem(prev, instanceId))
            }
            onPurchaseItem={handlePurchaseKitchenItem}
            onToggleFavorite={(itemId: string) =>
              setKitchenState((prev) => toggleFavoriteKitchenItem(prev, itemId))
            }
            initialTab={kitchenStudioInitialTab}
            onStudioTabChange={setKitchenActiveTab}
            onClose={() => setShowKitchenStudio(false)}
          />
        </Suspense>
      )}

      <ProfessorGuideWidget
        memory={guideMemory}
        snapshot={guideSnapshot}
        pedagogicalSummary={pedagogicalSummary}
        activeBooksSummary={activeBooksSummary}
        skillMapSummary={skillMapSummary}
        narrationPrefs={narrationPrefs}
        isKitchenOpen={showKitchenStudio}
        onStartTutorial={(tutorialId) =>
          setGuideMemory((prev) => saveActiveTutorialProgress(prev, tutorialId, 0))
        }
        onStepChange={(tutorialId, stepIndex) =>
          setGuideMemory((prev) =>
            saveActiveTutorialProgress(prev, tutorialId, stepIndex)
          )
        }
        onPauseTutorial={(tutorialId, stepIndex) =>
          setGuideMemory((prev) =>
            saveActiveTutorialProgress(
              prev,
              tutorialId,
              stepIndex,
              new Date().toISOString()
            )
          )
        }
        onCompleteTutorial={(tutorialId) => {
          const alreadyRewarded =
            awardedGuideTutorialRef.current.has(tutorialId) ||
            guideMemory.rewardedTutorialIds.includes(tutorialId);
          awardedGuideTutorialRef.current.add(tutorialId);
          setGuideMemory((prev) => completeTutorial(prev, tutorialId));

          if (!alreadyRewarded) {
            const reward = getTutorialReward(tutorialId);
            const bonusLabels: string[] = [];

            if (reward.xp > 0) {
              setProgress((prev) => addXpToToday(prev, reward.xp));
            }
            if (reward.culicoins > 0) {
              setAcademyState((prev) => ({
                ...prev,
                culicoins: prev.culicoins + reward.culicoins,
              }));
            }

            // Las recompensas especiales se acreditan en los inventarios reales,
            // no quedan solamente anunciadas en el texto del tutorial.
            if (reward.badgeId) {
              if (!academyState.unlockedCollectibleIds.includes(reward.badgeId)) {
                bonusLabels.push('insignia Primer Recorrido');
                setAcademyState((prev) =>
                  prev.unlockedCollectibleIds.includes(reward.badgeId!)
                    ? prev
                    : {
                        ...prev,
                        unlockedCollectibleIds: [...prev.unlockedCollectibleIds, reward.badgeId!],
                        badgeHistory: [
                          ...prev.badgeHistory,
                          { badgeId: reward.badgeId!, unlockedAt: new Date().toISOString() },
                        ],
                      }
                );
              }
            }

            if (reward.kitchenItemId) {
              const alreadyOwnsKitchenReward =
                kitchenState.unlockedItemIds.includes(reward.kitchenItemId) ||
                kitchenState.purchasedItemIds.includes(reward.kitchenItemId);
              if (!alreadyOwnsKitchenReward) {
                bonusLabels.push('Compendio Iluminado en Cocina 3D');
                setKitchenState((prev) =>
                  prev.unlockedItemIds.includes(reward.kitchenItemId!) ||
                  prev.purchasedItemIds.includes(reward.kitchenItemId!)
                    ? prev
                    : {
                        ...prev,
                        updatedAt: new Date().toISOString(),
                        unlockedItemIds: [...prev.unlockedItemIds, reward.kitchenItemId!],
                      }
                );
              }
            }

            setBadgeToast(
              `Tutorial completado: ${reward.summaryLabel} (0 Prestigio)${bonusLabels.length ? ` · Desbloqueaste: ${bonusLabels.join(' + ')}` : ''}`
            );
          }
        }}
        onSkipTutorial={(tutorialId) =>
          setGuideMemory((prev) => skipTutorial(prev, tutorialId))
        }
        onDismissSectionTip={() =>
          setGuideMemory((prev) => dismissSectionTip(prev, currentGuideSection))
        }
        onUpdatePreferences={(patch) =>
          setGuideMemory((prev) => updateGuidePreferences(prev, patch))
        }
        onAppendChatMessage={(msg) =>
          setGuideMemory((prev) => appendGuideChatMessage(prev, msg))
        }
        onClearChatHistory={() =>
          setGuideMemory((prev) => clearGuideChatHistory(prev))
        }
        onExecuteAuthorizedAction={handleExecuteAuthorizedGuideAction}
        onOpenProfessorStudio={() => handleOpenProfessor()}
      />

      {badgeToast && (
        <div className="fixed bottom-20 left-4 z-50 rounded-2xl border border-[var(--culina-border-accent)] bg-[var(--culina-hero-from)] px-4 py-3 text-xs font-semibold text-[var(--culina-hero-text)] shadow-lg md:bottom-6">
          {badgeToast}
        </div>
      )}
    </div>
  );
}
