import type { DomainSection, ReelItem } from '../types';

export interface Chapter {
  title: string;
  lessons: Array<{ lesson: ReelItem; index: number }>;
}

/** A domain's lessons, grouped into its chapters */
export function getChapters(domain: DomainSection): Chapter[] {
  const chapters: Chapter[] = [];
  domain.reels.forEach((lesson, index) => {
    const last = chapters[chapters.length - 1];
    if (last?.title === lesson.chapter) last.lessons.push({ lesson, index });
    else chapters.push({ title: lesson.chapter, lessons: [{ lesson, index }] });
  });
  return chapters;
}

/** "Ch 5: Governance" becomes "Chapter 5: Governance" */
export const chapterTitle = (title: string) => title.replace(/^Ch (\d)/, 'Chapter $1');
