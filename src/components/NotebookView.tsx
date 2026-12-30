import React, { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { LESSONS } from '../data/assess';
import { chapterTitle } from '../lib/chapters';
import { formatDate } from '../lib/progress';
import { todayISO } from '../store/useStudyStore';
import { DomainMark, EmptyState, PageHeader, Segmented } from './ui';
import type { AppView, StudyProgress } from '../types';

interface NotebookViewProps {
  progress: StudyProgress;
  onSaveNote: (lessonId: string, text: string) => void;
  onToggleBookmark: (lessonId: string) => void;
  onNavigate: (view: AppView) => void;
}

export const NotebookView: React.FC<NotebookViewProps> = ({
  progress,
  onSaveNote,
  onToggleBookmark,
  onNavigate,
}) => {
  const entries = [...LESSONS.values()];
  const notes = entries.filter((e) => progress.notes[e.reel.id]);
  const saved = entries.filter((e) => progress.bookmarkedReels.includes(e.reel.id));
  const [tab, setTab] = useState<'notes' | 'saved'>(
    notes.length === 0 && saved.length > 0 ? 'saved' : 'notes',
  );
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const openLesson = (e: (typeof entries)[number]) =>
    onNavigate({ type: 'lesson', domainId: e.domain.id, index: e.index });
  const toCourse = { label: 'Go to the course', onClick: () => onNavigate({ type: 'course' }) };

  const download = () => {
    const text = [
      '# CC study notes',
      ...notes.map(
        (e) =>
          `## ${e.reel.title}\n\n${e.domain.title}, ${chapterTitle(e.reel.chapter)}\n\n${progress.notes[e.reel.id].text.trim()}`,
      ),
    ].join('\n\n');
    const url = URL.createObjectURL(new Blob([`${text}\n`], { type: 'text/markdown' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `cc-study-notes-${todayISO()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page narrow">
      <PageHeader
        title="Notebook"
        sub="The notes you wrote in lessons and the lessons you saved."
        actions={
          notes.length > 0 && (
            <button className="btn btn-outline" onClick={download}>
              <Download size={17} aria-hidden="true" /> Download notes
            </button>
          )
        }
      />
      <Segmented
        label="Notebook section"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'notes', label: `Notes (${notes.length})` },
          { id: 'saved', label: `Saved lessons (${saved.length})` },
        ]}
      />

      {tab === 'notes' &&
        (notes.length === 0 ? (
          <EmptyState
            title="No notes yet"
            text="Every lesson has a notes box at the end. What you write there is collected here."
            action={toCourse}
          />
        ) : (
          <div className="stack">
            {notes.map((e) => (
              <article key={e.reel.id} className="card note">
                <div className="card-top">
                  <div>
                    <h2 className="card-title">{e.reel.title}</h2>
                    <p className="fine-print">
                      {e.domain.title}, edited {formatDate(progress.notes[e.reel.id].updatedAt)}
                    </p>
                  </div>
                </div>
                <p className="note-text">{progress.notes[e.reel.id].text}</p>
                <div className="btn-row">
                  <button className="btn btn-outline btn-sm" onClick={() => openLesson(e)}>
                    Open the lesson
                  </button>
                  {confirmId === e.reel.id ? (
                    <>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => onSaveNote(e.reel.id, '')}
                      >
                        Delete this note
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => setConfirmId(null)}>
                        Keep it
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setConfirmId(e.reel.id)}
                    >
                      <Trash2 size={16} aria-hidden="true" /> Delete
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ))}

      {tab === 'saved' &&
        (saved.length === 0 ? (
          <EmptyState
            title="No saved lessons yet"
            text="Press Save at the top of a lesson, or the B key, to keep it here."
            action={toCourse}
          />
        ) : (
          <ul className="row-list card">
            {saved.map((e) => (
              <li key={e.reel.id} className="with-action">
                <button onClick={() => openLesson(e)}>
                  <DomainMark id={e.domain.id} />
                  <span className="row-main">
                    <strong>{e.reel.title}</strong>
                    <span>{chapterTitle(e.reel.chapter)}</span>
                  </span>
                </button>
                <button
                  className="icon-btn"
                  aria-label={`Remove ${e.reel.title} from saved lessons`}
                  title="Remove"
                  onClick={() => onToggleBookmark(e.reel.id)}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
};
