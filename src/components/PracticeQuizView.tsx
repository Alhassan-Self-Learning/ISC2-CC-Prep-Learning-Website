import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ExternalLink,
  Flag,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { findRelatedReelIndex } from '../data';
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
    initialDraft ? Math.min(Math.max(initialDraft.currentIdx, 0), questions.length - 1) : 0
  );
  const [answers, setAnswers] = useState<Record<string, number>>(initialDraft?.answers ?? {});
  const [flagged, setFlagged] = useState<Record<string, boolean>>(initialDraft?.flagged ?? {});
  const [resumedBanner, setResumedBanner] = useState(
    Boolean(initialDraft && Object.keys(initialDraft.answers).length > 0)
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
    [answers, confirmDialog, immediate, q.id, submitted]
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
        if (confirmDialog) {
          setConfirmDialog(null);
        } else {
          requestExit();
        }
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

  return (
    <div className={`subview-shell domain-${domain.id}`}>
      <header className="subview-header">
        <div className="subview-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <button className="btn btn-outline btn-sm" onClick={requestExit}>
              <ArrowLeft size={15} />
              <span>Hub</span>
            </button>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {domain.shortLabel}: Practice Questions
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                {domain.title} · {questions.length} MCQs
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            <span className="reels-counter" style={{ whiteSpace: 'nowrap' }}>
              {answeredCount}/{questions.length}
              <span className="hide-mobile"> answered</span>
            </span>
          </div>
        </div>
      </header>

      <main className="subview-body">
        {resumedBanner && !submitted && (
          <div
            role="status"
            style={{
              marginBottom: '1rem',
              padding: '0.7rem 1rem',
              borderRadius: '12px',
              background: 'var(--brand-soft)',
              border: '1px solid color-mix(in srgb, var(--brand) 30%, transparent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
              fontSize: '0.85rem',
            }}
          >
            <span>
              <strong>Resumed saved quiz</strong> ({answeredCount}/{questions.length} answered).
            </span>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <button className="btn btn-outline btn-sm" onClick={handleReset}>
                Start Over
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setResumedBanner(false)}>
                Dismiss
              </button>
            </div>
          </div>
        )}

        {!submitted ? (
          <div className="quiz-card">
            <div className="quiz-top-strip quiz-top-stable">
              <div className="quiz-top-row">
                <span className="domain-badge" style={{ whiteSpace: 'nowrap' }}>
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <button
                  className={`btn btn-sm ${flagged[q.id] ? 'btn-brand' : 'btn-outline'}`}
                  aria-pressed={Boolean(flagged[q.id])}
                  onClick={() => setFlagged((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                >
                  <Flag size={14} />
                  <span>{flagged[q.id] ? 'Flagged' : 'Flag'}</span>
                </button>
              </div>
              <div className="quiz-topic-row">
                <span className="reel-chip">{q.topic}</span>
              </div>
            </div>

            <h2 className="quiz-stem">{q.question}</h2>

            <div className="mcq-options">
              {q.choices.map((choice, ci) => {
                const letter = String.fromCharCode(65 + ci);
                const isPicked = picked === ci;
                const showGraded = immediate && picked !== undefined;
                const isRightChoice = showGraded && ci === q.correctIndex;
                const isWrongChoice = showGraded && isPicked && ci !== q.correctIndex;
                let cls = 'mcq-option';
                if (isRightChoice) cls += ' correct';
                else if (isWrongChoice) cls += ' wrong';
                else if (isPicked) cls += ' selected';

                return (
                  <button
                    key={ci}
                    className={cls}
                    disabled={showGraded}
                    onClick={() => selectChoice(ci)}
                  >
                    <span className="mcq-letter">{letter}</span>
                    <span className="mcq-text">{choice}</span>
                    {isRightChoice && (
                      <span className="mcq-status correct">
                        <Check size={14} /> Correct
                      </span>
                    )}
                    {isWrongChoice && (
                      <span className="mcq-status wrong">
                        <X size={14} /> Your choice
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {immediate && picked !== undefined && (
              <div
                className={`quiz-feedback-bar ${picked === q.correctIndex ? 'correct' : 'wrong'}`}
                role="status"
                aria-live="polite"
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  {picked === q.correctIndex ? (
                    <>
                      <CheckCircle2 size={16} />
                      <strong>Correct.</strong>
                    </>
                  ) : (
                    <>
                      <XCircle size={16} />
                      <span>
                        <strong>Incorrect.</strong> Correct answer:{' '}
                        <strong>{String.fromCharCode(65 + q.correctIndex)}</strong>.
                      </span>
                    </>
                  )}
                </span>
                {picked !== q.correctIndex && (
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => onOpenReels(findRelatedReelIndex(domain.id, q.topic))}
                  >
                    <span>Review related Reel</span>
                    <ExternalLink size={13} />
                  </button>
                )}
              </div>
            )}

            <div className="quiz-footer">
              <button
                className="btn btn-outline"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => i - 1)}
              >
                <ArrowLeft size={15} /> Previous
              </button>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {currentIdx < questions.length - 1 ? (
                  <button className="btn btn-primary" onClick={() => setCurrentIdx((i) => i + 1)}>
                    Next <ArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    className="btn btn-brand"
                    onClick={requestSubmit}
                    disabled={answeredCount === 0}
                  >
                    Finish & Grade ({answeredCount}/{questions.length})
                  </button>
                )}
              </div>
            </div>

            {/* Question Navigator Strip */}
            <div className="quiz-nav-grid" aria-label="Question navigator">
              {questions.map((item, idx) => {
                const a = answers[item.id];
                let dotCls = 'q-dot';
                if (idx === currentIdx) dotCls += ' current';
                else if (a !== undefined) {
                  if (immediate) {
                    dotCls += a === item.correctIndex ? ' correct' : ' wrong';
                  } else {
                    dotCls += ' answered';
                  }
                }
                if (flagged[item.id]) dotCls += ' flagged';
                return (
                  <button
                    key={item.id}
                    className={dotCls}
                    onClick={() => setCurrentIdx(idx)}
                  >
                    {idx + 1}
                  </button>
                );
              })}
              {answeredCount === questions.length && currentIdx < questions.length - 1 && (
                <button
                  className="btn btn-brand btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={requestSubmit}
                >
                  Submit Quiz
                </button>
              )}
            </div>
          </div>
        ) : (
          <div>
            <div className="result-banner">
              <div>
                <div className="score-big">
                  {totalCorrect} / {questions.length}{' '}
                  <span style={{ fontSize: '1.15rem', color: 'var(--ink-muted)' }}>({pct}%)</span>
                </div>
                <p style={{ margin: '0.45rem 0 0', color: 'var(--ink-secondary)', fontSize: '0.875rem' }}>
                  <span
                    className={`score-pill ${pct >= 70 ? '' : 'neutral'}`}
                    style={{ marginRight: '8px' }}
                  >
                    {pct >= 70 ? 'Passing benchmark met (70%+)' : 'Below 70% target'}
                  </span>
                  Missed questions were added to Weak spots.
                </p>
              </div>
              <div className="hero-cta-row">
                <button className="btn btn-brand" onClick={handleReset}>
                  <RotateCcw size={15} /> Retake Quiz
                </button>
                <button className="btn btn-outline" onClick={() => onOpenReels()}>
                  <BookOpen size={15} /> Review {domain.shortLabel} Reels
                </button>
                <button className="btn btn-ghost" onClick={onExit}>
                  <ArrowLeft size={15} /> Hub
                </button>
              </div>
            </div>

            <div className="pdf-q-list">
              {questions.map((item, idx) => {
                const userChoice = answers[item.id];
                const isRight = userChoice === item.correctIndex;
                return (
                  <div key={item.id} className="quiz-card" style={{ padding: '1.2rem 1.35rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        marginBottom: '0.55rem',
                      }}
                    >
                      <span className="reel-chip">
                        Q{idx + 1} · {item.topic}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        {!isRight && (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() =>
                              onOpenReels(findRelatedReelIndex(domain.id, item.topic))
                            }
                          >
                            Review Reel <ExternalLink size={12} />
                          </button>
                        )}
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            color: isRight ? 'var(--success)' : 'var(--danger)',
                          }}
                        >
                          {isRight ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                          {isRight ? 'Correct' : userChoice === undefined ? 'Unanswered' : 'Incorrect'}
                        </span>
                      </span>
                    </div>
                    <p className="pdf-q-stem">{item.question}</p>
                    <div className="mcq-options">
                      {item.choices.map((ch, ci) => {
                        const letter = String.fromCharCode(65 + ci);
                        const isRightChoice = ci === item.correctIndex;
                        const isWrongChoice = ci === userChoice && ci !== item.correctIndex;
                        let cls = 'mcq-option';
                        if (isRightChoice) cls += ' correct';
                        else if (isWrongChoice) cls += ' wrong';
                        return (
                          <div key={ci} className={cls} style={{ cursor: 'default' }}>
                            <span className="mcq-letter">{letter}</span>
                            <span className="mcq-text">{ch}</span>
                            {isRightChoice && (
                              <span className="mcq-status correct">
                                <Check size={14} /> Correct
                              </span>
                            )}
                            {isWrongChoice && (
                              <span className="mcq-status wrong">
                                <X size={14} /> Your choice
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Exit & Unanswered-Submit Confirmation Modal */}
      {confirmDialog && (
        <div className="modal-backdrop" onClick={() => setConfirmDialog(null)}>
          <div
            className="modal-panel"
            style={{ maxWidth: '460px' }}
            role="dialog"
            aria-modal="true"
            aria-label={confirmDialog === 'exit' ? 'Leave Practice Quiz' : 'Submit Incomplete Quiz'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={17} style={{ color: 'var(--warn)' }} />
                {confirmDialog === 'exit' ? 'Leave Practice Quiz?' : 'Submit with unanswered questions?'}
              </h3>
            </div>
            <div className="modal-body">
              {confirmDialog === 'exit' ? (
                <>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                    You have answered <strong>{answeredCount} of {questions.length}</strong> questions.
                    Your progress is auto-saved so you can resume right where you left off.
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => setConfirmDialog(null)}>
                      Keep Testing
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        clearDraft(domain.id);
                        onExit();
                      }}
                    >
                      Discard & Exit
                    </button>
                    <button className="btn btn-brand btn-sm" onClick={onExit}>
                      Save & Exit to Hub
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                    <strong>{unansweredCount}</strong> of {questions.length} questions are still
                    unanswered and will be scored as incorrect.
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => setConfirmDialog(null)}>
                      Review Unanswered
                    </button>
                    <button className="btn btn-brand btn-sm" onClick={finalizeSubmit}>
                      Submit & Grade Anyway
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
