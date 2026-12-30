import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { buildPlan, daysUntil, formatDate, isTaskDone, plural, takeSnapshot } from '../lib/progress';
import { addDays, todayISO } from '../store/useStudyStore';
import { taskView } from './DashboardView';
import { PageHeader } from './ui';
import type { AppView, StudyPlan, StudyProgress } from '../types';

interface PlanViewProps {
  progress: StudyProgress;
  onSave: (plan: StudyPlan | null) => void;
  onNavigate: (view: AppView) => void;
}

const WEEKDAYS = [
  [1, 'Mon'],
  [2, 'Tue'],
  [3, 'Wed'],
  [4, 'Thu'],
  [5, 'Fri'],
  [6, 'Sat'],
  [0, 'Sun'],
] as const;

const PlanForm: React.FC<PlanViewProps & { onDone: () => void }> = ({
  progress,
  onSave,
  onDone,
}) => {
  const current = progress.plan;
  const today = todayISO();
  const [examDate, setExamDate] = useState(
    current && current.examDate > today ? current.examDate : addDays(today, 42),
  );
  const [weekdays, setWeekdays] = useState<number[]>(current?.weekdays ?? [1, 2, 3, 4, 5]);
  const validDate = examDate > today && examDate <= addDays(today, 365);

  return (
    <form
      className="card form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!validDate || weekdays.length === 0) return;
        onSave({ examDate, weekdays, snapshot: takeSnapshot(progress) });
        onDone();
      }}
    >
      <div className="field">
        <label htmlFor="exam-date">Exam date</label>
        <input
          id="exam-date"
          type="date"
          value={examDate}
          min={addDays(today, 1)}
          max={addDays(today, 365)}
          aria-invalid={!validDate}
          aria-describedby="exam-date-help"
          onChange={(e) => setExamDate(e.target.value)}
        />
        <p id="exam-date-help" className={validDate ? 'fine-print' : 'field-error'}>
          {validDate
            ? `${plural(daysUntil(examDate), 'day')} from today. Not booked yet? Pick a target.`
            : 'Choose a date within the next year.'}
        </p>
      </div>
      <fieldset className="day-picker">
        <legend>Study days</legend>
        <div>
          {WEEKDAYS.map(([id, label]) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={weekdays.includes(id)}
                onChange={() =>
                  setWeekdays((w) => (w.includes(id) ? w.filter((d) => d !== id) : [...w, id]))
                }
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        {weekdays.length === 0 && <p className="field-error">Choose at least one day.</p>}
      </fieldset>
      <div className="btn-row">
        <button className="btn btn-primary" disabled={!validDate || weekdays.length === 0}>
          {current ? 'Update my plan' : 'Create my plan'}
        </button>
        {current && (
          <>
            <button type="button" className="btn btn-outline" onClick={onDone}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                onSave(null);
                onDone();
              }}
            >
              Remove the plan
            </button>
          </>
        )}
      </div>
    </form>
  );
};

export const PlanView: React.FC<PlanViewProps> = (props) => {
  const { progress, onNavigate } = props;
  const [editing, setEditing] = useState(false);
  const today = todayISO();
  const plan = progress.plan;
  const active = plan !== null && plan.examDate > today;

  if (!plan || editing || !active) {
    return (
      <div className="page narrow">
        <PageHeader
          title="Study plan"
          sub="Give your exam date and study days. The plan spreads the lessons and quizzes over the time you have, and keeps the last days for mock exams."
        />
        {plan && !active && !editing && (
          <div className="notice">
            Your exam date, {formatDate(plan.examDate)}, has passed. Set a new one to plan again.
          </div>
        )}
        <PlanForm {...props} onDone={() => setEditing(false)} />
      </div>
    );
  }

  const days = buildPlan(plan);
  const average = days.length
    ? Math.round(days.reduce((sum, d) => sum + d.minutes, 0) / days.length)
    : 0;
  // Group by the Monday each day falls after
  const weeks = new Map<string, typeof days>();
  for (const d of days) {
    const monday = addDays(d.date, -((new Date(`${d.date}T00:00:00`).getDay() + 6) % 7));
    weeks.set(monday, [...(weeks.get(monday) ?? []), d]);
  }

  return (
    <div className="page narrow">
      <PageHeader
        title="Study plan"
        sub={`Exam on ${formatDate(plan.examDate, { weekday: 'long', month: 'long', day: 'numeric' })}, ${plural(daysUntil(plan.examDate), 'day')} from today. About ${average} minutes on each study day.`}
        actions={
          <button className="btn btn-outline" onClick={() => setEditing(true)}>
            Change plan
          </button>
        }
      />
      <p className="page-note">
        Missed a day? The plan spreads whatever is left over the remaining days each morning.
      </p>
      {days.length === 0 && (
        <div className="notice">None of your study days fall before the exam. Add more days.</div>
      )}
      {[...weeks].map(([monday, list]) => (
        <section key={monday} className="list-group">
          <h2>Week of {formatDate(monday)}</h2>
          <ul className="card plan-days">
            {list.map((day) => (
              <li key={day.date} className={day.date === today ? 'today' : undefined}>
                <div className="plan-date">
                  <strong>
                    {day.date === today ? 'Today' : formatDate(day.date, { weekday: 'long' })}
                  </strong>
                  <span>{formatDate(day.date)}</span>
                  <span>{day.minutes} min</span>
                </div>
                <ul className="task-list">
                  {day.tasks.map((t) => {
                    const done = isTaskDone(t, progress, day.date);
                    return (
                      <li key={t.title}>
                        <button onClick={() => onNavigate(taskView(t))}>
                          <span className={`tick ${done ? 'done' : ''}`} aria-hidden="true">
                            {done && <Check size={13} strokeWidth={3} />}
                          </span>
                          <span>
                            {t.title}
                            {done && <span className="sr-only">, done</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};
