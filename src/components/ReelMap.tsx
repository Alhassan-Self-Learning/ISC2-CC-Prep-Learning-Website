import React, { useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { AppView, DomainId, DomainQuizRecord, DomainSection, StudyProgress } from '../types';

export interface DomainStats {
  domain: DomainSection;
  doneReels: number;
  record?: DomainQuizRecord;
  /** 0 to 100: half reels studied, half best quiz score */
  ready: number;
}

/** "about 24% of the exam", or the note the AI chapter carries instead of a share */
export const examShare = (domain: DomainSection) =>
  domain.examWeight.startsWith('~')
    ? `about ${domain.weightPercent}% of the exam`
    : domain.examWeight.charAt(0).toLowerCase() + domain.examWeight.slice(1);

interface ReelCellsProps {
  domain: DomainSection;
  progress: StudyProgress;
  /** Index of the reel to study next, when it is in this domain */
  nextIndex?: number;
  onOpenReel: (domainId: DomainId, index: number) => void;
}

/** Every reel in a domain, spaced by chapter. One tab stop; arrow keys move between reels. */
const ReelCells: React.FC<ReelCellsProps> = ({ domain, progress, nextIndex, onOpenReel }) => {
  const resumeAt = Math.min(
    nextIndex ?? progress.lastReelByDomain[domain.id] ?? 0,
    domain.reels.length - 1,
  );
  const [focusIndex, setFocusIndex] = useState(resumeAt);
  const cells = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const last = domain.reels.length - 1;
    const target = {
      ArrowRight: Math.min(focusIndex + 1, last),
      ArrowLeft: Math.max(focusIndex - 1, 0),
      Home: 0,
      End: last,
    }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    setFocusIndex(target);
    cells.current[target]?.focus();
  };

  return (
    <div
      className="cells"
      role="group"
      aria-label={`${domain.title} reels. Use the arrow keys to move between them.`}
      onKeyDown={onKeyDown}
    >
      {domain.reels.map((reel, i) => {
        const done = progress.completedReels.includes(reel.id);
        const saved = progress.bookmarkedReels.includes(reel.id);
        const isNext = i === nextIndex;
        const newChapter = i > 0 && domain.reels[i - 1].chapter !== reel.chapter;
        const status = [isNext && 'continue here', done && 'studied', saved && 'saved']
          .filter(Boolean)
          .join(', ');
        return (
          <button
            key={reel.id}
            ref={(el) => {
              cells.current[i] = el;
            }}
            className={[
              'cell',
              isNext ? 'next' : done && 'done',
              saved && 'saved',
              newChapter && 'chapter',
              i >= domain.reels.length / 2 && 'tip-left',
            ]
              .filter(Boolean)
              .join(' ')}
            tabIndex={i === focusIndex ? 0 : -1}
            onFocus={() => setFocusIndex(i)}
            onClick={() => onOpenReel(domain.id, i)}
            aria-label={`Reel ${i + 1}: ${reel.title}${status ? ` (${status})` : ''}`}
          >
            {i + 1}
            <span className="cell-tip" aria-hidden="true">
              {reel.title}
            </span>
          </button>
        );
      })}
    </div>
  );
};

interface ReelMapProps {
  stats: DomainStats[];
  progress: StudyProgress;
  passPercent: number;
  next?: { domainId: DomainId; index: number };
  onOpenReel: (domainId: DomainId, index?: number) => void;
  onNavigate: (view: AppView) => void;
}

/** The whole course on one sheet: a row per domain, a cell per reel. */
export const ReelMap: React.FC<ReelMapProps> = ({
  stats,
  progress,
  passPercent,
  next,
  onOpenReel,
  onNavigate,
}) => {
  const [open, setOpen] = useState<Partial<Record<DomainId, boolean>>>({});

  return (
    <ol className="map">
      {stats.map(({ domain, doneReels, record, ready }) => {
        const total = domain.reels.length;
        const quizTotal = domain.practiceQuestions.length;
        const share = examShare(domain);
        const expanded = Boolean(open[domain.id]);
        return (
          <li key={domain.id} className="map-row">
            <div className="map-name">
              <h3>{domain.title}</h3>
              <p>{domain.shortLabel}</p>
              <p>{share.charAt(0).toUpperCase() + share.slice(1)}</p>
            </div>

            <div className="map-reels">
              <ReelCells
                domain={domain}
                progress={progress}
                nextIndex={next?.domainId === domain.id ? next.index : undefined}
                onOpenReel={onOpenReel}
              />
              <p className="map-count">
                {doneReels === total ? `All ${total} studied` : `${doneReels} of ${total} studied`}
                <button
                  className="text-link"
                  aria-expanded={expanded}
                  onClick={() => setOpen((prev) => ({ ...prev, [domain.id]: !prev[domain.id] }))}
                >
                  What's covered
                  <span className="sr-only"> in {domain.title}</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
              </p>
            </div>

            <div className="map-quiz">
              <button
                className="btn btn-outline btn-sm"
                onClick={() => onNavigate({ type: 'practice', domainId: domain.id })}
              >
                {record ? 'Retake quiz' : 'Take the quiz'}
                <span className="sr-only"> on {domain.title}</span>
              </button>
              <p>
                {record ? `Best ${record.bestScore} of ${quizTotal}` : `${quizTotal} questions`}
              </p>
            </div>

            <p className={`map-ready ${ready >= passPercent ? 'on-target' : ''}`}>
              <strong>{ready}%</strong>
              <span>
                {ready >= passPercent && <Check size={15} strokeWidth={3} aria-hidden="true" />}
                ready
              </span>
            </p>

            {expanded && (
              <div className="map-objectives">
                <ul>
                  {domain.objectives.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
                <p>
                  {domain.subtitle}, {domain.bookPages}
                </p>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
};
