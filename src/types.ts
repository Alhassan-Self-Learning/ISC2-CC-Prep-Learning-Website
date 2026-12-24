export type DomainId = 'd1' | 'd2' | 'd3' | 'd4' | 'd5' | 'ai';

export type ReelKind =
  | 'cover'
  | 'concept'
  | 'table'
  | 'diagram'
  | 'callout'
  | 'recap'
  | 'pdf-check'
  | 'quick-review'
  | 'self-check';

export interface ReelBullet {
  label?: string;
  text: string;
}

export interface ReelTable {
  headers: string[];
  rows: string[][];
  caption?: string;
}

export interface ReelCallout {
  variant: 'trap' | 'tip' | 'memory' | 'note' | 'scenario';
  title: string;
  body: string;
}

export interface PdfInlineQuestion {
  id: string;
  question: string;
  choices: [string, string, string, string];
  correctIndex: number;
}

export interface SelfCheckItem {
  question: string;
  answer: string;
}

export interface ReelItem {
  id: string;
  chapter: string;
  objective?: string;
  pages?: string;
  kind: ReelKind;
  title: string;
  lead?: string;
  bullets?: ReelBullet[];
  table?: ReelTable;
  diagramId?: string;
  diagramCaption?: string;
  callout?: ReelCallout;
  secondaryCallout?: ReelCallout;
  pdfQuestions?: PdfInlineQuestion[];
  selfChecks?: SelfCheckItem[];
  numberedList?: string[];
  tags?: string[];
}

export interface PracticeQuestion {
  id: string;
  domainId: DomainId;
  topic: string;
  question: string;
  choices: [string, string, string, string];
  correctIndex: number;
}

export interface DomainSection {
  id: DomainId;
  number: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  examWeight: string;
  weightPercent: number;
  bookPages: string;
  sourcePdf: string;
  objectives: string[];
  reels: ReelItem[];
  practiceQuestions: PracticeQuestion[];
}

export interface FlashcardItem {
  id: string;
  domainId: DomainId;
  category: string;
  front: string;
  back: string;
  pageRef?: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type FontScale = 'compact' | 'standard' | 'large';
export type QuizFeedbackMode = 'immediate' | 'end';

export interface AppSettings {
  theme: ThemeMode;
  fontScale: FontScale;
  showPageTags: boolean;
  showKeyboardHints: boolean;
  reducedMotion: boolean;
  quizFeedbackMode: QuizFeedbackMode;
  dailyGoalReels: number;
}

export interface DomainQuizRecord {
  bestScore: number;
  lastScore: number;
  attempts: number;
  lastAttemptAt: string;
}

export interface MockExamAttempt {
  id: string;
  date: string;
  totalQuestions: number;
  correctCount: number;
  scaledScore: number;
  passed: boolean;
  durationSec: number;
}

export interface StudyProgress {
  completedReels: string[];
  bookmarkedReels: string[];
  lastReelByDomain: Partial<Record<DomainId, number>>;
  quizRecords: Partial<Record<DomainId, DomainQuizRecord>>;
  missedQuestionIds: string[];
  masteredFlashcards: string[];
  mockAttempts: MockExamAttempt[];
  studyDates: string[];
  reelsViewedToday: { date: string; count: number; ids?: string[] };
}

export type AppView =
  | { type: 'hub' }
  | { type: 'reels'; domainId: DomainId; initialIndex?: number }
  | { type: 'practice'; domainId: DomainId }
  | { type: 'mock-exam' }
  | { type: 'flashcards'; initialDomain?: DomainId | 'all' }
  | { type: 'cram' }
  | { type: 'saved' };
