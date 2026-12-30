import React, { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, RotateCw, Shuffle } from 'lucide-react';
import { DOMAIN_MAP, FLASHCARDS } from '../data';
import { DomainFilter, PageHeader, SegmentStrip } from './ui';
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
      filterDomain === 'all' ? true : c.domainId === filterDomain,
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
        !target.hasAttribute('data-flashcard-surface'),
      );

      if (e.key === 'Escape') {
        onExit();
      } else if ((e.key === ' ' || e.key === 'Enter') && !isInteractive) {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (
        e.key === 'ArrowRight' &&
        safeIdx < deck.length - 1 &&
        !target?.closest('input, textarea')
      ) {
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
    (c) => (filterDomain === 'all' || c.domainId === filterDomain) && masteredIds.includes(c.id),
  ).length;
  const totalInScope = FLASHCARDS.filter(
    (c) => filterDomain === 'all' || c.domainId === filterDomain,
  ).length;

  const goTo = (next: number) => {
    setFlipped(false);
    setIndex(next);
  };
  const pickDomain = (id: DomainId | 'all') => {
    setFilterDomain(id);
    goTo(0);
  };
  const isMastered = card ? masteredIds.includes(card.id) : false;

  return (
    <div className="page narrow">
      <PageHeader
        title="Flashcards"
        sub={`${masteredInScope} of ${totalInScope} mastered`}
        actions={
          <>
            <button
              className={`btn btn-outline ${unmasteredOnly ? 'on' : ''}`}
              aria-pressed={unmasteredOnly}
              onClick={() => {
                setUnmasteredOnly((v) => !v);
                goTo(0);
              }}
            >
              {unmasteredOnly && <Check size={17} aria-hidden="true" />} Only unmastered
            </button>
            <button
              className="btn btn-outline"
              onClick={() => {
                setShuffleSeed((v) => v + 1);
                goTo(0);
              }}
            >
              <Shuffle size={17} aria-hidden="true" /> Shuffle
            </button>
          </>
        }
      />

      <DomainFilter value={filterDomain} onChange={pickDomain} />

      {card ? (
        <div className="flashcards">
          <div className="flashcard-progress">
            <SegmentStrip
              label={`Card ${safeIdx + 1} of ${deck.length}`}
              states={deck.map((c, i) =>
                i === safeIdx ? 'current' : masteredIds.includes(c.id) ? 'done' : 'open',
              )}
            />
            <span className="num">
              {safeIdx + 1} / {deck.length}
            </span>
          </div>

          <div
            className="flashcard"
            onClick={() => setFlipped((v) => !v)}
            role="button"
            tabIndex={0}
            data-flashcard-surface="true"
            aria-label={
              flipped
                ? `Answer: ${card.back}. Press Space to see the question.`
                : `Question: ${card.front}. Press Space to see the answer.`
            }
          >
            {/* Keyed so a new card appears face up instead of flipping back over its answer */}
            <div key={card.id} className={`flashcard-inner ${flipped ? 'flipped' : ''}`}>
              <div className="flashcard-face front" aria-hidden={flipped}>
                <div className="meta-row">
                  <span className="meta strong">{DOMAIN_MAP[card.domainId].shortLabel}</span>
                  <span className="meta">{card.category}</span>
                  {isMastered && <span className="meta done">Mastered</span>}
                </div>
                <p className="flashcard-prompt">{card.front}</p>
                <span className="flashcard-hint">
                  <RotateCw size={16} aria-hidden="true" /> Tap or press Space to flip
                </span>
              </div>
              <div className="flashcard-face back" aria-hidden={!flipped}>
                <div className="meta-row">
                  <span className="meta strong">Answer</span>
                  {card.pageRef && <span className="meta">{card.pageRef}</span>}
                </div>
                <p className="flashcard-answer">{card.back}</p>
                <span className="flashcard-hint">
                  <RotateCw size={16} aria-hidden="true" /> Flip back
                </span>
              </div>
            </div>
          </div>

          <div className="flashcard-actions">
            <button
              className="btn btn-outline"
              disabled={safeIdx === 0}
              onClick={() => goTo(safeIdx - 1)}
            >
              <ArrowLeft size={17} aria-hidden="true" /> Previous
            </button>
            <button
              className={`btn btn-outline ${isMastered ? 'learned' : ''}`}
              aria-pressed={isMastered}
              onClick={() => {
                if (unmasteredOnly) setFlipped(false);
                onToggleMastered(card.id);
              }}
            >
              <Check size={18} aria-hidden="true" /> {isMastered ? 'Mastered' : 'Got it'}
            </button>
            <button
              className="btn btn-primary"
              disabled={safeIdx >= deck.length - 1}
              onClick={() => goTo(safeIdx + 1)}
            >
              Next <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="card empty">
          <CheckCircle2 size={44} aria-hidden="true" />
          <h2>Every card here is mastered</h2>
          <p>Pick another domain, or show all cards to keep them fresh.</p>
          <button className="btn btn-primary" onClick={() => setUnmasteredOnly(false)}>
            Show all cards
          </button>
        </div>
      )}
    </div>
  );
};
