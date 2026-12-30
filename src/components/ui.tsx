import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, X, XCircle } from 'lucide-react';
import { DOMAINS, DOMAIN_MAP } from '../data';
import { choiceOrder, type AssessQuestion } from '../data/assess';
import { PASS_PERCENT, plural, type DomainStats } from '../lib/progress';
import type { DomainId } from '../types';

export const letter = (i: number) => String.fromCharCode(65 + i);

/* ---------- Domains ---------- */

export const domainMark = (id: DomainId) => (id === 'ai' ? 'AI' : id.slice(1));

/** The numbered square that stands for a domain everywhere on the site. */
export const DomainMark: React.FC<{ id: DomainId; done?: boolean }> = ({ id, done }) => (
  <span className={`domain-mark ${done ? 'done' : ''}`} aria-hidden="true">
    {domainMark(id)}
  </span>
);

interface DomainFilterProps {
  value: DomainId | 'all';
  onChange: (value: DomainId | 'all') => void;
}

export const DomainFilter: React.FC<DomainFilterProps> = ({ value, onChange }) => (
  <div className="pill-row" role="group" aria-label="Filter by domain">
    <button className="pill" aria-pressed={value === 'all'} onClick={() => onChange('all')}>
      All domains
    </button>
    {DOMAINS.map((d) => (
      <button
        key={d.id}
        className="pill"
        aria-pressed={value === d.id}
        title={d.title}
        onClick={() => onChange(d.id)}
      >
        {d.id === 'ai' ? 'AI' : d.shortLabel}
      </button>
    ))}
  </div>
);

/* ---------- Progress ---------- */

export const Meter: React.FC<{ value: number; label?: string; target?: number }> = ({
  value,
  label,
  target,
}) => (
  <div
    className="meter"
    {...(label
      ? {
          role: 'progressbar',
          'aria-label': label,
          'aria-valuenow': Math.round(value),
          'aria-valuemin': 0,
          'aria-valuemax': 100,
        }
      : { 'aria-hidden': true })}
  >
    <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    {target !== undefined && <i style={{ left: `${target}%` }} />}
  </div>
);

interface BlueprintProps {
  stats: DomainStats[];
  onOpen: (id: DomainId) => void;
}

/** The exam drawn to scale: each domain is as wide as its share of the exam. */
export const Blueprint: React.FC<BlueprintProps> = ({ stats, onOpen }) => (
  <ol className="blueprint">
    {stats.map(({ domain, ready }) => (
      <li key={domain.id} style={{ flexGrow: Math.max(domain.weightPercent, 11) }}>
        <button onClick={() => onOpen(domain.id)}>
          <span className="blueprint-share">
            {domain.id === 'ai' ? 'All domains' : `${domain.weightPercent}% of exam`}
          </span>
          <Meter value={ready} target={PASS_PERCENT} />
          <span className="blueprint-name">{domain.title}</span>
          <span className="blueprint-ready">{ready}% ready</span>
        </button>
      </li>
    ))}
  </ol>
);

/* ---------- View headers ---------- */

interface PageHeaderProps {
  title: string;
  sub?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { label: string; onClick: () => void };
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, sub, actions, back }) => (
  <header className="page-header">
    <div>
      {back && (
        <button className="back-link" onClick={back.onClick}>
          <ArrowLeft size={16} aria-hidden="true" /> {back.label}
        </button>
      )}
      <h1 className="page-title">{title}</h1>
      {sub && <p className="page-sub">{sub}</p>}
    </div>
    {actions && <div className="page-actions">{actions}</div>}
  </header>
);

interface FocusHeaderProps {
  title: string;
  sub?: React.ReactNode;
  actions?: React.ReactNode;
  onExit: () => void;
  exitLabel?: string;
}

/** Sticky header for views that hide the site navigation: lessons and running assessments. */
export const FocusHeader: React.FC<FocusHeaderProps> = ({
  title,
  sub,
  actions,
  onExit,
  exitLabel = 'Exit',
}) => (
  <header className="focus-header">
    <button className="btn btn-outline btn-sm" onClick={onExit}>
      <ArrowLeft size={16} aria-hidden="true" />
      <span className="sr-mobile">{exitLabel}</span>
    </button>
    <div className="focus-heading">
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
    {actions && <div className="focus-actions">{actions}</div>}
  </header>
);

/* ---------- Small pieces ---------- */

interface SegmentedProps<T extends string | number> {
  label: string;
  value: T;
  options: Array<{ id: T; label: React.ReactNode; disabled?: boolean }>;
  onChange: (value: T) => void;
}

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: SegmentedProps<T>) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          aria-pressed={value === o.id}
          disabled={o.disabled}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  text: string;
  action?: { label: string; onClick: () => void };
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, text, action }) => (
  <div className="card empty">
    <h2>{title}</h2>
    <p>{text}</p>
    {action && (
      <button className="btn btn-primary" onClick={action.onClick}>
        {action.label}
      </button>
    )}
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

/* ---------- Questions ---------- */

interface McqOptionsProps {
  choices: readonly string[];
  correctIndex: number;
  /** Order to show the choices in, as indexes into `choices` */
  order?: number[];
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
  order,
  picked,
  graded,
  locked,
  onPick,
}) => (
  <div className="mcq-options">
    {(order ?? choices.map((_, i) => i)).map((ci, position) => {
      const isRight = graded && ci === correctIndex;
      const isWrong = graded && ci === picked && ci !== correctIndex;
      const cls = `mcq-option${isRight ? ' correct' : isWrong ? ' wrong' : ci === picked ? ' selected' : ''}`;
      const body = (
        <>
          <span className="mcq-letter">{letter(position)}</span>
          <span className="mcq-text">{choices[ci]}</span>
          {isRight && (
            <span className="mcq-status">
              <Check size={16} aria-hidden="true" /> Correct
            </span>
          )}
          {isWrong && (
            <span className="mcq-status">
              <X size={16} aria-hidden="true" /> Your answer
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

interface ExplanationProps {
  right: boolean;
  /** Leave out when the answer was not given or its letter does not help */
  answer?: string;
  why: string;
  onOpenLesson?: () => void;
}

export const Explanation: React.FC<ExplanationProps> = ({ right, answer, why, onOpenLesson }) => (
  <div className={`explanation ${right ? 'right' : 'wrong'}`}>
    <p className="explanation-verdict">
      {right ? (
        <CheckCircle2 size={20} aria-hidden="true" />
      ) : (
        <XCircle size={20} aria-hidden="true" />
      )}
      {right ? 'Correct' : answer ? `Not quite. The answer is ${answer}.` : 'Not quite'}
    </p>
    <p>{why}</p>
    {onOpenLesson && (
      <button className="text-link" onClick={onOpenLesson}>
        Open the lesson
      </button>
    )}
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
      <h2>Questions</h2>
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
      <ul className="q-legend" aria-hidden="true">
        {graded ? (
          <>
            <li>
              <i className="q-key correct" /> Correct
            </li>
            <li>
              <i className="q-key wrong" /> Incorrect
            </li>
          </>
        ) : (
          <li>
            <i className="q-key answered" /> Answered
          </li>
        )}
        <li>
          <i className="q-key flag" /> Flagged
        </li>
      </ul>
    </nav>
  );
};

interface QuestionReviewProps {
  questions: AssessQuestion[];
  answers: Record<string, number>;
  seed: number;
  onOpenLesson: (lessonId: string) => void;
}

/** Graded question list shown after an assessment. Opens on the missed questions. */
export const QuestionReview: React.FC<QuestionReviewProps> = ({
  questions,
  answers,
  seed,
  onOpenLesson,
}) => {
  const missedCount = questions.filter((q) => answers[q.id] !== q.correctIndex).length;
  const [filter, setFilter] = useState<'missed' | 'all'>(missedCount > 0 ? 'missed' : 'all');

  return (
    <section>
      <div className="section-header">
        <h2>Review your answers</h2>
        <Segmented
          label="Which questions to show"
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'missed', label: `Missed (${missedCount})`, disabled: missedCount === 0 },
            { id: 'all', label: `All (${questions.length})` },
          ]}
        />
      </div>
      <div className="stack">
        {questions.map((q, idx) => {
          const choice = answers[q.id];
          const isRight = choice === q.correctIndex;
          if (filter === 'missed' && isRight) return null;
          return (
            <article key={q.id} className="card review-item">
              <p className="review-meta">
                <span className={`verdict ${isRight ? 'right' : 'wrong'}`}>
                  {isRight ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <XCircle size={16} aria-hidden="true" />
                  )}
                  {isRight ? 'Correct' : choice === undefined ? 'Not answered' : 'Incorrect'}
                </span>
                <span>Question {idx + 1}</span>
                <span>
                  {DOMAIN_MAP[q.domainId].shortLabel}: {q.topic}
                </span>
              </p>
              <h3 className="q-stem-sm">{q.question}</h3>
              <McqOptions
                choices={q.choices}
                order={choiceOrder(q, seed)}
                correctIndex={q.correctIndex}
                picked={choice}
                graded
              />
              <p className="review-why">
                {q.why}{' '}
                <button className="text-link" onClick={() => onOpenLesson(q.lesson)}>
                  Open the lesson
                </button>
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
};

/** Correct answers per domain, as a table with meters. */
export const DomainScores: React.FC<{
  byDomain: Partial<Record<DomainId, [number, number]>>;
}> = ({ byDomain }) => (
  <table className="score-table">
    <thead>
      <tr>
        <th scope="col">Domain</th>
        <th scope="col">Score</th>
        <th scope="col">Correct</th>
      </tr>
    </thead>
    <tbody>
      {DOMAINS.map((d) => {
        const entry = byDomain[d.id];
        if (!entry) return null;
        const pct = Math.round((entry[0] / entry[1]) * 100);
        return (
          <tr key={d.id}>
            <th scope="row">{d.title}</th>
            <td>
              <div className="score-cell">
                <Meter value={pct} target={PASS_PERCENT} />
                <span className="num">{pct}%</span>
              </div>
            </td>
            <td className="num">
              {entry[0]} of {entry[1]}
            </td>
          </tr>
        );
      })}
    </tbody>
  </table>
);

export const questionsLabel = (n: number) => plural(n, 'question');
