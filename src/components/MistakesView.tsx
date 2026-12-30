import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  CASES,
  LESSONS,
  newSeed,
  QUESTION_MAP,
  shuffle,
  type AssessQuestion,
} from '../data/assess';
import { answeredCount, loadSession, newSession, sessionKeys, type Session } from '../lib/session';
import { RETEST_TITLE } from '../lib/progress';
import { AssessmentRunner } from './AssessmentRunner';
import type { AssessmentViewProps } from './AssessmentViews';
import { DomainFilter, DomainMark, EmptyState, PageHeader, questionsLabel } from './ui';
import type { DomainId } from '../types';

const CASE_OF = new Map(CASES.flatMap((c) => c.questions.map((q) => [q.id, c] as const)));
const MAX_RETEST = 30;

export const MistakesView: React.FC<
  AssessmentViewProps & { onResolve: (questionId: string) => void }
> = ({ progress, settings, onSave, onNavigate, onResolve }) => {
  const [domain, setDomain] = useState<DomainId | 'all'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [saved, setSaved] = useState(() => loadSession(sessionKeys.mistakes));
  const [attempt, setAttempt] = useState<Session | null>(null);

  const all = progress.missedQuestionIds
    .map((id) => QUESTION_MAP.get(id))
    .filter((q): q is AssessQuestion => Boolean(q));
  const shown = all.filter((q) => domain === 'all' || q.domainId === domain);
  // Case questions need their exhibits, so they are answered again inside the case
  const retestable = shown.filter((q) => !CASE_OF.has(q.id));
  const count = Math.min(MAX_RETEST, retestable.length);

  const start = () =>
    setAttempt(newSession(shuffle(retestable).slice(0, count), { feedback: 'immediate' }));

  if (attempt) {
    const leave = () => {
      setAttempt(null);
      setSaved(loadSession(sessionKeys.mistakes));
    };
    return (
      <AssessmentRunner
        key={attempt.seed}
        kind="custom"
        title={RETEST_TITLE}
        session={attempt}
        storageKey={sessionKeys.mistakes}
        showKeyboardHints={settings.showKeyboardHints}
        onSave={onSave}
        onExit={leave}
        exitLabel="Back to mistakes"
        onRetry={() =>
          setAttempt({
            ...newSession([], { feedback: 'immediate' }),
            questionIds: shuffle(attempt.questionIds),
            seed: newSeed(),
          })
        }
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="page narrow">
      <PageHeader
        title="Mistakes"
        sub="Questions you missed. Answer one correctly in any assessment and it leaves this list."
        actions={
          count > 0 && (
            <button className="btn btn-primary" onClick={start}>
              Retest {questionsLabel(count)}
            </button>
          )
        }
      />
      {saved && (
        <div className="notice info">
          <span>
            You have an unfinished retest, with {answeredCount(saved)} of {saved.questionIds.length}{' '}
            answered.
          </span>
          <button className="btn btn-primary btn-sm" onClick={() => setAttempt(saved)}>
            Resume
          </button>
        </div>
      )}
      {all.length === 0 ? (
        <EmptyState
          title="No mistakes to review"
          text="Questions you miss in quizzes, case studies and mock exams are collected here."
          action={{ label: 'Go to assessments', onClick: () => onNavigate({ type: 'assessments' }) }}
        />
      ) : (
        <>
          <DomainFilter value={domain} onChange={setDomain} />
          {shown.length === 0 && <p>No mistakes in this domain.</p>}
          {shown.length > 0 && (
            <ul className="disclosure-list card">
              {shown.map((q) => {
                const study = CASE_OF.get(q.id);
                const lesson = LESSONS.get(q.lesson)!;
                return (
                  <li key={q.id}>
                    <button
                      aria-expanded={open === q.id}
                      onClick={() => setOpen(open === q.id ? null : q.id)}
                    >
                      <DomainMark id={q.domainId} />
                      <span>
                        {q.question}
                        {study && <small>Case study: {study.title}</small>}
                      </span>
                      <ChevronDown size={18} aria-hidden="true" />
                    </button>
                    {open === q.id && (
                      <div className="disclosure-body">
                        <p>
                          <strong>Answer: {q.choices[q.correctIndex]}</strong>
                        </p>
                        <p>{q.why}</p>
                        <div className="btn-row">
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              onNavigate({
                                type: 'lesson',
                                domainId: lesson.domain.id,
                                index: lesson.index,
                              })
                            }
                          >
                            Open the lesson
                          </button>
                          {study && (
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => onNavigate({ type: 'cases', id: study.id })}
                            >
                              Redo the case study
                            </button>
                          )}
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => onResolve(q.id)}
                          >
                            Remove from list
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
};
