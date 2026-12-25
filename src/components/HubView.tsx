import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ClipboardCheck,
  Flame,
  Layers,
  Target,
  Timer,
  Zap,
} from 'lucide-react';
import { DOMAINS, FLASHCARDS, TOTAL_PRACTICE_COUNT, TOTAL_REELS_COUNT } from '../data';
import { calculateStreak, toLocalISO, todayISO } from '../store/useStudyStore';
import { ProgressBar, ProgressRing } from './ui';
import type { AppView, DomainId, StudyProgress } from '../types';

const PASS_PERCENT = 70;

interface HubViewProps {
  progress: StudyProgress;
  dailyGoal: number;
  onOpenReel: (domainId: DomainId, index?: number) => void;
  onNavigate: (view: AppView) => void;
}

/** The last seven days, oldest first, with whether the learner studied on each. */
function lastSevenDays(studyDates: string[]) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return {
      iso: toLocalISO(date),
      letter: date.toLocaleDateString('en', { weekday: 'narrow' }),
      name: date.toLocaleDateString('en', { weekday: 'long' }),
      studied: studyDates.includes(toLocalISO(date)),
    };
  });
}

export const HubView: React.FC<HubViewProps> = ({
  progress,
  dailyGoal,
  onOpenReel,
  onNavigate,
}) => {
  const [openObjectives, setOpenObjectives] = useState<Partial<Record<DomainId, boolean>>>({});

  // Per-domain readiness: half reels studied, half best practice score
  const stats = DOMAINS.map((domain) => {
    const doneReels = domain.reels.filter((r) => progress.completedReels.includes(r.id)).length;
    const record = progress.quizRecords[domain.id];
    const reelRatio = doneReels / domain.reels.length;
    const quizRatio = (record?.bestScore ?? 0) / domain.practiceQuestions.length;
    return {
      domain,
      doneReels,
      record,
      reelPct: Math.round(reelRatio * 100),
      ready: Math.round(((reelRatio + quizRatio) / 2) * 100),
    };
  });

  const totalWeight = DOMAINS.reduce((sum, d) => sum + d.weightPercent, 0);
  const readiness = Math.round(
    stats.reduce((sum, s) => sum + s.ready * s.domain.weightPercent, 0) / totalWeight,
  );
  const reelsDone = progress.completedReels.length;
  const quizBest = stats.reduce((sum, s) => sum + (s.record?.bestScore ?? 0), 0);
  const weakest = [...stats].sort(
    (a, b) => a.ready - b.ready || b.domain.weightPercent - a.domain.weightPercent,
  )[0];

  const next = stats.find((s) => s.doneReels < s.domain.reels.length);
  const nextIndex = next
    ? Math.min(progress.lastReelByDomain[next.domain.id] ?? 0, next.domain.reels.length - 1)
    : 0;
  const nextReel = next?.domain.reels[nextIndex];

  const viewedToday = progress.reelsViewedToday;
  const todayCount =
    viewedToday.date === todayISO() ? (viewedToday.ids?.length ?? viewedToday.count) : 0;
  const streak = calculateStreak(progress.studyDates);
  const week = lastSevenDays(progress.studyDates);

  const bestMock = Math.max(0, ...progress.mockAttempts.map((a) => a.scaledScore));
  const missedCount = progress.missedQuestionIds.length;

  const tools = [
    {
      Icon: Timer,
      title: 'Mock exam',
      desc: '25, 50 or 90 questions against the clock, scored out of 1000.',
      stat: progress.mockAttempts.length > 0 ? `Best score ${bestMock}` : 'Not taken yet',
      view: { type: 'mock-exam' } as AppView,
    },
    {
      Icon: Layers,
      title: 'Flashcards',
      desc: 'Acronyms, ports, privacy frameworks, crypto and AI terms.',
      stat: `${progress.masteredFlashcards.length} of ${FLASHCARDS.length} mastered`,
      view: { type: 'flashcards', initialDomain: 'all' } as AppView,
    },
    {
      Icon: Zap,
      title: 'Exam cram',
      desc: 'Every trap, memory hook and cheat sheet for the final days.',
      stat: 'Quick reference',
      view: { type: 'cram' } as AppView,
    },
    {
      Icon: Target,
      title: 'Weak spots',
      desc: 'Questions you missed and reels you saved, ready to drill again.',
      stat: `${missedCount} missed, ${progress.bookmarkedReels.length} saved`,
      view: { type: 'saved' } as AppView,
    },
  ];

  return (
    <div className="page">
      <h1 className="sr-only">Learn</h1>

      <div className="hub-top">
        {next && nextReel ? (
          <section className={`continue-card domain-${next.domain.id}`} aria-labelledby="continue">
            <div className="continue-main">
              <p className="continue-where">
                {nextIndex === 0
                  ? next.domain.shortLabel
                  : `${next.domain.shortLabel}: ${next.domain.title}`}
              </p>
              <h2 className="continue-title" id="continue">
                {nextIndex === 0 ? next.domain.title : nextReel.title}
              </h2>
              <p className="continue-meta">
                {next.doneReels === 0
                  ? `${next.domain.reels.length} short reels, then a ${next.domain.practiceQuestions.length}-question quiz. Worth ${next.domain.examWeight.replace(' of exam', ' of the exam')}.`
                  : `Reel ${nextIndex + 1} of ${next.domain.reels.length}. ${next.domain.reels.length - next.doneReels} left in this domain.`}
              </p>
              <button
                className="btn btn-primary btn-lg"
                onClick={() => onOpenReel(next.domain.id, nextIndex)}
              >
                {reelsDone > 0 ? 'Continue learning' : 'Start learning'}
                <ArrowRight size={20} aria-hidden="true" />
              </button>
            </div>
            <ProgressRing value={next.reelPct} size={148} stroke={14}>
              <strong>{next.reelPct}%</strong>
              <span>studied</span>
            </ProgressRing>
          </section>
        ) : (
          <section className="continue-card" aria-labelledby="continue">
            <div className="continue-main">
              <p className="continue-where">All {TOTAL_REELS_COUNT} reels studied</p>
              <h2 className="continue-title" id="continue">
                Test yourself under exam conditions
              </h2>
              <p className="continue-meta">
                Your lowest domain is {weakest.domain.title} at {weakest.ready}% ready.
              </p>
              <button
                className="btn btn-primary btn-lg"
                onClick={() => onNavigate({ type: 'mock-exam' })}
              >
                Take a mock exam
                <ArrowRight size={20} aria-hidden="true" />
              </button>
            </div>
            <ProgressRing value={readiness} size={148} stroke={14}>
              <strong>{readiness}%</strong>
              <span>ready</span>
            </ProgressRing>
          </section>
        )}

        <section className="card today-card" aria-labelledby="today">
          <div className="today-head">
            <div>
              <h2 className="card-title" id="today">
                Today's goal
              </h2>
              <p className="today-count">
                <strong>{todayCount}</strong> of {dailyGoal} reels
              </p>
            </div>
            <ProgressRing value={(todayCount / dailyGoal) * 100} size={64} stroke={8}>
              {todayCount >= dailyGoal ? (
                <Check size={24} aria-hidden="true" />
              ) : (
                <BookOpen size={20} aria-hidden="true" />
              )}
            </ProgressRing>
          </div>
          <ol className="week" aria-label="Last seven days">
            {week.map((d, i) => (
              <li key={d.iso} className={`${d.studied ? 'studied' : ''} ${i === 6 ? 'today' : ''}`}>
                <span className="week-day" aria-hidden="true">
                  {d.letter}
                </span>
                <span className="week-mark" aria-hidden="true">
                  {d.studied && <Check size={15} strokeWidth={3} />}
                </span>
                <span className="sr-only">
                  {d.name}: {d.studied ? 'studied' : 'no study'}
                </span>
              </li>
            ))}
          </ol>
          <p className="streak">
            <Flame size={17} aria-hidden="true" />
            {streak > 0 ? `${streak}-day streak` : 'Study one reel to start a streak'}
          </p>
        </section>
      </div>

      <section className="card readiness" aria-labelledby="readiness">
        <div className="readiness-head">
          <div>
            <h2 className="card-title" id="readiness">
              Exam readiness
            </h2>
            <p className="readiness-sub">
              {reelsDone} of {TOTAL_REELS_COUNT} reels, {quizBest} of {TOTAL_PRACTICE_COUNT}{' '}
              practice points. Aim for {PASS_PERCENT}% in every domain.
            </p>
          </div>
          <p className="readiness-value">
            {readiness}
            <span>%</span>
          </p>
        </div>
        <div className="blueprint">
          {stats.map(({ domain, ready }) => (
            <button
              key={domain.id}
              className={`blueprint-seg domain-${domain.id}`}
              style={{ flexGrow: Math.max(domain.weightPercent, 11) }}
              onClick={() => onOpenReel(domain.id)}
              aria-label={`${domain.shortLabel}, ${domain.title}: ${ready}% ready, ${domain.examWeight}. Open reels.`}
            >
              <span className="blueprint-track">
                <span className="blueprint-fill" style={{ transform: `scaleX(${ready / 100})` }} />
                <span className="blueprint-tick" />
              </span>
              <span className="blueprint-name">
                {domain.id === 'ai' ? 'AI' : domain.shortLabel}
              </span>
              <span className="blueprint-pct">{ready}% ready</span>
            </button>
          ))}
        </div>
        <p className="blueprint-note">
          Wider bars carry more of the exam. The notch marks the {PASS_PERCENT}% target.
        </p>
      </section>

      <section aria-labelledby="path">
        <div className="section-header">
          <h2 className="section-heading" id="path">
            Your learning path
          </h2>
          <p className="section-meta">Study the reels, then take the quiz to lock it in.</p>
        </div>

        <ol className="path">
          {stats.map(({ domain, doneReels, reelPct, record }) => {
            const total = domain.reels.length;
            const quizTotal = domain.practiceQuestions.length;
            const passed = (record?.bestScore ?? 0) >= quizTotal * (PASS_PERCENT / 100);
            const complete = doneReels === total && passed;
            const lastIndex = progress.lastReelByDomain[domain.id];
            const expanded = Boolean(openObjectives[domain.id]);
            return (
              <li key={domain.id} className={`path-item domain-${domain.id}`}>
                <div className="path-node">
                  <ProgressRing value={reelPct} size={60} stroke={6}>
                    {complete ? (
                      <Check size={26} strokeWidth={3} aria-hidden="true" />
                    ) : domain.id === 'ai' ? (
                      'AI'
                    ) : (
                      domain.id.slice(1)
                    )}
                  </ProgressRing>
                </div>

                <article
                  className={`card path-card ${domain.id === next?.domain.id ? 'is-next' : ''}`}
                >
                  <div className="path-info">
                    <p className="path-label">
                      {domain.shortLabel}
                      {complete ? (
                        <span className="chip chip-success">Complete</span>
                      ) : (
                        domain.id === next?.domain.id && (
                          <span className="chip chip-dom">Up next</span>
                        )
                      )}
                    </p>
                    <h3 className="path-title">{domain.title}</h3>
                    <p className="path-meta">{domain.examWeight}</p>
                    <button
                      className="disclosure"
                      aria-expanded={expanded}
                      onClick={() =>
                        setOpenObjectives((prev) => ({ ...prev, [domain.id]: !prev[domain.id] }))
                      }
                    >
                      What's covered
                      <ChevronDown size={16} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="path-steps">
                    <button className="step" onClick={() => onOpenReel(domain.id)}>
                      <BookOpen size={22} aria-hidden="true" />
                      <span className="step-title">
                        {doneReels === 0
                          ? 'Start reels'
                          : doneReels === total
                            ? 'Review reels'
                            : 'Resume reels'}
                      </span>
                      <span className="step-meta">
                        {doneReels > 0 && doneReels < total && lastIndex !== undefined
                          ? `At reel ${lastIndex + 1} of ${total}`
                          : `${doneReels} of ${total} studied`}
                      </span>
                      <ProgressBar value={reelPct} label={`${domain.shortLabel} reels studied`} />
                    </button>
                    <button
                      className="step"
                      onClick={() => onNavigate({ type: 'practice', domainId: domain.id })}
                    >
                      <ClipboardCheck size={22} aria-hidden="true" />
                      <span className="step-title">Practice quiz</span>
                      <span className="step-meta">
                        {record
                          ? `Best ${record.bestScore} of ${quizTotal}, ${record.attempts} attempt${record.attempts === 1 ? '' : 's'}`
                          : `${quizTotal} questions`}
                      </span>
                      <ProgressBar
                        value={((record?.bestScore ?? 0) / quizTotal) * 100}
                        label={`${domain.shortLabel} best quiz score`}
                      />
                    </button>
                  </div>

                  {expanded && (
                    <div className="path-objectives">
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
                </article>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="tools">
        <div className="section-header">
          <h2 className="section-heading" id="tools">
            Review and test
          </h2>
        </div>
        <div className="tools">
          {tools.map(({ Icon, title, desc, stat, view }) => (
            <button key={title} className="card tool" onClick={() => onNavigate(view)}>
              <Icon size={24} aria-hidden="true" />
              <span className="tool-title">{title}</span>
              <span className="tool-desc">{desc}</span>
              <span className="tool-stat">
                {stat}
                <ArrowRight size={17} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
