import type { DomainId } from '../../types';
import { ALL_REELS, DOMAINS, FLASHCARDS } from '../index';
import { CASES } from './cases';
import { EXPLANATIONS } from './explanations';
import { GLOSSARY } from './glossary';
import { STATEMENTS } from './statements';
import type { AssessQuestion } from './types';

export { CASES } from './cases';
export { EXERCISES } from './exercises';
export { GLOSSARY } from './glossary';
export { STATEMENTS } from './statements';
export type * from './types';

const explain = (id: string, fallbackLesson: string) =>
  EXPLANATIONS[id] ?? { lesson: fallbackLesson, why: '' };

/** The 15 questions of each domain quiz */
export const QUIZ: Record<DomainId, AssessQuestion[]> = Object.fromEntries(
  DOMAINS.map((d) => [
    d.id,
    d.practiceQuestions.map((q) => ({ ...q, ...explain(q.id, d.reels[1].id) })),
  ]),
) as unknown as Record<DomainId, AssessQuestion[]>;

/** "Ch 5: Governance Concepts" becomes "Governance Concepts" */
const chapterTopic = (chapter: string) => chapter.replace(/^(Ch|Chapter) \d+:?\s*/, '');

/** End-of-chapter questions, which also appear inside the lessons */
const CHAPTER_CHECKS: AssessQuestion[] = DOMAINS.flatMap((d) =>
  d.reels.flatMap((r) =>
    (r.pdfQuestions ?? []).map((q) => ({
      ...q,
      ...explain(q.id, r.id),
      domainId: d.id,
      topic: d.id === 'ai' ? 'AI security' : chapterTopic(r.chapter),
      question: q.question.replace(/^Q\d+\.\s*/, ''),
    })),
  ),
);

/** Every standalone multiple-choice question. Mock exams and custom tests draw from here. */
export const BANK: AssessQuestion[] = [...DOMAINS.flatMap((d) => QUIZ[d.id]), ...CHAPTER_CHECKS];

/** Every gradable question, including the ones that only make sense inside a case study. */
export const QUESTION_MAP = new Map<string, AssessQuestion>(
  [...BANK, ...CASES.flatMap((c) => c.questions), ...STATEMENTS].map((q) => [q.id, q]),
);

export const LESSONS = new Map(ALL_REELS.map((entry) => [entry.reel.id, entry]));

export interface StudyCard {
  id: string;
  domainId: DomainId;
  category: string;
  front: string;
  back: string;
  pageRef?: string;
}

export const CONCEPT_CARDS: StudyCard[] = FLASHCARDS;
export const TERM_CARDS: StudyCard[] = GLOSSARY.map((g) => ({
  id: `term-${g.term}`,
  domainId: g.domainId,
  category: 'Key term',
  front: g.term,
  back: g.long ? `${g.long}. ${g.def}` : g.def,
}));

export function shuffle<T>(list: readonly T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** The order to show a question's choices in. The same seed always gives the same order. */
export function choiceOrder(q: AssessQuestion, seed: number): number[] {
  const order = q.choices.map((_, i) => i);
  if (q.fixedOrder || seed === 0) return order;
  let h = seed;
  for (const ch of q.id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  for (let i = order.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((h / 4294967296) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export const newSeed = () => Math.floor(Math.random() * 2147483646) + 1;

const EXAM_WEIGHTS: Record<DomainId, number> = {
  d1: 0.24, d2: 0.17, d3: 0.2, d4: 0.21, d5: 0.13, ai: 0.05,
};

/** Pick questions in proportion to the exam blueprint, topping up where a domain runs short. */
export function buildWeightedExam(count: number): AssessQuestion[] {
  const picked = (Object.keys(EXAM_WEIGHTS) as DomainId[]).flatMap((id) =>
    shuffle(BANK.filter((q) => q.domainId === id)).slice(
      0,
      Math.max(1, Math.round(count * EXAM_WEIGHTS[id])),
    ),
  );
  const used = new Set(picked.map((q) => q.id));
  const rest = shuffle(BANK.filter((q) => !used.has(q.id)));
  return shuffle([...shuffle(picked).slice(0, count), ...rest.slice(0, Math.max(0, count - picked.length))]);
}

/** Rough reading time in minutes, counting about a minute per question. */
export function lessonMinutes(lessonId: string): number {
  const reel = LESSONS.get(lessonId)?.reel;
  if (!reel) return 2;
  const words = [
    reel.lead ?? '',
    ...(reel.bullets ?? []).map((b) => `${b.label ?? ''} ${b.text}`),
    ...(reel.table?.rows.flat() ?? []),
    ...(reel.numberedList ?? []),
    reel.callout?.body ?? '',
    reel.secondaryCallout?.body ?? '',
  ]
    .join(' ')
    .split(/\s+/).length;
  const checks = (reel.pdfQuestions?.length ?? 0) + (reel.selfChecks?.length ?? 0) * 0.5;
  return Math.max(2, Math.round(words / 130 + checks + (reel.diagramId ? 1 : 0)));
}
