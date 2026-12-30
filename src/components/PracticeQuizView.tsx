import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Flag,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { findRelatedReelIndex } from '../data';
import {
  Dialog,
  DialogHeader,
  FocusHeader,
  McqOptions,
  QuestionNav,
  QuestionReview,
  SegmentStrip,
} from './ui';
import type { AppSettings, DomainSection } from '../types';

interface PracticeQuizViewProps {
  domain: DomainSection;
  settings: AppSettings;
  onExit: () => void;
  onOpenReels: (reelIndex?: number) => void;
  onFinish: (score: number, missedIds: string[], correctIds: string[]) => void;
}

interface SavedQuizDraft {
  currentIdx: number;
  answers: Record<string, number>;
  flagged: Record<string, boolean>;
}

function draftKey(domainId: string) {
  return `isc2_cc_active_quiz_${domainId}_v1`;
}

function loadDraft(domainId: string): SavedQuizDraft | null {
  try {
    const raw = localStorage.getItem(draftKey(domainId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedQuizDraft;
    if (parsed && typeof parsed.answers === 'object') return parsed;
    return null;
  } catch {
    return null;
  }
}

function clearDraft(domainId: string) {
  try {
    localStorage.removeItem(draftKey(domainId));
  } catch {
    // ignore storage errors
  }
}

export const PracticeQuizView: React.FC<PracticeQuizViewProps> = ({
  domain,
  settings,
  onExit,
  onOpenReels,
  onFinish,
}) => {
  const questions = domain.practiceQuestions;
  const initialDraft = loadDraft(domain.id);

  const [currentIdx, setCurrentIdx] = useState(
    initialDraft ? Math.min(Math.max(initialDraft.currentIdx, 0), questions.length - 1) : 0,
  );
  const [answers, setAnswers] = useState<Record<string, number>>(initialDraft?.answers ?? {});
  const [flagged, setFlagged] = useState<Record<string, boolean>>(initialDraft?.flagged ?? {});
  const [resumedBanner, setResumedBanner] = useState(
    Boolean(initialDraft && Object.keys(initialDraft.answers).length > 0),
  );
  const [submitted, setSubmitted] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<'exit' | 'submit' | null>(null);

  const q = questions[currentIdx];
  const immediate = settings.quizFeedbackMode === 'immediate';
  const picked = answers[q.id];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;

  // Autosave in-progress draft
  useEffect(() => {
    if (submitted) return;
    if (answeredCount === 0 && Object.keys(flagged).length === 0) {
      clearDraft(domain.id);
      return;
    }
    try {
      const payload: SavedQuizDraft = { currentIdx, answers, flagged };
      localStorage.setItem(draftKey(domain.id), JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [answers, answeredCount, currentIdx, domain.id, flagged, submitted]);

  const selectChoice = useCallback(
    (choiceIdx: number) => {
      if (submitted || confirmDialog) return;
      if (immediate && answers[q.id] !== undefined) return;
      setAnswers((prev) => ({ ...prev, [q.id]: choiceIdx }));
    },
    [answers, confirmDialog, immediate, q.id, submitted],
  );

  const finalizeSubmit = useCallback(() => {
    let score = 0;
    const missedIds: string[] = [];
    const correctIds: string[] = [];
    questions.forEach((item) => {
      if (answers[item.id] === item.correctIndex) {
        score++;
        correctIds.push(item.id);
      } else {
        missedIds.push(item.id);
      }
    });
    clearDraft(domain.id);
    setConfirmDialog(null);
    setSubmitted(true);
    window.scrollTo(0, 0);
    onFinish(score, missedIds, correctIds);
  }, [answers, domain.id, onFinish, questions]);

  const requestSubmit = () => {
    if (unansweredCount > 0) {
      setConfirmDialog('submit');
    } else {
      finalizeSubmit();
    }
  };

  const requestExit = useCallback(() => {
    if (!submitted && answeredCount > 0) {
      setConfirmDialog('exit');
    } else {
      onExit();
    }
  }, [answeredCount, onExit, submitted]);

  const handleReset = () => {
    clearDraft(domain.id);
    setAnswers({});
    setFlagged({});
    setCurrentIdx(0);
    setSubmitted(false);
    setResumedBanner(false);
    setConfirmDialog(null);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea')) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        requestExit();
        return;
      }

      if (submitted || confirmDialog) return;

      if (['1', '2', '3', '4'].includes(e.key)) {
        selectChoice(Number(e.key) - 1);
      } else if (e.key === 'ArrowRight' && currentIdx < questions.length - 1) {
        setCurrentIdx((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && currentIdx > 0) {
        setCurrentIdx((i) => i - 1);
      } else if (e.key === 'f' || e.key === 'F') {
        setFlagged((prev) => ({ ...prev, [q.id]: !prev[q.id] }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDialog, currentIdx, q.id, questions.length, requestExit, selectChoice, submitted]);

  const totalCorrect = questions.filter((item) => answers[item.id] === item.correctIndex).length;
  const pct = Math.round((totalCorrect / questions.length) * 100);

  const passed = pct >= 70;
  const isLast = currentIdx === questions.length - 1;
  const showFeedback = immediate && picked !== undefined;

  return (
    <div className="focus-view">
      <FocusHeader
        title={`${domain.shortLabel} practice quiz`}
        sub={domain.title}
        onExit={requestExit}
        actions={
          !submitted && (
            <span className="counter">
              {answeredCount} / {questions.length}
              <span className="hide-mobile"> answered</span>
            </span>
          )
        }
      />

      <div className="focus-body">
        {resumedBanner && !submitted && (
          <div role="status" className="notice">
            <span>
              Picked up where you left off, with {answeredCount} of {questions.length} answered.
            </span>
            <div className="btn-row">
              <button className="btn btn-outline btn-sm" onClick={handleReset}>
                Start over
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setResumedBanner(false)}>
                Dismiss
              </button>
            </div>
          </div>
        )}

        {!submitted ? (
          <>
            <section className="question">
              <div className="question-ask">
                <div className="meta-row">
                  <span className="meta strong">
                    Question {currentIdx + 1} of {questions.length}
                  </span>
                  <span className="meta">{q.topic}</span>
                </div>
                <h2 className="q-stem">{q.question}</h2>
                <button
                  className={`btn btn-sm btn-flag ${flagged[q.id] ? 'on' : ''}`}
                  aria-pressed={Boolean(flagged[q.id])}
                  onClick={() => setFlagged((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                >
                  <Flag size={15} aria-hidden="true" />
                  <span>{flagged[q.id] ? 'Flagged' : 'Flag'}</span>
                </button>
              </div>

              <div className="question-answer">
                <McqOptions
                  choices={q.choices}
                  correctIndex={q.correctIndex}
                  picked={picked}
                  graded={showFeedback}
                  locked={showFeedback}
                  onPick={selectChoice}
                />

                <div aria-live="polite">
                  {showFeedback && (
                    <div className={`feedback ${picked === q.correctIndex ? 'right' : 'wrong'}`}>
                      <span className="feedback-text">
                        {picked === q.correctIndex ? (
                          <>
                            <CheckCircle2 size={22} aria-hidden="true" />
                            <strong>Correct</strong>
                          </>
                        ) : (
                          <>
                            <XCircle size={22} aria-hidden="true" />
                            <span>
                              <strong>Not quite.</strong> The answer is{' '}
                              {String.fromCharCode(65 + q.correctIndex)}.
                            </span>
                          </>
                        )}
                      </span>
                      {picked !== q.correctIndex && (
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => onOpenReels(findRelatedReelIndex(domain.id, q.topic))}
                        >
                          <span>Review this reel</span>
                          <ExternalLink size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="question-footer">
                  <button
                    className="btn btn-outline"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => i - 1)}
                  >
                    <ArrowLeft size={17} aria-hidden="true" /> Previous
                  </button>
                  {isLast || answeredCount === questions.length ? (
                    <button
                      className="btn btn-primary"
                      onClick={requestSubmit}
                      disabled={answeredCount === 0}
                    >
                      Finish and grade
                    </button>
                  ) : (
                    <button className="btn btn-primary" onClick={() => setCurrentIdx((i) => i + 1)}>
                      Next <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </section>

            <QuestionNav
              currentIdx={currentIdx}
              onGo={setCurrentIdx}
              items={questions.map((item) => {
                const a = answers[item.id];
                return {
                  id: item.id,
                  flagged: Boolean(flagged[item.id]),
                  state:
                    a === undefined
                      ? 'open'
                      : !immediate
                        ? 'answered'
                        : a === item.correctIndex
                          ? 'correct'
                          : 'wrong',
                };
              })}
            />

            {settings.showKeyboardHints && (
              <div className="keyboard-bar inline">
                <span>
                  <kbd>1</kbd> to <kbd>4</kbd> Answer
                </span>
                <span>
                  <kbd>←</kbd> <kbd>→</kbd> Change question
                </span>
                <span>
                  <kbd>F</kbd> Flag
                </span>
              </div>
            )}
          </>
        ) : (
          <>
            <section className="card result-card">
              <p className="result-score">
                {totalCorrect}
                <span> of {questions.length}</span>
              </p>
              <SegmentStrip
                label={`${totalCorrect} of ${questions.length} correct, in question order`}
                states={questions.map((item) =>
                  answers[item.id] === item.correctIndex ? 'correct' : 'wrong',
                )}
              />
              <div>
                <h2 className="result-title">
                  {passed ? 'You hit the 70% target' : 'Not at 70% yet'}
                </h2>
                <p className="result-text">
                  You scored {pct}%.{' '}
                  {totalCorrect < questions.length &&
                    'The questions you missed are saved in Weak spots.'}
                </p>
                <div className="btn-row">
                  <button
                    className={`btn ${passed ? 'btn-primary' : 'btn-outline'}`}
                    onClick={onExit}
                  >
                    Back to all reels
                  </button>
                  <button
                    className={`btn ${passed ? 'btn-outline' : 'btn-primary'}`}
                    onClick={() => onOpenReels()}
                  >
                    <BookOpen size={17} aria-hidden="true" /> Review reels
                  </button>
                  <button className="btn btn-ghost" onClick={handleReset}>
                    <RotateCcw size={17} aria-hidden="true" /> Retake quiz
                  </button>
                </div>
              </div>
            </section>

            <QuestionReview
              questions={questions}
              answers={answers}
              onReviewReel={(item) => onOpenReels(findRelatedReelIndex(domain.id, item.topic))}
            />
          </>
        )}
      </div>

      {confirmDialog === 'exit' && (
        <Dialog label="Leave this quiz?" maxWidth={540} onClose={() => setConfirmDialog(null)}>
          <DialogHeader title="Leave this quiz?" />
          <div className="modal-body">
            <p>
              You have answered {answeredCount} of {questions.length} questions. Your progress is
              saved, so you can pick up where you left off.
            </p>
            <div className="btn-row end">
              <button className="btn btn-outline" onClick={() => setConfirmDialog(null)}>
                Keep going
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  clearDraft(domain.id);
                  onExit();
                }}
              >
                Discard answers
              </button>
              <button className="btn btn-primary" onClick={onExit}>
                Save and exit
              </button>
            </div>
          </div>
        </Dialog>
      )}

      {confirmDialog === 'submit' && (
        <Dialog
          label="Submit with unanswered questions?"
          maxWidth={540}
          onClose={() => setConfirmDialog(null)}
        >
          <DialogHeader title="Submit with unanswered questions?" />
          <div className="modal-body">
            <p>
              {unansweredCount} of {questions.length} questions have no answer and will be marked
              incorrect.
            </p>
            <div className="btn-row end">
              <button className="btn btn-outline" onClick={() => setConfirmDialog(null)}>
                Go back
              </button>
              <button className="btn btn-primary" onClick={finalizeSubmit}>
                Submit anyway
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
};
