import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Brain,
  ChevronDown,
  Compass,
  Lightbulb,
  Maximize2,
} from 'lucide-react';
import { QUESTION_MAP } from '../data/assess';
import { DiagramRenderer } from './DiagramRenderer';
import { Dialog, DialogHeader, Explanation, McqOptions, letter } from './ui';
import type { ReelCallout, ReelItem } from '../types';

const CALLOUT_ICONS: Record<ReelCallout['variant'], typeof BookOpen> = {
  trap: AlertTriangle,
  memory: Brain,
  scenario: Compass,
  tip: Lightbulb,
  note: BookOpen,
};

const Callout: React.FC<{ callout: ReelCallout }> = ({ callout }) => {
  const Icon = CALLOUT_ICONS[callout.variant];
  return (
    <aside className={`callout ${callout.variant}`}>
      <h3>
        <Icon size={18} aria-hidden="true" />
        {callout.title}
      </h3>
      <p>{callout.body}</p>
    </aside>
  );
};

/** The content of one lesson: text, diagram, table, callouts and checks. */
export const LessonBody: React.FC<{ lesson: ReelItem }> = ({ lesson }) => {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [zoomed, setZoomed] = useState(false);
  const caption = lesson.diagramCaption ?? lesson.title;
  const allRevealed = lesson.selfChecks?.every((_, i) => revealed[i]) ?? false;

  return (
    <div className="lesson-body">
      {lesson.lead && <p className="lesson-lead">{lesson.lead}</p>}

      {lesson.diagramId && (
        <figure className="diagram">
          <DiagramRenderer id={lesson.diagramId} />
          <figcaption>
            <span>{caption}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setZoomed(true)}>
              <Maximize2 size={15} aria-hidden="true" /> Enlarge
              <span className="sr-only"> {caption}</span>
            </button>
          </figcaption>
        </figure>
      )}

      {lesson.bullets && lesson.bullets.length > 0 && (
        <ul className="prose-list">
          {lesson.bullets.map((b, i) => (
            <li key={i}>
              {b.label && <strong>{b.label} </strong>}
              {b.text}
            </li>
          ))}
        </ul>
      )}

      {lesson.numberedList && lesson.numberedList.length > 0 && (
        <ol className="prose-list numbered">
          {lesson.numberedList.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ol>
      )}

      {/* Rows become labelled blocks on phones */}
      {lesson.table && (
        <table className="data-table lesson-table">
          <thead>
            <tr>
              {lesson.table.headers.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lesson.table.rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci} data-label={lesson.table!.headers[ci] ?? ''}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {lesson.callout && <Callout callout={lesson.callout} />}
      {lesson.secondaryCallout && <Callout callout={lesson.secondaryCallout} />}

      {lesson.pdfQuestions && lesson.pdfQuestions.length > 0 && (
        <section className="checks">
          <h2>Check your understanding</h2>
          {lesson.pdfQuestions.map((pq, i) => {
            const picked = answers[pq.id];
            const q = QUESTION_MAP.get(pq.id);
            return (
              <div key={pq.id} className="check">
                <h3 className="q-stem-sm">
                  {i + 1}. {q?.question ?? pq.question}
                </h3>
                <McqOptions
                  choices={pq.choices}
                  correctIndex={pq.correctIndex}
                  picked={picked}
                  graded={picked !== undefined}
                  locked={picked !== undefined}
                  onPick={(choice) => setAnswers((prev) => ({ ...prev, [pq.id]: choice }))}
                />
                <div aria-live="polite">
                  {picked !== undefined && q && (
                    <Explanation
                      right={picked === pq.correctIndex}
                      answer={letter(pq.correctIndex)}
                      why={q.why}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {lesson.selfChecks && lesson.selfChecks.length > 0 && (
        <section className="checks">
          <div className="section-header">
            <h2>Answer in your own words</h2>
            <button
              className="btn btn-outline btn-sm"
              onClick={() =>
                setRevealed(
                  Object.fromEntries(lesson.selfChecks!.map((_, i) => [i, !allRevealed] as const)),
                )
              }
            >
              {allRevealed ? 'Hide all answers' : 'Show all answers'}
            </button>
          </div>
          <ul className="disclosure-list">
            {lesson.selfChecks.map((sc, i) => (
              <li key={i}>
                <button
                  aria-expanded={Boolean(revealed[i])}
                  onClick={() => setRevealed((prev) => ({ ...prev, [i]: !prev[i] }))}
                >
                  <span>{sc.question}</span>
                  <ChevronDown size={18} aria-hidden="true" />
                </button>
                {revealed[i] && <p>{sc.answer}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {zoomed && (
        <Dialog label={caption} maxWidth={1100} onClose={() => setZoomed(false)}>
          <DialogHeader title={caption} onClose={() => setZoomed(false)} />
          <div className="modal-body diagram-zoom" tabIndex={0} role="region" aria-label={caption}>
            <DiagramRenderer id={lesson.diagramId!} />
          </div>
        </Dialog>
      )}
    </div>
  );
};
