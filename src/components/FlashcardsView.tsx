import React, { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DOMAIN_MAP } from '../data';
import { CONCEPT_CARDS, shuffle, TERM_CARDS, type StudyCard } from '../data/assess';
import { cardStatus, cardStep } from '../lib/cards';
import { formatDate, plural } from '../lib/progress';
import {
  CARD_INTERVALS,
  MASTERED_STEP,
  nextCardState,
  type CardRating,
} from '../store/useStudyStore';
import { DomainFilter, Meter, PageHeader, Segmented } from './ui';
import type { DomainId, StudyProgress } from '../types';

type Deck = 'concepts' | 'terms' | 'all';
const DECKS: Record<Deck, StudyCard[]> = {
  concepts: CONCEPT_CARDS,
  terms: TERM_CARDS,
  all: [...CONCEPT_CARDS, ...TERM_CARDS],
};

const NEW_PER_ROUND = 10;
const MAX_PER_ROUND = 30;

const RATINGS: Array<{ id: CardRating; label: string }> = [
  { id: 'again', label: 'Again' },
  { id: 'hard', label: 'Hard' },
  { id: 'good', label: 'Good' },
  { id: 'easy', label: 'Easy' },
];

interface FlashcardsViewProps {
  progress: StudyProgress;
  showKeyboardHints: boolean;
  onRate: (cardId: string, rating: CardRating) => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  progress,
  showKeyboardHints,
  onRate,
}) => {
  const [mode, setMode] = useState<'study' | 'browse'>('study');
  const [deck, setDeck] = useState<Deck>('all');
  const [domain, setDomain] = useState<DomainId | 'all'>('all');
  const [round, setRound] = useState<{ queue: StudyCard[]; size: number } | null>(null);
  const [flipped, setFlipped] = useState(false);

  const cards = DECKS[deck].filter((c) => domain === 'all' || c.domainId === domain);
  const due = cards.filter((c) => cardStatus(c, progress) === 'due');
  const fresh = cards.filter((c) => cardStatus(c, progress) === 'new');
  const mastered = cards.filter((c) => cardStep(c.id, progress) >= MASTERED_STEP).length;
  const nextRound = Math.min(MAX_PER_ROUND, due.length + Math.min(NEW_PER_ROUND, fresh.length));

  const start = () => {
    const picked = [...shuffle(due), ...shuffle(fresh).slice(0, NEW_PER_ROUND)].slice(
      0,
      MAX_PER_ROUND,
    );
    setRound({ queue: picked, size: picked.length });
    setFlipped(false);
    window.scrollTo(0, 0);
  };

  const card = round?.queue[0];

  const rate = useCallback(
    (rating: CardRating) => {
      if (!round || !card) return;
      onRate(card.id, rating);
      const rest = round.queue.slice(1);
      setRound({ ...round, queue: rating === 'again' ? [...rest, card] : rest });
      setFlipped(false);
    },
    [card, onRate, round],
  );

  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'Enter') {
        // A focused button already does its own thing with these keys
        if (target?.closest('button')) return;
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (flipped && RATINGS[Number(e.key) - 1]) {
        rate(RATINGS[Number(e.key) - 1].id);
      } else if (e.key === 'Escape') {
        setRound(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, flipped, rate]);

  /* ---------- A round in progress ---------- */

  if (round && card) {
    const doneCount = round.size - round.queue.length;
    const step = cardStep(card.id, progress);
    return (
      <div className="page narrow">
        <div className="round-top">
          <p>
            <strong>{round.queue.length}</strong> left in this round
          </p>
          <button className="btn btn-ghost btn-sm" onClick={() => setRound(null)}>
            <X size={16} aria-hidden="true" /> End round
          </button>
        </div>
        <Meter value={(doneCount / round.size) * 100} label="Cards finished in this round" />

        <button
          key={card.id}
          className={`flashcard ${flipped ? 'flipped' : ''}`}
          onClick={() => setFlipped((v) => !v)}
        >
          <span className="flashcard-meta">
            <span>{DOMAIN_MAP[card.domainId].title}</span>
            <span>{card.category}</span>
          </span>
          <span className={flipped ? 'flashcard-prompt' : 'flashcard-front'}>{card.front}</span>
          {flipped ? (
            <span className="flashcard-back" aria-live="polite">
              {card.back}
            </span>
          ) : (
            <span className="flashcard-hint">Think of the answer, then turn the card</span>
          )}
        </button>

        {flipped ? (
          <>
            <p className="rate-label" id="rate-label">
              How well did you know it?
            </p>
            <div className="rate-row" role="group" aria-labelledby="rate-label">
              {RATINGS.map((r, i) => {
                const days = CARD_INTERVALS[nextCardState(step, r.id).step];
                return (
                  <button key={r.id} className={`rate ${r.id}`} onClick={() => rate(r.id)}>
                    <strong>{r.label}</strong>
                    <span>{days === 0 ? 'This round' : plural(days, 'day')}</span>
                    {showKeyboardHints && <kbd aria-hidden="true">{i + 1}</kbd>}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <button className="btn btn-primary btn-lg btn-block" onClick={() => setFlipped(true)}>
            Show answer
          </button>
        )}
      </div>
    );
  }

  /* ---------- Overview ---------- */

  const upcoming = cards
    .map((c) => progress.cards[c.id]?.due)
    .filter((d): d is string => Boolean(d))
    .sort()[0];

  return (
    <div className="page narrow">
      <PageHeader
        title="Flashcards"
        sub="Cards you know come back later. Cards you miss come back sooner."
      />
      {round && round.queue.length === 0 && (
        <div className="notice success" role="status">
          Round finished. You went through {plural(round.size, 'card')}.
        </div>
      )}
      <Segmented
        label="Mode"
        value={mode}
        onChange={setMode}
        options={[
          { id: 'study', label: 'Study' },
          { id: 'browse', label: 'Browse all' },
        ]}
      />
      <section className="card form">
        <div className="field">
          <h2>Deck</h2>
          <Segmented
            label="Deck"
            value={deck}
            onChange={setDeck}
            options={[
              { id: 'all', label: `All (${DECKS.all.length})` },
              { id: 'concepts', label: `Concepts (${DECKS.concepts.length})` },
              { id: 'terms', label: `Key terms (${DECKS.terms.length})` },
            ]}
          />
        </div>
        <DomainFilter value={domain} onChange={setDomain} />
        {mode === 'study' && (
          <>
            <dl className="tiles">
              <div>
                <dt>Due today</dt>
                <dd>{due.length}</dd>
              </div>
              <div>
                <dt>Not studied yet</dt>
                <dd>{fresh.length}</dd>
              </div>
              <div>
                <dt>Mastered</dt>
                <dd>{mastered}</dd>
              </div>
            </dl>
            {nextRound > 0 ? (
              <button className="btn btn-primary btn-lg" onClick={start}>
                Study {plural(nextRound, 'card')}
              </button>
            ) : (
              <p>
                You are up to date with this deck.
                {upcoming && ` The next card is due on ${formatDate(upcoming)}.`}
              </p>
            )}
          </>
        )}
      </section>

      {mode === 'browse' && (
        <ul className="card-grid">
          {cards.map((c) => (
            <li key={c.id} className="card">
              <h2>{c.front}</h2>
              <p>{c.back}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
