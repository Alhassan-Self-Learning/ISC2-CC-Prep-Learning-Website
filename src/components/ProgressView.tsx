import React, { useState } from 'react';
import { ALL_REELS } from '../data';
import { LESSONS } from '../data/assess';
import {
  formatDate,
  formatDuration,
  getDomainStats,
  getReadiness,
  getTopicStats,
  PASS_PERCENT,
  percent,
  plural,
} from '../lib/progress';
import { calculateStreak } from '../store/useStudyStore';
import { KIND_LABEL } from './AssessmentsView';
import { ActivityChart, ScoreTrend } from './charts';
import { EmptyState, Meter, PageHeader } from './ui';
import type { AppView, StudyProgress } from '../types';

interface ProgressViewProps {
  progress: StudyProgress;
  onNavigate: (view: AppView) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({ progress, onNavigate }) => {
  const [showAll, setShowAll] = useState(false);
  const stats = getDomainStats(progress);
  const seen = Object.values(progress.questionStats);
  const answered = seen.reduce((sum, s) => sum + s.seen, 0);
  const correct = seen.reduce((sum, s) => sum + s.correct, 0);
  const weak = getTopicStats(progress)
    .filter((t) => t.pct < PASS_PERCENT)
    .slice(0, 6);
  const history = progress.assessments;
  const lessons = progress.completedReels.length;

  if (lessons === 0 && history.length === 0 && progress.mockAttempts.length === 0) {
    return (
      <div className="page narrow">
        <PageHeader title="Progress" />
        <EmptyState
          title="Nothing to show yet"
          text="Finish a lesson or take the diagnostic test and your results will build up here."
          action={{
            label: 'Take the diagnostic test',
            onClick: () => onNavigate({ type: 'diagnostic' }),
          }}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader title="Progress" sub="Everything here is stored only in this browser." />

      <dl className="tiles card">
        <div>
          <dt>Exam readiness</dt>
          <dd>{getReadiness(stats)}%</dd>
        </div>
        <div>
          <dt>Lessons completed</dt>
          <dd>
            {lessons} <span>of {ALL_REELS.length}</span>
          </dd>
        </div>
        <div>
          <dt>Answers correct</dt>
          <dd>
            {answered ? `${percent(correct, answered)}%` : 'None yet'}
            {answered > 0 && <span> of {answered}</span>}
          </dd>
        </div>
        <div>
          <dt>Study streak</dt>
          <dd>{plural(calculateStreak(progress.studyDates), 'day')}</dd>
        </div>
      </dl>

      <div className="split">
        <section className="card">
          <h2 className="card-title">Mock exam scores</h2>
          {progress.mockAttempts.length > 0 ? (
            <ScoreTrend attempts={progress.mockAttempts} />
          ) : (
            <>
              <p className="card-lead">Your scores will be plotted here against the pass mark.</p>
              <button
                className="btn btn-outline"
                onClick={() => onNavigate({ type: 'mock-exam' })}
              >
                Set up a mock exam
              </button>
            </>
          )}
        </section>
        <section className="card">
          <h2 className="card-title">Lessons, answers and cards per week</h2>
          <ActivityChart activity={progress.activity} />
        </section>
      </div>

      <section className="card">
        <h2 className="card-title">By domain</h2>
        <table className="score-table wide">
          <thead>
            <tr>
              <th scope="col">Domain</th>
              <th scope="col">Lessons</th>
              <th scope="col">Best quiz</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.domain.id}>
                <th scope="row">
                  <button
                    className="text-link plain"
                    onClick={() => onNavigate({ type: 'course', domainId: s.domain.id })}
                  >
                    {s.domain.title}
                  </button>
                </th>
                <td data-label="Lessons">
                  <div className="score-cell">
                    <Meter value={s.lessonPct} />
                    <span className="num">
                      {s.doneLessons}/{s.domain.reels.length}
                    </span>
                  </div>
                </td>
                <td data-label="Best quiz">
                  <div className="score-cell">
                    <Meter value={s.quizPct} target={PASS_PERCENT} />
                    <span className="num">{s.record ? `${s.quizPct}%` : 'None'}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {weak.length > 0 && (
        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Topics to work on</h2>
            <p>Topics where you answer less than {PASS_PERCENT}% correctly, weakest first.</p>
          </div>
          <ul className="action-list">
            {weak.map((t) => {
              const lesson = LESSONS.get(t.lesson)!;
              return (
                <li key={`${t.domainId}-${t.topic}`}>
                  <span className="row-main">
                    <strong>{t.topic}</strong>
                    <span>
                      {t.correct} of {t.seen} correct, {lesson.domain.title}
                    </span>
                  </span>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      onNavigate({
                        type: 'lesson',
                        domainId: lesson.domain.id,
                        index: lesson.index,
                      })
                    }
                  >
                    Review<span className="sr-only"> {t.topic}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {history.length > 0 && (
        <section className="card">
          <h2 className="card-title">Assessment history</h2>
          <table className="data-table history">
            <thead>
              <tr>
                <th scope="col">Assessment</th>
                <th scope="col">Date</th>
                <th scope="col">Score</th>
                <th scope="col">Time</th>
              </tr>
            </thead>
            <tbody>
              {(showAll ? history : history.slice(0, 10)).map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.title}</strong>
                    {a.title !== KIND_LABEL[a.kind] && <span>{KIND_LABEL[a.kind]}</span>}
                  </td>
                  <td>{formatDate(a.date)}</td>
                  <td>
                    {percent(a.correct, a.total)}%{' '}
                    <span>
                      ({a.correct}/{a.total})
                    </span>
                  </td>
                  <td>{formatDuration(a.durationSec)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {history.length > 10 && !showAll && (
            <button className="btn btn-outline btn-sm" onClick={() => setShowAll(true)}>
              Show all {history.length}
            </button>
          )}
        </section>
      )}
    </div>
  );
};
