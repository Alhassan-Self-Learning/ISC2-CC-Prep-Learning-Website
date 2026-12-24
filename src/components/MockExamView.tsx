import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  Play,
  RotateCcw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { ALL_PRACTICE_QUESTIONS, DOMAINS, DOMAIN_MAP, findRelatedReelIndex } from '../data';
import type { DomainId, MockExamAttempt, PracticeQuestion } from '../types';

interface MockExamViewProps {
  pastAttempts: MockExamAttempt[];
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
    DOMAINS.flatMap((d) => d.practiceQuestions).filter((q) => !usedIds.has(q.id))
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

  const requestExit = useCallback(() => {
    if (stage === 'running') {
      setConfirmDialog('exit');
    } else {
      onExit();
    }
  }, [onExit, stage]);

  // Keyboard shortcuts during running exam
  useEffect(() => {
    if (stage !== 'running' || !currentQ) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea')) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (confirmDialog) setConfirmDialog(null);
        else setConfirmDialog('exit');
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

  return (
    <div className="subview-shell">
      <header className="subview-header">
        <div className="subview-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <button className="btn btn-outline btn-sm" onClick={requestExit}>
              <ArrowLeft size={15} />
              <span>Hub</span>
            </button>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem' }}>
                ISC2 CC Mock Exam Simulator
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                Weighted across all 6 sections · Pass mark 700 / 1000
              </div>
            </div>
          </div>

          {stage === 'running' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
              <span
                className="reels-counter"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  whiteSpace: 'nowrap',
                  color: secondsLeft <= 300 ? 'var(--danger)' : undefined,
                }}
              >
                <Clock size={14} /> {formatTime(secondsLeft)}
              </span>
              <button className="btn btn-brand btn-sm" onClick={() => setConfirmDialog('submit')}>
                Submit Exam
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="subview-body">
        {stage === 'setup' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {savedDraft && (
              <div
                className="quiz-card"
                style={{
                  borderColor: 'var(--brand)',
                  background: 'var(--brand-soft)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap',
                  padding: '1.15rem 1.35rem',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                    Paused {savedDraft.examSize}-Question Exam Ready to Resume
                  </div>
                  <div style={{ fontSize: '0.83rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                    {Object.keys(savedDraft.answers ?? {}).length}/{savedDraft.questionIds.length} answered ·{' '}
                    {formatTime(savedDraft.secondsLeft)} remaining
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button className="btn btn-brand btn-sm" onClick={resumeSavedExam}>
                    <Play size={14} fill="currentColor" /> Resume Exam
                  </button>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      clearMockDraft();
                      setSavedDraft(null);
                    }}
                  >
                    <Trash2 size={14} /> Discard
                  </button>
                </div>
              </div>
            )}

            <div className="quiz-card">
              <h2 className="hero-title" style={{ fontSize: '1.35rem' }}>
                Choose your exam length
              </h2>
              <p className="hero-desc">
                Timed simulation on the 1000-point ISC2 scale (700+ to pass). Questions are drawn
                proportionally across Domain 1 (24%), Domain 2 (17%), Domain 3 (20%), Domain 4
                (21%), Domain 5 (13%), and the AI Chapter (5%).
              </p>

              <div className="tools-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                {[
                  { size: 25 as const, label: 'Quick Sprint', time: '30 minutes', badge: null, desc: 'Fast weighted readiness check across all 6 sections.' },
                  { size: 50 as const, label: 'Half Exam', time: '60 minutes', badge: 'Recommended', desc: 'Balanced endurance drill for mid-prep benchmarking.' },
                  { size: 90 as const, label: 'Full Exam Bank', time: '120 minutes', badge: null, desc: 'Every single question across all 6 domains under real 2-hour pacing.' },
                ].map((opt) => (
                  <button
                    key={opt.size}
                    className="tool-card"
                    onClick={() => startExam(opt.size)}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
                        <span className="reel-chip">
                          {opt.size} Questions · {opt.time}
                        </span>
                        {opt.badge && (
                          <span className="score-pill">{opt.badge}</span>
                        )}
                      </div>
                      <h3 className="tool-title">{opt.label}</h3>
                      <p className="tool-desc">{opt.desc}</p>
                    </div>
                    <div className="tool-footer">
                      <span>Launch Exam</span>
                      <Play size={14} />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {pastAttempts.length > 0 && (
              <div className="quiz-card">
                <h3 className="section-heading" style={{ marginBottom: '0.85rem' }}>
                  Recent Mock Exam History
                </h3>
                <div className="reel-table-wrap" style={{ marginBottom: 0 }}>
                  <table className="reel-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Questions</th>
                        <th>Correct</th>
                        <th>Scaled Score</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pastAttempts.map((a) => (
                        <tr key={a.id}>
                          <td>{new Date(a.date).toLocaleDateString()}</td>
                          <td>{a.totalQuestions}</td>
                          <td>{a.correctCount}/{a.totalQuestions}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{a.scaledScore} / 1000</td>
                          <td>
                            <span className={`score-pill ${a.passed ? '' : 'neutral'}`}>
                              {a.passed ? 'PASS' : 'REVIEW'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {stage === 'running' && currentQ && (
          <div>
            {secondsLeft <= 300 && secondsLeft > 0 && (
              <div
                role="alert"
                style={{
                  marginBottom: '1rem',
                  padding: '0.65rem 1rem',
                  borderRadius: '10px',
                  background: 'var(--danger-soft)',
                  border: '1px solid var(--danger-border)',
                  color: 'var(--danger)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <Clock size={15} />
                <span>
                  Less than 5 minutes remaining ({formatTime(secondsLeft)}). {unansweredCount}{' '}
                  unanswered question{unansweredCount === 1 ? '' : 's'} left.
                </span>
              </div>
            )}

            <div className="quiz-card">
              <div className="quiz-top-strip quiz-top-stable">
                <div className="quiz-top-row">
                  <span className="reel-chip" style={{ whiteSpace: 'nowrap' }}>
                    Question {currentIdx + 1} of {questions.length}
                  </span>
                  <button
                    className={`btn btn-sm ${flagged[currentQ.id] ? 'btn-brand' : 'btn-outline'}`}
                    aria-pressed={Boolean(flagged[currentQ.id])}
                    onClick={() =>
                      setFlagged((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))
                    }
                  >
                    <Flag size={14} /> {flagged[currentQ.id] ? 'Flagged' : 'Flag'}
                  </button>
                </div>
                <div className="quiz-topic-row">
                  <span className="reel-chip">{DOMAIN_MAP[currentQ.domainId].shortLabel}</span>
                  <span className="reel-chip">{currentQ.topic}</span>
                </div>
              </div>

              <h2 className="quiz-stem">{currentQ.question}</h2>

              <div className="mcq-options">
                {currentQ.choices.map((ch, ci) => {
                  const letter = String.fromCharCode(65 + ci);
                  const selected = answers[currentQ.id] === ci;
                  return (
                    <button
                      key={ci}
                      className={`mcq-option ${selected ? 'selected' : ''}`}
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: ci }))}
                    >
                      <span className="mcq-letter">{letter}</span>
                      <span>{ch}</span>
                    </button>
                  );
                })}
              </div>

              <div className="quiz-footer">
                <button
                  className="btn btn-outline"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => i - 1)}
                >
                  <ArrowLeft size={15} /> Previous
                </button>
                {currentIdx < questions.length - 1 ? (
                  <button className="btn btn-primary" onClick={() => setCurrentIdx((i) => i + 1)}>
                    Next <ArrowRight size={15} />
                  </button>
                ) : (
                  <button className="btn btn-brand" onClick={() => setConfirmDialog('submit')}>
                    Finish & Grade Exam
                  </button>
                )}
              </div>

              <div className="quiz-nav-grid">
                {questions.map((item, idx) => {
                  let cls = 'q-dot';
                  if (idx === currentIdx) cls += ' current';
                  else if (answers[item.id] !== undefined) cls += ' answered';
                  if (flagged[item.id]) cls += ' flagged';
                  return (
                    <button key={item.id} className={cls} onClick={() => setCurrentIdx(idx)}>
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {stage === 'results' && lastResult && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="result-banner">
              <div>
                <div className="score-big">
                  {lastResult.scaledScore}{' '}
                  <span style={{ fontSize: '1.15rem', color: 'var(--ink-muted)' }}>/ 1000</span>
                </div>
                <p style={{ margin: '0.4rem 0 0', color: 'var(--ink-secondary)', fontSize: '0.875rem' }}>
                  <span
                    className={`score-pill ${lastResult.passed ? '' : 'neutral'}`}
                    style={{ marginRight: '8px' }}
                  >
                    {lastResult.passed ? 'Passed (≥ 700)' : 'Below 700 pass mark'}
                  </span>
                  {lastResult.correctCount} of {lastResult.totalQuestions} correct · Elapsed{' '}
                  {formatTime(lastResult.durationSec)}
                </p>
              </div>
              <div className="hero-cta-row">
                <button className="btn btn-brand" onClick={() => setStage('setup')}>
                  <RotateCcw size={15} /> New Mock Exam
                </button>
                <button className="btn btn-outline" onClick={onExit}>
                  <ArrowLeft size={15} /> Back to Hub
                </button>
              </div>
            </div>

            {/* Domain Breakdown */}
            <div className="quiz-card">
              <h3 className="section-heading" style={{ marginBottom: '0.9rem' }}>
                Performance by Domain
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {DOMAINS.map((d) => {
                  const qs = questions.filter((q) => q.domainId === d.id);
                  if (qs.length === 0) return null;
                  const right = qs.filter((q) => answers[q.id] === q.correctIndex).length;
                  const p = Math.round((right / qs.length) * 100);
                  return (
                    <div key={d.id} className={`domain-${d.id}`}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.85rem',
                          marginBottom: '0.25rem',
                        }}
                      >
                        <strong>
                          {d.shortLabel}: {d.title}
                        </strong>
                        <span style={{ fontFamily: 'var(--font-mono)' }}>
                          {right}/{qs.length} ({p}%)
                        </span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${p}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Missed Questions Review */}
            <div className="pdf-q-list">
              {questions.map((item, idx) => {
                const userChoice = answers[item.id];
                const isRight = userChoice === item.correctIndex;
                return (
                  <div key={item.id} className="quiz-card" style={{ padding: '1.15rem 1.3rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '0.5rem',
                      }}
                    >
                      <span className="reel-chip">
                        Q{idx + 1} · {DOMAIN_MAP[item.domainId].shortLabel} · {item.topic}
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
                              onJumpToReel(
                                item.domainId,
                                findRelatedReelIndex(item.domainId, item.topic)
                              )
                            }
                          >
                            Review Reel <ExternalLink size={12} />
                          </button>
                        )}
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            color: isRight ? 'var(--success)' : 'var(--danger)',
                          }}
                        >
                          {isRight ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                          {isRight ? 'Correct' : 'Missed'}
                        </span>
                      </span>
                    </div>
                    <p className="pdf-q-stem">{item.question}</p>
                    <div className="mcq-options">
                      {item.choices.map((ch, ci) => {
                        const isRightChoice = ci === item.correctIndex;
                        const isWrongChoice = ci === userChoice && ci !== item.correctIndex;
                        let cls = 'mcq-option';
                        if (isRightChoice) cls += ' correct';
                        else if (isWrongChoice) cls += ' wrong';
                        return (
                          <div key={ci} className={cls} style={{ cursor: 'default' }}>
                            <span className="mcq-letter">{String.fromCharCode(65 + ci)}</span>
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

      {/* Exit & Submit Confirmation Modal */}
      {confirmDialog && stage === 'running' && (
        <div className="modal-backdrop" onClick={() => setConfirmDialog(null)}>
          <div
            className="modal-panel"
            style={{ maxWidth: '470px' }}
            role="dialog"
            aria-modal="true"
            aria-label={confirmDialog === 'exit' ? 'Pause or Leave Mock Exam' : 'Submit Mock Exam'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={17} style={{ color: 'var(--warn)' }} />
                {confirmDialog === 'exit' ? 'Pause & Leave Mock Exam?' : 'Submit Mock Exam for Grading?'}
              </h3>
            </div>
            <div className="modal-body">
              {confirmDialog === 'exit' ? (
                <>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                    <strong>{answeredCount}/{questions.length}</strong> answered with{' '}
                    <strong>{formatTime(secondsLeft)}</strong> left. You can pause and resume later
                    from the Mock Exam screen, or discard this attempt.
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => setConfirmDialog(null)}>
                      Continue Exam
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        clearMockDraft();
                        onExit();
                      }}
                    >
                      End & Discard
                    </button>
                    <button className="btn btn-brand btn-sm" onClick={onExit}>
                      Save & Pause to Hub
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                    Answered: <strong>{answeredCount}/{questions.length}</strong>
                    {unansweredCount > 0 && (
                      <> · Unanswered: <strong style={{ color: 'var(--danger)' }}>{unansweredCount}</strong></>
                    )}
                    {flaggedCount > 0 && (
                      <> · Flagged: <strong style={{ color: 'var(--warn)' }}>{flaggedCount}</strong></>
                    )}
                    . Once submitted, your score is recorded on the 1000-point ISC2 scale.
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => setConfirmDialog(null)}>
                      Keep Working
                    </button>
                    <button className="btn btn-brand btn-sm" onClick={finishExam}>
                      Submit & Grade Now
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
