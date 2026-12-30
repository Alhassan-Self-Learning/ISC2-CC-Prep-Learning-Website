import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { ALL_REELS } from '../data';
import { CASES, CONCEPT_CARDS, lessonMinutes, TERM_CARDS } from '../data/assess';
import { countDue } from '../lib/cards';
import {
  buildPlan,
  daysUntil,
  formatDate,
  getDomainStats,
  getNextLesson,
  getReadiness,
  isTaskDone,
  PASS_PERCENT,
  percent,
  plural,
  type PlanTask,
} from '../lib/progress';
import { answeredCount } from '../lib/session';
import { calculateStreak, todayISO } from '../store/useStudyStore';
import { bestResult } from './AssessmentViews';
import { KIND_LABEL, openSessions } from './AssessmentsView';
import { Blueprint, Meter } from './ui';
import type { AppView, StudyProgress } from '../types';

export function taskView(task: PlanTask): AppView {
  if (task.kind === 'lesson') return { type: 'lesson', domainId: task.domainId, index: task.index };
  if (task.kind === 'quiz') return { type: 'practice', domainId: task.domainId };
  return task.kind === 'mock' ? { type: 'mock-exam' } : { type: 'saved' };
}

interface DashboardViewProps {
  progress: StudyProgress;
  dailyGoal: number;
  onNavigate: (view: AppView) => void;
}

interface Suggestion {
  title: string;
  text: string;
  action: string;
  view: AppView;
}

function getSuggestions(progress: StudyProgress): Suggestion[] {
  const stats = getDomainStats(progress);
  const list: Suggestion[] = [];

  for (const e of openSessions().slice(0, 1)) {
    list.push({
      title: `Finish your ${e.title.charAt(0).toLowerCase()}${e.title.slice(1)}`,
      text: `${answeredCount(e.session)} of ${e.session.questionIds.length} answered`,
      action: 'Resume',
      view: e.view,
    });
  }
  if (!progress.assessments.some((a) => a.kind === 'diagnostic')) {
    list.push({
      title: 'Take the diagnostic test',
      text: '18 questions to find your strongest and weakest domains',
      action: 'Start',
      view: { type: 'diagnostic' },
    });
  }
  const due = countDue([...CONCEPT_CARDS, ...TERM_CARDS], progress);
  if (due > 0) {
    list.push({
      title: `Review ${plural(due, 'flashcard')}`,
      text: 'Due today, so you remember them for longer',
      action: 'Review',
      view: { type: 'flashcards' },
    });
  }
  const quiz = stats.find(
    (s) => (s.lessonPct === 100 || s.record) && s.quizPct < PASS_PERCENT,
  );
  if (quiz) {
    list.push({
      title: `Take the ${quiz.domain.title} quiz`,
      text: quiz.record
        ? `Your best is ${quiz.quizPct}%. Aim for ${PASS_PERCENT}%.`
        : 'You have finished every lesson in this domain',
      action: quiz.record ? 'Retake' : 'Start',
      view: { type: 'practice', domainId: quiz.domain.id },
    });
  }
  if (progress.missedQuestionIds.length > 0) {
    list.push({
      title: `Go over ${plural(progress.missedQuestionIds.length, 'mistake')}`,
      text: 'Answer them correctly to clear them',
      action: 'Review',
      view: { type: 'saved' },
    });
  }
  if (getReadiness(stats) >= 50) {
    list.push({
      title: 'Sit a mock exam',
      text: 'Timed and weighted like the real one',
      action: 'Set up',
      view: { type: 'mock-exam' },
    });
  }
  const casesLeft = CASES.filter((c) => !bestResult(progress, c.id)).length;
  list.push({
    title: 'Work through a case study',
    text:
      casesLeft > 0
        ? `${plural(casesLeft, 'realistic situation')} left to solve`
        : 'You have done them all. Try to beat your scores.',
    action: 'Choose',
    view: { type: 'cases' },
  });
  list.push({
    title: 'Play a round of true or false',
    text: '12 statements, about 3 minutes',
    action: 'Start',
    view: { type: 'facts' },
  });
  return list.slice(0, 4);
}

export const DashboardView: React.FC<DashboardViewProps> = ({ progress, dailyGoal, onNavigate }) => {
  const stats = getDomainStats(progress);
  const readiness = getReadiness(stats);
  const next = getNextLesson(progress);
  const [suggestions] = useState(() => getSuggestions(progress));
  const doneCount = progress.completedReels.length;
  const total = ALL_REELS.length;
  const isNew = doneCount === 0 && progress.assessments.length === 0;
  const lesson = next && next.domain.reels[next.index];

  const today = todayISO();
  const plan = progress.plan && progress.plan.examDate > today ? progress.plan : null;
  const planDays = plan ? buildPlan(plan) : [];
  const todayTasks = planDays.find((d) => d.date === today)?.tasks ?? [];
  const nextDay = planDays.find((d) => d.date > today);
  const todayLessons = progress.reelsViewedToday.date === today ? progress.reelsViewedToday.count : 0;
  const streak = calculateStreak(progress.studyDates);
  const recent = progress.assessments.slice(0, 4);

  return (
    <div className="page dashboard">
      <h1 className="page-title">Dashboard</h1>

      <section className="panel">
        <div className="panel-main">
          <h2>
            {isNew
              ? 'Prepare for the ISC2 Certified in Cybersecurity exam'
              : lesson
                ? lesson.title
                : 'You have finished every lesson'}
          </h2>
          <p>
            {isNew
              ? `${total} short lessons, practice after every domain, and mock exams that follow the 2026 exam outline.`
              : lesson
                ? `Next in ${next.domain.title}. Lesson ${next.index + 1} of ${next.domain.reels.length}, about ${lessonMinutes(lesson.id)} minutes.`
                : 'Keep it fresh with mock exams, flashcards and your list of mistakes.'}
          </p>
          <div className="btn-row">
            <button
              className="btn btn-on-panel btn-lg"
              onClick={() =>
                onNavigate(
                  next
                    ? { type: 'lesson', domainId: next.domain.id, index: next.index }
                    : { type: 'mock-exam' },
                )
              }
            >
              {isNew ? 'Start lesson 1' : lesson ? 'Continue learning' : 'Take a mock exam'}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            {isNew && (
              <button
                className="btn btn-panel-outline btn-lg"
                onClick={() => onNavigate({ type: 'diagnostic' })}
              >
                Test what I know first
              </button>
            )}
          </div>
        </div>
        <dl className="panel-stats">
          <div>
            <dt>{plan ? `Exam on ${formatDate(plan.examDate).replace(' ', '\u00A0')}` : 'Exam date'}</dt>
            <dd>
              {plan ? (
                plural(daysUntil(plan.examDate), 'day')
              ) : (
                <button className="panel-link" onClick={() => onNavigate({ type: 'plan' })}>
                  Set your date
                </button>
              )}
            </dd>
          </div>
          <div>
            <dt>Lessons completed</dt>
            <dd>
              {doneCount} of {total}
            </dd>
          </div>
          <div>
            <dt>Study streak</dt>
            <dd>{plural(streak, 'day')}</dd>
          </div>
        </dl>
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Exam readiness: {readiness}%</h2>
          <p>
            <span className="hide-narrow">Each domain is as wide as its share of the exam. </span>
            Lessons and your best quiz score count equally, and the marker shows the {PASS_PERCENT}%
            target.
          </p>
        </div>
        <Blueprint stats={stats} onOpen={(id) => onNavigate({ type: 'course', domainId: id })} />
      </section>

      <div className="split wide-left">
        <section className="card">
          <h2 className="card-title">Recommended next</h2>
          <ul className="action-list">
            {suggestions.map((s) => (
              <li key={s.title}>
                <span className="row-main">
                  <strong>{s.title}</strong>
                  <span>{s.text}</span>
                </span>
                <button className="btn btn-outline btn-sm" onClick={() => onNavigate(s.view)}>
                  {s.action}
                  <span className="sr-only">: {s.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <div className="card-top">
            <h2 className="card-title">Today</h2>
            <button className="text-link" onClick={() => onNavigate({ type: 'plan' })}>
              {plan ? 'Full plan' : 'Make a study plan'}
            </button>
          </div>
          {plan && todayTasks.length > 0 ? (
            <ul className="task-list">
              {todayTasks.map((t) => {
                const done = isTaskDone(t, progress, today);
                return (
                  <li key={t.title}>
                    <button onClick={() => onNavigate(taskView(t))}>
                      <span className={`tick ${done ? 'done' : ''}`} aria-hidden="true">
                        {done && <Check size={13} strokeWidth={3} />}
                      </span>
                      <span>
                        {t.title}
                        {done && <span className="sr-only">, done</span>}
                      </span>
                      <span className="row-side">{t.minutes} min</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="goal">
              <p>
                <strong>
                  {todayLessons} of {dailyGoal}
                </strong>{' '}
                lessons
              </p>
              <Meter value={percent(todayLessons, dailyGoal)} label="Daily goal" />
              <p className="fine-print">
                {plan
                  ? nextDay
                    ? `Nothing is planned for today. Your next study day is ${formatDate(nextDay.date, { weekday: 'long' })}.`
                    : 'Nothing is planned for today.'
                  : 'Your daily goal. You can change it in Settings.'}
              </p>
            </div>
          )}
        </section>
      </div>

      {recent.length > 0 && (
        <section className="card">
          <div className="card-top">
            <h2 className="card-title">Recent results</h2>
            <button className="text-link" onClick={() => onNavigate({ type: 'progress' })}>
              All results
            </button>
          </div>
          <ul className="result-list">
            {recent.map((a) => (
              <li key={a.id}>
                <span className="row-main">
                  <strong>{a.title}</strong>
                  <span>
                    {a.title === KIND_LABEL[a.kind] ? '' : `${KIND_LABEL[a.kind]}, `}
                    {formatDate(a.date)}
                  </span>
                </span>
                <Meter value={percent(a.correct, a.total)} target={PASS_PERCENT} />
                <span className="num">{percent(a.correct, a.total)}%</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
