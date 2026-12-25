import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Moon, Search, Settings, Sun } from 'lucide-react';
import { DOMAIN_MAP } from './data';
import { useHashView, viewToHash } from './hooks/useHashView';
import { useStudyStore } from './store/useStudyStore';
import { BottomTabs, ProductMark, Sidebar } from './components/Navigation';
import { HubView } from './components/HubView';
import { ReelsViewer } from './components/ReelsViewer';
import { PracticeQuizView } from './components/PracticeQuizView';
import { MockExamView } from './components/MockExamView';
import { FlashcardsView } from './components/FlashcardsView';
import { CramHubView } from './components/CramHubView';
import { SavedAndWeakSpotsView } from './components/SavedAndWeakSpotsView';
import { SearchModal, SettingsModal } from './components/Modals';
import type { AppView, DomainId } from './types';

const VIEW_TITLES: Record<AppView['type'], string> = {
  hub: 'Learn',
  reels: 'Reels',
  practice: 'Practice quiz',
  'mock-exam': 'Mock exam',
  flashcards: 'Flashcards',
  cram: 'Exam cram',
  saved: 'Weak spots',
};

export const App: React.FC = () => {
  const store = useStudyStore();
  const [view, setView] = useHashView();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [examRunning, setExamRunning] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const previousType = useRef(view.type);
  const hubScroll = useRef(0);

  // Reels, quizzes and a running exam hide the navigation so nothing competes with the task
  const focusMode =
    view.type === 'reels' || view.type === 'practice' || (view.type === 'mock-exam' && examRunning);

  // Global Cmd/Ctrl + K search shortcut
  useEffect(() => {
    if (focusMode) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSettingsOpen(false);
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode]);

  // Remember how far down the hub the learner was, so leaving a lesson returns them there
  useEffect(() => {
    if (view.type !== 'hub') return;
    const onScroll = () => {
      hubScroll.current = window.scrollY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [view.type]);

  useLayoutEffect(() => {
    const from = previousType.current;
    previousType.current = view.type;
    document.title = `${VIEW_TITLES[view.type]} | CC Field Guide`;
    if (from === view.type) return;
    const backFromLesson = view.type === 'hub' && (from === 'reels' || from === 'practice');
    window.scrollTo(0, backFromLesson ? hubScroll.current : 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [view.type]);

  const isDarkTheme =
    store.settings.theme === 'dark' ||
    (store.settings.theme === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = () => store.updateSettings({ theme: isDarkTheme ? 'light' : 'dark' });
  const goHub = () => setView({ type: 'hub' });
  const openReel = (domainId: DomainId, index?: number) =>
    setView({
      type: 'reels',
      domainId,
      initialIndex: index ?? store.progress.lastReelByDomain[domainId] ?? 0,
    });

  const renderView = () => {
    switch (view.type) {
      case 'reels': {
        const domain = DOMAIN_MAP[view.domainId];
        const startIndex = view.initialIndex ?? store.progress.lastReelByDomain[domain.id] ?? 0;
        return (
          <ReelsViewer
            key={`${domain.id}-${view.initialIndex ?? 'resume'}`}
            domain={domain}
            initialIndex={startIndex}
            settings={store.settings}
            completedReels={store.progress.completedReels}
            bookmarkedReels={store.progress.bookmarkedReels}
            onRecordPosition={(idx) => {
              store.recordLastReelPosition(domain.id, idx);
              window.history.replaceState(
                null,
                '',
                viewToHash({ type: 'reels', domainId: domain.id, initialIndex: idx }),
              );
            }}
            onMarkSeen={(idx, reelId) => store.markReelSeen(domain.id, idx, reelId)}
            onToggleCompleted={store.toggleReelCompleted}
            onToggleBookmark={store.toggleBookmark}
            onExit={goHub}
            onStartPractice={() => setView({ type: 'practice', domainId: domain.id })}
          />
        );
      }
      case 'practice': {
        const domain = DOMAIN_MAP[view.domainId];
        return (
          <PracticeQuizView
            key={domain.id}
            domain={domain}
            settings={store.settings}
            onExit={goHub}
            onOpenReels={(reelIdx) => openReel(domain.id, reelIdx)}
            onFinish={(score, missed, correct) =>
              store.recordQuizResult(domain.id, score, missed, correct)
            }
          />
        );
      }
      case 'mock-exam':
        return (
          <MockExamView
            pastAttempts={store.progress.mockAttempts}
            onRunningChange={setExamRunning}
            onExit={goHub}
            onJumpToReel={openReel}
            onComplete={store.recordMockAttempt}
          />
        );
      case 'flashcards':
        return (
          <FlashcardsView
            initialDomain={view.initialDomain}
            masteredIds={store.progress.masteredFlashcards}
            onToggleMastered={store.toggleFlashcardMastered}
            onExit={goHub}
          />
        );
      case 'cram':
        return <CramHubView onJumpToReel={openReel} />;
      case 'saved':
        return (
          <SavedAndWeakSpotsView
            missedQuestionIds={store.progress.missedQuestionIds}
            bookmarkedReels={store.progress.bookmarkedReels}
            onResolveMissed={store.resolveMissedQuestion}
            onRemoveBookmark={store.toggleBookmark}
            onJumpToReel={openReel}
            onExit={goHub}
          />
        );
      default:
        return (
          <HubView
            progress={store.progress}
            dailyGoal={store.settings.dailyGoalReels}
            onOpenReel={openReel}
            onNavigate={setView}
          />
        );
    }
  };

  return (
    <div className={`app-shell ${focusMode ? 'focus-mode' : ''}`}>
      {!focusMode && (
        <a
          className="skip-link"
          href="#main"
          onClick={(e) => {
            e.preventDefault();
            mainRef.current?.focus();
          }}
        >
          Skip to content
        </a>
      )}

      {!focusMode && (
        <Sidebar
          view={view}
          progress={store.progress}
          isDark={isDarkTheme}
          onNavigate={setView}
          onOpenReel={openReel}
          onSearch={() => setSearchOpen(true)}
          onToggleTheme={toggleTheme}
          onSettings={() => setSettingsOpen(true)}
        />
      )}

      {!focusMode && (
        <header className="mobile-topbar">
          <button className="brand" onClick={goHub}>
            <ProductMark />
            <span className="brand-name">CC Field Guide</span>
          </button>
          <div className="mobile-topbar-actions">
            <button className="icon-btn" onClick={() => setSearchOpen(true)} aria-label="Search">
              <Search size={20} aria-hidden="true" />
            </button>
            <button
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={isDarkTheme ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDarkTheme ? (
                <Sun size={20} aria-hidden="true" />
              ) : (
                <Moon size={20} aria-hidden="true" />
              )}
            </button>
            <button
              className="icon-btn"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
            >
              <Settings size={20} aria-hidden="true" />
            </button>
          </div>
        </header>
      )}

      <main className="app-canvas" id="main" ref={mainRef} tabIndex={-1}>
        {store.storageError && (
          <div role="alert" className="notice warn">
            <span>
              Browser storage is unavailable or full. Open Settings to export a JSON backup.
            </span>
            <div className="btn-row">
              <button className="btn btn-outline btn-sm" onClick={() => setSettingsOpen(true)}>
                Settings
              </button>
              <button className="btn btn-ghost btn-sm" onClick={store.dismissStorageError}>
                Dismiss
              </button>
            </div>
          </div>
        )}
        {renderView()}
      </main>

      {!focusMode && (
        <BottomTabs
          view={view}
          missedCount={store.progress.missedQuestionIds.length}
          onNavigate={setView}
        />
      )}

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

      {searchOpen && <SearchModal onSelect={openReel} onClose={() => setSearchOpen(false)} />}
    </div>
  );
};

export default App;
