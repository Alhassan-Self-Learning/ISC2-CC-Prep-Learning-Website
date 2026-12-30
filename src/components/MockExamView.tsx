import React, { useState, useEffect, useLayoutEffect, useCallback } from 'react';
import { ArrowLeft, ArrowRight, Clock, Flag, Play, RotateCcw } from 'lucide-react';
import { ALL_PRACTICE_QUESTIONS, DOMAINS, DOMAIN_MAP, findRelatedReelIndex } from '../data';
import {
  Dialog,
  DialogHeader,
  FocusHeader,
  McqOptions,
  PageHeader,
  QuestionNav,
  QuestionReview,
  ScoreScale,
  SegmentStrip,
} from './ui';
import type { DomainId, MockExamAttempt, PracticeQuestion } from '../types';

interface MockExamViewProps {
  pastAttempts: MockExamAttempt[];
  /** Tells the app shell to hide the navigation while the clock is running */
  onRunningChange: (running: boolean) => void;
  onExit: () => void;
  onJumpToReel: (domainId: DomainId, reelIndex: number) => void;
  onComplete: (attempt: MockExamAttempt, missedIds: string[], correctIds: string[]) => void;
}

interface SavedMockSession {
  examSize: 25 | 50 | 90;
  questionIds: string[];
  currentIdx: number;
  answers: Record<string, number>;
  flagged: Record<string, boolean>;
  secondsLeft: number;
  startSeconds: number;
}

const EXAM_OPTIONS = [
  { size: 25, time: '30 minutes', desc: 'A quick check across every domain.', recommended: false },
  { size: 50, time: '60 minutes', desc: 'The best benchmark while you study.', recommended: true },
  { size: 90, time: '2 hours', desc: 'The whole question bank at exam pace.', recommended: false },
] as const;

const MOCK_DRAFT_KEY = 'isc2_cc_active_mock_v1';

function loadMockDraft(): SavedMockSession | null {
  try {
    const raw = localStorage.getItem(MOCK_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedMockSession;
    if (parsed && Array.isArray(parsed.questionIds) && parsed.questionIds.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function clearMockDraft() {
  try {
    localStorage.removeItem(MOCK_DRAFT_KEY);
  } catch {
    // ignore storage errors
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildStratifiedExam(count: 25 | 50 | 90): PracticeQuestion[] {
  if (count === 90) {
    return shuffle(DOMAINS.flatMap((d) => d.practiceQuestions));
  }
  const weights: Record<DomainId, number> = {
    d1: 0.24,
    d2: 0.17,
    d3: 0.2,
    d4: 0.21,
    d5: 0.13,
    ai: 0.05,
  };
  const selected: PracticeQuestion[] = [];
  const usedIds = new Set<string>();

  (Object.keys(weights) as DomainId[]).forEach((id) => {
    const target = Math.max(1, Math.round(count * weights[id]));
    const pool = shuffle(DOMAIN_MAP[id].practiceQuestions).slice(0, target);
    pool.forEach((q) => {
      selected.push(q);
      usedIds.add(q.id);
    });
  });

  const remainingPool = shuffle(
    DOMAINS.flatMap((d) => d.practiceQuestions).filter((q) => !usedIds.has(q.id)),
  );
  while (selected.length < count && remainingPool.length > 0) {
    selected.push(remainingPool.pop()!);
  }
  return shuffle(selected.slice(0, count));
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MockExamView: React.FC<MockExamViewProps> = ({
  pastAttempts,
  onRunningChange,
  onExit,
  onJumpToReel,
  onComplete,
}) => {
  const [savedDraft, setSavedDraft] = useState<SavedMockSession | null>(() => loadMockDraft());
  const [stage, setStage] = useState<'setup' | 'running' | 'results'>('setup');
  const [examSize, setExamSize] = useState<25 | 50 | 90>(50);
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(3600);
  const [startSeconds, setStartSeconds] = useState(3600);
  const [lastResult, setLastResult] = useState<MockExamAttempt | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<'exit' | 'submit' | null>(null);

  useLayoutEffect(() => {
    onRunningChange(stage === 'running');
    window.scrollTo(0, 0);
    return () => onRunningChange(false);
  }, [onRunningChange, stage]);

  const startExam = (size: 25 | 50 | 90) => {
    const duration = size === 25 ? 30 * 60 : size === 50 ? 60 * 60 : 120 * 60;
    const qs = buildStratifiedExam(size);
    setExamSize(size);
    setQuestions(qs);
    setAnswers({});
    setFlagged({});
    setCurrentIdx(0);
    setSecondsLeft(duration);
    setStartSeconds(duration);
    setConfirmDialog(null);
    setSavedDraft(null);
    setStage('running');
  };

  const resumeSavedExam = () => {
    if (!savedDraft) return;
    const qMap = new Map(ALL_PRACTICE_QUESTIONS.map((item) => [item.id, item]));
    const restored = savedDraft.questionIds
      .map((id) => qMap.get(id))
      .filter((item): item is PracticeQuestion => Boolean(item));
    if (restored.length === 0) {
      clearMockDraft();
      setSavedDraft(null);
      return;
    }
    setExamSize(savedDraft.examSize);
    setQuestions(restored);
    setAnswers(savedDraft.answers ?? {});
    setFlagged(savedDraft.flagged ?? {});
    setCurrentIdx(Math.min(Math.max(savedDraft.currentIdx, 0), restored.length - 1));
    setSecondsLeft(Math.max(savedDraft.secondsLeft, 1));
    setStartSeconds(savedDraft.startSeconds);
    setConfirmDialog(null);
    setStage('running');
  };

  // Persist active exam session to localStorage
  useEffect(() => {
    if (stage !== 'running' || questions.length === 0) return;
    try {
      const payload: SavedMockSession = {
        examSize,
        questionIds: questions.map((q) => q.id),
        currentIdx,
        answers,
        flagged,
        secondsLeft,
        startSeconds,
      };
      localStorage.setItem(MOCK_DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [answers, currentIdx, examSize, flagged, questions, secondsLeft, stage, startSeconds]);

  const finishExam = useCallback(() => {
    let correct = 0;
    const missedIds: string[] = [];
    const correctIds: string[] = [];
    questions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) {
        correct++;
        correctIds.push(q.id);
      } else {
        missedIds.push(q.id);
      }
    });
    const scaledScore = Math.round((correct / Math.max(questions.length, 1)) * 1000);
    const attempt: MockExamAttempt = {
      id: `mock-${Date.now()}`,
      date: new Date().toISOString(),
      totalQuestions: questions.length,
      correctCount: correct,
      scaledScore,
      passed: scaledScore >= 700,
      durationSec: startSeconds - secondsLeft,
    };
    clearMockDraft();
    setSavedDraft(null);
    setConfirmDialog(null);
    setLastResult(attempt);
    setStage('results');
    onComplete(attempt, missedIds, correctIds);
  }, [answers, onComplete, questions, secondsLeft, startSeconds]);

  useEffect(() => {
    if (stage !== 'running') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage]);

  useEffect(() => {
    if (stage === 'running' && secondsLeft === 0) {
      finishExam();
    }
  }, [finishExam, secondsLeft, stage]);

  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = Math.max(questions.length - answeredCount, 0);
  const flaggedCount = Object.values(flagged).filter(Boolean).length;

  // Keyboard shortcuts during running exam
  useEffect(() => {
    if (stage !== 'running' || !currentQ) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea')) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        setConfirmDialog('exit');
        return;
      }

      if (confirmDialog) return;

      if (['1', '2', '3', '4'].includes(e.key)) {
        setAnswers((prev) => ({ ...prev, [currentQ.id]: Number(e.key) - 1 }));
      } else if (e.key === 'ArrowRight' && currentIdx < questions.length - 1) {
        setCurrentIdx((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && currentIdx > 0) {
        setCurrentIdx((i) => i - 1);
      } else if (e.key === 'f' || e.key === 'F') {
        setFlagged((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDialog, currentIdx, currentQ, questions.length, stage]);

  if (stage === 'running' && currentQ) {
    const lowTime = secondsLeft <= 300;
    return (
      <div className="focus-view">
        <FocusHeader
          title="Mock exam"
          sub={`${answeredCount} of ${questions.length} answered`}
          onExit={() => setConfirmDialog('exit')}
          exitLabel="Pause"
          actions={
            <>
              <span className={`counter ${lowTime ? 'low' : ''}`} role="timer">
                <Clock size={16} aria-hidden="true" /> {formatTime(secondsLeft)}
              </span>
              <button
                className="btn btn-outline btn-sm hide-mobile"
                onClick={() => setConfirmDialog('submit')}
              >
                Submit
              </button>
            </>
          }
        />

        <div className="focus-body">
          {lowTime && secondsLeft > 0 && (
            <div role="alert" className="notice danger">
              Less than 5 minutes left. {unansweredCount} question
              {unansweredCount === 1 ? '' : 's'} still unanswered.
            </div>
          )}

          <section className="question">
            <div className="question-ask">
              <div className="meta-row">
                <span className="meta strong">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="meta">{DOMAIN_MAP[currentQ.domainId].shortLabel}</span>
                <span className="meta">{currentQ.topic}</span>
              </div>
              <h2 className="q-stem">{currentQ.question}</h2>
              <button
                className={`btn btn-sm btn-flag ${flagged[currentQ.id] ? 'on' : ''}`}
                aria-pressed={Boolean(flagged[currentQ.id])}
                onClick={() =>
                  setFlagged((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))
                }
              >
                <Flag size={15} aria-hidden="true" /> {flagged[currentQ.id] ? 'Flagged' : 'Flag'}
              </button>
            </div>

            <div className="question-answer">
              <McqOptions
                choices={currentQ.choices}
                correctIndex={currentQ.correctIndex}
                picked={answers[currentQ.id]}
                graded={false}
                onPick={(ci) => setAnswers((prev) => ({ ...prev, [currentQ.id]: ci }))}
              />

              <div className="question-footer">
                <button
                  className="btn btn-outline"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => i - 1)}
                >
                  <ArrowLeft size={17} aria-hidden="true" /> Previous
                </button>
                {currentIdx < questions.length - 1 ? (
                  <button className="btn btn-primary" onClick={() => setCurrentIdx((i) => i + 1)}>
                    Next <ArrowRight size={17} aria-hidden="true" />
                  </button>
                ) : (
                  <button className="btn btn-primary" onClick={() => setConfirmDialog('submit')}>
                    Finish and grade
                  </button>
                )}
              </div>
            </div>
          </section>

          <QuestionNav
            currentIdx={currentIdx}
            onGo={setCurrentIdx}
            items={questions.map((item) => ({
              id: item.id,
              flagged: Boolean(flagged[item.id]),
              state: answers[item.id] === undefined ? 'open' : 'answered',
            }))}
          />
          <button
            className="btn btn-outline show-mobile"
            onClick={() => setConfirmDialog('submit')}
          >
            Submit exam
          </button>
        </div>

        {confirmDialog === 'exit' && (
          <Dialog label="Pause this exam?" maxWidth={540} onClose={() => setConfirmDialog(null)}>
            <DialogHeader title="Pause this exam?" />
            <div className="modal-body">
              <p>
                You have answered {answeredCount} of {questions.length} with{' '}
                {formatTime(secondsLeft)} left. Pausing stops the clock, and you can resume from the
                Mock exam page.
              </p>
              <div className="btn-row end">
                <button className="btn btn-outline" onClick={() => setConfirmDialog(null)}>
                  Keep going
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => {
                    clearMockDraft();
                    onExit();
                  }}
                >
                  End and discard
                </button>
                <button className="btn btn-primary" onClick={onExit}>
                  Pause and exit
                </button>
              </div>
            </div>
          </Dialog>
        )}

        {confirmDialog === 'submit' && (
          <Dialog
            label="Submit exam for grading?"
            maxWidth={540}
            onClose={() => setConfirmDialog(null)}
          >
            <DialogHeader title="Submit exam for grading?" />
            <div className="modal-body">
              <p>
                {answeredCount} of {questions.length} answered
                {unansweredCount > 0 && `, ${unansweredCount} unanswered`}
                {flaggedCount > 0 && `, ${flaggedCount} flagged`}. Unanswered questions are marked
                incorrect, and your score is recorded.
              </p>
              <div className="btn-row end">
                <button className="btn btn-outline" onClick={() => setConfirmDialog(null)}>
                  Keep going
                </button>
                <button className="btn btn-primary" onClick={finishExam}>
                  Submit and grade
                </button>
              </div>
            </div>
          </Dialog>
        )}
      </div>
    );
  }

  if (stage === 'results' && lastResult) {
    return (
      <div className="page narrow">
        <PageHeader title="Mock exam result" />
        <section className="card result-card">
          <p className="result-score">
            {lastResult.scaledScore}
            <span> of 1000</span>
          </p>
          <ScoreScale scores={[lastResult.scaledScore]} />
          <div>
            <h2 className="result-title">
              {lastResult.passed ? 'You passed' : 'Below the 700 pass mark'}
            </h2>
            <p className="result-text">
              {lastResult.correctCount} of {lastResult.totalQuestions} correct in{' '}
              {formatTime(lastResult.durationSec)}.
            </p>
            <div className="btn-row">
              <button className="btn btn-primary" onClick={() => setStage('setup')}>
                <RotateCcw size={17} aria-hidden="true" /> New mock exam
              </button>
              <button className="btn btn-outline" onClick={onExit}>
                Back to all reels
              </button>
            </div>
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Score by domain</h2>
          <ul className="domain-scores">
            {DOMAINS.map((d) => {
              const qs = questions.filter((item) => item.domainId === d.id);
              if (qs.length === 0) return null;
              const right = qs.filter((item) => answers[item.id] === item.correctIndex).length;
              const p = Math.round((right / qs.length) * 100);
              return (
                <li key={d.id}>
                  <span>
                    {d.shortLabel}: {d.title}
                  </span>
                  <span className="num">
                    {right} of {qs.length} ({p}%)
                  </span>
                  <SegmentStrip
                    label={`${d.shortLabel}: ${right} of ${qs.length} correct`}
                    states={qs.map((item) =>
                      answers[item.id] === item.correctIndex ? 'correct' : 'wrong',
                    )}
                  />
                </li>
              );
            })}
          </ul>
        </section>

        <QuestionReview
          questions={questions}
          answers={answers}
          showDomain
          onReviewReel={(item) =>
            onJumpToReel(item.domainId, findRelatedReelIndex(item.domainId, item.topic))
          }
        />
      </div>
    );
  }

  return (
    <div className="page narrow">
      <PageHeader
        title="Mock exam"
        sub="Timed practice on the 1000-point ISC2 scale. You need 700 to pass."
      />

      {savedDraft && (
        <div className="notice">
          <span>
            <strong>You have a paused {savedDraft.examSize}-question exam.</strong>{' '}
            {Object.keys(savedDraft.answers ?? {}).length} of {savedDraft.questionIds.length}{' '}
            answered, {formatTime(savedDraft.secondsLeft)} left.
          </span>
          <div className="btn-row">
            <button className="btn btn-primary btn-sm" onClick={resumeSavedExam}>
              <Play size={15} fill="currentColor" aria-hidden="true" /> Resume
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                clearMockDraft();
                setSavedDraft(null);
              }}
            >
              Discard
            </button>
          </div>
        </div>
      )}

      <section>
        <h2 className="section-heading">Choose a length</h2>
        <ul className="exam-options">
          {EXAM_OPTIONS.map((opt) => (
            <li key={opt.size}>
              <span className="exam-size">{opt.size}</span>
              <div>
                <p className="exam-unit">questions, {opt.time}</p>
                <p className="exam-desc">{opt.desc}</p>
              </div>
              <button
                className={`btn ${opt.recommended ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => startExam(opt.size)}
              >
                Start {opt.size} questions
              </button>
            </li>
          ))}
        </ul>
        <p className="fine-print">
          The 25 and 50-question exams follow these weights: Domain 1 (24%), Domain 2 (17%), Domain
          3 (20%), Domain 4 (21%), Domain 5 (13%) and the AI Chapter (5%).
        </p>
      </section>

      {pastAttempts.length > 0 && (
        <section className="card">
          <h2 className="card-title">Past attempts</h2>
          <ScoreScale scores={pastAttempts.map((a) => a.scaledScore)} />
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Correct</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {pastAttempts.map((a) => (
                  <tr key={a.id}>
                    <td>{new Date(a.date).toLocaleDateString()}</td>
                    <td className="num">{a.scaledScore}</td>
                    <td className="num">
                      {a.correctCount} of {a.totalQuestions}
                    </td>
                    <td>
                      <span className={`verdict ${a.passed ? 'right' : ''}`}>
                        {a.passed ? 'Passed' : 'Below 700'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
