import React, { useState, useEffect } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Layers,
  LayoutGrid,
  Menu,
  Moon,
  Play,
  Search,
  Settings,
  Sun,
  Target,
  X,
  Zap,
} from 'lucide-react';
import {
  DOMAINS,
  DOMAIN_MAP,
  FLASHCARDS,
  TOTAL_PRACTICE_COUNT,
  TOTAL_REELS_COUNT,
} from './data';
import { calculateStreak, todayISO, useStudyStore } from './store/useStudyStore';
import { ReelsViewer } from './components/ReelsViewer';
import { PracticeQuizView } from './components/PracticeQuizView';
import { MockExamView } from './components/MockExamView';
import { FlashcardsView } from './components/FlashcardsView';
import { CramHubView } from './components/CramHubView';
import { SavedAndWeakSpotsView } from './components/SavedAndWeakSpotsView';
import { SearchModal, SettingsModal } from './components/Modals';
import type { AppView, DomainId } from './types';

/** Custom product mark: geometric shield + blueprint grid in cobalt & ink */
const ProductMark: React.FC = () => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 26 26"
    fill="none"
    aria-hidden="true"
    style={{ flexShrink: 0 }}
  >
    <path
      d="M13 2.5L22 6V12.8C22 18.1 18.2 21.9 13 23.5C7.8 21.9 4 18.1 4 12.8V6L13 2.5Z"
      stroke="var(--ink)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M13 6.2V19.6M7.6 11.5H18.4"
      stroke="var(--brand)"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <circle cx="13" cy="11.5" r="2.2" fill="var(--brand)" />
  </svg>
);

export const App: React.FC = () => {
  const store = useStudyStore();
  const [view, setView] = useState<AppView>({ type: 'hub' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [expandedObj, setExpandedObj] = useState<Partial<Record<DomainId, boolean>>>({});

  // Global Cmd/Ctrl + K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape' && mobileNavOpen) {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileNavOpen]);

  const toggleQuickTheme = () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    store.updateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  const openReel = (domainId: DomainId, initialIndex?: number) => {
    const savedIndex = store.progress.lastReelByDomain[domainId] ?? 0;
    setMobileNavOpen(false);
    setView({
      type: 'reels',
      domainId,
      initialIndex: initialIndex !== undefined ? initialIndex : savedIndex,
    });
  };

  // Dedicated Full-Screen / Sub-Views
  if (view.type === 'reels') {
    const domain = DOMAIN_MAP[view.domainId];
    return (
      <ReelsViewer
        domain={domain}
        initialIndex={view.initialIndex}
        settings={store.settings}
        completedReels={store.progress.completedReels}
        bookmarkedReels={store.progress.bookmarkedReels}
        onRecordPosition={(idx) => store.recordLastReelPosition(domain.id, idx)}
        onMarkSeen={(idx, reelId) => store.markReelSeen(domain.id, idx, reelId)}
        onToggleCompleted={store.toggleReelCompleted}
        onToggleBookmark={store.toggleBookmark}
        onExit={() => setView({ type: 'hub' })}
        onStartPractice={() => setView({ type: 'practice', domainId: domain.id })}
      />
    );
  }

  if (view.type === 'practice') {
    const domain = DOMAIN_MAP[view.domainId];
    return (
      <PracticeQuizView
        domain={domain}
        settings={store.settings}
        onExit={() => setView({ type: 'hub' })}
        onOpenReels={(reelIdx) => openReel(domain.id, reelIdx)}
        onFinish={(score, missed, correct) =>
          store.recordQuizResult(domain.id, score, missed, correct)
        }
      />
    );
  }

  if (view.type === 'mock-exam') {
    return (
      <MockExamView
        pastAttempts={store.progress.mockAttempts}
        onExit={() => setView({ type: 'hub' })}
        onJumpToReel={(domainId, idx) => openReel(domainId, idx)}
        onComplete={store.recordMockAttempt}
      />
    );
  }

  if (view.type === 'flashcards') {
    return (
      <FlashcardsView
        initialDomain={view.initialDomain}
        masteredIds={store.progress.masteredFlashcards}
        onToggleMastered={store.toggleFlashcardMastered}
        onExit={() => setView({ type: 'hub' })}
      />
    );
  }

  if (view.type === 'cram') {
    return (
      <CramHubView
        onExit={() => setView({ type: 'hub' })}
        onJumpToReel={(domainId, idx) => openReel(domainId, idx)}
      />
    );
  }

  if (view.type === 'saved') {
    return (
      <SavedAndWeakSpotsView
        missedQuestionIds={store.progress.missedQuestionIds}
        bookmarkedReels={store.progress.bookmarkedReels}
        onResolveMissed={store.resolveMissedQuestion}
        onRemoveBookmark={store.toggleBookmark}
        onJumpToReel={(domainId, idx) => openReel(domainId, idx)}
        onExit={() => setView({ type: 'hub' })}
      />
    );
  }

  // ==================== HUB REAL COMPUTED METRICS ====================
  const totalReelsDone = store.progress.completedReels.length;
  const reelsPct = Math.round((totalReelsDone / TOTAL_REELS_COUNT) * 100);
  const quizBestSum = DOMAINS.reduce(
    (sum, d) => sum + (store.progress.quizRecords[d.id]?.bestScore ?? 0),
    0
  );
  const quizPct = Math.round((quizBestSum / TOTAL_PRACTICE_COUNT) * 100);

  // Per-domain combined progress (50% reels + 50% practice MCQ best score) for Exam Blueprint Strip
  const domainStats = DOMAINS.map((d) => {
    const doneReels = d.reels.filter((r) => store.progress.completedReels.includes(r.id)).length;
    const reelRatio = doneReels / d.reels.length;
    const bestQuiz = store.progress.quizRecords[d.id]?.bestScore ?? 0;
    const quizRatio = bestQuiz / d.practiceQuestions.length;
    const combinedPct = Math.round(((reelRatio + quizRatio) / 2) * 100);
    return {
      domain: d,
      doneReels,
      reelPct: Math.round(reelRatio * 100),
      bestQuiz,
      combinedPct,
    };
  });

  const totalWeight = DOMAINS.reduce((sum, d) => sum + d.weightPercent, 0);
  const weightedReadiness = Math.round(
    domainStats.reduce((sum, s) => sum + s.combinedPct * s.domain.weightPercent, 0) / totalWeight
  );

  const streak = calculateStreak(store.progress.studyDates);
  const currentLocalDay = todayISO();
  const todayReels =
    store.progress.reelsViewedToday.date === currentLocalDay
      ? store.progress.reelsViewedToday.ids
        ? store.progress.reelsViewedToday.ids.length
        : store.progress.reelsViewedToday.count
      : 0;

  // Smart next domain (first domain with unfinished reels, or lowest weighted readiness)
  const nextDomain =
    DOMAINS.find((d) => d.reels.some((r) => !store.progress.completedReels.includes(r.id))) ??
    DOMAINS[0];

  const lowestHeavyDomain = [...domainStats].sort(
    (a, b) => a.combinedPct - b.combinedPct || b.domain.weightPercent - a.domain.weightPercent
  )[0];

  const oneFinding =
    totalReelsDone === 0 && quizBestSum === 0
      ? `0 of ${TOTAL_REELS_COUNT} reels studied and 0 of ${TOTAL_PRACTICE_COUNT} practice MCQs scored — start with Domain 1 (24% of the exam).`
      : store.progress.missedQuestionIds.length > 0
        ? `${store.progress.missedQuestionIds.length} missed question${store.progress.missedQuestionIds.length === 1 ? '' : 's'} queued in Weak spots; ${lowestHeavyDomain.domain.shortLabel} (${lowestHeavyDomain.domain.examWeight}) is at ${lowestHeavyDomain.combinedPct}% readiness.`
        : `${lowestHeavyDomain.domain.shortLabel} (${lowestHeavyDomain.domain.examWeight}) has the largest remaining gap at ${lowestHeavyDomain.combinedPct}% readiness.`;

  const isDarkTheme =
    store.settings.theme === 'dark' ||
    (store.settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const renderSidebarContents = (closeOnSelect?: boolean) => (
    <>
      <button
        className="sidebar-brand"
        onClick={() => {
          setView({ type: 'hub' });
          if (closeOnSelect) setMobileNavOpen(false);
        }}
      >
        <ProductMark />
        <div>
          <div className="sidebar-brand-name">CC Field Guide</div>
          <div className="sidebar-brand-scope">ISC2 CC · 2nd Ed.</div>
        </div>
      </button>

      <button
        className="sidebar-search"
        onClick={() => {
          setSearchOpen(true);
          if (closeOnSelect) setMobileNavOpen(false);
        }}
        aria-label="Search study content"
      >
        <span className="sidebar-search-left">
          <Search size={14} />
          <span>Search…</span>
        </span>
        <span className="kbd-chip" style={{ whiteSpace: 'nowrap' }}>Ctrl K</span>
      </button>

      <nav className="sidebar-nav" aria-label="Primary navigation">
        <button
          className="nav-row active"
          onClick={() => {
            setView({ type: 'hub' });
            if (closeOnSelect) setMobileNavOpen(false);
          }}
        >
          <span className="nav-row-left">
            <LayoutGrid size={16} />
            <span>Overview</span>
          </span>
        </button>

        <button
          className="nav-row"
          onClick={() => {
            setView({ type: 'mock-exam' });
            if (closeOnSelect) setMobileNavOpen(false);
          }}
        >
          <span className="nav-row-left">
            <Target size={16} />
            <span>Mock exam</span>
          </span>
        </button>

        <button
          className="nav-row"
          onClick={() => {
            setView({ type: 'flashcards', initialDomain: 'all' });
            if (closeOnSelect) setMobileNavOpen(false);
          }}
        >
          <span className="nav-row-left">
            <Layers size={16} />
            <span>Flashcards</span>
          </span>
          <span className="nav-weight-meta">
            {store.progress.masteredFlashcards.length}/{FLASHCARDS.length}
          </span>
        </button>

        <button
          className="nav-row"
          onClick={() => {
            setView({ type: 'cram' });
            if (closeOnSelect) setMobileNavOpen(false);
          }}
        >
          <span className="nav-row-left">
            <Zap size={16} />
            <span>Exam cram</span>
          </span>
        </button>

        <button
          className="nav-row"
          onClick={() => {
            setView({ type: 'saved' });
            if (closeOnSelect) setMobileNavOpen(false);
          }}
        >
          <span className="nav-row-left">
            <Bookmark size={16} />
            <span>Weak spots</span>
          </span>
          {store.progress.missedQuestionIds.length > 0 && (
            <span className="nav-count-badge">{store.progress.missedQuestionIds.length}</span>
          )}
        </button>
      </nav>

      <div className="sidebar-group-label">Study domains</div>
      <nav className="sidebar-nav" aria-label="Jump to domain reels">
        {DOMAINS.map((d) => (
          <button key={d.id} className="nav-row" onClick={() => openReel(d.id)}>
            <span className="nav-row-left">
              <BookOpen size={15} />
              <span>{d.shortLabel}</span>
            </span>
            <span className="nav-weight-meta">
              {d.id === 'ai' ? 'All' : `${d.weightPercent}%`}
            </span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="nav-row" onClick={toggleQuickTheme}>
          <span className="nav-row-left">
            {isDarkTheme ? <Sun size={16} /> : <Moon size={16} />}
            <span>{isDarkTheme ? 'Light mode' : 'Dark mode'}</span>
          </span>
        </button>
        <button
          className="nav-row"
          onClick={() => {
            setSettingsOpen(true);
            if (closeOnSelect) setMobileNavOpen(false);
          }}
        >
          <span className="nav-row-left">
            <Settings size={16} />
            <span>Settings</span>
          </span>
        </button>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      {/* Desktop Open-Plane Sidebar */}
      <aside className="app-sidebar">{renderSidebarContents(false)}</aside>

      {/* Mobile Folded Top Bar (<=1024px) */}
      <header className="mobile-topbar">
        <div className="mobile-topbar-left">
          <button
            className="icon-btn"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={18} />
          </button>
          <ProductMark />
          <span className="sidebar-brand-name">CC Field Guide</span>
        </div>
        <div className="mobile-topbar-right">
          <button
            className="icon-btn"
            onClick={() => setSearchOpen(true)}
            aria-label="Search study content"
          >
            <Search size={17} />
          </button>
          <button
            className="icon-btn"
            onClick={toggleQuickTheme}
            aria-label="Toggle theme"
          >
            {isDarkTheme ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            className="icon-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings"
          >
            <Settings size={17} />
          </button>
        </div>
      </header>

      {/* Fluid Main Canvas */}
      <main className="app-canvas">
        <div className="canvas-inner">
          {store.storageError && (
            <div
              role="alert"
              style={{
                marginBottom: '16px',
                padding: '10px 14px',
                borderRadius: '6px',
                background: 'var(--warn-soft)',
                border: '1px solid var(--warn-border)',
                color: 'var(--warn)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
                fontSize: '0.84rem',
              }}
            >
              <span>
                Browser storage is unavailable or full. Open Settings to export a JSON backup.
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn-outline btn-sm" onClick={() => setSettingsOpen(true)}>
                  Settings
                </button>
                <button className="btn btn-ghost btn-sm" onClick={store.dismissStorageError}>
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Page Title Row (Noun H1 @ 24px + Real Finding + 1 Primary Action) */}
          <div className="page-header">
            <div>
              <h1 className="page-title">Exam readiness</h1>
              <p className="page-finding">{oneFinding}</p>
            </div>
            <div className="page-header-actions">
              <button className="btn btn-primary" onClick={() => openReel(nextDomain.id)}>
                <Play size={14} fill="currentColor" />
                <span>
                  {totalReelsDone > 0
                    ? `Resume ${nextDomain.shortLabel}`
                    : 'Start Domain 1 reels'}
                </span>
              </button>
              <button className="btn btn-outline" onClick={() => setView({ type: 'mock-exam' })}>
                Mock exam
              </button>
            </div>
          </div>

          {/* Divided 4-KPI Ledger Strip (Zero Icons in Circles, Zero Nested Cards) */}
          <section className="kpi-strip" aria-label="Study metrics summary">
            <div className="kpi-cell">
              <div className="kpi-label">Weighted readiness</div>
              <div className="kpi-value lead">
                {weightedReadiness}
                <span className="kpi-unit">%</span>
              </div>
              <div
                className={`kpi-sub ${
                  weightedReadiness >= 70 ? 'positive' : ''
                }`}
              >
                {weightedReadiness >= 70
                  ? 'Above 70% pass target'
                  : 'Pass target 70% (700/1000)'}
              </div>
            </div>

            <div className="kpi-cell">
              <div className="kpi-label">Reels studied</div>
              <div className="kpi-value">
                {totalReelsDone}
                <span className="kpi-unit">/ {TOTAL_REELS_COUNT}</span>
              </div>
              <div className="kpi-sub">{reelsPct}% of curriculum</div>
            </div>

            <div className="kpi-cell">
              <div className="kpi-label">Practice MCQs</div>
              <div className="kpi-value">
                {quizBestSum}
                <span className="kpi-unit">/ {TOTAL_PRACTICE_COUNT}</span>
              </div>
              <div className="kpi-sub">{quizPct}% best score total</div>
            </div>

            <div className="kpi-cell">
              <div className="kpi-label">Daily goal</div>
              <div className="kpi-value">
                {todayReels}
                <span className="kpi-unit">/ {store.settings.dailyGoalReels}</span>
              </div>
              <div className="kpi-sub">
                {streak > 0 ? `${streak}-day streak` : '0-day streak'}
              </div>
            </div>
          </section>

          {/* Signature Element: ISC2 CC Exam Blueprint Coverage Strip */}
          <section className="blueprint-card" aria-label="ISC2 CC exam blueprint coverage">
            <div className="blueprint-header">
              <h2 className="blueprint-title">ISC2 CC exam blueprint coverage</h2>
              <span className="blueprint-meta">
                100–125 exam questions · 2 hours · 700/1000 pass mark
              </span>
            </div>

            <div className="blueprint-segments">
              {domainStats.map(({ domain, combinedPct }) => {
                const isNextFocus = domain.id === lowestHeavyDomain.domain.id;
                return (
                  <button
                    key={domain.id}
                    className="blueprint-seg"
                    style={{ flex: Math.max(domain.weightPercent, 10) }}
                    onClick={() => openReel(domain.id)}
                    title={`Open ${domain.shortLabel}: ${domain.title} (${combinedPct}% ready)`}
                  >
                    <div
                      className={`blueprint-seg-track ${isNextFocus ? 'active-focus' : ''}`}
                    >
                      <div
                        className="blueprint-seg-fill"
                        style={{
                          width: `${combinedPct > 0 ? Math.max(combinedPct, 4) : isNextFocus ? 4 : 0}%`,
                        }}
                      />
                      <span className="blueprint-seg-pass-tick" aria-hidden="true" />
                    </div>
                    <div className="blueprint-seg-caption">
                      <strong>
                        {domain.id === 'ai' ? 'AI · Cross' : `D${domain.id.slice(1)} · ${domain.weightPercent}%`}
                      </strong>
                      <span>
                        {combinedPct}% ready{isNextFocus ? ' · Next' : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="blueprint-legend">
              <div className="blueprint-legend-items">
                <span className="legend-swatch">
                  <span className="swatch-box filled" /> Studied &amp; tested coverage
                </span>
                <span className="legend-swatch">
                  <span className="swatch-box empty" /> Remaining
                </span>
                <span className="legend-swatch">
                  <span className="swatch-tick" /> 70% pass mark
                </span>
              </div>
              <span>Click any domain segment to open its reels</span>
            </div>
          </section>

          {/* THE 6 STUDY DOMAINS (SEPARATE LEARNING REELS + PRACTICE QUESTIONS UNDERNEATH EACH) */}
          <div className="section-header">
            <h2 className="section-heading">Study domains</h2>
            <span className="section-meta">
              Open learning reels to study, then take the 15-MCQ test directly below
            </span>
          </div>

          <section className="domains-grid">
            {domainStats.map(({ domain, doneReels, reelPct }) => {
              const lastIdx = store.progress.lastReelByDomain[domain.id];
              const quizRec = store.progress.quizRecords[domain.id];
              const objOpen = Boolean(expandedObj[domain.id]);

              return (
                <article key={domain.id} className="domain-module">
                  <div className="domain-module-top">
                    <div className="domain-top-meta">
                      <span className="domain-label-tag">{domain.shortLabel}</span>
                      <span className="domain-weight">
                        {domain.examWeight} · {domain.bookPages}
                      </span>
                    </div>

                    <h3 className="domain-title">{domain.title}</h3>
                    <p className="domain-sub">{domain.subtitle}</p>

                    <button
                      className="domain-obj-toggle"
                      aria-expanded={objOpen}
                      onClick={() =>
                        setExpandedObj((prev) => ({
                          ...prev,
                          [domain.id]: !prev[domain.id],
                        }))
                      }
                    >
                      <span>
                        {domain.objectives.length} exam objective
                        {domain.objectives.length === 1 ? '' : 's'}
                      </span>
                      {objOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>

                    {objOpen && (
                      <ul className="domain-obj-list">
                        {domain.objectives.map((obj) => (
                          <li key={obj}>{obj}</li>
                        ))}
                      </ul>
                    )}

                    <div className="progress-row">
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${reelPct}%` }} />
                      </div>
                      <span className="progress-label">
                        {doneReels}/{domain.reels.length} reels
                      </span>
                    </div>
                  </div>

                  {/* Separate Learning Reels + Practice Questions rows */}
                  <div className="domain-actions-stack">
                    <button
                      className="domain-action-row"
                      onClick={() => openReel(domain.id)}
                    >
                      <div className="action-left">
                        <BookOpen size={16} className="action-plain-icon" />
                        <div>
                          <div className="action-title">
                            {domain.shortLabel} learning reels
                          </div>
                          <div className="action-meta">
                            {domain.reels.length} vertical reels ·{' '}
                            {lastIdx !== undefined && lastIdx > 0
                              ? `Resume at reel ${lastIdx + 1}`
                              : 'Scroll through full chapter notes'}
                          </div>
                        </div>
                      </div>
                      <div className="action-right">
                        <span className="score-pill neutral">Reels</span>
                        <ChevronRight size={16} className="action-plain-icon" />
                      </div>
                    </button>

                    <button
                      className="domain-action-row"
                      onClick={() => setView({ type: 'practice', domainId: domain.id })}
                    >
                      <div className="action-left">
                        <ClipboardCheck size={16} className="action-plain-icon" />
                        <div>
                          <div className="action-title">Practice questions</div>
                          <div className="action-meta">
                            {domain.practiceQuestions.length} MCQs ·{' '}
                            {quizRec
                              ? `Last ${quizRec.lastScore}/15 · ${quizRec.attempts} attempt${quizRec.attempts > 1 ? 's' : ''}`
                              : 'Test yourself after finishing reels'}
                          </div>
                        </div>
                      </div>
                      <div className="action-right">
                        {quizRec ? (
                          <span
                            className={`score-pill ${quizRec.bestScore >= 11 ? '' : 'neutral'}`}
                          >
                            Best {quizRec.bestScore}/15
                          </span>
                        ) : (
                          <span className="score-pill neutral">15 MCQs</span>
                        )}
                        <ChevronRight size={16} className="action-plain-icon" />
                      </div>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>

          {/* EXAM PREPARATION TOOLKIT (Divided 4-Column Flat Strip) */}
          <div className="section-header">
            <h2 className="section-heading">Exam preparation toolkit</h2>
            <span className="section-meta">
              Dedicated review tools for timing, recall, and missed questions
            </span>
          </div>

          <section className="tools-grid">
            <button
              className="tool-card"
              aria-label="Mock exam simulator"
              onClick={() => setView({ type: 'mock-exam' })}
            >
              <div>
                <div className="tool-title-row">
                  <Target size={16} className="tool-inline-icon" />
                  <h3 className="tool-title">Mock exam simulator</h3>
                </div>
                <p className="tool-desc">
                  Timed 25, 50, or 90-question weighted exams graded on the 1000-point ISC2 scale.
                </p>
              </div>
              <div className="tool-footer">
                <span>
                  {store.progress.mockAttempts.length > 0
                    ? `Best ${Math.max(...store.progress.mockAttempts.map((a) => a.scaledScore))}/1000`
                    : 'Open simulator'}
                </span>
                <ChevronRight size={15} className="action-plain-icon" />
              </div>
            </button>

            <button
              className="tool-card"
              aria-label="Active recall flashcards"
              onClick={() => setView({ type: 'flashcards', initialDomain: 'all' })}
            >
              <div>
                <div className="tool-title-row">
                  <Layers size={16} className="tool-inline-icon" />
                  <h3 className="tool-title">Active recall flashcards</h3>
                </div>
                <p className="tool-desc">
                  Flip-card deck covering acronyms, privacy frameworks, ports, crypto, and AI terms.
                </p>
              </div>
              <div className="tool-footer">
                <span>
                  {store.progress.masteredFlashcards.length}/{FLASHCARDS.length} mastered
                </span>
                <ChevronRight size={15} className="action-plain-icon" />
              </div>
            </button>

            <button
              className="tool-card"
              aria-label="Exam cram and cheat sheets"
              onClick={() => setView({ type: 'cram' })}
            >
              <div>
                <div className="tool-title-row">
                  <Zap size={16} className="tool-inline-icon" />
                  <h3 className="tool-title">Exam cram &amp; cheat sheets</h3>
                </div>
                <p className="tool-desc">
                  All exam traps, memory hooks, know-cold lists, ports, and framework comparisons.
                </p>
              </div>
              <div className="tool-footer">
                <span>Open cram vault</span>
                <ChevronRight size={15} className="action-plain-icon" />
              </div>
            </button>

            <button
              className="tool-card"
              aria-label="Weak spots and saved reels"
              onClick={() => setView({ type: 'saved' })}
            >
              <div>
                <div className="tool-title-row">
                  <Bookmark size={16} className="tool-inline-icon" />
                  <h3 className="tool-title">Weak spots &amp; saved reels</h3>
                </div>
                <p className="tool-desc">
                  Re-drill missed questions from quizzes and mock exams alongside bookmarked reels.
                </p>
              </div>
              <div className="tool-footer">
                <span>
                  {store.progress.missedQuestionIds.length} weak ·{' '}
                  {store.progress.bookmarkedReels.length} saved
                </span>
                <ChevronRight size={15} className="action-plain-icon" />
              </div>
            </button>
          </section>
        </div>
      </main>

      {/* Mobile Slide-Out Navigation Sheet */}
      {mobileNavOpen && (
        <div className="mobile-toc-drawer" onClick={() => setMobileNavOpen(false)}>
          <div
            className="mobile-toc-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            style={{ padding: '14px 12px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px' }}>
              <button
                className="icon-btn"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={16} />
              </button>
            </div>
            {renderSidebarContents(true)}
          </div>
        </div>
      )}

      {/* Modals */}
      {settingsOpen && (
        <SettingsModal
          settings={store.settings}
          onUpdate={store.updateSettings}
          onExport={store.exportData}
          onImport={store.importData}
          onResetProgress={store.resetProgress}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {searchOpen && (
        <SearchModal
          onSelect={(domainId, idx) => openReel(domainId, idx)}
          onClose={() => setSearchOpen(false)}
        />
      )}
    </div>
  );
};

export default App;
