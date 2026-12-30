import React, { useLayoutEffect, useRef, useState } from 'react';
import { formatDate, PASS_SCORE, plural } from '../lib/progress';
import { addDays, todayISO } from '../store/useStudyStore';
import type { MockExamAttempt } from '../types';

/** Width of the element, so charts keep their text at a readable size on any screen */
function useWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

const Tooltip: React.FC<{ x: number; y: number; width: number; children: React.ReactNode }> = ({
  x,
  y,
  width,
  children,
}) => (
  <div className="chart-tip" style={{ left: Math.min(Math.max(x, 80), width - 80), top: y }}>
    {children}
  </div>
);

/** Mock exam scores over time, with the pass mark. The page also lists them in a table. */
export const ScoreTrend: React.FC<{ attempts: MockExamAttempt[] }> = ({ attempts }) => {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const data = [...attempts].reverse();
  const height = 220;
  const left = 40;
  const right = 20;
  const top = 14;
  const bottom = 30;
  const x = (i: number) =>
    left + (data.length === 1 ? 0.5 : i / (data.length - 1)) * (width - left - right);
  const y = (score: number) => top + (1 - score / 1000) * (height - top - bottom);
  const best = data[data.length - 1];

  return (
    <div className="chart" ref={ref} onPointerLeave={() => setActive(null)}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Mock exam scores over ${plural(data.length, 'attempt')}. Latest ${best.scaledScore}, pass mark ${PASS_SCORE}.`}
        >
          {[0, 500, 1000].map((tick) => (
            <g key={tick}>
              <line className="chart-grid" x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} />
              <text className="chart-text" x={left - 8} y={y(tick) + 4} textAnchor="end">
                {tick}
              </text>
            </g>
          ))}
          <line
            className="chart-target"
            x1={left}
            x2={width - right}
            y1={y(PASS_SCORE)}
            y2={y(PASS_SCORE)}
          />
          <text className="chart-text strong" x={left + 4} y={y(PASS_SCORE) - 6}>
            Pass mark {PASS_SCORE}
          </text>
          <path
            className="chart-line"
            d={data.map((a, i) => `${i ? 'L' : 'M'}${x(i)} ${y(a.scaledScore)}`).join('')}
          />
          {data.map((a, i) => (
            <g key={a.id}>
              <circle className="chart-dot" cx={x(i)} cy={y(a.scaledScore)} r={active === i ? 7 : 5} />
              <rect
                x={x(i) - Math.min(24, (width - left - right) / data.length / 2)}
                y={top}
                width={Math.min(48, (width - left - right) / data.length)}
                height={height - top - bottom}
                fill="transparent"
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
              />
            </g>
          ))}
          <text className="chart-text" x={x(0)} y={height - 8}>
            {formatDate(data[0].date)}
          </text>
          {data.length > 1 && (
            <text className="chart-text" x={width - right} y={height - 8} textAnchor="end">
              {formatDate(best.date)}
            </text>
          )}
        </svg>
      )}
      {active !== null && (
        <Tooltip x={x(active)} y={y(data[active].scaledScore)} width={width}>
          <strong>{data[active].scaledScore}</strong>
          <span>
            {formatDate(data[active].date)}, {data[active].totalQuestions} questions
          </span>
        </Tooltip>
      )}
    </div>
  );
};

const WEEKS = 12;

/** Lessons, questions and cards done per week */
export const ActivityChart: React.FC<{ activity: Record<string, number> }> = ({ activity }) => {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const today = todayISO();
  const monday = addDays(today, -((new Date(`${today}T00:00:00`).getDay() + 6) % 7));
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const start = addDays(monday, (i - WEEKS + 1) * 7);
    let count = 0;
    for (let d = 0; d < 7; d++) count += activity[addDays(start, d)] ?? 0;
    return { start, count };
  });
  const max = Math.max(10, ...weeks.map((w) => w.count));
  const height = 180;
  const top = 22;
  const bottom = 28;
  const slot = width / WEEKS;
  const bar = Math.min(24, slot * 0.6);
  const h = (count: number) => (count / max) * (height - top - bottom);
  const label = (i: number) => (i === WEEKS - 1 ? 'This week' : formatDate(weeks[i].start));

  return (
    <div className="chart" ref={ref} onPointerLeave={() => setActive(null)}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Items studied per week for ${WEEKS} weeks. This week ${weeks[WEEKS - 1].count}.`}
        >
          <line className="chart-axis" x1={0} x2={width} y1={height - bottom} y2={height - bottom} />
          {weeks.map((w, i) => {
            const cx = slot * i + slot / 2;
            const y = height - bottom - h(w.count);
            const r = Math.min(4, h(w.count));
            return (
              <g key={w.start}>
                {w.count > 0 && (
                  <path
                    className={`chart-bar ${active === i ? 'on' : ''}`}
                    d={`M${cx - bar / 2} ${height - bottom}V${y + r}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}V${height - bottom}Z`}
                  />
                )}
                {i === WEEKS - 1 && w.count > 0 && (
                  <text className="chart-text strong" x={cx} y={y - 6} textAnchor="middle">
                    {w.count}
                  </text>
                )}
                <rect
                  x={slot * i}
                  y={0}
                  width={slot}
                  height={height - bottom}
                  fill="transparent"
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={() => setActive(i)}
                />
              </g>
            );
          })}
          <text className="chart-text" x={2} y={height - 8}>
            {label(0)}
          </text>
          <text className="chart-text" x={slot * 5.5} y={height - 8} textAnchor="middle">
            {label(5)}
          </text>
          <text className="chart-text" x={width - 2} y={height - 8} textAnchor="end">
            {label(WEEKS - 1)}
          </text>
        </svg>
      )}
      {active !== null && (
        <Tooltip
          x={slot * active + slot / 2}
          y={height - bottom - h(weeks[active].count)}
          width={width}
        >
          <strong>{plural(weeks[active].count, 'item')}</strong>
          <span>
            {active === WEEKS - 1 ? 'This week' : `Week of ${formatDate(weeks[active].start)}`}
          </span>
        </Tooltip>
      )}
    </div>
  );
};
