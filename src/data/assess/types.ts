import type { DomainId } from '../../types';

/** One question in any assessment, whatever its source. */
export interface AssessQuestion {
  id: string;
  domainId: DomainId;
  topic: string;
  question: string;
  choices: readonly string[];
  correctIndex: number;
  /** Why the right answer is right */
  why: string;
  /** Id of the lesson that teaches it */
  lesson: string;
  /** Keep the choices in the written order (true or false) */
  fixedOrder?: boolean;
}

export interface CaseExhibit {
  title: string;
  /** Plain paragraphs */
  text?: string[];
  table?: { headers: string[]; rows: string[][] };
  /** Preformatted lines such as a log extract */
  log?: string[];
}

export interface CaseStudy {
  id: string;
  title: string;
  domainId: DomainId;
  summary: string;
  background: string[];
  exhibits: CaseExhibit[];
  questions: AssessQuestion[];
}

interface ExerciseBase {
  id: string;
  title: string;
  domainId: DomainId;
  instruction: string;
  why: string;
  lesson: string;
}
export interface OrderExercise extends ExerciseBase {
  type: 'order';
  /** In the correct order */
  items: string[];
}
export interface MatchExercise extends ExerciseBase {
  type: 'match';
  pairs: Array<[prompt: string, answer: string]>;
}
export interface SortExercise extends ExerciseBase {
  type: 'sort';
  groups: string[];
  items: Array<[item: string, groupIndex: number]>;
}
export type Exercise = OrderExercise | MatchExercise | SortExercise;

export interface GlossaryTerm {
  term: string;
  /** Spelled-out form of an acronym */
  long?: string;
  def: string;
  domainId: DomainId;
  lesson: string;
}
