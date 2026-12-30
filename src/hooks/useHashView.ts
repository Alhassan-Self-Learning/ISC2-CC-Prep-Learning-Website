import { useCallback, useEffect, useState } from 'react';
import type { AppView, DomainId } from '../types';

const DOMAIN_IDS: DomainId[] = ['d1', 'd2', 'd3', 'd4', 'd5', 'ai'];

/** Views whose address is just their name */
const SIMPLE = [
  'assessments',
  'mock-exam',
  'diagnostic',
  'custom-test',
  'facts',
  'flashcards',
  'glossary',
  'cram',
  'notebook',
  'plan',
  'progress',
] as const;

/** Lesson numbers are 1-based in the URL so they match the "Lesson 3 of 25" label. */
export function viewToHash(view: AppView): string {
  switch (view.type) {
    case 'hub':
      return '#/';
    case 'course':
      return view.domainId ? `#/course/${view.domainId}` : '#/course';
    case 'lesson':
      return `#/learn/${view.domainId}${view.index !== undefined ? `/${view.index + 1}` : ''}`;
    case 'practice':
      return `#/practice/${view.domainId}`;
    case 'exercises':
    case 'cases':
      return view.id ? `#/${view.type}/${view.id}` : `#/${view.type}`;
    case 'saved':
      return '#/review';
    default:
      return `#/${view.type}`;
  }
}

function hashToView(hash: string): AppView {
  const [page, id, lesson] = hash.replace(/^#\/?/, '').split('/');
  const domainId = DOMAIN_IDS.find((d) => d === id);

  if (page === 'learn' && domainId) {
    const n = Number(lesson);
    return {
      type: 'lesson',
      domainId,
      index: Number.isInteger(n) && n > 0 ? n - 1 : undefined,
    };
  }
  if (page === 'course') return { type: 'course', domainId };
  if (page === 'practice' && domainId) return { type: 'practice', domainId };
  if (page === 'exercises' || page === 'cases') return { type: page, id: id || undefined };
  if (page === 'review') return { type: 'saved' };
  const simple = SIMPLE.find((name) => name === page);
  return simple ? { type: simple } : { type: 'hub' };
}

/** Keeps the current view in the URL so browser Back, refresh and bookmarks work. */
export function useHashView(): [AppView, (view: AppView) => void] {
  const [view, setViewState] = useState<AppView>(() => hashToView(window.location.hash));

  useEffect(() => {
    const onHashChange = () => setViewState(hashToView(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setView = useCallback((next: AppView) => {
    window.location.hash = viewToHash(next);
  }, []);

  return [view, setView];
}
