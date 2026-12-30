import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { ALL_REELS, DOMAIN_MAP } from '../data';
import { CASES, CONCEPT_CARDS, EXERCISES, lessonMinutes, TERM_CARDS } from '../data/assess';
import { chapterTitle, getChapters } from '../lib/chapters';
import {
  formatDuration,
  getDomainStats,
  getNextLesson,
  PASS_PERCENT,
  percent,
  plural,
} from '../lib/progress';
import { bestResult } from './AssessmentViews';
import { DomainMark, Meter, PageHeader } from './ui';
import type { AppView, DomainId, DomainSection, StudyProgress } from '../types';

interface CourseProps {
  progress: StudyProgress;
  onNavigate: (view: AppView) => void;
}

const minutesOf = (domain: DomainSection) =>
  domain.reels.reduce((sum, r) => sum + lessonMinutes(r.id), 0);
const asTime = (minutes: number) => formatDuration(minutes * 60).replace(' 0 s', '');

const Overview: React.FC<CourseProps> = ({ progress, onNavigate }) => {
  const stats = getDomainStats(progress);
  const next = getNextLesson(progress);
  const doneCount = stats.reduce((sum, s) => sum + s.doneLessons, 0);
  const total = ALL_REELS.length;

  return (
    <div className="page">
      <PageHeader
        title="Course"
        sub={`${total} lessons in 6 parts, about ${asTime(stats.reduce((sum, s) => sum + minutesOf(s.domain), 0))} of study. Based on Mike Chapple's CC Study Guide, 2nd edition.`}
        actions={
          next && (
            <button
              className="btn btn-primary"
              onClick={() =>
                onNavigate({ type: 'lesson', domainId: next.domain.id, index: next.index })
              }
            >
              {doneCount === 0 ? 'Start the course' : 'Continue'}{' '}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          )
        }
      />
      <div className="card course-progress">
        <Meter value={percent(doneCount, total)} label="Course completed" />
        <p>
          <strong>
            {doneCount} of {total}
          </strong>{' '}
          lessons completed
        </p>
      </div>
      <ol className="course-list">
        {stats.map(({ domain, doneLessons, lessonPct, record }) => (
          <li key={domain.id} className="card">
            <button onClick={() => onNavigate({ type: 'course', domainId: domain.id })}>
              <DomainMark id={domain.id} done={lessonPct === 100} />
              <span className="row-main">
                <strong>{domain.title}</strong>
                <span>
                  {domain.id === 'ai'
                    ? 'Tested across all domains'
                    : `${domain.weightPercent}% of the exam`}
                </span>
              </span>
              <span className="course-facts">
                <span>{plural(domain.reels.length, 'lesson')}</span>
                <span>{asTime(minutesOf(domain))}</span>
                <span>
                  {record
                    ? `Quiz best ${percent(record.bestScore, domain.practiceQuestions.length)}%`
                    : 'Quiz not taken'}
                </span>
              </span>
              <span className="course-meter">
                <Meter value={lessonPct} />
                <span className="num">
                  {doneLessons}/{domain.reels.length}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
};

const DomainPage: React.FC<CourseProps & { domain: DomainSection }> = ({
  domain,
  progress,
  onNavigate,
}) => {
  const stat = getDomainStats(progress).find((s) => s.domain.id === domain.id)!;
  const from = progress.lastReelByDomain[domain.id] ?? 0;
  const isOpen = (i: number) => !progress.completedReels.includes(domain.reels[i].id);
  const indexes = domain.reels.map((_, i) => i);
  const next = indexes.find((i) => i >= from && isOpen(i)) ?? indexes.find(isOpen);
  const exercises = EXERCISES.filter((x) => x.domainId === domain.id);
  const cases = CASES.filter((c) => c.domainId === domain.id);
  const cards = [...CONCEPT_CARDS, ...TERM_CARDS].filter((c) => c.domainId === domain.id).length;

  return (
    <div className="page">
      <PageHeader
        title={domain.title}
        sub={
          domain.id === 'ai'
            ? 'The 2026 exam outline works AI into every domain.'
            : `${domain.shortLabel}, ${domain.weightPercent}% of the exam`
        }
        back={{ label: 'Course', onClick: () => onNavigate({ type: 'course' }) }}
        actions={
          <button
            className="btn btn-primary"
            onClick={() => onNavigate({ type: 'lesson', domainId: domain.id, index: next ?? 0 })}
          >
            {next === undefined
              ? 'Review from the start'
              : stat.doneLessons === 0
                ? 'Start lesson 1'
                : `Continue with lesson ${next + 1}`}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        }
      />

      <div className="with-aside">
        <div className="stack">
          {getChapters(domain).map((chapter) => (
            <section key={chapter.title} className="list-group">
              <h2>{chapterTitle(chapter.title)}</h2>
              <ol className="row-list card lessons">
                {chapter.lessons.map(({ lesson, index }) => {
                  const done = progress.completedReels.includes(lesson.id);
                  return (
                    <li key={lesson.id}>
                      <button
                        onClick={() => onNavigate({ type: 'lesson', domainId: domain.id, index })}
                      >
                        <span className={`tick ${done ? 'done' : ''}`} aria-hidden="true">
                          {done && <Check size={13} strokeWidth={3} />}
                        </span>
                        <span className="row-main">
                          <strong>{lesson.title}</strong>
                          {done && <span className="sr-only">Completed</span>}
                        </span>
                        <span className="row-side">
                          {lesson.pdfQuestions?.length
                            ? `${plural(lesson.pdfQuestions.length, 'question')}, `
                            : ''}
                          {lessonMinutes(lesson.id)} min
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>

        <aside className="stack">
          <section className="card">
            <h2 className="card-title">Your progress</h2>
            <dl className="stat-list">
              <div>
                <dt>Lessons</dt>
                <dd>
                  {stat.doneLessons} of {domain.reels.length}
                </dd>
                <Meter value={stat.lessonPct} />
              </div>
              <div>
                <dt>Best quiz score</dt>
                <dd>{stat.record ? `${stat.quizPct}%` : 'Not taken'}</dd>
                <Meter value={stat.quizPct} target={PASS_PERCENT} />
              </div>
            </dl>
            <button
              className="btn btn-outline btn-block"
              onClick={() => onNavigate({ type: 'practice', domainId: domain.id })}
            >
              Take the {domain.practiceQuestions.length}-question quiz
            </button>
          </section>

          <section className="card">
            <h2 className="card-title">Practice this domain</h2>
            <ul className="link-list">
              {cases.map((c) => {
                const best = bestResult(progress, c.id);
                return (
                  <li key={c.id}>
                    <button onClick={() => onNavigate({ type: 'cases', id: c.id })}>
                      Case study: {c.title}
                    </button>
                    {best && (
                      <span>
                        {best.correct}/{best.total}
                      </span>
                    )}
                  </li>
                );
              })}
              {exercises.map((x) => {
                const best = bestResult(progress, x.id);
                return (
                  <li key={x.id}>
                    <button onClick={() => onNavigate({ type: 'exercises', id: x.id })}>
                      {x.title}
                    </button>
                    {best && (
                      <span>
                        {best.correct}/{best.total}
                      </span>
                    )}
                  </li>
                );
              })}
              <li>
                <button onClick={() => onNavigate({ type: 'flashcards' })}>
                  {plural(cards, 'flashcard')}
                </button>
              </li>
            </ul>
          </section>

          <section className="card">
            <h2 className="card-title">Exam objectives</h2>
            <ul className="plain-list">
              {domain.objectives.map((o) => (
                <li key={o}>{o.replace(/\s*\(Ch[^)]*\)$/, '')}</li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
};

export const CourseView: React.FC<CourseProps & { domainId?: DomainId }> = ({
  domainId,
  ...props
}) =>
  domainId ? <DomainPage key={domainId} domain={DOMAIN_MAP[domainId]} {...props} /> : <Overview {...props} />;
