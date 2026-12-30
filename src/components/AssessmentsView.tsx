import React, { useState } from 'react';
import { DOMAINS } from '../data';
import { BANK, CASES, EXERCISES, STATEMENTS } from '../data/assess';
import { formatDate, getDomainStats, PASS_PERCENT, percent } from '../lib/progress';
import { answeredCount, loadSession, sessionKeys, type Session } from '../lib/session';
import { domainLabel } from './AssessmentRunner';
import { bestResult } from './AssessmentViews';
import { DomainMark, Meter, PageHeader } from './ui';
import type { AppView, AssessmentKind, StudyProgress } from '../types';

export const KIND_LABEL: Record<AssessmentKind, string> = {
  diagnostic: 'Diagnostic test',
  quiz: 'Domain quiz',
  facts: 'True or false',
  exercise: 'Exercise',
  case: 'Case study',
  custom: 'Custom test',
  mock: 'Mock exam',
};

/** Everything left unfinished, with the page that resumes it */
export function openSessions(): Array<{ title: string; view: AppView; session: Session }> {
  const list: Array<{ title: string; view: AppView; session: Session | null }> = [
    { title: 'Mock exam', view: { type: 'mock-exam' }, session: loadSession(sessionKeys.mock) },
    { title: 'Custom test', view: { type: 'custom-test' }, session: loadSession(sessionKeys.custom) },
    { title: 'Diagnostic test', view: { type: 'diagnostic' }, session: loadSession(sessionKeys.diagnostic) },
    { title: 'True or false', view: { type: 'facts' }, session: loadSession(sessionKeys.facts) },
    { title: 'Mistakes retest', view: { type: 'saved' }, session: loadSession(sessionKeys.mistakes) },
    ...DOMAINS.map((d) => ({
      title: `${d.shortLabel} quiz`,
      view: { type: 'practice', domainId: d.id } as AppView,
      session: loadSession(
        sessionKeys.quiz(d.id),
        d.practiceQuestions.map((q) => q.id),
      ),
    })),
    ...CASES.map((c) => ({
      title: `Case study: ${c.title}`,
      view: { type: 'cases', id: c.id } as AppView,
      session: loadSession(sessionKeys.caseStudy(c.id)),
    })),
  ];
  return list.filter((e): e is { title: string; view: AppView; session: Session } =>
    Boolean(e.session),
  );
}

interface AssessmentsViewProps {
  progress: StudyProgress;
  onNavigate: (view: AppView) => void;
}

export const AssessmentsView: React.FC<AssessmentsViewProps> = ({ progress, onNavigate }) => {
  const [open] = useState(openSessions);
  const stats = getDomainStats(progress);
  const diagnostic = progress.assessments.find((a) => a.kind === 'diagnostic');
  const bestMock = Math.max(0, ...progress.mockAttempts.map((a) => a.scaledScore));
  const doneExercises = EXERCISES.filter((x) => bestResult(progress, x.id)).length;
  const doneCases = CASES.filter((c) => bestResult(progress, c.id)).length;
  const lastFacts = progress.assessments.find((a) => a.kind === 'facts');

  const practice: Array<{ title: string; desc: string; stat: string; view: AppView }> = [
    {
      title: 'True or false',
      desc: `${STATEMENTS.length} statements about points that are easy to mix up. A round takes about 3 minutes.`,
      stat: lastFacts ? `Last round ${lastFacts.correct} of ${lastFacts.total}` : 'Not started',
      view: { type: 'facts' },
    },
    {
      title: 'Exercises',
      desc: 'Put steps in order, match ports and terms, and sort controls and threats.',
      stat: `${doneExercises} of ${EXERCISES.length} done`,
      view: { type: 'exercises' },
    },
    {
      title: 'Case studies',
      desc: 'Read logs, account lists and firewall rules, then decide what to do.',
      stat: `${doneCases} of ${CASES.length} done`,
      view: { type: 'cases' },
    },
    {
      title: 'Custom test',
      desc: `Choose the domains, length and timing from a bank of ${BANK.length} questions.`,
      stat: `${percent(BANK.filter((q) => progress.questionStats[q.id]).length, BANK.length)}% of the bank seen`,
      view: { type: 'custom-test' },
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Assessments"
        sub="Every question comes with an explanation and a link to the lesson behind it."
      />

      {open.length > 0 && (
        <section className="notice info stacked" aria-label="Unfinished">
          <ul>
            {open.map((e) => (
              <li key={e.title}>
                <span>
                  <strong>{e.title}</strong>, {answeredCount(e.session)} of{' '}
                  {e.session.questionIds.length} answered
                </span>
                <button className="btn btn-primary btn-sm" onClick={() => onNavigate(e.view)}>
                  Resume<span className="sr-only"> {e.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="split">
        <section className="card feature">
          <h2>Diagnostic test</h2>
          <p>18 questions that show where you stand and which domain to study first.</p>
          <p className="feature-stat">
            {diagnostic
              ? `Taken ${formatDate(diagnostic.date)}: ${diagnostic.correct} of ${diagnostic.total}`
              : 'Best taken before you start the course'}
          </p>
          <button
            className={`btn ${diagnostic ? 'btn-outline' : 'btn-primary'}`}
            onClick={() => onNavigate({ type: 'diagnostic' })}
          >
            {diagnostic ? 'Take it again' : 'Take the diagnostic'}
          </button>
        </section>
        <section className="card feature">
          <h2>Mock exam</h2>
          <p>25, 50 or 100 questions against the clock, weighted like the real exam.</p>
          <p className="feature-stat">
            {progress.mockAttempts.length > 0
              ? `Best score ${bestMock}. You need 700.`
              : 'Best taken once you have finished the course'}
          </p>
          <button
            className={`btn ${diagnostic ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => onNavigate({ type: 'mock-exam' })}
          >
            Set up a mock exam
          </button>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Domain quizzes</h2>
          <p>15 questions each. Aim for {PASS_PERCENT}% before you move on.</p>
        </div>
        <ul className="quiz-table">
          {stats.map(({ domain, record, quizPct }) => (
            <li key={domain.id}>
              <DomainMark id={domain.id} done={quizPct >= PASS_PERCENT} />
              <span className="row-main">
                <strong>{domain.title}</strong>
                <span>
                  {record
                    ? `Best ${record.bestScore} of ${domain.practiceQuestions.length}, ${record.attempts === 1 ? '1 attempt' : `${record.attempts} attempts`}`
                    : 'Not taken yet'}
                </span>
              </span>
              <Meter value={quizPct} target={PASS_PERCENT} label={`${domain.title} best score`} />
              <button
                className="btn btn-outline btn-sm"
                onClick={() => onNavigate({ type: 'practice', domainId: domain.id })}
              >
                {record ? 'Retake' : 'Start'}
                <span className="sr-only"> the {domainLabel(domain.id)} quiz</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="section-header">
          <h2>Other ways to practice</h2>
        </div>
        <ul className="row-list card">
          {practice.map((p) => (
            <li key={p.title}>
              <button onClick={() => onNavigate(p.view)}>
                <span className="row-main">
                  <strong>{p.title}</strong>
                  <span>{p.desc}</span>
                </span>
                <span className="row-side">{p.stat}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
