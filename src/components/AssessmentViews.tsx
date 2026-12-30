import React, { useMemo, useState } from 'react';
import { DOMAIN_MAP, DOMAINS } from '../data';
import {
  BANK,
  buildWeightedExam,
  CASES,
  QUIZ,
  shuffle,
  STATEMENTS,
  type AssessQuestion,
  type CaseStudy,
} from '../data/assess';
import { formatDate, formatDuration, PASS_SCORE, percent, plural } from '../lib/progress';
import { answeredCount, loadSession, newSession, type Session } from '../lib/session';
import { AssessmentRunner, domainLabel, type SaveAssessment } from './AssessmentRunner';
import { ScoreTrend } from './charts';
import { DomainFilter, DomainMark, PageHeader, questionsLabel, Segmented } from './ui';
import type { AppSettings, AppView, DomainId, StudyProgress } from '../types';
import { sessionKeys } from '../lib/session';

export interface AssessmentViewProps {
  progress: StudyProgress;
  settings: AppSettings;
  onSave: SaveAssessment;
  onNavigate: (view: AppView) => void;
}

const HUB: AppView = { type: 'assessments' };

/** The session on screen. `run` changes with each attempt so the runner starts fresh. */
function useAttempt(initial: () => Session | null) {
  const [state, setState] = useState(() => ({ run: 0, session: initial() }));
  return {
    ...state,
    start: (questions: AssessQuestion[], options: Pick<Session, 'feedback' | 'limit'>) =>
      setState((s) => ({ run: s.run + 1, session: newSession(questions, options) })),
    resume: (session: Session) => setState((s) => ({ run: s.run + 1, session })),
    clear: () => setState((s) => ({ run: s.run + 1, session: null })),
  };
}

const ResumeNotice: React.FC<{ saved: Session; what: string; onResume: () => void }> = ({
  saved,
  what,
  onResume,
}) => (
  <div className="notice info">
    <span>
      You have an unfinished {what}, with {answeredCount(saved)} of {saved.questionIds.length}{' '}
      answered.
    </span>
    <button className="btn btn-primary btn-sm" onClick={onResume}>
      Resume
    </button>
  </div>
);

/* ==================== Domain quiz ==================== */

export const DomainQuizView: React.FC<AssessmentViewProps & { domainId: DomainId }> = ({
  domainId,
  settings,
  onSave,
  onNavigate,
}) => {
  const questions = QUIZ[domainId];
  const feedback = settings.quizFeedbackMode;
  const attempt = useAttempt(
    () =>
      loadSession(
        sessionKeys.quiz(domainId),
        questions.map((q) => q.id),
      ) ?? newSession(shuffle(questions), { feedback }),
  );
  return (
    <AssessmentRunner
      key={attempt.run}
      kind="quiz"
      refId={domainId}
      title={`${DOMAIN_MAP[domainId].shortLabel} quiz`}
      sub={DOMAIN_MAP[domainId].title}
      session={attempt.session!}
      storageKey={sessionKeys.quiz(domainId)}
      showKeyboardHints={settings.showKeyboardHints}
      onSave={onSave}
      onExit={() => onNavigate({ type: 'course', domainId })}
      exitLabel="Back to the course"
      onRetry={() => attempt.start(shuffle(questions), { feedback })}
      onNavigate={onNavigate}
    />
  );
};

/* ==================== Diagnostic ==================== */

const pickDiagnostic = () =>
  DOMAINS.flatMap((d) => shuffle(BANK.filter((q) => q.domainId === d.id)).slice(0, 3));

export const DiagnosticView: React.FC<AssessmentViewProps> = ({
  progress,
  settings,
  onSave,
  onNavigate,
}) => {
  const attempt = useAttempt(() => null);
  const [saved] = useState(() => loadSession(sessionKeys.diagnostic));
  const last = progress.assessments.find((a) => a.kind === 'diagnostic');
  const start = () => attempt.start(pickDiagnostic(), { feedback: 'end' });

  if (attempt.session) {
    return (
      <AssessmentRunner
        key={attempt.run}
        kind="diagnostic"
        title="Diagnostic test"
        sub="Answers are shown at the end"
        session={attempt.session}
        storageKey={sessionKeys.diagnostic}
        showKeyboardHints={settings.showKeyboardHints}
        onSave={onSave}
        onExit={() => onNavigate(HUB)}
        onRetry={start}
        onNavigate={onNavigate}
        resultExtra={(record) => {
          const ranked = DOMAINS.map((d) => {
            const [c, t] = record.byDomain[d.id] ?? [0, 1];
            return { d, c, t, pct: percent(c, t) };
          }).sort((a, b) => a.pct - b.pct || b.d.weightPercent - a.d.weightPercent);
          return (
            <section className="card">
              <h2 className="card-title">Suggested study order</h2>
              <p className="card-lead">
                Weakest first, then the biggest share of the exam. Three questions per domain give a
                rough picture, so treat this as a starting point.
              </p>
              <ol className="ranked">
                {ranked.map(({ d, c, t }) => (
                  <li key={d.id}>
                    <DomainMark id={d.id} />
                    <span>
                      <strong>{d.title}</strong>
                      <span>
                        {c} of {t} correct
                      </span>
                    </span>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => onNavigate({ type: 'course', domainId: d.id })}
                    >
                      Study<span className="sr-only"> {d.title}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          );
        }}
      />
    );
  }

  return (
    <div className="page narrow">
      <PageHeader
        title="Diagnostic test"
        sub="Find out what you already know before you plan your study."
        back={{ label: 'Assessments', onClick: () => onNavigate(HUB) }}
      />
      {saved && (
        <ResumeNotice
          saved={saved}
          what="diagnostic test"
          onResume={() => attempt.resume(saved)}
        />
      )}
      <section className="card">
        <ul className="fact-list">
          <li>
            <strong>18 questions</strong> with three from each domain and the AI chapter
          </li>
          <li>
            <strong>No time limit</strong> and most people need about 15 minutes
          </li>
          <li>
            <strong>Results at the end</strong> with a suggested study order
          </li>
        </ul>
        <button className="btn btn-primary btn-lg" onClick={start}>
          Start the diagnostic
        </button>
        {last && (
          <p className="fine-print">
            Last taken on {formatDate(last.date)}: {last.correct} of {last.total} correct.
          </p>
        )}
      </section>
    </div>
  );
};

/* ==================== Mock exam ==================== */

const EXAM_OPTIONS = [
  { size: 25, minutes: 30, name: 'Short', desc: 'A quick check across every domain.' },
  { size: 50, minutes: 60, name: 'Half length', desc: 'A solid benchmark while you study.' },
  {
    size: 100,
    minutes: 120,
    name: 'Full length',
    desc: 'The real exam has 100 to 125 questions in 2 hours. Save this for the final weeks.',
  },
];

export const MockExamView: React.FC<AssessmentViewProps> = ({
  progress,
  settings,
  onSave,
  onNavigate,
}) => {
  const attempt = useAttempt(() => null);
  const [saved] = useState(() => loadSession(sessionKeys.mock));
  const [size, setSize] = useState(50);
  const option = EXAM_OPTIONS.find((o) => o.size === size)!;
  const start = () =>
    attempt.start(buildWeightedExam(option.size), { feedback: 'end', limit: option.minutes * 60 });
  const past = progress.mockAttempts;

  if (attempt.session) {
    return (
      <AssessmentRunner
        key={attempt.run}
        kind="mock"
        title="Mock exam"
        sub="Exam conditions"
        session={attempt.session}
        storageKey={sessionKeys.mock}
        showKeyboardHints={settings.showKeyboardHints}
        onSave={onSave}
        onExit={() => onNavigate(HUB)}
        onRetry={start}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="page narrow">
      <PageHeader
        title="Mock exam"
        sub={`Timed, weighted like the real exam, and scored out of 1000. You need ${PASS_SCORE} to pass.`}
        back={{ label: 'Assessments', onClick: () => onNavigate(HUB) }}
      />
      {saved && (
        <ResumeNotice saved={saved} what="mock exam" onResume={() => attempt.resume(saved)} />
      )}
      <section className="card">
        <fieldset className="choice-list">
          <legend>Choose a length</legend>
          {EXAM_OPTIONS.map((o) => (
            <label key={o.size}>
              <input
                type="radio"
                name="exam-size"
                checked={size === o.size}
                onChange={() => setSize(o.size)}
              />
              <span>
                <strong>
                  {o.name}: {o.size} questions in{' '}
                  {o.minutes === 30 ? '30 minutes' : o.minutes === 60 ? '1 hour' : '2 hours'}
                </strong>
                <span>{o.desc}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <button className="btn btn-primary btn-lg" onClick={start}>
          Start the exam
        </button>
        <p className="fine-print">
          {saved && 'Starting a new exam replaces the unfinished one. '}
          The real exam is adaptive and also uses other item types. This one keeps a fixed set of
          multiple-choice questions, so read your score as a guide.
        </p>
      </section>

      {past.length > 0 && (
        <section className="card">
          <h2 className="card-title">Your scores</h2>
          {past.length > 1 && <ScoreTrend attempts={past} />}
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Score</th>
                <th scope="col">Correct</th>
                <th scope="col">Time</th>
              </tr>
            </thead>
            <tbody>
              {past.map((a) => (
                <tr key={a.id}>
                  <td>{formatDate(a.date)}</td>
                  <td>
                    <strong>{a.scaledScore}</strong> {a.passed ? 'Pass' : 'Below pass'}
                  </td>
                  <td>
                    {a.correctCount} of {a.totalQuestions}
                  </td>
                  <td>{formatDuration(a.durationSec)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
};

/* ==================== Custom test ==================== */

type Source = 'all' | 'unseen' | 'missed';

export const CustomTestView: React.FC<AssessmentViewProps> = ({
  progress,
  settings,
  onSave,
  onNavigate,
}) => {
  const attempt = useAttempt(() => null);
  const [saved] = useState(() => loadSession(sessionKeys.custom));
  const [domains, setDomains] = useState<DomainId[]>(DOMAINS.map((d) => d.id));
  const [source, setSource] = useState<Source>('all');
  const [count, setCount] = useState(20);
  const [feedback, setFeedback] = useState(settings.quizFeedbackMode);
  const [timed, setTimed] = useState<'no' | 'yes'>('no');

  const matches = (q: AssessQuestion, from: Source) => {
    const stat = progress.questionStats[q.id];
    if (!domains.includes(q.domainId)) return false;
    if (from === 'unseen') return !stat;
    if (from === 'missed') return progress.missedQuestionIds.includes(q.id);
    return true;
  };
  const pool = BANK.filter((q) => matches(q, source));
  const actual = Math.min(count, pool.length);
  const start = () =>
    attempt.start(shuffle(pool).slice(0, actual), {
      feedback,
      // The pace of the real exam: 100 questions in 120 minutes
      limit: timed === 'yes' ? actual * 72 : undefined,
    });

  if (attempt.session) {
    return (
      <AssessmentRunner
        key={attempt.run}
        kind="custom"
        title="Custom test"
        session={attempt.session}
        storageKey={sessionKeys.custom}
        showKeyboardHints={settings.showKeyboardHints}
        onSave={onSave}
        onExit={() => onNavigate(HUB)}
        onRetry={attempt.clear}
        onNavigate={onNavigate}
      />
    );
  }

  const toggle = (id: DomainId) =>
    setDomains((list) => (list.includes(id) ? list.filter((d) => d !== id) : [...list, id]));

  return (
    <div className="page narrow">
      <PageHeader
        title="Custom test"
        sub={`Build a test from the ${BANK.length} questions in the bank.`}
        back={{ label: 'Assessments', onClick: () => onNavigate(HUB) }}
      />
      {saved && (
        <ResumeNotice saved={saved} what="custom test" onResume={() => attempt.resume(saved)} />
      )}
      <section className="card form">
        <fieldset className="check-grid">
          <legend>Domains</legend>
          {DOMAINS.map((d) => (
            <label key={d.id}>
              <input
                type="checkbox"
                checked={domains.includes(d.id)}
                onChange={() => toggle(d.id)}
              />
              <span>{d.title}</span>
            </label>
          ))}
        </fieldset>

        <div className="field">
          <h2>Questions to include</h2>
          <Segmented
            label="Questions to include"
            value={source}
            onChange={setSource}
            options={(
              [
                ['all', 'All'],
                ['unseen', 'Not seen yet'],
                ['missed', 'My mistakes'],
              ] as Array<[Source, string]>
            ).map(([id, label]) => {
              const n = BANK.filter((q) => matches(q, id)).length;
              return { id, label: `${label} (${n})` };
            })}
          />
        </div>

        <div className="field">
          <h2>How many</h2>
          <Segmented
            label="How many questions"
            value={count}
            onChange={setCount}
            options={[10, 20, 30, 50].map((n) => ({ id: n, label: n }))}
          />
        </div>

        <div className="field">
          <h2>Show answers</h2>
          <Segmented
            label="When to show answers"
            value={feedback}
            onChange={setFeedback}
            options={[
              { id: 'immediate', label: 'After each question' },
              { id: 'end', label: 'At the end' },
            ]}
          />
        </div>

        <div className="field">
          <h2>Time limit</h2>
          <Segmented
            label="Time limit"
            value={timed}
            onChange={setTimed}
            options={[
              { id: 'no', label: 'None' },
              { id: 'yes', label: 'Exam pace, 72 s each' },
            ]}
          />
        </div>

        <div>
          <button className="btn btn-primary btn-lg" disabled={actual === 0} onClick={start}>
            {actual === 0 ? 'No questions match' : `Start with ${questionsLabel(actual)}`}
          </button>
          {actual === 0 && (
            <p className="fine-print">
              {domains.length === 0
                ? 'Choose at least one domain.'
                : 'Choose more domains or a different set of questions.'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

/* ==================== True or false ==================== */

export const FactsView: React.FC<AssessmentViewProps> = ({
  progress,
  settings,
  onSave,
  onNavigate,
}) => {
  const attempt = useAttempt(() => null);
  const [saved] = useState(() => loadSession(sessionKeys.facts));
  const [domain, setDomain] = useState<DomainId | 'all'>('all');
  const pool = STATEMENTS.filter((q) => domain === 'all' || q.domainId === domain);
  const n = Math.min(12, pool.length);
  const start = () => attempt.start(shuffle(pool).slice(0, n), { feedback: 'immediate' });
  const last = progress.assessments.find((a) => a.kind === 'facts');

  if (attempt.session) {
    return (
      <AssessmentRunner
        key={attempt.run}
        kind="facts"
        title="True or false"
        session={attempt.session}
        storageKey={sessionKeys.facts}
        showKeyboardHints={settings.showKeyboardHints}
        onSave={onSave}
        onExit={() => onNavigate(HUB)}
        onRetry={start}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="page narrow">
      <PageHeader
        title="True or false"
        sub="Short statements about the points people most often mix up."
        back={{ label: 'Assessments', onClick: () => onNavigate(HUB) }}
      />
      {saved && (
        <ResumeNotice
          saved={saved}
          what="true or false round"
          onResume={() => attempt.resume(saved)}
        />
      )}
      <section className="card form">
        <DomainFilter value={domain} onChange={setDomain} />
        <div>
          <button className="btn btn-primary btn-lg" onClick={start}>
            Start with {plural(n, 'statement')}
          </button>
          {last && (
            <p className="fine-print">
              Last round on {formatDate(last.date)}: {last.correct} of {last.total} correct.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

/* ==================== Case studies ==================== */

const CaseMaterial: React.FC<{ study: CaseStudy }> = ({ study }) => (
  <article className="card case-material">
    <h2>{study.title}</h2>
    {study.background.map((p) => (
      <p key={p}>{p}</p>
    ))}
    {study.exhibits.map((ex) => (
      <section key={ex.title}>
        <h3>{ex.title}</h3>
        {ex.text?.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {ex.table && (
          <div className="table-wrap" tabIndex={0} role="region" aria-label={ex.title}>
            <table className="data-table">
              <thead>
                <tr>
                  {ex.table.headers.map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ex.table.rows.map((row) => (
                  <tr key={row.join()}>
                    {row.map((cell, i) => (
                      <td key={i}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {ex.log && (
          <pre className="log" tabIndex={0} role="region" aria-label={ex.title}>
            {ex.log.join('\n')}
          </pre>
        )}
      </section>
    ))}
  </article>
);

const CaseRunner: React.FC<AssessmentViewProps & { study: CaseStudy }> = ({
  study,
  settings,
  onSave,
  onNavigate,
}) => {
  const key = sessionKeys.caseStudy(study.id);
  const attempt = useAttempt(
    () => loadSession(key) ?? newSession(study.questions, { feedback: 'immediate' }),
  );
  const material = useMemo(() => <CaseMaterial study={study} />, [study]);
  return (
    <AssessmentRunner
      key={attempt.run}
      kind="case"
      refId={study.id}
      title={study.title}
      sub={domainLabel(study.domainId)}
      session={attempt.session!}
      storageKey={key}
      showKeyboardHints={false}
      exhibits={material}
      onSave={onSave}
      onExit={() => onNavigate({ type: 'cases' })}
      exitLabel="Back to case studies"
      onRetry={() => attempt.start(study.questions, { feedback: 'immediate' })}
      onNavigate={onNavigate}
    />
  );
};

/** Best result so far for one case study or exercise */
export const bestResult = (progress: StudyProgress, refId: string) =>
  progress.assessments
    .filter((a) => a.refId === refId)
    .sort((a, b) => b.correct / b.total - a.correct / a.total)
    .at(0);

export const CasesView: React.FC<AssessmentViewProps & { id?: string }> = (props) => {
  const { id, progress, onNavigate } = props;
  const study = CASES.find((c) => c.id === id);
  if (study) return <CaseRunner key={study.id} {...props} study={study} />;

  return (
    <div className="page narrow">
      <PageHeader
        title="Case studies"
        sub="Read a short situation with its evidence, then answer four questions about it."
        back={{ label: 'Assessments', onClick: () => onNavigate(HUB) }}
      />
      <ul className="row-list card">
        {CASES.map((c) => {
          const best = bestResult(progress, c.id);
          return (
            <li key={c.id}>
              <button onClick={() => onNavigate({ type: 'cases', id: c.id })}>
                <DomainMark id={c.domainId} done={best?.correct === best?.total && Boolean(best)} />
                <span className="row-main">
                  <strong>{c.title}</strong>
                  <span>{c.summary}</span>
                </span>
                <span className="row-side">
                  {best ? `Best ${best.correct} of ${best.total}` : 'Not started'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="fine-print">All organizations and people in the cases are fictional.</p>
    </div>
  );
};
