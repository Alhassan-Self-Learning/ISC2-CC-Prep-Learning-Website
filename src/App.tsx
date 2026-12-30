import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DOMAIN_MAP } from './data';
import { CONCEPT_CARDS, TERM_CARDS } from './data/assess';
import { useHashView, viewToHash } from './hooks/useHashView';
import { countDue } from './lib/cards';
import { FocusModeContext } from './lib/focusMode';
import { takeSnapshot } from './lib/progress';
import { todayISO, useStudyStore } from './store/useStudyStore';
import {
  CasesView,
  CustomTestView,
  DiagnosticView,
  DomainQuizView,
  FactsView,
  MockExamView,
  type AssessmentViewProps,
} from './components/AssessmentViews';
import { AssessmentsView } from './components/AssessmentsView';
import { CourseView } from './components/CourseView';
import { CramHubView } from './components/CramHubView';
import { DashboardView } from './components/DashboardView';
import { ExercisesView } from './components/ExercisesView';
import { FlashcardsView } from './components/FlashcardsView';
import { GlossaryView } from './components/GlossaryView';
import { LessonView } from './components/LessonView';
import { MistakesView } from './components/MistakesView';
import { SearchModal, SettingsModal } from './components/Modals';
import { BottomTabs, Sidebar, TopBar } from './components/Navigation';
import { NotebookView } from './components/NotebookView';
import { PlanView } from './components/PlanView';
import { ProgressView } from './components/ProgressView';
import type { AppView, DomainId } from './types';

const VIEW_TITLES: Record<AppView['type'], string> = {
  hub: 'Dashboard',
  course: 'Course',
  lesson: 'Lesson',
  assessments: 'Assessments',
  practice: 'Domain quiz',
  'mock-exam': 'Mock exam',
  diagnostic: 'Diagnostic test',
  'custom-test': 'Custom test',
  facts: 'True or false',
  exercises: 'Exercises',
  cases: 'Case studies',
  flashcards: 'Flashcards',
  glossary: 'Glossary',
  cram: 'Cheat sheets',
  notebook: 'Notebook',
  saved: 'Mistakes',
  plan: 'Study plan',
  progress: 'Progress',
};

const ALL_CARDS = [...CONCEPT_CARDS, ...TERM_CARDS];

export const App: React.FC = () => {
  const store = useStudyStore();
  const { progress, settings, savePlan } = store;
  const [view, setView] = useHashView();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);

  const hash = viewToHash(view);
  const previous = useRef({ hash, type: view.type });
  const scrollPositions = useRef(new Map<string, number>());
  const canSearch = !focusMode || view.type === 'lesson';

  // Lesson the address points to. Without a number it resumes the last one read.
  const lessonIndex =
    view.type === 'lesson'
      ? Math.min(
          view.index ?? progress.lastReelByDomain[view.domainId] ?? 0,
          DOMAIN_MAP[view.domainId].reels.length - 1,
        )
      : 0;

  useEffect(() => {
    if (!canSearch) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSettingsOpen(false);
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canSearch]);

  // A new day starts a new list of tasks, built from whatever is left
  useEffect(() => {
    const plan = progress.plan;
    if (plan && plan.snapshot.date !== todayISO()) {
      savePlan({ ...plan, snapshot: takeSnapshot(progress) });
    }
  }, [progress, savePlan]);

  // Remember how far down each page the learner was, so leaving a lesson or quiz returns them there
  useEffect(() => {
    const onScroll = () => scrollPositions.current.set(hash, window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [hash]);

  useLayoutEffect(() => {
    const title =
      view.type === 'lesson'
        ? DOMAIN_MAP[view.domainId].reels[lessonIndex].title
        : view.type === 'course' && view.domainId
          ? DOMAIN_MAP[view.domainId].title
          : VIEW_TITLES[view.type];
    document.title = `${title} | CC Field Guide`;
    const from = previous.current;
    previous.current = { hash, type: view.type };
    if (from.hash === hash) return;
    const back = from.type === 'lesson' && view.type !== 'lesson';
    window.scrollTo(0, back ? (scrollPositions.current.get(hash) ?? 0) : 0);
    // A lesson moves focus to its own title
    if (view.type !== 'lesson') mainRef.current?.focus({ preventScroll: true });
  }, [hash, lessonIndex, view]);

  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const openLesson = (domainId: DomainId, index: number) =>
    setView({ type: 'lesson', domainId, index });

  const assessment: AssessmentViewProps = {
    progress,
    settings,
    onSave: store.recordAssessment,
    onNavigate: setView,
  };

  const renderView = () => {
    switch (view.type) {
      case 'course':
        return <CourseView domainId={view.domainId} progress={progress} onNavigate={setView} />;
      case 'lesson':
        return (
          <LessonView
            domain={DOMAIN_MAP[view.domainId]}
            index={lessonIndex}
            progress={progress}
            settings={settings}
            onVisit={store.recordLastReelPosition}
            onToggleCompleted={store.toggleReelCompleted}
            onToggleBookmark={store.toggleBookmark}
            onSaveNote={store.saveNote}
            onNavigate={setView}
          />
        );
      case 'assessments':
        return <AssessmentsView progress={progress} onNavigate={setView} />;
      case 'practice':
        return <DomainQuizView key={view.domainId} domainId={view.domainId} {...assessment} />;
      case 'mock-exam':
        return <MockExamView {...assessment} />;
      case 'diagnostic':
        return <DiagnosticView {...assessment} />;
      case 'custom-test':
        return <CustomTestView {...assessment} />;
      case 'facts':
        return <FactsView {...assessment} />;
      case 'cases':
        return <CasesView id={view.id} {...assessment} />;
      case 'exercises':
        return (
          <ExercisesView
            id={view.id}
            progress={progress}
            onSave={store.recordAssessment}
            onNavigate={setView}
          />
        );
      case 'flashcards':
        return (
          <FlashcardsView
            progress={progress}
            showKeyboardHints={settings.showKeyboardHints}
            onRate={store.rateCard}
          />
        );
      case 'glossary':
        return <GlossaryView onNavigate={setView} />;
      case 'cram':
        return <CramHubView onNavigate={setView} />;
      case 'notebook':
        return (
          <NotebookView
            progress={progress}
            onSaveNote={store.saveNote}
            onToggleBookmark={store.toggleBookmark}
            onNavigate={setView}
          />
        );
      case 'saved':
        return <MistakesView {...assessment} onResolve={store.resolveMissedQuestion} />;
      case 'plan':
        return <PlanView progress={progress} onSave={savePlan} onNavigate={setView} />;
      case 'progress':
        return <ProgressView progress={progress} onNavigate={setView} />;
      default:
        return (
          <DashboardView
            progress={progress}
            dailyGoal={settings.dailyGoalReels}
            onNavigate={setView}
          />
        );
    }
  };

  const nav = {
    view,
    counts: { due: countDue(ALL_CARDS, progress), missed: progress.missedQuestionIds.length },
    onNavigate: setView,
  };

  return (
    <FocusModeContext.Provider value={setFocusMode}>
      <div className={`app-shell ${focusMode ? 'focus-mode' : ''}`}>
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

        {!focusMode && (
          <>
            <Sidebar {...nav} />
            <TopBar
              isDark={isDark}
              onNavigate={setView}
              onSearch={() => setSearchOpen(true)}
              onToggleTheme={() => store.updateSettings({ theme: isDark ? 'light' : 'dark' })}
              onSettings={() => setSettingsOpen(true)}
            />
          </>
        )}

        <main id="main" ref={mainRef} tabIndex={-1}>
          {store.storageError && (
            <div role="alert" className="notice danger">
              <span>
                This browser is not saving your progress. Its storage is full or turned off. Open
                Settings to download a backup.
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

        {!focusMode && <BottomTabs {...nav} />}

        {settingsOpen && (
          <SettingsModal
            settings={settings}
            onUpdate={store.updateSettings}
            onExport={store.exportData}
            onImport={store.importData}
            onResetProgress={store.resetProgress}
            onClose={() => setSettingsOpen(false)}
          />
        )}
        {searchOpen && <SearchModal onSelect={openLesson} onClose={() => setSearchOpen(false)} />}
      </div>
    </FocusModeContext.Provider>
  );
};

export default App;
