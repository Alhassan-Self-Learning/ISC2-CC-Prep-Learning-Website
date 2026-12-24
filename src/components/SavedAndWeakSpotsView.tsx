import React, { useState } from 'react';
import { ArrowLeft, Bookmark, Check, CheckCircle2, ExternalLink, Trash2, X } from 'lucide-react';
import { ALL_PRACTICE_QUESTIONS, ALL_REELS, DOMAIN_MAP, findRelatedReelIndex } from '../data';
import type { DomainId } from '../types';

interface SavedAndWeakSpotsViewProps {
  missedQuestionIds: string[];
  bookmarkedReels: string[];
  onResolveMissed: (questionId: string) => void;
  onRemoveBookmark: (reelId: string) => void;
  onJumpToReel: (domainId: DomainId, reelIndex: number) => void;
  onExit: () => void;
}

export const SavedAndWeakSpotsView: React.FC<SavedAndWeakSpotsViewProps> = ({
  missedQuestionIds,
  bookmarkedReels,
  onResolveMissed,
  onRemoveBookmark,
  onJumpToReel,
  onExit,
}) => {
  const [tab, setTab] = useState<'weak' | 'bookmarks'>(
    missedQuestionIds.length > 0 ? 'weak' : 'bookmarks'
  );
  const [drillAnswers, setDrillAnswers] = useState<Record<string, number>>({});

  const missedQuestions = ALL_PRACTICE_QUESTIONS.filter((q) =>
    missedQuestionIds.includes(q.id)
  );
  const savedReelEntries = ALL_REELS.filter((entry) =>
    bookmarkedReels.includes(entry.reel.id)
  );

  return (
    <div className="subview-shell">
      <header className="subview-header">
        <div className="subview-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button className="btn btn-outline btn-sm" onClick={onExit}>
              <ArrowLeft size={15} />
              <span>Hub</span>
            </button>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem' }}>
                Weak Spots & Bookmarked Reels
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                {missedQuestions.length} missed questions · {savedReelEntries.length} saved reels
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="subview-body">
        <div className="pill-row">
          <button
            className={`filter-pill ${tab === 'weak' ? 'active' : ''}`}
            onClick={() => setTab('weak')}
          >
            Weak Spots Drill ({missedQuestions.length})
          </button>
          <button
            className={`filter-pill ${tab === 'bookmarks' ? 'active' : ''}`}
            onClick={() => setTab('bookmarks')}
          >
            Bookmarked Reels ({savedReelEntries.length})
          </button>
        </div>

        {tab === 'weak' && (
          <>
            {missedQuestions.length === 0 ? (
              <div className="quiz-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                <CheckCircle2 size={38} style={{ color: 'var(--success)', marginBottom: '0.5rem' }} />
                <h3 className="tool-title">No Weak Spots Pending</h3>
                <p className="tool-desc">
                  Any questions you miss in Practice Quizzes or the Mock Exam will appear here for focused re-drilling.
                </p>
              </div>
            ) : (
              <div className="pdf-q-list">
                {missedQuestions.map((q) => {
                  const picked = drillAnswers[q.id];
                  const isCorrect = picked === q.correctIndex;
                  return (
                    <div key={q.id} className={`quiz-card domain-${q.domainId}`}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '0.6rem',
                          flexWrap: 'wrap',
                          gap: '0.5rem',
                        }}
                      >
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <span className="domain-badge">{DOMAIN_MAP[q.domainId].shortLabel}</span>
                          <span className="reel-chip">{q.topic}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() =>
                              onJumpToReel(
                                q.domainId,
                                findRelatedReelIndex(q.domainId, q.topic)
                              )
                            }
                          >
                            Review Reel <ExternalLink size={12} />
                          </button>
                          {isCorrect && (
                            <button
                              className="btn btn-brand btn-sm"
                              onClick={() => onResolveMissed(q.id)}
                            >
                              <CheckCircle2 size={14} /> Clear from Weak Spots
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="pdf-q-stem">{q.question}</p>
                      <div className="mcq-options">
                        {q.choices.map((ch, ci) => {
                          const isRightChoice = picked !== undefined && ci === q.correctIndex;
                          const isWrongChoice = picked !== undefined && ci === picked && ci !== q.correctIndex;
                          let cls = 'mcq-option';
                          if (isRightChoice) cls += ' correct';
                          else if (isWrongChoice) cls += ' wrong';
                          return (
                            <button
                              key={ci}
                              className={cls}
                              onClick={() => setDrillAnswers((prev) => ({ ...prev, [q.id]: ci }))}
                            >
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
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === 'bookmarks' && (
          <>
            {savedReelEntries.length === 0 ? (
              <div className="quiz-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                <Bookmark size={38} style={{ color: 'var(--ink-muted)', marginBottom: '0.5rem' }} />
                <h3 className="tool-title">No Bookmarked Reels Yet</h3>
                <p className="tool-desc">
                  Press the bookmark button (or key B) while scrolling Reels to save tricky concepts here for fast revision.
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '0.85rem' }}>
                {savedReelEntries.map(({ domain, reel, index }) => (
                  <div
                    key={reel.id}
                    className={`quiz-card domain-${domain.id}`}
                    style={{
                      padding: '1.1rem 1.25rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: '0.45rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                        <span className="domain-badge">{domain.shortLabel}</span>
                        <span className="reel-chip">Reel #{index + 1}</span>
                        <span className="reel-chip">{reel.chapter}</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{reel.title}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      <button
                        className="btn btn-brand btn-sm"
                        onClick={() => onJumpToReel(domain.id, index)}
                      >
                        Open Reel <ExternalLink size={13} />
                      </button>
                      <button
                        className="icon-btn"
                        title="Remove bookmark"
                        onClick={() => onRemoveBookmark(reel.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
