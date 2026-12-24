import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Download,
  Monitor,
  Moon,
  Search,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ALL_REELS } from '../data';
import type { AppSettings, DomainId, FontScale, QuizFeedbackMode, ThemeMode } from '../types';

interface SettingsModalProps {
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onExport: () => string;
  onImport: (json: string) => boolean;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onExport,
  onImport,
  onResetProgress,
  onClose,
}) => {
  const [statusMsg, setStatusMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Escape key, focus trap, and focus restoration
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusables = () =>
      Array.from(
        panel?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([type="file"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) ?? []
      );
    focusables()[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        const list = focusables();
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  const handleDownload = () => {
    const blob = new Blob([onExport()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `isc2-cc-prep-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ kind: 'success', text: 'Progress exported as JSON.' });
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImport(String(reader.result ?? ''));
      setStatusMsg(
        ok
          ? { kind: 'success', text: 'Progress imported successfully.' }
          : { kind: 'error', text: 'Invalid backup file. Please choose a valid CC Field Guide JSON export.' }
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={panelRef}
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
      >
        <div className="modal-header">
          <h2 id="settings-modal-title" className="modal-title">Preferences & Study Settings</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="settings-group-title">Appearance</div>

          {/* Theme */}
          <div className="setting-row stack-mobile">
            <div>
              <div className="setting-label">Theme</div>
              <div className="setting-hint">Switch between Light, Dark, or OS System theme</div>
            </div>
            <div className="segmented">
              {(
                [
                  { id: 'light', label: 'Light', Icon: Sun },
                  { id: 'dark', label: 'Dark', Icon: Moon },
                  { id: 'system', label: 'Auto', Icon: Monitor },
                ] as Array<{ id: ThemeMode; label: string; Icon: typeof Sun }>
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  className={settings.theme === id ? 'active' : ''}
                  aria-pressed={settings.theme === id}
                  onClick={() => onUpdate({ theme: id })}
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                >
                  <Icon size={13} /> {label}
                </button>
              ))}
            </div>
          </div>

          {/* Font scale */}
          <div className="setting-row stack-mobile">
            <div>
              <div className="setting-label">Reading Size</div>
              <div className="setting-hint">Adjust typography scale across desktop and mobile</div>
            </div>
            <div className="segmented">
              {(['compact', 'standard', 'large'] as FontScale[]).map((sc) => (
                <button
                  key={sc}
                  className={settings.fontScale === sc ? 'active' : ''}
                  aria-pressed={settings.fontScale === sc}
                  onClick={() => onUpdate({ fontScale: sc })}
                >
                  {sc.charAt(0).toUpperCase() + sc.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-label">Reduced Motion</div>
              <div className="setting-hint">Minimize animations and smooth scroll transitions</div>
            </div>
            <button
              className={`toggle-switch ${settings.reducedMotion ? 'on' : ''}`}
              role="switch"
              aria-checked={settings.reducedMotion}
              onClick={() => onUpdate({ reducedMotion: !settings.reducedMotion })}
              aria-label="Toggle reduced motion"
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="settings-group-title">Study &amp; Quiz</div>

          {/* Quiz feedback mode */}
          <div className="setting-row stack-mobile">
            <div>
              <div className="setting-label">Practice Quiz Feedback</div>
              <div className="setting-hint">Reveal correctness immediately or only after submitting</div>
            </div>
            <div className="segmented">
              {(
                [
                  { id: 'immediate', label: 'Instant' },
                  { id: 'end', label: 'At End' },
                ] as Array<{ id: QuizFeedbackMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  className={settings.quizFeedbackMode === m.id ? 'active' : ''}
                  aria-pressed={settings.quizFeedbackMode === m.id}
                  onClick={() => onUpdate({ quizFeedbackMode: m.id })}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Reel Goal */}
          <div className="setting-row stack-mobile">
            <div>
              <div className="setting-label">Daily Study Goal</div>
              <div className="setting-hint">Target reels to review per day</div>
            </div>
            <div className="segmented">
              {[10, 15, 25, 40].map((g) => (
                <button
                  key={g}
                  className={settings.dailyGoalReels === g ? 'active' : ''}
                  aria-pressed={settings.dailyGoalReels === g}
                  onClick={() => onUpdate({ dailyGoalReels: g })}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="setting-row">
            <div>
              <div className="setting-label">Show Book Page Citations</div>
              <div className="setting-hint">Display PDF page tags (e.g. pp. 23–26) inside reels</div>
            </div>
            <button
              className={`toggle-switch ${settings.showPageTags ? 'on' : ''}`}
              role="switch"
              aria-checked={settings.showPageTags}
              onClick={() => onUpdate({ showPageTags: !settings.showPageTags })}
              aria-label="Toggle page tags"
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-label">Desktop Keyboard Hints</div>
              <div className="setting-hint">Show shortcut strip at the bottom of Reels viewer</div>
            </div>
            <button
              className={`toggle-switch ${settings.showKeyboardHints ? 'on' : ''}`}
              role="switch"
              aria-checked={settings.showKeyboardHints}
              onClick={() => onUpdate({ showKeyboardHints: !settings.showKeyboardHints })}
              aria-label="Toggle keyboard hints"
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="settings-group-title">Data &amp; Backup</div>

          {/* Backup & Reset */}
          <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div>
              <div className="setting-label">Data & Progress Backup</div>
              <div className="setting-hint">
                All study progress is stored locally in your browser. Export anytime to move between PC and phone.
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button className="btn btn-outline btn-sm" onClick={handleDownload}>
                <Download size={14} /> Export JSON
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>
                <Upload size={14} /> Import JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={handleUpload}
              />
              {!confirmReset && (
                <button
                  className="btn btn-danger btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => setConfirmReset(true)}
                >
                  <Trash2 size={14} /> Reset Progress
                </button>
              )}
            </div>
            {confirmReset && (
              <div
                role="alert"
                style={{
                  marginTop: '0.65rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  background: 'var(--danger-soft)',
                  border: '1px solid var(--danger-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <div style={{ fontSize: '0.84rem', color: 'var(--ink)', lineHeight: 1.45 }}>
                  <strong style={{ color: 'var(--danger)' }}>Erase all local study data?</strong>{' '}
                  This permanently removes completed reels, bookmarks, practice scores, mock exam
                  history, mastered flashcards, and your daily streak. Export JSON first if you want
                  a backup.
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => setConfirmReset(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                      setStatusMsg({ kind: 'success', text: 'All study progress has been reset.' });
                    }}
                  >
                    <Trash2 size={14} /> Erase All Progress
                  </button>
                </div>
              </div>
            )}
            {statusMsg && (
              <div
                role={statusMsg.kind === 'error' ? 'alert' : 'status'}
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: statusMsg.kind === 'error' ? 'var(--danger)' : 'var(--brand-ink)',
                  marginTop: '0.45rem',
                }}
              >
                {statusMsg.text}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface SearchModalProps {
  onSelect: (domainId: DomainId, reelIndex: number) => void;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ onSelect, onClose }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab') {
        const list = Array.from(
          panelRef.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          ) ?? []
        );
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_REELS.slice(0, 12);
    return ALL_REELS.filter(({ domain, reel }) => {
      const hay = [
        domain.shortLabel,
        domain.title,
        reel.chapter,
        reel.title,
        reel.lead ?? '',
        ...(reel.tags ?? []),
        ...(reel.bullets?.map((b) => `${b.label ?? ''} ${b.text}`) ?? []),
        ...(reel.table?.rows.flat() ?? []),
        reel.callout?.body ?? '',
        reel.secondaryCallout?.body ?? '',
        ...(reel.numberedList ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    }).slice(0, 20);
  }, [query]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={panelRef}
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Search study reels"
      >
        <div className="search-input-wrap">
          <Search size={18} style={{ color: 'var(--ink-muted)' }} />
          <input
            ref={inputRef}
            className="search-input"
            placeholder="Search all 6 PDFs (e.g. RAID 5, PMF, APIPA, Canon III, model drift)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="icon-btn" onClick={onClose} aria-label="Close search">
            <X size={15} />
          </button>
        </div>

        <div className="search-results">
          {results.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
              No matching reels found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map(({ domain, reel, index }) => (
              <button
                key={reel.id}
                className={`search-hit domain-${domain.id}`}
                onClick={() => {
                  onSelect(domain.id, index);
                  onClose();
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span className="domain-badge">{domain.shortLabel}</span>
                  <span className="reel-chip">Reel #{index + 1}</span>
                  <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{reel.chapter}</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{reel.title}</div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
