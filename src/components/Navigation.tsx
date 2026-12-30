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
import type { AppView } from '../types';

export const ProductMark: React.FC = () => (
  <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path
      d="M16 2.5 27.5 7v8.600c0 7-4.8 11.7-11.5 13.900C9.3 27.3 4.5 22.6 4.5 15.600V7z"
      fill="currentColor"
    />
    <path
      d="m10.5 16 4 4 7.5-8.5"
      stroke="var(--mark-check)"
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

interface TopBarProps {
  view: AppView;
  missedCount: number;
  isDark: boolean;
  onNavigate: (view: AppView) => void;
  onSearch: () => void;
  onToggleTheme: () => void;
  onSettings: () => void;
}

/** Site header. The links move to the bottom tabs on tablets and phones. */
export const TopBar: React.FC<TopBarProps> = ({
  view,
  missedCount,
  isDark,
  onNavigate,
  onSearch,
  onToggleTheme,
  onSettings,
}) => (
  <header className="topbar">
    <button className="brand" onClick={() => onNavigate({ type: 'hub' })}>
      <ProductMark />
      <span>CC Field Guide</span>
    </button>

    <nav className="topnav" aria-label="Main">
      {TABS.map(({ view: target, label }) => (
        <button
          key={target.type}
          aria-current={view.type === target.type ? 'page' : undefined}
          onClick={() => onNavigate(target)}
        >
          <span>{label}</span>
          {target.type === 'saved' && missedCount > 0 && (
            <span className="count">
              {missedCount}
              <span className="sr-only"> missed questions</span>
            </span>
          )}
        </button>
      ))}
    </nav>

    <div className="topbar-actions">
      <button className="search-trigger" onClick={onSearch} aria-label="Search reels">
        <Search size={19} aria-hidden="true" />
        <span>Search reels</span>
        <kbd>Ctrl K</kbd>
      </button>
      <button
        className="icon-btn"
        onClick={onToggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {isDark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
      </button>
      <button className="icon-btn" onClick={onSettings} aria-label="Settings">
        <Settings size={20} aria-hidden="true" />
      </button>
    </div>
  </header>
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
            <span className="count">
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
