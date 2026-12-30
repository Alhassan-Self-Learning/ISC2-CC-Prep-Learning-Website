import React, { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FocusModeContext } from '../lib/focusMode';
import { ArrowLeft, ArrowRight, Clock, Flag, RotateCcw } from 'lucide-react';
import { DOMAIN_MAP } from '../data';
import { choiceOrder, LESSONS, QUESTION_MAP, type AssessQuestion } from '../data/assess';
import { formatDuration, PASS_PERCENT, PASS_SCORE, percent } from '../lib/progress';
import { answeredCount, clearSession, saveSession, type Session } from '../lib/session';
import {
  Dialog,
  DialogHeader,
  DomainScores,
  Explanation,
  FocusHeader,
  letter,
  McqOptions,
  Meter,
  QuestionNav,
  QuestionReview,
} from './ui';
import type {
  AppView,
  AssessmentKind,
  AssessmentRecord,
  DomainId,
  MockExamAttempt,
} from '../types';

export type SaveAssessment = (
  record: AssessmentRecord,
  missedIds: string[],
  correctIds: string[],
  mock?: MockExamAttempt,
) => void;

interface AssessmentRunnerProps {
  kind: AssessmentKind;
  title: string;
  sub?: string;
  session: Session;
  storageKey: string;
  refId?: string;
  showKeyboardHints: boolean;
  /** Material the questions refer to, shown beside them */
  exhibits?: React.ReactNode;
  onSave: SaveAssessment;
  onExit: () => void;
  exitLabel?: string;
  onRetry: () => void;
  onNavigate: (view: AppView) => void;
  /** Extra advice under the score */
  resultExtra?: (record: AssessmentRecord) => React.ReactNode;
}

function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

function grade(questions: AssessQuestion[], answers: Record<string, number>) {
  const missed: string[] = [];
  const correct: string[] = [];
  const byDomain: Partial<Record<DomainId, [number, number]>> = {};
  for (const q of questions) {
    const right = answers[q.id] === q.correctIndex;
    (right ? correct : missed).push(q.id);
    const entry = byDomain[q.domainId] ?? [0, 0];
    byDomain[q.domainId] = [entry[0] + (right ? 1 : 0), entry[1] + 1];
  }
  return { missed, correct, byDomain };
}

/**
 * Runs any set of questions from first answer to graded review: quizzes, mock exams, custom tests,
 * true or false rounds, the diagnostic and case studies. Progress is saved after every change.
 */
export const AssessmentRunner: React.FC<AssessmentRunnerProps> = ({
  kind,
  title,
  sub,
  session: initial,
  storageKey,
  refId,
  showKeyboardHints,
  exhibits,
  onSave,
  onExit,
  exitLabel = 'Back to assessments',
  onRetry,
  onNavigate,
  resultExtra,
}) => {
  const [session, setSession] = useState(initial);
  const [record, setRecord] = useState<AssessmentRecord | null>(null);
  const [dialog, setDialog] = useState<'exit' | 'submit' | null>(null);
  const [resumed, setResumed] = useState(answeredCount(initial) > 0);
  const finished = useRef(false);
  const stemRef = useRef<HTMLHeadingElement | null>(null);

  // Hide the site navigation for as long as this is on screen
  const setFocusMode = useContext(FocusModeContext);
  useLayoutEffect(() => {
    setFocusMode(true);
    window.scrollTo(0, 0);
    return () => setFocusMode(false);
  }, [setFocusMode]);

  const questions = useMemo(
    () => session.questionIds.map((id) => QUESTION_MAP.get(id)!),
    [session.questionIds],
  );
  const { answers, flagged, currentIdx, elapsed, limit } = session;
  const q = questions[currentIdx];
  const order = useMemo(() => choiceOrder(q, session.seed), [q, session.seed]);
  const total = questions.length;
  const answered = answeredCount(session);
  const instant = session.feedback === 'immediate';
  const picked = answers[q.id];
  const showFeedback = instant && picked !== undefined;
  const secondsLeft = limit !== undefined ? Math.max(0, limit - elapsed) : undefined;
  const lowTime = secondsLeft !== undefined && secondsLeft <= 300;
  const running = record === null;

  const patch = useCallback(
    (change: Partial<Session>) => setSession((s) => ({ ...s, ...change })),
    [],
  );

  const go = useCallback(
    (index: number) => {
      patch({ currentIdx: index });
      window.scrollTo(0, 0);
      stemRef.current?.focus({ preventScroll: true });
    },
    [patch],
  );

  const pick = useCallback(
    (choice: number) => {
      setSession((s) => {
        const id = s.questionIds[s.currentIdx];
        if (s.feedback === 'immediate' && s.answers[id] !== undefined) return s;
        return { ...s, answers: { ...s.answers, [id]: choice } };
      });
    },
    [],
  );

  const toggleFlag = useCallback(() => {
    setSession((s) => {
      const id = s.questionIds[s.currentIdx];
      return { ...s, flagged: { ...s.flagged, [id]: !s.flagged[id] } };
    });
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const { missed, correct, byDomain } = grade(questions, answers);
    const date = new Date().toISOString();
    const next: AssessmentRecord = {
      id: `${kind}-${Date.now()}`,
      kind,
      title,
      date,
      correct: correct.length,
      total,
      durationSec: elapsed,
      byDomain,
      refId,
    };
    const scaledScore = Math.round((correct.length / total) * 1000);
    clearSession(storageKey);
    setDialog(null);
    setRecord(next);
    window.scrollTo(0, 0);
    onSave(
      next,
      missed,
      correct,
      kind === 'mock'
        ? {
            id: next.id,
            date,
            totalQuestions: total,
            correctCount: correct.length,
            scaledScore,
            passed: scaledScore >= PASS_SCORE,
            durationSec: elapsed,
          }
        : undefined,
    );
  }, [answers, elapsed, kind, onSave, questions, refId, storageKey, title, total]);

  // Clock
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(
      () => setSession((s) => ({ ...s, elapsed: s.elapsed + 1 })),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (running && secondsLeft === 0) finish();
  }, [finish, running, secondsLeft]);

  // Autosave
  useEffect(() => {
    if (running && !finished.current && (answered > 0 || limit !== undefined)) {
      saveSession(storageKey, session);
    }
  }, [answered, limit, running, session, storageKey]);

  const requestExit = useCallback(() => {
    if (running && (answered > 0 || limit !== undefined)) setDialog('exit');
    else onExit();
  }, [answered, limit, onExit, running]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest('input, textarea, select')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        requestExit();
        return;
      }
      if (!running || dialog) return;
      const n = Number(e.key);
      if (n >= 1 && n <= order.length) pick(order[n - 1]);
      else if (e.key === 'ArrowRight' && currentIdx < total - 1) go(currentIdx + 1);
      else if (e.key === 'ArrowLeft' && currentIdx > 0) go(currentIdx - 1);
      else if (e.key.toLowerCase() === 'f') toggleFlag();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentIdx, dialog, go, order, pick, requestExit, running, toggleFlag, total]);

  const openLesson = (lessonId: string) => {
    const entry = LESSONS.get(lessonId);
    if (entry) onNavigate({ type: 'lesson', domainId: entry.domain.id, index: entry.index });
  };

  /* ---------- Result ---------- */

  if (record) {
    const pct = percent(record.correct, record.total);
    const passed = pct >= PASS_PERCENT;
    const isMock = kind === 'mock';
    return (
      <div className="focus-view">
        <FocusHeader title={title} sub="Result" onExit={onExit} exitLabel={exitLabel} />
        <div className="focus-body result">
          <section className="card result-card">
            <div className="result-score">
              <strong>{isMock ? Math.round((record.correct / record.total) * 1000) : `${pct}%`}</strong>
              <span>{isMock ? 'out of 1000' : `${record.correct} of ${record.total} correct`}</span>
            </div>
            <div className="result-main">
              <h2>
                {kind === 'diagnostic'
                  ? 'Your starting point is set'
                  : passed
                    ? isMock
                      ? 'You reached the pass mark'
                      : 'You reached the 70% target'
                    : isMock
                      ? 'Below the 700 pass mark'
                      : 'Not at the 70% target yet'}
              </h2>
              <Meter
                value={pct}
                target={PASS_PERCENT}
                label={`Score ${pct} percent, target ${PASS_PERCENT} percent`}
              />
              <p>
                {isMock && `${record.correct} of ${record.total} correct. `}
                You took {formatDuration(record.durationSec)}
                {total > 1 && `, about ${Math.round(record.durationSec / total)} s per question`}.
                {record.correct < record.total && ' The ones you missed are saved in Mistakes.'}
              </p>
              <div className="btn-row">
                <button className="btn btn-primary" onClick={onExit}>
                  {exitLabel}
                </button>
                <button className="btn btn-outline" onClick={onRetry}>
                  <RotateCcw size={17} aria-hidden="true" /> Try again
                </button>
              </div>
            </div>
          </section>

          {resultExtra?.(record)}

          {Object.keys(record.byDomain).length > 1 && (
            <section className="card">
              <h2 className="card-title">Score by domain</h2>
              <DomainScores byDomain={record.byDomain} />
              <p className="fine-print">The marker shows the {PASS_PERCENT}% target.</p>
            </section>
          )}

          <QuestionReview
            questions={questions}
            answers={answers}
            seed={session.seed}
            onOpenLesson={openLesson}
          />
        </div>
      </div>
    );
  }

  /* ---------- Running ---------- */

  const isLast = currentIdx === total - 1;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;

  const questionPanel = (
    <section className="card question">
      <div className="question-top">
        <p>
          <strong>
            Question {currentIdx + 1} of {total}
          </strong>
          {/* The topic would give some answers away in an exam */}
          {instant && <span>{q.topic}</span>}
        </p>
        <button
          className={`btn btn-ghost btn-sm btn-flag ${flagged[q.id] ? 'on' : ''}`}
          aria-pressed={Boolean(flagged[q.id])}
          onClick={toggleFlag}
        >
          <Flag size={16} fill={flagged[q.id] ? 'currentColor' : 'none'} aria-hidden="true" />
          {flagged[q.id] ? 'Flagged' : 'Flag for later'}
        </button>
      </div>

      <h2 className="q-stem" ref={stemRef} tabIndex={-1}>
        {q.question}
      </h2>

      <McqOptions
        choices={q.choices}
        order={order}
        correctIndex={q.correctIndex}
        picked={picked}
        graded={showFeedback}
        locked={showFeedback}
        onPick={pick}
      />

      <div aria-live="polite">
        {showFeedback && (
          <Explanation
            right={picked === q.correctIndex}
            answer={q.fixedOrder ? undefined : letter(order.indexOf(q.correctIndex))}
            why={q.why}
            onOpenLesson={() => openLesson(q.lesson)}
          />
        )}
      </div>

      <div className="question-footer">
        <button
          className="btn btn-outline"
          disabled={currentIdx === 0}
          onClick={() => go(currentIdx - 1)}
        >
          <ArrowLeft size={17} aria-hidden="true" /> Previous
        </button>
        {isLast || (instant && answered === total) ? (
          <button
            className="btn btn-primary"
            disabled={answered === 0}
            onClick={() => (answered < total ? setDialog('submit') : finish())}
          >
            Finish and see results
          </button>
        ) : (
          <button className="btn btn-primary" onClick={() => go(currentIdx + 1)}>
            Next <ArrowRight size={17} aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );

  const nav = (
    <QuestionNav
      currentIdx={currentIdx}
      onGo={go}
      items={questions.map((item) => {
        const a = answers[item.id];
        return {
          id: item.id,
          flagged: Boolean(flagged[item.id]),
          state:
            a === undefined
              ? 'open'
              : !instant
                ? 'answered'
                : a === item.correctIndex
                  ? 'correct'
                  : 'wrong',
        };
      })}
    />
  );

  return (
    <div className="focus-view">
      <FocusHeader
        title={title}
        sub={sub}
        onExit={requestExit}
        exitLabel={limit !== undefined ? 'Pause' : 'Exit'}
        actions={
          <>
            {secondsLeft !== undefined && (
              <span className={`timer ${lowTime ? 'low' : ''}`} role="timer">
                <Clock size={16} aria-hidden="true" /> {clock(secondsLeft)}
              </span>
            )}
            <span className="counter">
              {answered}/{total}
              <span className="hide-mobile"> answered</span>
            </span>
          </>
        }
      />
      <Meter value={(answered / total) * 100} label="Questions answered" />

      <div className={`focus-body ${exhibits ? 'with-exhibits' : 'with-rail'}`}>
        {resumed && (
          <div role="status" className="notice">
            <span>
              You're back where you left off, with {answered} of {total} answered.
            </span>
            <button className="btn btn-ghost btn-sm" onClick={() => setResumed(false)}>
              Dismiss
            </button>
          </div>
        )}
        {lowTime && secondsLeft! > 0 && (
          <div role="alert" className="notice danger">
            Less than 5 minutes left. {total - answered} still unanswered.
          </div>
        )}

        {exhibits ? (
          <>
            <div className="exhibits">{exhibits}</div>
            <div className="stack">
              {questionPanel}
              {nav}
            </div>
          </>
        ) : (
          <>
            {questionPanel}
            <aside className="rail">
              {nav}
              {limit !== undefined && (
                <button className="btn btn-outline" onClick={() => setDialog('submit')}>
                  Submit exam
                </button>
              )}
              {showKeyboardHints && (
                <ul className="key-hints">
                  <li>
                    <kbd>1</kbd> to <kbd>{order.length}</kbd> Answer
                  </li>
                  <li>
                    <kbd>←</kbd> <kbd>→</kbd> Move
                  </li>
                  <li>
                    <kbd>F</kbd> Flag
                  </li>
                </ul>
              )}
            </aside>
          </>
        )}
      </div>

      {dialog === 'exit' && (
        <Dialog
          label={limit !== undefined ? 'Pause this exam?' : 'Leave for now?'}
          maxWidth={520}
          onClose={() => setDialog(null)}
        >
          <DialogHeader title={limit !== undefined ? 'Pause this exam?' : 'Leave for now?'} />
          <div className="modal-body">
            <p>
              {answered} of {total} answered
              {secondsLeft !== undefined && `, with ${clock(secondsLeft)} left`}. Your answers are
              saved{limit !== undefined && ' and the clock stops'}. You can resume from Assessments.
            </p>
            <div className="btn-row end">
              <button
                className="btn btn-danger"
                onClick={() => {
                  finished.current = true;
                  clearSession(storageKey);
                  onExit();
                }}
              >
                Discard answers
              </button>
              <button className="btn btn-outline" onClick={() => setDialog(null)}>
                Keep going
              </button>
              <button className="btn btn-primary" onClick={onExit}>
                {limit !== undefined ? 'Pause and exit' : 'Save and exit'}
              </button>
            </div>
          </div>
        </Dialog>
      )}

      {dialog === 'submit' && (
        <Dialog label="Finish now?" maxWidth={520} onClose={() => setDialog(null)}>
          <DialogHeader title="Finish now?" />
          <div className="modal-body">
            <p>
              {answered} of {total} answered
              {flaggedCount > 0 && `, ${flaggedCount} flagged`}. Unanswered questions count as
              incorrect.
            </p>
            <div className="btn-row end">
              <button className="btn btn-outline" onClick={() => setDialog(null)}>
                Keep going
              </button>
              <button className="btn btn-primary" onClick={finish}>
                Finish and see results
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
};

/** "Domain 3: Identity & Access Management (IAM)" */
export const domainLabel = (id: DomainId) => `${DOMAIN_MAP[id].shortLabel}: ${DOMAIN_MAP[id].title}`;
