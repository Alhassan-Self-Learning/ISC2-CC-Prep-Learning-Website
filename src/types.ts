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

export type AssessmentKind =
  | 'diagnostic'
  | 'quiz'
  | 'facts'
  | 'exercise'
  | 'case'
  | 'custom'
  | 'mock';

/** One finished assessment, of any kind */
export interface AssessmentRecord {
  id: string;
  kind: AssessmentKind;
  title: string;
  date: string;
  correct: number;
  total: number;
  durationSec: number;
  /** [correct, total] for each domain that appeared */
  byDomain: Partial<Record<DomainId, [number, number]>>;
  /** Which case, exercise or domain it was, so a page can find its own results */
  refId?: string;
}

export interface QuestionStat {
  seen: number;
  correct: number;
  lastCorrect: boolean;
}

/** Spaced repetition state of one flashcard */
export interface CardState {
  /** 0 is new or forgotten. Each good answer moves the card up a step. */
  step: number;
  /** Local date the card is next due */
  due: string;
}

export interface LessonNote {
  text: string;
  updatedAt: string;
}

export interface StudyPlan {
  examDate: string;
  /** Days of the week to study, 0 is Sunday */
  weekdays: number[];
  /** What was finished when today began, so today's list stays put while it is worked through */
  snapshot: { date: string; lessons: string[]; quizzes: DomainId[] };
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
  assessments: AssessmentRecord[];
  questionStats: Record<string, QuestionStat>;
  cards: Record<string, CardState>;
  notes: Record<string, LessonNote>;
  /** How many lessons, questions and cards were done on each date */
  activity: Record<string, number>;
  plan: StudyPlan | null;
}

export type AppView =
  | { type: 'hub' }
  | { type: 'course'; domainId?: DomainId }
  | { type: 'lesson'; domainId: DomainId; index?: number }
  | { type: 'assessments' }
  | { type: 'practice'; domainId: DomainId }
  | { type: 'mock-exam' }
  | { type: 'diagnostic' }
  | { type: 'custom-test' }
  | { type: 'facts' }
  | { type: 'exercises'; id?: string }
  | { type: 'cases'; id?: string }
  | { type: 'flashcards' }
  | { type: 'glossary' }
  | { type: 'cram' }
  | { type: 'notebook' }
  | { type: 'saved' }
  | { type: 'plan' }
  | { type: 'progress' };
