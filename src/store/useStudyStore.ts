import { useState, useEffect, useCallback } from 'react';
import type {
  AppSettings,
  DomainId,
  MockExamAttempt,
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
};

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
        meta.setAttribute('content', resolved === 'dark' ? '#0e1424' : '#f3f6fc');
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
        studyDates: recordStudyDay(prev.studyDates),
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

  const markReelSeen = useCallback((domainId: DomainId, index: number, reelId: string) => {
    setProgress((prev) => {
      const alreadyDone = prev.completedReels.includes(reelId);
      return {
        ...prev,
        lastReelByDomain: { ...prev.lastReelByDomain, [domainId]: index },
        completedReels: alreadyDone ? prev.completedReels : [...prev.completedReels, reelId],
        studyDates: recordStudyDay(prev.studyDates),
        reelsViewedToday: addTodayReelId(prev.reelsViewedToday, reelId),
      };
    });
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

  const recordQuizResult = useCallback(
    (domainId: DomainId, score: number, missedIds: string[], correctIds: string[]) => {
      setProgress((prev) => {
        const existing = prev.quizRecords[domainId];
        const nextMissed = new Set(prev.missedQuestionIds);
        missedIds.forEach((id) => nextMissed.add(id));
        correctIds.forEach((id) => nextMissed.delete(id));
        return {
          ...prev,
          quizRecords: {
            ...prev.quizRecords,
            [domainId]: {
              bestScore: Math.max(existing?.bestScore ?? 0, score),
              lastScore: score,
              attempts: (existing?.attempts ?? 0) + 1,
              lastAttemptAt: new Date().toISOString(),
            },
          },
          missedQuestionIds: Array.from(nextMissed),
          studyDates: recordStudyDay(prev.studyDates),
        };
      });
    },
    []
  );

  const recordMockAttempt = useCallback(
    (attempt: MockExamAttempt, missedIds: string[], correctIds: string[]) => {
      setProgress((prev) => {
        const nextMissed = new Set(prev.missedQuestionIds);
        missedIds.forEach((id) => nextMissed.add(id));
        correctIds.forEach((id) => nextMissed.delete(id));
        return {
          ...prev,
          mockAttempts: [attempt, ...prev.mockAttempts].slice(0, 20),
          missedQuestionIds: Array.from(nextMissed),
          studyDates: recordStudyDay(prev.studyDates),
        };
      });
    },
    []
  );

  const resolveMissedQuestion = useCallback((questionId: string) => {
    setProgress((prev) => ({
      ...prev,
      missedQuestionIds: prev.missedQuestionIds.filter((id) => id !== questionId),
    }));
  }, []);

  const toggleFlashcardMastered = useCallback((cardId: string) => {
    setProgress((prev) => {
      const exists = prev.masteredFlashcards.includes(cardId);
      return {
        ...prev,
        masteredFlashcards: exists
          ? prev.masteredFlashcards.filter((id) => id !== cardId)
          : [...prev.masteredFlashcards, cardId],
        studyDates: recordStudyDay(prev.studyDates),
      };
    });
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
    markReelSeen,
    toggleBookmark,
    recordQuizResult,
    recordMockAttempt,
    resolveMissedQuestion,
    toggleFlashcardMastered,
    exportData,
    importData,
    resetProgress,
  };
}
