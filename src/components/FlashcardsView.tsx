import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RotateCw,
  Shuffle,
} from 'lucide-react';
import { DOMAINS, DOMAIN_MAP, FLASHCARDS } from '../data';
import type { DomainId } from '../types';

interface FlashcardsViewProps {
  initialDomain?: DomainId | 'all';
  masteredIds: string[];
  onToggleMastered: (id: string) => void;
  onExit: () => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  initialDomain = 'all',
  masteredIds,
  onToggleMastered,
  onExit,
}) => {
  const [filterDomain, setFilterDomain] = useState<DomainId | 'all'>(initialDomain);
  const [unmasteredOnly, setUnmasteredOnly] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deck = useMemo(() => {
    let list = FLASHCARDS.filter((c) =>
      filterDomain === 'all' ? true : c.domainId === filterDomain
    );
    if (unmasteredOnly) {
      list = list.filter((c) => !masteredIds.includes(c.id));
    }
    if (shuffleSeed > 0) {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(((Math.sin(shuffleSeed * (i + 1)) + 1) / 2) * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }
    return list;
  }, [filterDomain, unmasteredOnly, masteredIds, shuffleSeed]);

  const safeIdx = deck.length > 0 ? Math.min(index, deck.length - 1) : 0;
  const card = deck[safeIdx];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target &&
          target.closest('button, a, input, select, textarea') &&
          !target.hasAttribute('data-flashcard-surface')
      );

      if (e.key === 'Escape') {
        onExit();
      } else if ((e.key === ' ' || e.key === 'Enter') && !isInteractive) {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (e.key === 'ArrowRight' && safeIdx < deck.length - 1 && !target?.closest('input, textarea')) {
        setFlipped(false);
        setIndex(safeIdx + 1);
      } else if (e.key === 'ArrowLeft' && safeIdx > 0 && !target?.closest('input, textarea')) {
        setFlipped(false);
        setIndex(safeIdx - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deck.length, onExit, safeIdx]);

  const masteredInScope = FLASHCARDS.filter(
    (c) => (filterDomain === 'all' || c.domainId === filterDomain) && masteredIds.includes(c.id)
  ).length;
  const totalInScope = FLASHCARDS.filter(
    (c) => filterDomain === 'all' || c.domainId === filterDomain
  ).length;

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
                Active Recall Flashcards
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                {masteredInScope} / {totalInScope} mastered in current filter
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => {
                setShuffleSeed((s) => s + 1);
                setIndex(0);
                setFlipped(false);
              }}
            >
              <Shuffle size={14} /> Shuffle
            </button>
          </div>
        </div>
      </header>

      <main className="subview-body">
        <div className="pill-row">
          <button
            className={`filter-pill ${filterDomain === 'all' ? 'active' : ''}`}
            onClick={() => {
              setFilterDomain('all');
              setIndex(0);
              setFlipped(false);
            }}
          >
            All Domains ({FLASHCARDS.length})
          </button>
          {DOMAINS.map((d) => (
            <button
              key={d.id}
              className={`filter-pill ${filterDomain === d.id ? 'active' : ''}`}
              onClick={() => {
                setFilterDomain(d.id);
                setIndex(0);
                setFlipped(false);
              }}
            >
              {d.shortLabel}
            </button>
          ))}
          <button
            className={`filter-pill ${unmasteredOnly ? 'active' : ''}`}
            onClick={() => {
              setUnmasteredOnly((v) => !v);
              setIndex(0);
              setFlipped(false);
            }}
          >
            Needs Review Only
          </button>
        </div>

        {card ? (
          <>
            <div className={`flashcard-stage domain-${card.domainId}`}>
              <div
                className={`flashcard-box ${flipped ? 'flipped' : ''}`}
                onClick={() => setFlipped((v) => !v)}
                role="button"
                tabIndex={0}
                data-flashcard-surface="true"
                aria-label={flipped ? 'Flashcard answer shown. Press Space or Enter to flip back to prompt.' : 'Flashcard prompt shown. Press Space or Enter to reveal answer.'}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <span className="domain-badge">{DOMAIN_MAP[card.domainId].shortLabel}</span>
                    <span className="reel-chip">{card.category}</span>
                    {card.pageRef && <span className="reel-chip">{card.pageRef}</span>}
                  </div>
                  <span className="reels-counter">
                    {safeIdx + 1} / {deck.length}
                  </span>
                </div>

                {!flipped ? (
                  <div>
                    <div className="stat-label" style={{ marginTop: '1rem' }}>
                      QUESTION / PROMPT
                    </div>
                    <div className="flashcard-prompt">{card.front}</div>
                  </div>
                ) : (
                  <div>
                    <div className="stat-label" style={{ marginTop: '1rem', color: 'var(--brand-ink)' }}>
                      ANSWER
                    </div>
                    <div className="flashcard-answer">{card.back}</div>
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.78rem',
                    color: 'var(--ink-muted)',
                    borderTop: '1px solid var(--border)',
                    paddingTop: '0.75rem',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <RotateCw size={13} /> Click card or press Space to flip
                  </span>
                  {masteredIds.includes(card.id) && (
                    <span style={{ color: 'var(--success)', fontWeight: 600 }}>Mastered</span>
                  )}
                </div>
              </div>
            </div>

            <div className="quiz-footer">
              <button
                className="btn btn-outline"
                disabled={safeIdx === 0}
                onClick={() => {
                  setFlipped(false);
                  setIndex(safeIdx - 1);
                }}
              >
                <ArrowLeft size={15} /> Previous
              </button>

              <button
                className={`btn ${masteredIds.includes(card.id) ? 'btn-brand' : 'btn-outline'}`}
                onClick={() => onToggleMastered(card.id)}
              >
                <Check size={15} />
                <span>{masteredIds.includes(card.id) ? 'Mastered' : 'Mark Got It'}</span>
              </button>

              <button
                className="btn btn-primary"
                disabled={safeIdx >= deck.length - 1}
                onClick={() => {
                  setFlipped(false);
                  setIndex(safeIdx + 1);
                }}
              >
                Next <ArrowRight size={15} />
              </button>
            </div>
          </>
        ) : (
          <div className="quiz-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
            <h3 className="tool-title">All cards in this filter are mastered!</h3>
            <p className="tool-desc" style={{ marginBottom: '1rem' }}>
              Switch off "Needs Review Only" or pick another domain to keep reviewing.
            </p>
            <button className="btn btn-brand" onClick={() => setUnmasteredOnly(false)}>
              Show All Cards
            </button>
          </div>
        )}
      </main>
    </div>
  );
};
