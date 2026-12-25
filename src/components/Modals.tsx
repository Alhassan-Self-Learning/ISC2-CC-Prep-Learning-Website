import React, { useState, useMemo, useRef } from 'react';
import { Download, Monitor, Moon, Search, Sun, Trash2, Upload, X } from 'lucide-react';
import { ALL_REELS } from '../data';
import { Dialog, DialogHeader } from './ui';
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
  const [statusMsg, setStatusMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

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
          : {
              kind: 'error',
              text: 'Invalid backup file. Please choose a valid CC Field Guide JSON export.',
            },
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <Dialog label="Settings" onClose={onClose}>
      <DialogHeader title="Settings" onClose={onClose} />

      <div className="modal-body">
        <div className="settings-group-title">Appearance</div>

        {/* Theme */}
        <div className="setting-row stack-mobile">
          <div>
            <div className="setting-label">Theme</div>
            <div className="setting-hint">Auto follows your device</div>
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
              >
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>
        </div>

        {/* Font scale */}
        <div className="setting-row stack-mobile">
          <div>
            <div className="setting-label">Reading size</div>
            <div className="setting-hint">Text size across the whole site</div>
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
            <div className="setting-label">Reduced motion</div>
            <div className="setting-hint">Turn off animations and smooth scrolling</div>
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

        <div className="settings-group-title">Study and quiz</div>

        {/* Quiz feedback mode */}
        <div className="setting-row stack-mobile">
          <div>
            <div className="setting-label">Quiz feedback</div>
            <div className="setting-hint">See each answer right away, or only at the end</div>
          </div>
          <div className="segmented">
            {(
              [
                { id: 'immediate', label: 'Instant' },
                { id: 'end', label: 'At end' },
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
            <div className="setting-label">Daily goal</div>
            <div className="setting-hint">Reels to study per day</div>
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
            <div className="setting-label">Book page numbers</div>
            <div className="setting-hint">Show tags such as pp. 23–26 on reels</div>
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
            <div className="setting-label">Keyboard hints</div>
            <div className="setting-hint">Show shortcuts under reels and quizzes on desktop</div>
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

        <div className="settings-group-title">Your data</div>

        {/* Backup & Reset */}
        <div className="setting-row column">
          <div>
            <div className="setting-label">Backup</div>
            <div className="setting-hint">
              Progress lives in this browser only. Export it to move to another device.
            </div>
          </div>
          <div className="btn-row">
            <button className="btn btn-outline btn-sm" onClick={handleDownload}>
              <Download size={14} /> Export
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>
              <Upload size={14} /> Import
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleUpload}
            />
            {!confirmReset && (
              <button className="btn btn-danger btn-sm" onClick={() => setConfirmReset(true)}>
                <Trash2 size={14} /> Reset progress
              </button>
            )}
          </div>
          {confirmReset && (
            <div role="alert" className="reset-confirm">
              <p>
                <strong>Erase all local study data?</strong> This permanently removes completed
                reels, bookmarks, practice scores, mock exam history, mastered flashcards, and your
                daily streak. Export JSON first if you want a backup.
              </p>
              <div className="btn-row end">
                <button className="btn btn-outline btn-sm" onClick={() => setConfirmReset(false)}>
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
                  <Trash2 size={14} /> Erase everything
                </button>
              </div>
            </div>
          )}
          {statusMsg && (
            <div
              role={statusMsg.kind === 'error' ? 'alert' : 'status'}
              className={`status-msg ${statusMsg.kind}`}
            >
              {statusMsg.text}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
};

interface SearchModalProps {
  onSelect: (domainId: DomainId, reelIndex: number) => void;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ onSelect, onClose }) => {
  const [query, setQuery] = useState('');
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

  const open = ({ domain, index }: (typeof ALL_REELS)[number]) => {
    onSelect(domain.id, index);
    onClose();
  };

  return (
    <Dialog label="Search reels" onClose={onClose} maxWidth={640}>
      <form
        className="search-bar"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim() && results[0]) open(results[0]);
        }}
      >
        <Search size={20} aria-hidden="true" />
        <input
          className="search-input"
          aria-label="Search reels"
          placeholder="Try RAID 5, APIPA or model drift"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close search">
          <X size={18} aria-hidden="true" />
        </button>
      </form>

      <div className="search-results">
        {results.length === 0 ? (
          <p className="search-empty">
            No reels match &ldquo;{query}&rdquo;. Try a shorter term or an acronym.
          </p>
        ) : (
          results.map((hit) => (
            <button
              key={hit.reel.id}
              className={`search-hit domain-${hit.domain.id}`}
              onClick={() => open(hit)}
            >
              <span className="domain-dot" aria-hidden="true">
                {hit.domain.id === 'ai' ? 'AI' : hit.domain.id.slice(1)}
              </span>
              <span>
                <span className="search-title">{hit.reel.title}</span>
                <span className="search-meta">
                  {hit.domain.shortLabel}, {hit.reel.chapter}
                </span>
              </span>
            </button>
          ))
        )}
      </div>
    </Dialog>
  );
};
