import React, { useState } from 'react';
import { Bookmark, CheckCircle2, ExternalLink, Trash2 } from 'lucide-react';
import { ALL_PRACTICE_QUESTIONS, ALL_REELS, DOMAIN_MAP, findRelatedReelIndex } from '../data';
import { McqOptions, PageHeader } from './ui';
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
    missedQuestionIds.length > 0 ? 'weak' : 'bookmarks',
  );
  const [drillAnswers, setDrillAnswers] = useState<Record<string, number>>({});

  const missedQuestions = ALL_PRACTICE_QUESTIONS.filter((q) => missedQuestionIds.includes(q.id));
  const savedReelEntries = ALL_REELS.filter((entry) => bookmarkedReels.includes(entry.reel.id));

  return (
    <div className="page narrow">
      <PageHeader
        title="Weak spots"
        sub="Answer a missed question correctly, then clear it from the list."
      />

      <div className="segmented tabs">
        <button
          className={tab === 'weak' ? 'active' : ''}
          aria-pressed={tab === 'weak'}
          onClick={() => setTab('weak')}
        >
          Missed questions ({missedQuestions.length})
        </button>
        <button
          className={tab === 'bookmarks' ? 'active' : ''}
          aria-pressed={tab === 'bookmarks'}
          onClick={() => setTab('bookmarks')}
        >
          Saved reels ({savedReelEntries.length})
        </button>
      </div>

      {tab === 'weak' && missedQuestions.length === 0 && (
        <div className="card empty">
          <CheckCircle2 size={44} aria-hidden="true" />
          <h2>Nothing to re-drill</h2>
          <p>Questions you miss in a practice quiz or mock exam show up here.</p>
          <button className="btn btn-primary" onClick={onExit}>
            Go to learning path
          </button>
        </div>
      )}

      {tab === 'weak' && missedQuestions.length > 0 && (
        <div className="stack">
          {missedQuestions.map((q) => {
            const picked = drillAnswers[q.id];
            return (
              <article key={q.id} className={`card domain-${q.domainId}`}>
                <div className="card-top">
                  <div className="chip-row">
                    <span className="chip chip-dom">{DOMAIN_MAP[q.domainId].shortLabel}</span>
                    <span className="chip">{q.topic}</span>
                  </div>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      onJumpToReel(q.domainId, findRelatedReelIndex(q.domainId, q.topic))
                    }
                  >
                    Review reel <ExternalLink size={14} aria-hidden="true" />
                  </button>
                </div>
                <p className="q-stem-sm">{q.question}</p>
                <McqOptions
                  choices={q.choices}
                  correctIndex={q.correctIndex}
                  picked={picked}
                  graded={picked !== undefined}
                  onPick={(ci) => setDrillAnswers((prev) => ({ ...prev, [q.id]: ci }))}
                />
                {picked === q.correctIndex && (
                  <div className="feedback right" role="status">
                    <span className="feedback-text">
                      <CheckCircle2 size={22} aria-hidden="true" />
                      <strong>Correct</strong>
                    </span>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => onResolveMissed(q.id)}
                    >
                      Clear from list
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {tab === 'bookmarks' && savedReelEntries.length === 0 && (
        <div className="card empty">
          <Bookmark size={44} aria-hidden="true" />
          <h2>No saved reels yet</h2>
          <p>Press Save on any reel, or the B key, to keep it here for revision.</p>
          <button className="btn btn-primary" onClick={onExit}>
            Go to learning path
          </button>
        </div>
      )}

      {tab === 'bookmarks' && savedReelEntries.length > 0 && (
        <div className="stack">
          {savedReelEntries.map(({ domain, reel, index }) => (
            <article key={reel.id} className={`card saved-reel domain-${domain.id}`}>
              <div>
                <div className="chip-row">
                  <span className="chip chip-dom">{domain.shortLabel}</span>
                  <span className="chip">Reel {index + 1}</span>
                </div>
                <h2 className="card-title">{reel.title}</h2>
                <p className="saved-chapter">{reel.chapter}</p>
              </div>
              <div className="btn-row">
                <button className="btn btn-outline" onClick={() => onJumpToReel(domain.id, index)}>
                  Open reel
                </button>
                <button
                  className="icon-btn"
                  aria-label={`Remove ${reel.title} from saved reels`}
                  title="Remove from saved"
                  onClick={() => onRemoveBookmark(reel.id)}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
