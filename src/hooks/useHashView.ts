import { useCallback, useEffect, useState } from 'react';
import type { AppView, DomainId } from '../types';

const DOMAIN_IDS: DomainId[] = ['d1', 'd2', 'd3', 'd4', 'd5', 'ai'];

/** Reel numbers are 1-based in the URL so they match the "Reel 3 of 25" label. */
export function viewToHash(view: AppView): string {
  switch (view.type) {
    case 'reels':
      return `#/learn/${view.domainId}${
        view.initialIndex !== undefined ? `/${view.initialIndex + 1}` : ''
      }`;
    case 'practice':
      return `#/practice/${view.domainId}`;
    case 'mock-exam':
      return '#/mock-exam';
    case 'flashcards':
      return '#/flashcards';
    case 'cram':
      return '#/cram';
    case 'saved':
      return '#/review';
    default:
      return '#/';
  }
}

function hashToView(hash: string): AppView {
  const [page, id, reel] = hash.replace(/^#\/?/, '').split('/');
  const domainId = DOMAIN_IDS.find((d) => d === id);

  if (page === 'learn' && domainId) {
    const n = Number(reel);
    return {
      type: 'reels',
      domainId,
      initialIndex: Number.isInteger(n) && n > 0 ? n - 1 : undefined,
    };
  }
  if (page === 'practice' && domainId) return { type: 'practice', domainId };
  if (page === 'mock-exam') return { type: 'mock-exam' };
  if (page === 'flashcards') return { type: 'flashcards', initialDomain: 'all' };
  if (page === 'cram') return { type: 'cram' };
  if (page === 'review') return { type: 'saved' };
  return { type: 'hub' };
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
