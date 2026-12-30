import { useState, useEffect, useCallback } from 'react';
import type {
  AppSettings,
  AssessmentRecord,
  DomainId,
  MockExamAttempt,
  StudyPlan,
  StudyProgress,
} from '../types';

const SETTINGS_KEY = 'isc2_cc_studio_settings_v1';
const PROGRESS_KEY = 'isc2_cc_studio_progress_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  fontScale: 'standard',
  showPageTags: true,
  showKeyboardHints: true,
  reducedMotion: false,
  quizFeedbackMode: 'immediate',
  dailyGoalReels: 15,
};

export function toLocalISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toLocalISO(new Date());
}

export const DEFAULT_PROGRESS: StudyProgress = {
  completedReels: [],
  bookmarkedReels: [],
  lastReelByDomain: {},
  quizRecords: {},
  missedQuestionIds: [],
  masteredFlashcards: [],
  mockAttempts: [],
  studyDates: [],
  reelsViewedToday: { date: todayISO(), count: 0, ids: [] },
  assessments: [],
  questionStats: {},
  cards: {},
  notes: {},
  activity: {},
  plan: null,
};

/** Days until a card is shown again, by step */
export const CARD_INTERVALS = [0, 1, 3, 7, 16, 35];
/** From this step on a card counts as mastered */
export const MASTERED_STEP = 3;
export type CardRating = 'again' | 'hard' | 'good' | 'easy';

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toLocalISO(d);
}

/** Where a rating moves a card, and when it is due again */
export function nextCardState(step: number, rating: CardRating) {
  const top = CARD_INTERVALS.length - 1;
  const next = {
    again: 0,
    hard: Math.max(1, step),
    good: Math.min(step + 1, top),
    easy: Math.min(step + 2, top),
  }[rating];
  return { step: next, due: addDays(todayISO(), CARD_INTERVALS[next]) };
}

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function calculateStreak(dates: string[]): number {
  if (!dates.length) return 0;
  const unique = Array.from(new Set(dates)).sort().reverse();
  const today = todayISO();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;

  if (unique[0] !== today && unique[0] !== yesterday) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < unique.length; i++) {
    const prev = new Date(unique[i - 1] + 'T00:00:00');
    const curr = new Date(unique[i] + 'T00:00:00');
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export function useStudyStore() {
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadJSON(SETTINGS_KEY, DEFAULT_SETTINGS)
  );
  const [progress, setProgress] = useState<StudyProgress>(() =>
    loadJSON(PROGRESS_KEY, DEFAULT_PROGRESS)
  );
  const [storageError, setStorageError] = useState(false);

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      setStorageError(true);
    }
  }, [settings]);

  // Persist progress
  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      setStorageError(true);
    }
  }, [progress]);

  // Apply theme & fontScale & reducedMotion to document root
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const resolved =
        settings.theme === 'system'
          ? media.matches
            ? 'dark'
            : 'light'
          : settings.theme;
      root.setAttribute('data-theme', resolved);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', resolved === 'dark' ? '#0f1b24' : '#ffffff');
      }
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    root.setAttribute('data-font-scale', settings.fontScale);
    root.setAttribute('data-reduced-motion', settings.reducedMotion ? 'true' : 'false');

    return () => media.removeEventListener('change', applyTheme);
  }, [settings.theme, settings.fontScale, settings.reducedMotion]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const recordStudyDay = (dates: string[]): string[] => {
    const today = todayISO();
    return dates.includes(today) ? dates : [...dates, today];
  };

  const bumpActivity = (activity: Record<string, number>, by = 1) => {
    const today = todayISO();
    return { ...activity, [today]: (activity[today] ?? 0) + by };
  };

  const addTodayReelId = (
    prevToday: StudyProgress['reelsViewedToday'],
    reelId: string
  ): StudyProgress['reelsViewedToday'] => {
    const today = todayISO();
    const existingIds =
      prevToday.date === today ? Array.from(new Set(prevToday.ids ?? [])) : [];
    const nextIds = existingIds.includes(reelId) ? existingIds : [...existingIds, reelId];
    return {
      date: today,
      ids: nextIds,
      count: nextIds.length,
    };
  };

  const toggleReelCompleted = useCallback((reelId: string) => {
    setProgress((prev) => {
      const exists = prev.completedReels.includes(reelId);
      const completedReels = exists
        ? prev.completedReels.filter((id) => id !== reelId)
        : [...prev.completedReels, reelId];
      return {
        ...prev,
        completedReels,
        studyDates: exists ? prev.studyDates : recordStudyDay(prev.studyDates),
        activity: exists ? prev.activity : bumpActivity(prev.activity),
        reelsViewedToday: exists
          ? prev.reelsViewedToday
          : addTodayReelId(prev.reelsViewedToday, reelId),
      };
    });
  }, []);

  const recordLastReelPosition = useCallback((domainId: DomainId, index: number) => {
    setProgress((prev) =>
      prev.lastReelByDomain[domainId] === index
        ? prev
        : { ...prev, lastReelByDomain: { ...prev.lastReelByDomain, [domainId]: index } }
    );
  }, []);

  const toggleBookmark = useCallback((reelId: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarkedReels.includes(reelId);
      return {
        ...prev,
        bookmarkedReels: exists
          ? prev.bookmarkedReels.filter((id) => id !== reelId)
          : [...prev.bookmarkedReels, reelId],
      };
    });
  }, []);

  /** Save a finished assessment, its answers and, where they apply, the quiz or mock exam record. */
  const recordAssessment = useCallback(
    (
      record: AssessmentRecord,
      missedIds: string[],
      correctIds: string[],
      mock?: MockExamAttempt
    ) => {
      setProgress((prev) => {
        const questionStats = { ...prev.questionStats };
        const mark = (id: string, right: boolean) => {
          const old = questionStats[id];
          questionStats[id] = {
            seen: (old?.seen ?? 0) + 1,
            correct: (old?.correct ?? 0) + (right ? 1 : 0),
            lastCorrect: right,
          };
        };
        missedIds.forEach((id) => mark(id, false));
        correctIds.forEach((id) => mark(id, true));

        const missed = new Set(prev.missedQuestionIds);
        missedIds.forEach((id) => missed.add(id));
        correctIds.forEach((id) => missed.delete(id));

        const quizRecords = { ...prev.quizRecords };
        if (record.kind === 'quiz' && record.refId) {
          const domainId = record.refId as DomainId;
          const old = quizRecords[domainId];
          quizRecords[domainId] = {
            bestScore: Math.max(old?.bestScore ?? 0, record.correct),
            lastScore: record.correct,
            attempts: (old?.attempts ?? 0) + 1,
            lastAttemptAt: record.date,
          };
        }

        return {
          ...prev,
          questionStats,
          quizRecords,
          missedQuestionIds: Array.from(missed),
          assessments: [record, ...prev.assessments].slice(0, 200),
          mockAttempts: mock ? [mock, ...prev.mockAttempts].slice(0, 20) : prev.mockAttempts,
          studyDates: recordStudyDay(prev.studyDates),
          activity: bumpActivity(prev.activity, record.total),
        };
      });
    },
    []
  );

  const rateCard = useCallback((cardId: string, rating: CardRating) => {
    setProgress((prev) => {
      const legacyStep = prev.masteredFlashcards.includes(cardId) ? MASTERED_STEP : 0;
      const state = nextCardState(prev.cards[cardId]?.step ?? legacyStep, rating);
      const others = prev.masteredFlashcards.filter((id) => id !== cardId);
      return {
        ...prev,
        cards: { ...prev.cards, [cardId]: state },
        masteredFlashcards: state.step >= MASTERED_STEP ? [...others, cardId] : others,
        studyDates: recordStudyDay(prev.studyDates),
        activity: bumpActivity(prev.activity),
      };
    });
  }, []);

  const saveNote = useCallback((lessonId: string, text: string) => {
    setProgress((prev) => {
      const notes = { ...prev.notes };
      if (text.trim()) notes[lessonId] = { text, updatedAt: new Date().toISOString() };
      else delete notes[lessonId];
      return { ...prev, notes };
    });
  }, []);

  const savePlan = useCallback((plan: StudyPlan | null) => {
    setProgress((prev) => ({ ...prev, plan }));
  }, []);

  const resolveMissedQuestion = useCallback((questionId: string) => {
    setProgress((prev) => ({
      ...prev,
      missedQuestionIds: prev.missedQuestionIds.filter((id) => id !== questionId),
    }));
  }, []);

  const exportData = useCallback(() => {
    return JSON.stringify(
      { version: 1, exportedAt: new Date().toISOString(), settings, progress },
      null,
      2
    );
  }, [settings, progress]);

  const importData = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed?.settings && !parsed?.progress) return false;
      if (parsed.settings) {
        setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
      }
      if (parsed.progress) {
        setProgress({ ...DEFAULT_PROGRESS, ...parsed.progress });
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
  }, []);

  return {
    settings,
    progress,
    storageError,
    dismissStorageError: () => setStorageError(false),
    updateSettings,
    toggleReelCompleted,
    recordLastReelPosition,
    toggleBookmark,
    recordAssessment,
    resolveMissedQuestion,
    rateCard,
    saveNote,
    savePlan,
    exportData,
    importData,
    resetProgress,
  };
}
