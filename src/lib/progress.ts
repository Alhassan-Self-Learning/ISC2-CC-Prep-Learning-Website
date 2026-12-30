import { DOMAINS } from '../data';
import { lessonMinutes, QUESTION_MAP } from '../data/assess';
import { addDays, todayISO, toLocalISO } from '../store/useStudyStore';
import type { DomainId, DomainQuizRecord, DomainSection, StudyPlan, StudyProgress } from '../types';

export const PASS_PERCENT = 70;
export const PASS_SCORE = 700;
export const RETEST_TITLE = 'Mistakes retest';

export const percent = (part: number, whole: number) =>
  whole === 0 ? 0 : Math.round((part / whole) * 100);

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function formatDate(iso: string, options?: Intl.DateTimeFormatOptions): string {
  const date = iso.length === 10 ? new Date(`${iso}T00:00:00`) : new Date(iso);
  return date.toLocaleDateString('en', options ?? { month: 'short', day: 'numeric' });
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  if (m >= 60) return `${Math.floor(m / 60)} h ${m % 60} min`;
  if (m >= 10) return `${m} min`;
  return m > 0 ? `${m} min ${seconds % 60} s` : `${seconds} s`;
}

export interface DomainStats {
  domain: DomainSection;
  doneLessons: number;
  lessonPct: number;
  record?: DomainQuizRecord;
  quizPct: number;
  /** 0 to 100: half lessons completed, half best domain quiz score */
  ready: number;
}

export function getDomainStats(progress: StudyProgress): DomainStats[] {
  const done = new Set(progress.completedReels);
  return DOMAINS.map((domain) => {
    const doneLessons = domain.reels.filter((r) => done.has(r.id)).length;
    const record = progress.quizRecords[domain.id];
    const quizRatio = Math.min(1, (record?.bestScore ?? 0) / domain.practiceQuestions.length);
    return {
      domain,
      doneLessons,
      lessonPct: percent(doneLessons, domain.reels.length),
      record,
      quizPct: Math.round(quizRatio * 100),
      ready: Math.round(((doneLessons / domain.reels.length + quizRatio) / 2) * 100),
    };
  });
}

/** Readiness across the exam, weighted by how much each domain counts. */
export function getReadiness(stats: DomainStats[]): number {
  const total = stats.reduce((sum, s) => sum + s.domain.weightPercent, 0);
  return Math.round(stats.reduce((sum, s) => sum + s.ready * s.domain.weightPercent, 0) / total);
}

/** The first unfinished lesson, starting from where the learner last was in that domain. */
export function getNextLesson(
  progress: StudyProgress,
): { domain: DomainSection; index: number } | null {
  const done = new Set(progress.completedReels);
  for (const domain of DOMAINS) {
    if (domain.reels.every((r) => done.has(r.id))) continue;
    const from = progress.lastReelByDomain[domain.id] ?? 0;
    const later = domain.reels.findIndex((r, i) => i >= from && !done.has(r.id));
    return { domain, index: later >= 0 ? later : domain.reels.findIndex((r) => !done.has(r.id)) };
  }
  return null;
}

export interface TopicStat {
  topic: string;
  domainId: DomainId;
  lesson: string;
  correct: number;
  seen: number;
  pct: number;
}

/** Accuracy per topic over every answer given, weakest first. */
export function getTopicStats(progress: StudyProgress): TopicStat[] {
  const topics = new Map<string, TopicStat>();
  for (const [id, stat] of Object.entries(progress.questionStats)) {
    const q = QUESTION_MAP.get(id);
    if (!q) continue;
    const key = `${q.domainId}|${q.topic.toLowerCase()}`;
    const entry = topics.get(key) ?? {
      topic: q.topic,
      domainId: q.domainId,
      lesson: q.lesson,
      correct: 0,
      seen: 0,
      pct: 0,
    };
    entry.correct += stat.correct;
    entry.seen += stat.seen;
    entry.pct = percent(entry.correct, entry.seen);
    topics.set(key, entry);
  }
  return [...topics.values()].sort((a, b) => a.pct - b.pct || b.seen - a.seen);
}

/* ---------- Study plan ---------- */

export type PlanTask =
  | { kind: 'lesson'; id: string; domainId: DomainId; index: number; title: string; minutes: number }
  | { kind: 'quiz'; domainId: DomainId; title: string; minutes: number }
  | { kind: 'mock' | 'mistakes'; title: string; minutes: number };

export interface PlanDay {
  date: string;
  tasks: PlanTask[];
  minutes: number;
}

export const passedQuizzes = (progress: StudyProgress): DomainId[] =>
  getDomainStats(progress)
    .filter((s) => s.quizPct >= PASS_PERCENT)
    .map((s) => s.domain.id);

export const takeSnapshot = (progress: StudyProgress): StudyPlan['snapshot'] => ({
  date: todayISO(),
  lessons: progress.completedReels,
  quizzes: passedQuizzes(progress),
});

const daysBetween = (from: string, to: string) =>
  Math.round(
    (new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86400000,
  );

export const daysUntil = (iso: string) => daysBetween(todayISO(), iso);

/**
 * Spread what is left over the study days before the exam. About a fifth of the days, up to six,
 * are kept at the end for mock exams and mistakes.
 */
export function buildPlan(plan: StudyPlan): PlanDay[] {
  const start = plan.snapshot.date;
  const dates: string[] = [];
  for (let i = 0; i < daysBetween(start, plan.examDate) && i < 366; i++) {
    const date = addDays(start, i);
    if (plan.weekdays.includes(new Date(`${date}T00:00:00`).getDay())) dates.push(date);
  }
  if (dates.length === 0) return [];

  const finished = new Set(plan.snapshot.lessons);
  const passed = new Set(plan.snapshot.quizzes);
  const queue: PlanTask[] = DOMAINS.flatMap((d) => [
    ...d.reels.flatMap((r, index) =>
      finished.has(r.id)
        ? []
        : [
            {
              kind: 'lesson' as const,
              id: r.id,
              domainId: d.id,
              index,
              title: r.title,
              minutes: lessonMinutes(r.id),
            },
          ],
    ),
    ...(passed.has(d.id)
      ? []
      : [
          {
            kind: 'quiz' as const,
            domainId: d.id,
            title: `${d.shortLabel} quiz: ${d.title}`,
            minutes: 12,
          },
        ]),
  ]);

  const reviewDays =
    queue.length === 0
      ? dates.length
      : dates.length < 3
        ? 0
        : Math.min(6, Math.max(1, Math.round(dates.length / 5)));
  const studyDays = dates.length - reviewDays;
  let left = queue.reduce((sum, t) => sum + t.minutes, 0);

  const days = dates.slice(0, studyDays).map((date, i): PlanDay => {
    const target = left / (studyDays - i);
    const tasks: PlanTask[] = [];
    let minutes = 0;
    while (queue.length > 0 && (minutes === 0 || minutes + queue[0].minutes / 2 <= target)) {
      const task = queue.shift()!;
      tasks.push(task);
      minutes += task.minutes;
    }
    left -= minutes;
    return { date, tasks, minutes };
  });
  // Rounding can leave a task or two over
  if (queue.length > 0 && days.length > 0) {
    const last = days[days.length - 1];
    last.tasks.push(...queue);
    last.minutes += queue.reduce((sum, t) => sum + t.minutes, 0);
  }

  const review = dates.slice(studyDays).map((date, i): PlanDay => {
    const tasks: PlanTask[] =
      i % 2 === 0
        ? [{ kind: 'mock', title: 'Mock exam', minutes: 60 }]
        : [{ kind: 'mistakes', title: 'Review your mistakes', minutes: 30 }];
    return { date, tasks, minutes: tasks[0].minutes };
  });

  return [...days, ...review].filter((d) => d.tasks.length > 0);
}

/** Whether a planned task is finished. Mock exams and reviews count when done on their day. */
export function isTaskDone(task: PlanTask, progress: StudyProgress, date: string): boolean {
  if (task.kind === 'lesson') return progress.completedReels.includes(task.id);
  if (task.kind === 'quiz') return passedQuizzes(progress).includes(task.domainId);
  if (task.kind === 'mock')
    return progress.mockAttempts.some((a) => toLocalISO(new Date(a.date)) === date);
  return progress.assessments.some(
    (a) => a.title === RETEST_TITLE && toLocalISO(new Date(a.date)) === date,
  );
}
