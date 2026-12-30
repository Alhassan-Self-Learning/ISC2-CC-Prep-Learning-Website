import React, { useMemo, useRef, useState } from 'react';
import { BookMarked, Download, Search, Trash2, Upload, X } from 'lucide-react';
import { ALL_REELS } from '../data';
import { GLOSSARY, LESSONS } from '../data/assess';
import { chapterTitle } from '../lib/chapters';
import { todayISO } from '../store/useStudyStore';
import { Dialog, DialogHeader, DomainMark, Segmented } from './ui';
import type { AppSettings, DomainId } from '../types';

interface SettingsModalProps {
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onExport: () => string;
  onImport: (json: string) => boolean;
  onResetProgress: () => void;
  onClose: () => void;
}

const Row: React.FC<{ label: string; hint: string; children: React.ReactNode }> = ({
  label,
  hint,
  children,
}) => (
  <div className="setting-row">
    <div>
      <h4>{label}</h4>
      <p>{hint}</p>
    </div>
    {children}
  </div>
);

const Toggle: React.FC<{ label: string; on: boolean; onChange: (on: boolean) => void }> = ({
  label,
  on,
  onChange,
}) => (
  <button
    className="toggle"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={() => onChange(!on)}
  >
    <span />
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onExport,
  onImport,
  onResetProgress,
  onClose,
}) => {
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const download = () => {
    const url = URL.createObjectURL(new Blob([onExport()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `isc2-cc-prep-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus({ ok: true, text: 'Backup downloaded.' });
  };

  const upload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    file.text().then((text) =>
      setStatus(
        onImport(text)
          ? { ok: true, text: 'Backup restored.' }
          : { ok: false, text: 'This file is not a CC Field Guide backup. Choose the JSON file you downloaded here.' },
      ),
    );
  };

  return (
    <Dialog label="Settings" onClose={onClose}>
      <DialogHeader title="Settings" onClose={onClose} />
      <div className="modal-body">
        <section>
          <h3>Appearance</h3>
          <Row label="Theme" hint="Auto follows your device">
            <Segmented
              label="Theme"
              value={settings.theme}
              onChange={(theme) => onUpdate({ theme })}
              options={[
                { id: 'light', label: 'Light' },
                { id: 'dark', label: 'Dark' },
                { id: 'system', label: 'Auto' },
              ]}
            />
          </Row>
          <Row label="Text size" hint="Applies to the whole site">
            <Segmented
              label="Text size"
              value={settings.fontScale}
              onChange={(fontScale) => onUpdate({ fontScale })}
              options={[
                { id: 'compact', label: 'Small' },
                { id: 'standard', label: 'Standard' },
                { id: 'large', label: 'Large' },
              ]}
            />
          </Row>
          <Row label="Reduce motion" hint="Turns off animations">
            <Toggle
              label="Reduce motion"
              on={settings.reducedMotion}
              onChange={(reducedMotion) => onUpdate({ reducedMotion })}
            />
          </Row>
        </section>

        <section>
          <h3>Studying</h3>
          <Row label="Quiz answers" hint="When domain quizzes show the right answer">
            <Segmented
              label="Quiz answers"
              value={settings.quizFeedbackMode}
              onChange={(quizFeedbackMode) => onUpdate({ quizFeedbackMode })}
              options={[
                { id: 'immediate', label: 'Each question' },
                { id: 'end', label: 'At the end' },
              ]}
            />
          </Row>
          <Row label="Daily goal" hint="Lessons per day, when you have no study plan">
            <Segmented
              label="Daily goal"
              value={settings.dailyGoalReels}
              onChange={(dailyGoalReels) => onUpdate({ dailyGoalReels })}
              options={[5, 10, 15, 25].map((n) => ({ id: n, label: n }))}
            />
          </Row>
          <Row label="Book page numbers" hint="Shows tags such as pp. 23–26 on lessons">
            <Toggle
              label="Book page numbers"
              on={settings.showPageTags}
              onChange={(showPageTags) => onUpdate({ showPageTags })}
            />
          </Row>
          <Row label="Keyboard hints" hint="Lists the shortcuts on larger screens">
            <Toggle
              label="Keyboard hints"
              on={settings.showKeyboardHints}
              onChange={(showKeyboardHints) => onUpdate({ showKeyboardHints })}
            />
          </Row>
        </section>

        <section>
          <h3>Your data</h3>
          <p>
            Progress, notes and results are stored only in this browser. Download a backup to move
            them to another device.
          </p>
          <div className="btn-row">
            <button className="btn btn-outline" onClick={download}>
              <Download size={17} aria-hidden="true" /> Download backup
            </button>
            <button className="btn btn-outline" onClick={() => fileRef.current?.click()}>
              <Upload size={17} aria-hidden="true" /> Restore backup
            </button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={upload} />
            {!confirmReset && (
              <button className="btn btn-danger" onClick={() => setConfirmReset(true)}>
                <Trash2 size={17} aria-hidden="true" /> Erase progress
              </button>
            )}
          </div>
          {confirmReset && (
            <div role="alert" className="notice danger stacked">
              <p>
                <strong>Erase all your study data?</strong> This removes completed lessons, notes,
                saved lessons, results, flashcard progress and your study plan. It cannot be undone.
              </p>
              <div className="btn-row">
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    setStatus({ ok: true, text: 'All study data was erased.' });
                  }}
                >
                  Erase everything
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => setConfirmReset(false)}>
                  Keep my data
                </button>
              </div>
            </div>
          )}
          {status && (
            <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'ok-text' : 'field-error'}>
              {status.text}
            </p>
          )}
        </section>
      </div>
    </Dialog>
  );
};

/* ---------- Search ---------- */

const INDEX = ALL_REELS.map((entry) => {
  const { domain, reel } = entry;
  return {
    entry,
    title: reel.title.toLowerCase(),
    text: [
      domain.shortLabel,
      domain.title,
      reel.chapter,
      reel.lead ?? '',
      ...(reel.tags ?? []),
      ...(reel.bullets?.map((b) => `${b.label ?? ''} ${b.text}`) ?? []),
      ...(reel.table?.rows.flat() ?? []),
      reel.callout?.body ?? '',
      reel.secondaryCallout?.body ?? '',
      ...(reel.numberedList ?? []),
    ]
      .join(' ')
      .toLowerCase(),
  };
});

interface SearchModalProps {
  onSelect: (domainId: DomainId, index: number) => void;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ onSelect, onClose }) => {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const { terms, lessons } = useMemo(() => {
    if (!q) return { terms: [], lessons: ALL_REELS.slice(0, 6) };
    const rank = (term: string) => (term === q ? 0 : term.startsWith(q) ? 1 : 2);
    return {
      terms: GLOSSARY.filter((g) => `${g.term} ${g.long ?? ''}`.toLowerCase().includes(q))
        .sort((a, b) => rank(a.term.toLowerCase()) - rank(b.term.toLowerCase()))
        .slice(0, 4),
      lessons: INDEX.filter((i) => i.title.includes(q) || i.text.includes(q))
        .sort((a, b) => Number(b.title.includes(q)) - Number(a.title.includes(q)))
        .slice(0, 12)
        .map((i) => i.entry),
    };
  }, [q]);

  const open = (lessonId: string) => {
    const entry = LESSONS.get(lessonId)!;
    onSelect(entry.domain.id, entry.index);
    onClose();
  };

  return (
    <Dialog label="Search" onClose={onClose} maxWidth={640}>
      <form
        className="search-bar"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const first = terms[0]?.lesson ?? lessons[0]?.reel.id;
          if (q && first) open(first);
        }}
      >
        <Search size={20} aria-hidden="true" />
        <input
          aria-label="Search lessons and terms"
          placeholder="Try RAID 5, APIPA or model drift"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close search">
          <X size={18} aria-hidden="true" />
        </button>
      </form>

      <div className="search-results">
        {terms.length === 0 && lessons.length === 0 && (
          <p className="search-empty">
            Nothing matches &ldquo;{query}&rdquo;. Try a shorter word or an acronym.
          </p>
        )}
        {terms.length > 0 && (
          <section>
            <h3>Glossary</h3>
            {terms.map((g) => (
              <button key={g.term} onClick={() => open(g.lesson)}>
                <BookMarked size={18} aria-hidden="true" />
                <span>
                  <strong>
                    {g.term}
                    {g.long && ` (${g.long})`}
                  </strong>
                  <span>{g.def}</span>
                </span>
              </button>
            ))}
          </section>
        )}
        {lessons.length > 0 && (
          <section>
            <h3>{q ? 'Lessons' : 'First lessons'}</h3>
            {lessons.map(({ domain, reel }) => (
              <button key={reel.id} onClick={() => open(reel.id)}>
                <DomainMark id={domain.id} />
                <span>
                  <strong>{reel.title}</strong>
                  <span>{chapterTitle(reel.chapter)}</span>
                </span>
              </button>
            ))}
          </section>
        )}
      </div>
    </Dialog>
  );
};
