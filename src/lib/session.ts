import { newSeed, QUESTION_MAP, type AssessQuestion } from '../data/assess';
import type { DomainId } from '../types';

/**
 * An assessment in progress. The storage keys and the older fields match what earlier versions
 * of the site saved, so a quiz or mock exam left unfinished there can still be resumed.
 */
export interface Session {
  questionIds: string[];
  /** Fixes the order of each question's choices. 0 keeps the written order. */
  seed: number;
  currentIdx: number;
  answers: Record<string, number>;
  flagged: Record<string, boolean>;
  elapsed: number;
  /** Seconds allowed, or undefined when untimed */
  limit?: number;
  feedback: 'immediate' | 'end';
}

interface LegacyFields {
  secondsLeft?: number;
  startSeconds?: number;
}

export const sessionKeys = {
  quiz: (id: DomainId) => `isc2_cc_active_quiz_${id}_v1`,
  mock: 'isc2_cc_active_mock_v1',
  diagnostic: 'isc2_cc_active_diagnostic_v1',
  custom: 'isc2_cc_active_custom_v1',
  facts: 'isc2_cc_active_facts_v1',
  mistakes: 'isc2_cc_active_mistakes_v1',
  caseStudy: (id: string) => `isc2_cc_active_case_${id}_v1`,
};

export function newSession(
  questions: AssessQuestion[],
  options: Pick<Session, 'feedback' | 'limit'>,
): Session {
  return {
    questionIds: questions.map((q) => q.id),
    seed: newSeed(),
    currentIdx: 0,
    answers: {},
    flagged: {},
    elapsed: 0,
    ...options,
  };
}

/** `fallbackIds` covers old quiz drafts, which did not store which questions they held. */
export function loadSession(key: string, fallbackIds: string[] = []): Session | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Partial<Session> & LegacyFields;
    const questionIds = (saved.questionIds ?? fallbackIds).filter((id) => QUESTION_MAP.has(id));
    if (questionIds.length === 0 || typeof saved.answers !== 'object') return null;
    const limit = saved.limit ?? saved.startSeconds;
    return {
      questionIds,
      seed: saved.seed ?? 0,
      currentIdx: Math.min(Math.max(saved.currentIdx ?? 0, 0), questionIds.length - 1),
      answers: saved.answers ?? {},
      flagged: saved.flagged ?? {},
      elapsed:
        saved.elapsed ??
        (saved.startSeconds !== undefined ? saved.startSeconds - (saved.secondsLeft ?? 0) : 0),
      limit,
      feedback: saved.feedback ?? (limit ? 'end' : 'immediate'),
    };
  } catch {
    return null;
  }
}

export function saveSession(key: string, session: Session) {
  try {
    localStorage.setItem(key, JSON.stringify(session));
  } catch {
    // Storage is full or blocked. The app shell already warns about that.
  }
}

export function clearSession(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Same as above
  }
}

export const answeredCount = (s: Session) => Object.keys(s.answers).length;
