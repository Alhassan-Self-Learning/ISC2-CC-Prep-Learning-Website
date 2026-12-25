import React from 'react';
import {
  GraduationCap,
  Layers,
  Moon,
  Search,
  Settings,
  Sun,
  Target,
  Timer,
  Zap,
} from 'lucide-react';
import { DOMAINS, FLASHCARDS } from '../data';
import type { AppView, DomainId, StudyProgress } from '../types';

export const ProductMark: React.FC = () => (
  <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path
      d="M16 2.5 27.5 7v8.600c0 7-4.8 11.7-11.5 13.900C9.3 27.3 4.5 22.6 4.5 15.600V7z"
      fill="var(--ink)"
    />
    <path
      d="m10.5 16 4 4 7.5-8.5"
      stroke="var(--mark-stroke)"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const TABS: Array<{ view: AppView; label: string; Icon: typeof Zap }> = [
  { view: { type: 'hub' }, label: 'Learn', Icon: GraduationCap },
  {
    view: { type: 'flashcards', initialDomain: 'all' },
    label: 'Flashcards',
    Icon: Layers,
  },
  { view: { type: 'mock-exam' }, label: 'Mock exam', Icon: Timer },
  { view: { type: 'cram' }, label: 'Exam cram', Icon: Zap },
  { view: { type: 'saved' }, label: 'Weak spots', Icon: Target },
];

interface SidebarProps {
  view: AppView;
  progress: StudyProgress;
  isDark: boolean;
  onNavigate: (view: AppView) => void;
  onOpenReel: (domainId: DomainId) => void;
  onSearch: () => void;
  onToggleTheme: () => void;
  onSettings: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  view,
  progress,
  isDark,
  onNavigate,
  onOpenReel,
  onSearch,
  onToggleTheme,
  onSettings,
}) => (
  <aside className="app-sidebar">
    <button className="brand" onClick={() => onNavigate({ type: 'hub' })}>
      <ProductMark />
      <span>
        <span className="brand-name">CC Field Guide</span>
        <span className="brand-sub">ISC2 CC, 2nd Ed.</span>
      </span>
    </button>

    <button className="sidebar-search" onClick={onSearch}>
      <Search size={17} aria-hidden="true" />
      <span>Search reels</span>
      <kbd>Ctrl K</kbd>
    </button>

    <nav className="sidebar-nav" aria-label="Main">
      {TABS.map(({ view: target, label, Icon }) => (
        <button
          key={target.type}
          className="nav-row"
          aria-current={view.type === target.type ? 'page' : undefined}
          onClick={() => onNavigate(target)}
        >
          <Icon size={19} aria-hidden="true" />
          <span className="nav-label">{label}</span>
          {target.type === 'flashcards' && (
            <span className="nav-meta">
              {progress.masteredFlashcards.length}/{FLASHCARDS.length}
            </span>
          )}
          {target.type === 'saved' && progress.missedQuestionIds.length > 0 && (
            <span className="nav-badge">{progress.missedQuestionIds.length}</span>
          )}
        </button>
      ))}
    </nav>

    <h2 className="sidebar-heading">Domains</h2>
    <nav className="sidebar-nav" aria-label="Domains">
      {DOMAINS.map((d) => {
        const done = d.reels.filter((r) => progress.completedReels.includes(r.id)).length;
        return (
          <button
            key={d.id}
            className={`nav-row nav-domain domain-${d.id}`}
            onClick={() => onOpenReel(d.id)}
            title={`${d.shortLabel}: ${d.title}`}
          >
            <span className="domain-dot" aria-hidden="true">
              {d.id === 'ai' ? 'AI' : d.id.slice(1)}
            </span>
            <span className="nav-label">{d.title}</span>
            <span className="nav-meta">{Math.round((done / d.reels.length) * 100)}%</span>
          </button>
        );
      })}
    </nav>

    <div className="sidebar-footer">
      <button className="nav-row" onClick={onToggleTheme}>
        {isDark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
        <span className="nav-label">{isDark ? 'Light mode' : 'Dark mode'}</span>
      </button>
      <button className="nav-row" onClick={onSettings}>
        <Settings size={19} aria-hidden="true" />
        <span className="nav-label">Settings</span>
      </button>
    </div>
  </aside>
);

interface BottomTabsProps {
  view: AppView;
  missedCount: number;
  onNavigate: (view: AppView) => void;
}

export const BottomTabs: React.FC<BottomTabsProps> = ({ view, missedCount, onNavigate }) => (
  <nav className="bottom-tabs" aria-label="Main">
    {TABS.map(({ view: target, label, Icon }) => (
      <button
        key={target.type}
        className="bottom-tab"
        aria-current={view.type === target.type ? 'page' : undefined}
        onClick={() => onNavigate(target)}
      >
        <span className="bottom-tab-icon">
          <Icon size={22} aria-hidden="true" />
          {target.type === 'saved' && missedCount > 0 && (
            <span className="nav-badge">
              {missedCount}
              <span className="sr-only"> missed questions</span>
            </span>
          )}
        </span>
        {label}
      </button>
    ))}
  </nav>
);
