import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check, List } from 'lucide-react';
import { lessonMinutes } from '../data/assess';
import { chapterTitle, getChapters } from '../lib/chapters';
import { FocusModeContext } from '../lib/focusMode';
import { percent } from '../lib/progress';
import { LessonBody } from './LessonBody';
import { Dialog, DialogHeader, FocusHeader, Meter } from './ui';
import type { AppSettings, AppView, DomainId, DomainSection, StudyProgress } from '../types';

interface LessonViewProps {
  domain: DomainSection;
  index: number;
  progress: StudyProgress;
  settings: AppSettings;
  onVisit: (domainId: DomainId, index: number) => void;
  onToggleCompleted: (lessonId: string) => void;
  onToggleBookmark: (lessonId: string) => void;
  onSaveNote: (lessonId: string, text: string) => void;
  onNavigate: (view: AppView) => void;
}

const Notes: React.FC<{ initial: string; onSave: (text: string) => void }> = ({
  initial,
  onSave,
}) => {
  const [text, setText] = useState(initial);
  const [edited, setEdited] = useState(false);
  return (
    <section className="lesson-notes">
      <label htmlFor="lesson-note">Your notes</label>
      <textarea
        id="lesson-note"
        rows={4}
        value={text}
        placeholder="Write it in your own words. Notes are collected in your notebook."
        onChange={(e) => {
          setText(e.target.value);
          setEdited(true);
          onSave(e.target.value);
        }}
      />
      <p className="fine-print" role="status">
        {edited ? 'Saved in this browser' : ''}
      </p>
    </section>
  );
};

export const LessonView: React.FC<LessonViewProps> = ({
  domain,
  index,
  progress,
  settings,
  onVisit,
  onToggleCompleted,
  onToggleBookmark,
  onSaveNote,
  onNavigate,
}) => {
  const [outlineOpen, setOutlineOpen] = useState(false);
  const outlineRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const setFocusMode = useContext(FocusModeContext);

  const lessons = domain.reels;
  const lesson = lessons[index];
  const isLast = index === lessons.length - 1;
  const done = progress.completedReels.includes(lesson.id);
  const saved = progress.bookmarkedReels.includes(lesson.id);
  const doneCount = lessons.filter((l) => progress.completedReels.includes(l.id)).length;

  const open = (next: number) => onNavigate({ type: 'lesson', domainId: domain.id, index: next });
  const exit = () => onNavigate({ type: 'course', domainId: domain.id });
  const goNext = () => {
    if (isLast) onNavigate({ type: 'practice', domainId: domain.id });
    else open(index + 1);
  };

  useLayoutEffect(() => {
    setFocusMode(true);
    return () => setFocusMode(false);
  }, [setFocusMode]);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    titleRef.current?.focus({ preventScroll: true });
    // Keep the current lesson in sight in the outline
    const outline = outlineRef.current;
    const current = outline?.querySelector<HTMLElement>('[aria-current]');
    if (outline && current) outline.scrollTop = current.offsetTop - outline.clientHeight / 2;
    onVisit(domain.id, index);
  }, [domain.id, index, onVisit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest('input, textarea, select')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'escape') exit();
      else if ((key === 'arrowright' || key === 'j') && !isLast) open(index + 1);
      else if ((key === 'arrowleft' || key === 'k') && index > 0) open(index - 1);
      else if (key === 'b') onToggleBookmark(lesson.id);
      else if (key === 'm') onToggleCompleted(lesson.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const outline = (
    <nav className="outline" aria-label="Lessons in this domain">
      {getChapters(domain).map((chapter) => (
        <div key={chapter.title}>
          <h2>{chapterTitle(chapter.title)}</h2>
          <ol>
            {chapter.lessons.map(({ lesson: l, index: i }) => {
              const finished = progress.completedReels.includes(l.id);
              return (
                <li key={l.id}>
                  <button
                    aria-current={i === index ? 'page' : undefined}
                    onClick={() => {
                      setOutlineOpen(false);
                      open(i);
                    }}
                  >
                    <span className={`tick ${finished ? 'done' : ''}`} aria-hidden="true">
                      {finished && <Check size={13} strokeWidth={3} />}
                    </span>
                    <span>
                      {l.title}
                      {finished && <span className="sr-only">, completed</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="focus-view">
      <FocusHeader
        title={`${domain.shortLabel}: ${domain.title}`}
        sub={`${doneCount} of ${lessons.length} lessons completed`}
        onExit={exit}
        exitLabel="Course"
        actions={
          <button
            className="btn btn-outline btn-sm show-narrow"
            onClick={() => setOutlineOpen(true)}
          >
            <List size={17} aria-hidden="true" /> Lessons
          </button>
        }
      />
      <Meter value={percent(doneCount, lessons.length)} label={`${domain.title} lessons completed`} />

      <div className="lesson-layout">
        <aside className="lesson-outline" ref={outlineRef}>
          {outline}
        </aside>

        <article className="lesson">
          <header className="lesson-header">
            <p className="lesson-meta">
              <span>
                Lesson {index + 1} of {lessons.length}
              </span>
              <span>{lessonMinutes(lesson.id)} min</span>
              {lesson.objective && <span>{lesson.objective}</span>}
              {settings.showPageTags && lesson.pages && <span>{lesson.pages}</span>}
            </p>
            <div className="lesson-title-row">
              <h2 className="lesson-title" ref={titleRef} tabIndex={-1}>
                {lesson.title}
              </h2>
              <button
                className={`btn btn-outline btn-sm ${saved ? 'on' : ''}`}
                aria-pressed={saved}
                onClick={() => onToggleBookmark(lesson.id)}
              >
                <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                {saved ? 'Saved' : 'Save'}
              </button>
            </div>
          </header>

          <LessonBody key={lesson.id} lesson={lesson} />
          <Notes
            key={`note-${lesson.id}`}
            initial={progress.notes[lesson.id]?.text ?? ''}
            onSave={(text) => onSaveNote(lesson.id, text)}
          />

          <footer className="lesson-footer">
            <button
              className="btn btn-outline"
              disabled={index === 0}
              onClick={() => open(index - 1)}
            >
              <ArrowLeft size={17} aria-hidden="true" /> Previous
            </button>
            {done ? (
              <>
                <button className="btn btn-ghost" onClick={() => onToggleCompleted(lesson.id)}>
                  Mark as not completed
                </button>
                <button className="btn btn-primary" onClick={goNext}>
                  {isLast ? 'Take the domain quiz' : 'Next lesson'}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => {
                  onToggleCompleted(lesson.id);
                  goNext();
                }}
              >
                <Check size={18} aria-hidden="true" />
                {isLast ? 'Complete and take the quiz' : 'Complete and continue'}
              </button>
            )}
          </footer>
          {settings.showKeyboardHints && (
            <ul className="key-hints">
              <li>
                <kbd>←</kbd> <kbd>→</kbd> Move
              </li>
              <li>
                <kbd>M</kbd> Mark completed
              </li>
              <li>
                <kbd>B</kbd> Save
              </li>
              <li>
                <kbd>Esc</kbd> Course
              </li>
            </ul>
          )}
        </article>
      </div>

      {outlineOpen && (
        <Dialog label="Lessons" variant="drawer" onClose={() => setOutlineOpen(false)}>
          <DialogHeader title="Lessons" onClose={() => setOutlineOpen(false)} />
          {outline}
        </Dialog>
      )}
    </div>
  );
};
