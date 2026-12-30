import React, { useState } from 'react';
import {
  BookMarked,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Layers,
  LayoutDashboard,
  LineChart,
  Menu,
  Moon,
  NotebookPen,
  RotateCcw,
  Search,
  Settings,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import { Dialog, DialogHeader } from './ui';
import type { AppView } from '../types';

interface NavItem {
  view: AppView;
  label: string;
  Icon: LucideIcon;
  /** Other views that belong to this entry */
  also?: Array<AppView['type']>;
  badge?: 'due' | 'missed';
}

const GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Learn',
    items: [
      { view: { type: 'hub' }, label: 'Dashboard', Icon: LayoutDashboard },
      { view: { type: 'course' }, label: 'Course', Icon: BookOpen, also: ['lesson'] },
      { view: { type: 'plan' }, label: 'Study plan', Icon: CalendarDays },
    ],
  },
  {
    title: 'Practice',
    items: [
      {
        view: { type: 'assessments' },
        label: 'Assessments',
        Icon: ClipboardCheck,
        also: ['practice', 'mock-exam', 'diagnostic', 'custom-test', 'facts', 'exercises', 'cases'],
      },
      { view: { type: 'flashcards' }, label: 'Flashcards', Icon: Layers, badge: 'due' },
      { view: { type: 'saved' }, label: 'Mistakes', Icon: RotateCcw, badge: 'missed' },
    ],
  },
  {
    title: 'Reference',
    items: [
      { view: { type: 'glossary' }, label: 'Glossary', Icon: BookMarked },
      { view: { type: 'cram' }, label: 'Cheat sheets', Icon: FileText },
      { view: { type: 'notebook' }, label: 'Notebook', Icon: NotebookPen },
      { view: { type: 'progress' }, label: 'Progress', Icon: LineChart },
    ],
  },
];

const ITEMS = GROUPS.flatMap((g) => g.items);
const isActive = (item: NavItem, view: AppView) =>
  item.view.type === view.type || Boolean(item.also?.includes(view.type));

export interface NavCounts {
  due: number;
  missed: number;
}

interface NavProps {
  view: AppView;
  counts: NavCounts;
  onNavigate: (view: AppView) => void;
}

const Brand: React.FC<{ onNavigate: NavProps['onNavigate'] }> = ({ onNavigate }) => (
  <button className="brand" onClick={() => onNavigate({ type: 'hub' })}>
    <span className="brand-mark" aria-hidden="true">
      CC
    </span>
    <span className="brand-text">
      <strong>CC Field Guide</strong>
      <span>Certified in Cybersecurity</span>
    </span>
  </button>
);

const NavList: React.FC<NavProps> = ({ view, counts, onNavigate }) => (
  <nav className="nav-list" aria-label="Main">
    {GROUPS.map((group) => (
      <div key={group.title}>
        <h2>{group.title}</h2>
        <ul>
          {group.items.map((item) => {
            const count = item.badge ? counts[item.badge] : 0;
            return (
              <li key={item.label}>
                <button
                  className="nav-item"
                  aria-current={isActive(item, view) ? 'page' : undefined}
                  onClick={() => onNavigate(item.view)}
                >
                  <item.Icon size={19} aria-hidden="true" />
                  <span>{item.label}</span>
                  {count > 0 && (
                    <span className="nav-count">
                      {count}
                      <span className="sr-only">{item.badge === 'due' ? ' due' : ' to review'}</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    ))}
  </nav>
);

export const Sidebar: React.FC<NavProps> = (props) => (
  <aside className="sidebar">
    <Brand onNavigate={props.onNavigate} />
    <NavList {...props} />
  </aside>
);

interface TopBarProps {
  isDark: boolean;
  onNavigate: NavProps['onNavigate'];
  onSearch: () => void;
  onToggleTheme: () => void;
  onSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  isDark,
  onNavigate,
  onSearch,
  onToggleTheme,
  onSettings,
}) => (
  <header className="topbar">
    <Brand onNavigate={onNavigate} />
    <button className="search-trigger" onClick={onSearch} aria-label="Search lessons and terms">
      <Search size={18} aria-hidden="true" />
      <span>Search lessons and terms</span>
      <kbd aria-hidden="true">Ctrl K</kbd>
    </button>
    <div className="topbar-actions">
      <button
        className="icon-btn"
        onClick={onToggleTheme}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        title={isDark ? 'Light theme' : 'Dark theme'}
      >
        {isDark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
      </button>
      <button className="icon-btn" onClick={onSettings} aria-label="Settings" title="Settings">
        <Settings size={20} aria-hidden="true" />
      </button>
    </div>
  </header>
);

const TAB_LABELS = ['Dashboard', 'Course', 'Assessments', 'Flashcards'];

export const BottomTabs: React.FC<NavProps> = (props) => {
  const [open, setOpen] = useState(false);
  const { view, counts, onNavigate } = props;
  const tabs = ITEMS.filter((i) => TAB_LABELS.includes(i.label));
  const inTabs = tabs.some((t) => isActive(t, view));
  return (
    <>
      <nav className="bottom-tabs" aria-label="Main">
        {tabs.map((item) => (
          <button
            key={item.label}
            aria-current={isActive(item, view) ? 'page' : undefined}
            onClick={() => onNavigate(item.view)}
          >
            <item.Icon size={21} aria-hidden="true" />
            <span>{item.label === 'Assessments' ? 'Assess' : item.label}</span>
            {item.badge && counts[item.badge] > 0 && (
              <span className="tab-count">
                {counts[item.badge]}
                <span className="sr-only"> due</span>
              </span>
            )}
          </button>
        ))}
        <button
          className={inTabs ? '' : 'on'}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Menu size={21} aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>
      {open && (
        <Dialog label="All pages" variant="drawer" onClose={() => setOpen(false)}>
          <DialogHeader title="All pages" onClose={() => setOpen(false)} />
          <NavList
            {...props}
            onNavigate={(next) => {
              setOpen(false);
              onNavigate(next);
            }}
          />
        </Dialog>
      )}
    </>
  );
};
