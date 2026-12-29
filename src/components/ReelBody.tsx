import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  Compass,
  Eye,
  EyeOff,
  Highlighter,
  Lightbulb,
  Maximize2,
} from 'lucide-react';
import { DiagramRenderer } from './DiagramRenderer';
import { McqOptions } from './ui';
import type { ReelCallout, ReelItem } from '../types';

const KIND_LABELS: Record<ReelItem['kind'], string> = {
  cover: 'Overview',
  concept: 'Core concept',
  table: 'Reference table',
  diagram: 'Diagram',
  callout: 'Exam focus',
  recap: 'Exam essentials',
  'pdf-check': 'Quick check',
  'quick-review': 'Know it cold',
  'self-check': 'Self-check',
};

const CALLOUT_ICONS: Record<ReelCallout['variant'], typeof BookOpen> = {
  trap: AlertTriangle,
  memory: Highlighter,
  scenario: Compass,
  tip: Lightbulb,
  note: BookOpen,
};

const CalloutBox: React.FC<{ callout: ReelCallout }> = ({ callout }) => {
  const Icon = CALLOUT_ICONS[callout.variant];
  return (
    <div className={`callout-box ${callout.variant}`}>
      <div className="callout-title">
        <Icon size={18} aria-hidden="true" />
        <span>{callout.title}</span>
      </div>
      <p>{callout.body}</p>
    </div>
  );
};

interface ReelBodyProps {
  reel: ReelItem;
  showPages: boolean;
  /** Leave out where the diagram can't be opened, such as the home page preview */
  onZoomDiagram?: (diagram: { id: string; caption: string }) => void;
}

/** Everything printed on one reel: text, diagram, table, callouts and checks. */
export const ReelBody: React.FC<ReelBodyProps> = ({ reel, showPages, onZoomDiagram }) => {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const allRevealed = reel.selfChecks?.every((_, i) => revealed[i]) ?? false;

  return (
    <>
      <div className="meta-row">
        <span className="meta strong">{KIND_LABELS[reel.kind]}</span>
        {reel.objective && <span className="meta">{reel.objective}</span>}
        {showPages && reel.pages && <span className="meta">{reel.pages}</span>}
      </div>

      <h2 className="reel-title">{reel.title}</h2>
      {reel.lead && <p className="reel-lead">{reel.lead}</p>}

      {reel.diagramId && (
        <figure className="diagram-frame">
          <DiagramRenderer id={reel.diagramId} />
          <figcaption className="diagram-foot">
            <span>{reel.diagramCaption ?? 'Diagram'}</span>
            {onZoomDiagram && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  onZoomDiagram({ id: reel.diagramId!, caption: reel.diagramCaption ?? reel.title })
                }
                aria-label={`Expand diagram: ${reel.diagramCaption ?? reel.title}`}
              >
                <Maximize2 size={15} aria-hidden="true" />
                <span>Expand</span>
              </button>
            )}
          </figcaption>
        </figure>
      )}

      {reel.bullets && reel.bullets.length > 0 && (
        <ul className="reel-bullets">
          {reel.bullets.map((b, bi) => (
            <li key={bi}>
              {b.label && (
                <>
                  <strong className="marked">{b.label}</strong>{' '}
                </>
              )}
              {b.text}
            </li>
          ))}
        </ul>
      )}

      {reel.numberedList && reel.numberedList.length > 0 && (
        <ol className="reel-numbered">
          {reel.numberedList.map((item, ni) => (
            <li key={ni}>{item}</li>
          ))}
        </ol>
      )}

      {/* Rows become labelled blocks on phones */}
      {reel.table && (
        <div className="reel-table-wrap">
          <table className="data-table reel-table">
            <thead>
              <tr>
                {reel.table.headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reel.table.rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} data-label={reel.table!.headers[ci] ?? ''}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reel.callout && <CalloutBox callout={reel.callout} />}
      {reel.secondaryCallout && <CalloutBox callout={reel.secondaryCallout} />}

      {/* Question and choices only: the source gives no explanation */}
      {reel.pdfQuestions && reel.pdfQuestions.length > 0 && (
        <div className="inline-questions">
          {reel.pdfQuestions.map((pq) => {
            const picked = answers[pq.id];
            return (
              <div key={pq.id}>
                <p className="q-stem-sm">{pq.question}</p>
                <McqOptions
                  choices={pq.choices}
                  correctIndex={pq.correctIndex}
                  picked={picked}
                  graded={picked !== undefined}
                  onPick={(ci) => setAnswers((prev) => ({ ...prev, [pq.id]: ci }))}
                />
              </div>
            );
          })}
        </div>
      )}

      {reel.selfChecks && reel.selfChecks.length > 0 && (
        <div>
          <button
            className="btn btn-outline btn-sm"
            onClick={() =>
              setRevealed(
                Object.fromEntries(reel.selfChecks!.map((_, i) => [i, !allRevealed] as const)),
              )
            }
          >
            {allRevealed ? (
              <EyeOff size={16} aria-hidden="true" />
            ) : (
              <Eye size={16} aria-hidden="true" />
            )}
            {allRevealed ? 'Hide all answers' : 'Show all answers'}
          </button>
          <div className="selfcheck-list">
            {reel.selfChecks.map((sc, i) => (
              <div key={i}>
                <button
                  className="selfcheck-q"
                  aria-expanded={Boolean(revealed[i])}
                  onClick={() => setRevealed((prev) => ({ ...prev, [i]: !prev[i] }))}
                >
                  <span>{sc.question}</span>
                  <ChevronDown size={18} aria-hidden="true" />
                </button>
                {revealed[i] && (
                  <p className="selfcheck-a">
                    <span className="marked-soft">{sc.answer}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
