import React from 'react';
import { DOMAINS, FLASHCARDS, TOTAL_REELS_COUNT } from '../data';
import { calculateStreak, toLocalISO, todayISO } from '../store/useStudyStore';
import { ReelBody } from './ReelBody';
import { examShare, ReelMap, type DomainStats } from './ReelMap';
import { PASS_SCORE, ScoreScale, SegmentStrip } from './ui';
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
  const stats: DomainStats[] = DOMAINS.map((domain) => {
    const doneReels = domain.reels.filter((r) => progress.completedReels.includes(r.id)).length;
    const record = progress.quizRecords[domain.id];
    const quizRatio = (record?.bestScore ?? 0) / domain.practiceQuestions.length;
    return {
      domain,
      doneReels,
      record,
      ready: Math.round(((doneReels / domain.reels.length + quizRatio) / 2) * 100),
    };
  });

  const totalWeight = DOMAINS.reduce((sum, d) => sum + d.weightPercent, 0);
  const readiness = Math.round(
    stats.reduce((sum, s) => sum + s.ready * s.domain.weightPercent, 0) / totalWeight,
  );
  // Below target, with the most exam weight still to win
  const biggestGap = stats
    .filter((s) => s.ready < PASS_PERCENT)
    .sort(
      (a, b) => (100 - b.ready) * b.domain.weightPercent - (100 - a.ready) * a.domain.weightPercent,
    )
    .at(0);
  const reelsDone = stats.reduce((sum, s) => sum + s.doneReels, 0);
  const isNew = reelsDone === 0;

  const nextStats = stats.find((s) => s.doneReels < s.domain.reels.length);
  const next = nextStats && {
    domainId: nextStats.domain.id,
    index: Math.min(
      progress.lastReelByDomain[nextStats.domain.id] ?? 0,
      nextStats.domain.reels.length - 1,
    ),
  };
  const nextReel = next && nextStats.domain.reels[next.index];

  const viewedToday = progress.reelsViewedToday;
  const todayCount =
    viewedToday.date === todayISO() ? (viewedToday.ids?.length ?? viewedToday.count) : 0;
  const streak = calculateStreak(progress.studyDates);
  const missedCount = progress.missedQuestionIds.length;
  const savedCount = progress.bookmarkedReels.length;
  const latestMock = progress.mockAttempts[0];

  const openNext = () => next && onOpenReel(next.domainId, next.index);

  return (
    <div className="hub">
      <section className="opening">
        <div className="opening-main">
          {next && nextReel ? (
            <>
              <h1>
                {isNew
                  ? `Study for the ISC2 CC exam in ${TOTAL_REELS_COUNT} short reels`
                  : nextReel.title}
              </h1>
              <p className="opening-lead">
                {isNew
                  ? `Start with ${nextStats.domain.title}, ${examShare(nextStats.domain)}.`
                  : `Reel ${next.index + 1} of ${nextStats.domain.reels.length} in ${nextStats.domain.title}.`}
              </p>
              <button className="btn btn-primary btn-lg" onClick={openNext}>
                {isNew ? 'Start' : 'Continue'} reel {next.index + 1}
              </button>
            </>
          ) : (
            <>
              <h1>You've studied all {TOTAL_REELS_COUNT} reels</h1>
              <p className="opening-lead">Now test yourself under exam conditions.</p>
              <button
                className="btn btn-primary btn-lg"
                onClick={() => onNavigate({ type: 'mock-exam' })}
              >
                Take a mock exam
              </button>
            </>
          )}

          <div className="opening-habit">
            <div className="today">
              <p>
                {todayCount} of {dailyGoal} reels today
              </p>
              <SegmentStrip
                label={`${todayCount} of ${dailyGoal} reels studied today`}
                states={Array.from({ length: dailyGoal }, (_, i) =>
                  i < todayCount ? 'done' : 'open',
                )}
              />
            </div>
            <div className="week-wrap">
              <p>{streak > 0 ? `${streak}-day streak` : 'Last 7 days'}</p>
              <ol className="week" aria-label="Last seven days">
                {lastSevenDays(progress.studyDates).map((d) => (
                  <li key={d.iso} className={d.studied ? 'studied' : undefined}>
                    <span aria-hidden="true">{d.letter}</span>
                    <span className="sr-only">
                      {d.name}: {d.studied ? 'studied' : 'no study'}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* The next reel itself, as a peek. The button beside it is the accessible way in. */}
        {nextReel && (
          <div className={`opening-sheet ${isNew ? '' : 'untitled'}`} aria-hidden="true" inert>
            <div className="reel-page">
              <ReelBody reel={nextReel} showPages={false} />
            </div>
          </div>
        )}
      </section>

      <div className="hub-body">
        <section aria-labelledby="map">
          <div className="map-head">
            <div>
              <h2 className="section-heading" id="map">
                {isNew ? `All ${TOTAL_REELS_COUNT} reels` : `You're ${readiness}% ready`}
              </h2>
              <p className="section-meta">
                {isNew
                  ? 'Each cell is one reel. It fills in as you study.'
                  : biggestGap
                    ? `Your biggest gap is ${biggestGap.domain.title}: ${examShare(biggestGap.domain)}, ${biggestGap.ready}% ready.`
                    : `Every domain is at ${PASS_PERCENT}% or above.`}
              </p>
            </div>
            <ul className="map-key" aria-hidden="true">
              <li>
                <i className="cell done" /> Studied
              </li>
              <li>
                <i className="cell next" /> {isNew ? 'Start here' : 'Continue here'}
              </li>
              <li>
                <i className="cell" /> Not studied
              </li>
              {savedCount > 0 && (
                <li>
                  <i className="cell saved" /> Saved
                </li>
              )}
            </ul>
          </div>

          <ReelMap
            stats={stats}
            progress={progress}
            passPercent={PASS_PERCENT}
            next={next}
            onOpenReel={onOpenReel}
            onNavigate={onNavigate}
          />
          <p className="fine-print">
            Gaps separate chapters. Ready counts reels studied and your best quiz score equally. Aim
            for {PASS_PERCENT}% in every domain.
          </p>
        </section>

        <div className="hub-review">
          <section aria-labelledby="mock">
            <h2 className="section-heading" id="mock">
              {latestMock ? `Latest mock exam: ${latestMock.scaledScore}` : 'Try a mock exam'}
            </h2>
            <p className="section-meta">
              {latestMock
                ? `${latestMock.correctCount} of ${latestMock.totalQuestions} correct. You need ${PASS_SCORE} of 1000 to pass.`
                : `25, 50 or 90 questions against the clock. You need ${PASS_SCORE} of 1000 to pass.`}
            </p>
            <ScoreScale scores={progress.mockAttempts.map((a) => a.scaledScore)} />
            <button className="btn btn-outline" onClick={() => onNavigate({ type: 'mock-exam' })}>
              {latestMock ? 'Take another mock exam' : 'Choose a mock exam'}
            </button>
          </section>

          <section aria-labelledby="review">
            <h2 className="section-heading" id="review">
              Review
            </h2>
            <ul className="review-list">
              <li>
                <button onClick={() => onNavigate({ type: 'saved' })}>
                  <strong>Weak spots</strong>
                  <span>
                    {missedCount} missed question{missedCount === 1 ? '' : 's'}, {savedCount} saved
                    reel{savedCount === 1 ? '' : 's'}
                  </span>
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate({ type: 'flashcards', initialDomain: 'all' })}>
                  <strong>Flashcards</strong>
                  <span>
                    {progress.masteredFlashcards.length} of {FLASHCARDS.length} mastered
                  </span>
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate({ type: 'cram' })}>
                  <strong>Exam cram</strong>
                  <span>Traps, memory hooks and cheat sheets</span>
                </button>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
