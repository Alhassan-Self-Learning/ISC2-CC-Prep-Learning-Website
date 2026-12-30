import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Check, GripVertical, RotateCcw, X } from 'lucide-react';
import { DOMAINS } from '../data';
import { EXERCISES, LESSONS, shuffle, type Exercise } from '../data/assess';
import { bestResult } from './AssessmentViews';
import { domainLabel, type SaveAssessment } from './AssessmentRunner';
import { DomainMark, PageHeader } from './ui';
import type { AppView, StudyProgress } from '../types';

const TYPE_LABEL: Record<Exercise['type'], string> = {
  order: 'Put in order',
  match: 'Match',
  sort: 'Sort',
};

const size = (x: Exercise) => (x.type === 'match' ? x.pairs.length : x.items.length);

/** Shuffle that never hands back the solved order */
function shuffleItems(items: string[]): string[] {
  for (let i = 0; i < 10; i++) {
    const next = shuffle(items);
    if (next.some((v, j) => v !== items[j])) return next;
  }
  return [...items].reverse();
}

const Mark: React.FC<{ right: boolean; note: string }> = ({ right, note }) => (
  <span className={`verdict ${right ? 'right' : 'wrong'}`}>
    {right ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
    {right ? 'Correct' : note}
  </span>
);

interface PlayerProps {
  exercise: Exercise;
  next?: Exercise;
  onSave: SaveAssessment;
  onNavigate: (view: AppView) => void;
}

const ExercisePlayer: React.FC<PlayerProps> = ({ exercise: x, next, onSave, onNavigate }) => {
  const freshOrder = () => (x.type === 'order' ? shuffleItems(x.items) : []);
  const [order, setOrder] = useState<string[]>(freshOrder);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [moved, setMoved] = useState('');

  const total = size(x);
  // Shuffled once per exercise, so the choices do not jump around between picks
  const matchChoices = useMemo(
    () => (x.type === 'match' ? shuffle([...new Set(x.pairs.map((p) => p[1]))]) : []),
    [x],
  );
  const expected = (i: number) =>
    x.type === 'order' ? x.items[i] : x.type === 'match' ? x.pairs[i][1] : x.groups[x.items[i][1]];
  const given = (i: number) => (x.type === 'order' ? order[i] : answers[i]);
  const correct = Array.from({ length: total }, (_, i) => given(i) === expected(i)).filter(
    Boolean,
  ).length;
  const complete = x.type === 'order' || Object.values(answers).filter(Boolean).length === total;

  const move = (from: number, to: number) => {
    if (checked || to < 0 || to >= order.length || from === to) return;
    const copy = [...order];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    setOrder(copy);
    setMoved(`${item} is now number ${to + 1}`);
  };

  const check = () => {
    setChecked(true);
    onSave(
      {
        id: `exercise-${Date.now()}`,
        kind: 'exercise',
        title: x.title,
        date: new Date().toISOString(),
        correct,
        total,
        durationSec: Math.round((Date.now() - startedAt) / 1000),
        byDomain: { [x.domainId]: [correct, total] },
        refId: x.id,
      },
      [],
      [],
    );
  };

  const reset = () => {
    setOrder(freshOrder());
    setAnswers({});
    setChecked(false);
    setStartedAt(Date.now());
  };

  const lesson = LESSONS.get(x.lesson)!;

  return (
    <div className="page narrow">
      <PageHeader
        title={x.title}
        sub={domainLabel(x.domainId)}
        back={{ label: 'Exercises', onClick: () => onNavigate({ type: 'exercises' }) }}
      />
      <section className="card form">
        <p className="exercise-instruction">{x.instruction}</p>

        {x.type === 'order' && (
          <ol className="order-list">
            {order.map((item, i) => (
              <li
                key={item}
                draggable={!checked}
                className={`${checked ? (item === expected(i) ? 'right' : 'wrong') : ''} ${dragFrom === i ? 'dragging' : ''}`}
                onDragStart={(e) => {
                  setDragFrom(i);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragFrom !== null && dragFrom !== i) {
                    move(dragFrom, i);
                    setDragFrom(i);
                  }
                }}
                onDragEnd={() => setDragFrom(null)}
              >
                <span className="order-num">{i + 1}</span>
                <span className="order-text">{item}</span>
                {checked ? (
                  <Mark right={item === expected(i)} note={`Belongs at ${x.items.indexOf(item) + 1}`} />
                ) : (
                  <span className="order-controls">
                    <button
                      className="icon-btn"
                      disabled={i === 0}
                      aria-label={`Move ${item} up`}
                      onClick={() => move(i, i - 1)}
                    >
                      <ArrowUp size={18} aria-hidden="true" />
                    </button>
                    <button
                      className="icon-btn"
                      disabled={i === order.length - 1}
                      aria-label={`Move ${item} down`}
                      onClick={() => move(i, i + 1)}
                    >
                      <ArrowDown size={18} aria-hidden="true" />
                    </button>
                    <GripVertical size={18} className="grip" aria-hidden="true" />
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}
        <p className="sr-only" aria-live="polite">
          {moved}
        </p>

        {x.type === 'match' && (
          <ul className="match-list">
            {x.pairs.map(([prompt], i) => (
              <li key={prompt}>
                <label htmlFor={`m-${i}`}>{prompt}</label>
                <span>
                  <select
                    id={`m-${i}`}
                    value={answers[i] ?? ''}
                    disabled={checked}
                    onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))}
                  >
                    <option value="">Choose</option>
                    {matchChoices.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  {checked && <Mark right={given(i) === expected(i)} note={`Answer: ${expected(i)}`} />}
                </span>
              </li>
            ))}
          </ul>
        )}

        {x.type === 'sort' && (
          <ul className="sort-list">
            {x.items.map(([item], i) => (
              <li key={item}>
                <fieldset disabled={checked}>
                  <legend>{item}</legend>
                  <div className="sort-options">
                    {x.groups.map((g) => (
                      <label key={g}>
                        <input
                          type="radio"
                          name={`s-${i}`}
                          checked={answers[i] === g}
                          onChange={() => setAnswers((a) => ({ ...a, [i]: g }))}
                        />
                        <span>{g}</span>
                      </label>
                    ))}
                  </div>
                  {checked && <Mark right={given(i) === expected(i)} note={`Answer: ${expected(i)}`} />}
                </fieldset>
              </li>
            ))}
          </ul>
        )}

        <div aria-live="polite">
          {checked && (
            <div className={`explanation ${correct === total ? 'right' : 'wrong'}`}>
              <p className="explanation-verdict">
                {correct} of {total} correct
              </p>
              {x.type === 'order' && correct < total && (
                <p>Correct order: {x.items.join(', then ')}.</p>
              )}
              <p>{x.why}</p>
              <button
                className="text-link"
                onClick={() =>
                  onNavigate({ type: 'lesson', domainId: lesson.domain.id, index: lesson.index })
                }
              >
                Open the lesson
              </button>
            </div>
          )}
        </div>

        <div className="btn-row">
          {checked ? (
            <>
              {next && (
                <button
                  className="btn btn-primary"
                  onClick={() => onNavigate({ type: 'exercises', id: next.id })}
                >
                  Next: {next.title} <ArrowRight size={17} aria-hidden="true" />
                </button>
              )}
              <button className="btn btn-outline" onClick={reset}>
                <RotateCcw size={17} aria-hidden="true" /> Try again
              </button>
            </>
          ) : (
            <button className="btn btn-primary" disabled={!complete} onClick={check}>
              Check my answers
            </button>
          )}
        </div>
      </section>
    </div>
  );
};

interface ExercisesViewProps {
  id?: string;
  progress: StudyProgress;
  onSave: SaveAssessment;
  onNavigate: (view: AppView) => void;
}

export const ExercisesView: React.FC<ExercisesViewProps> = ({
  id,
  progress,
  onSave,
  onNavigate,
}) => {
  const index = EXERCISES.findIndex((x) => x.id === id);
  if (index >= 0) {
    return (
      <ExercisePlayer
        key={id}
        exercise={EXERCISES[index]}
        next={EXERCISES[index + 1]}
        onSave={onSave}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="page narrow">
      <PageHeader
        title="Exercises"
        sub="Put steps in order, match terms and sort examples. The real exam uses advanced item types as well as multiple choice."
        back={{ label: 'Assessments', onClick: () => onNavigate({ type: 'assessments' }) }}
      />
      {DOMAINS.map((d) => (
        <section key={d.id} className="list-group">
          <h2>{d.title}</h2>
          <ul className="row-list card">
            {EXERCISES.filter((x) => x.domainId === d.id).map((x) => {
              const best = bestResult(progress, x.id);
              return (
                <li key={x.id}>
                  <button onClick={() => onNavigate({ type: 'exercises', id: x.id })}>
                    <DomainMark id={d.id} done={Boolean(best) && best!.correct === best!.total} />
                    <span className="row-main">
                      <strong>{x.title}</strong>
                      <span>
                        {TYPE_LABEL[x.type]}, {size(x)} items
                      </span>
                    </span>
                    <span className="row-side">
                      {best ? `Best ${best.correct} of ${best.total}` : 'Not started'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
};
