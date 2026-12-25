import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, ExternalLink, X, XCircle } from 'lucide-react';
import { DOMAINS, DOMAIN_MAP } from '../data';
import type { DomainId, PracticeQuestion } from '../types';

/* ---------- Progress ---------- */

interface ProgressRingProps {
  /** 0 to 100 */
  value: number;
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  value,
  size = 56,
  stroke = 6,
  children,
}) => {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.min(Math.max(value, 0), 100);
  return (
    <span className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
        {clamped > 0 && (
          <circle
            className="ring-fill"
            cx={size / 2}
            cy={size / 2}
            r={r}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - clamped / 100)}
          />
        )}
      </svg>
      <span className="ring-label">{children}</span>
    </span>
  );
};

export const ProgressBar: React.FC<{ value: number; label: string }> = ({ value, label }) => (
  <div
    className="progress-track"
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(value)}
  >
    <div className="progress-fill" style={{ transform: `scaleX(${Math.min(value, 100) / 100})` }} />
  </div>
);

/* ---------- View headers ---------- */

interface PageHeaderProps {
  title: string;
  sub?: React.ReactNode;
  actions?: React.ReactNode;
}

/** Header for pages that sit inside the app shell, next to the main navigation. */
export const PageHeader: React.FC<PageHeaderProps> = ({ title, sub, actions }) => (
  <header className="page-header">
    <div>
      <h1 className="page-title">{title}</h1>
      {sub && <p className="page-sub">{sub}</p>}
    </div>
    {actions && <div className="page-actions">{actions}</div>}
  </header>
);

interface FocusHeaderProps extends PageHeaderProps {
  onExit: () => void;
  exitLabel?: string;
  /** 0 to 100 */
  progress?: number;
  progressLabel?: string;
}

/** Sticky header for distraction-free views (quiz, running exam). */
export const FocusHeader: React.FC<FocusHeaderProps> = ({
  title,
  sub,
  actions,
  onExit,
  exitLabel = 'Exit',
  progress,
  progressLabel = 'Progress',
}) => (
  <header className="focus-header">
    <div className="focus-header-inner">
      <button className="btn btn-outline btn-sm" onClick={onExit}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{exitLabel}</span>
      </button>
      <div className="focus-heading">
        <h1 className="focus-title">{title}</h1>
        {sub && <div className="focus-sub">{sub}</div>}
      </div>
      {actions && <div className="focus-actions">{actions}</div>}
    </div>
    {progress !== undefined && (
      <div className="focus-progress">
        <ProgressBar value={progress} label={progressLabel} />
      </div>
    )}
  </header>
);

/* ---------- Filters ---------- */

interface DomainFilterProps {
  value: DomainId | 'all';
  onChange: (value: DomainId | 'all') => void;
}

export const DomainFilter: React.FC<DomainFilterProps> = ({ value, onChange }) => (
  <div className="pill-row" role="group" aria-label="Filter by domain">
    <button className="pill" aria-pressed={value === 'all'} onClick={() => onChange('all')}>
      All
    </button>
    {DOMAINS.map((d) => (
      <button
        key={d.id}
        className={`pill domain-${d.id}`}
        aria-pressed={value === d.id}
        title={d.title}
        onClick={() => onChange(d.id)}
      >
        {d.shortLabel}
      </button>
    ))}
  </div>
);

/* ---------- Dialog ---------- */

interface DialogProps {
  label: string;
  onClose: () => void;
  children: React.ReactNode;
  variant?: 'modal' | 'drawer';
  maxWidth?: number;
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([type="file"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Modal surface: traps focus, closes on Escape or backdrop click, restores focus on close. */
export const Dialog: React.FC<DialogProps> = ({
  label,
  onClose,
  children,
  variant = 'modal',
  maxWidth,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    focusables()[0]?.focus();

    // Capture phase, so the page underneath never reacts to keys meant for the dialog.
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') return;
      e.stopPropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      } else if (e.key === 'Tab') {
        const list = focusables();
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];
        const active = document.activeElement;
        const inside = panelRef.current?.contains(active);
        if (e.shiftKey && (active === first || !inside)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !inside)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      previouslyFocused?.focus();
    };
  }, []);

  return (
    <div className={`backdrop ${variant}`} onClick={onClose}>
      <div
        ref={panelRef}
        className={variant === 'drawer' ? 'drawer-panel' : 'modal-panel'}
        style={maxWidth ? { maxWidth } : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
};

export const DialogHeader: React.FC<{ title: React.ReactNode; onClose?: () => void }> = ({
  title,
  onClose,
}) => (
  <div className="modal-header">
    <h2 className="modal-title">{title}</h2>
    {onClose && (
      <button className="icon-btn" onClick={onClose} aria-label="Close">
        <X size={18} aria-hidden="true" />
      </button>
    )}
  </div>
);

/* ---------- Multiple-choice questions ---------- */

interface McqOptionsProps {
  choices: readonly string[];
  correctIndex: number;
  picked?: number;
  /** Show which choice was right and which was wrong */
  graded: boolean;
  /** Ignore further picks, but keep the choices focusable */
  locked?: boolean;
  /** Leave out for a read-only review */
  onPick?: (choiceIndex: number) => void;
}

export const McqOptions: React.FC<McqOptionsProps> = ({
  choices,
  correctIndex,
  picked,
  graded,
  locked,
  onPick,
}) => (
  <div className="mcq-options">
    {choices.map((choice, ci) => {
      const isRight = graded && ci === correctIndex;
      const isWrong = graded && ci === picked && ci !== correctIndex;
      const cls = `mcq-option${isRight ? ' correct' : isWrong ? ' wrong' : ci === picked ? ' selected' : ''}`;
      const body = (
        <>
          <span className="mcq-letter">{String.fromCharCode(65 + ci)}</span>
          <span className="mcq-text">{choice}</span>
          {isRight && (
            <span className="mcq-status">
              <Check size={16} aria-hidden="true" /> Correct
            </span>
          )}
          {isWrong && (
            <span className="mcq-status">
              <X size={16} aria-hidden="true" /> Your choice
            </span>
          )}
        </>
      );
      return onPick ? (
        <button
          key={ci}
          className={cls}
          aria-pressed={ci === picked}
          aria-disabled={locked || undefined}
          onClick={() => {
            if (!locked) onPick(ci);
          }}
        >
          {body}
        </button>
      ) : (
        <div key={ci} className={cls}>
          {body}
        </div>
      );
    })}
  </div>
);

type DotState = 'answered' | 'correct' | 'wrong' | 'open';

interface QuestionNavProps {
  items: Array<{ id: string; state: DotState; flagged: boolean }>;
  currentIdx: number;
  onGo: (index: number) => void;
}

const DOT_LABEL: Record<DotState, string> = {
  answered: 'answered',
  correct: 'correct',
  wrong: 'incorrect',
  open: 'not answered',
};

export const QuestionNav: React.FC<QuestionNavProps> = ({ items, currentIdx, onGo }) => {
  const graded = items.some((i) => i.state === 'correct' || i.state === 'wrong');
  return (
    <nav className="question-nav" aria-label="All questions">
      <div className="q-dots">
        {items.map((item, idx) => (
          <button
            key={item.id}
            className={`q-dot ${item.state}${item.flagged ? ' flagged' : ''}`}
            aria-current={idx === currentIdx ? 'step' : undefined}
            aria-label={`Question ${idx + 1}, ${DOT_LABEL[item.state]}${item.flagged ? ', flagged' : ''}`}
            onClick={() => onGo(idx)}
          >
            {idx + 1}
          </button>
        ))}
      </div>
      <div className="q-legend" aria-hidden="true">
        {graded ? (
          <>
            <span>
              <i className="q-key correct" /> Correct
            </span>
            <span>
              <i className="q-key wrong" /> Incorrect
            </span>
          </>
        ) : (
          <span>
            <i className="q-key answered" /> Answered
          </span>
        )}
        <span>
          <i className="q-key open" /> Not answered
        </span>
        <span>
          <i className="q-key flag" /> Flagged
        </span>
      </div>
    </nav>
  );
};

interface QuestionReviewProps {
  questions: PracticeQuestion[];
  answers: Record<string, number>;
  onReviewReel: (question: PracticeQuestion) => void;
  showDomain?: boolean;
}

/** Graded question list shown after a quiz or exam. Opens on the missed questions. */
export const QuestionReview: React.FC<QuestionReviewProps> = ({
  questions,
  answers,
  onReviewReel,
  showDomain,
}) => {
  const missedCount = questions.filter((q) => answers[q.id] !== q.correctIndex).length;
  const [filter, setFilter] = useState<'missed' | 'all'>(missedCount > 0 ? 'missed' : 'all');

  return (
    <section>
      <div className="section-header">
        <h2 className="section-heading">Review your answers</h2>
        <div className="segmented">
          <button
            className={filter === 'missed' ? 'active' : ''}
            aria-pressed={filter === 'missed'}
            disabled={missedCount === 0}
            onClick={() => setFilter('missed')}
          >
            Missed ({missedCount})
          </button>
          <button
            className={filter === 'all' ? 'active' : ''}
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
          >
            All ({questions.length})
          </button>
        </div>
      </div>
      <div className="stack">
        {questions.map((q, idx) => {
          const choice = answers[q.id];
          const isRight = choice === q.correctIndex;
          if (filter === 'missed' && isRight) return null;
          return (
            <article key={q.id} className={`card domain-${q.domainId}`}>
              <div className="card-top">
                <div className="chip-row">
                  <span className={`verdict ${isRight ? 'right' : 'wrong'}`}>
                    {isRight ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : (
                      <XCircle size={16} aria-hidden="true" />
                    )}
                    {isRight ? 'Correct' : choice === undefined ? 'Not answered' : 'Incorrect'}
                  </span>
                  <span className="chip">Question {idx + 1}</span>
                  {showDomain && (
                    <span className="chip chip-dom">{DOMAIN_MAP[q.domainId].shortLabel}</span>
                  )}
                  <span className="chip">{q.topic}</span>
                </div>
                {!isRight && (
                  <button className="btn btn-outline btn-sm" onClick={() => onReviewReel(q)}>
                    Review reel <ExternalLink size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              <p className="q-stem-sm">{q.question}</p>
              <McqOptions
                choices={q.choices}
                correctIndex={q.correctIndex}
                picked={choice}
                graded
              />
            </article>
          );
        })}
      </div>
    </section>
  );
};
