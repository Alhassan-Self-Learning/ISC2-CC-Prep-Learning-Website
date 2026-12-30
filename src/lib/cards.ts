import type { StudyCard } from '../data/assess';
import { MASTERED_STEP, todayISO } from '../store/useStudyStore';
import type { StudyProgress } from '../types';

export type CardStatus = 'new' | 'due' | 'waiting';

/** Cards marked as mastered before spaced repetition existed count as due for a check. */
export function cardStatus(card: StudyCard, progress: StudyProgress): CardStatus {
  const state = progress.cards[card.id];
  if (!state) return progress.masteredFlashcards.includes(card.id) ? 'due' : 'new';
  return state.due <= todayISO() ? 'due' : 'waiting';
}

export const countDue = (cards: StudyCard[], progress: StudyProgress) =>
  cards.filter((c) => cardStatus(c, progress) === 'due').length;

export const cardStep = (id: string, progress: StudyProgress) =>
  progress.cards[id]?.step ?? (progress.masteredFlashcards.includes(id) ? MASTERED_STEP : 0);
