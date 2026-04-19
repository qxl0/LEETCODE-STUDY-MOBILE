export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Unknown';

export type ProblemStatus = 'done' | 'review' | 'none';

export type LcStatus = 'ac' | 'notac' | null;

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export interface Problem {
  slug: string;
  number: number | null;
  title: string;
  difficulty: Difficulty;
  category: string;
  topicTags: string[];
  description: string;
  filePath?: string | null;
  hasLocalFile?: boolean;
  hasGuan?: boolean;
  hasNeetcode?: boolean;
  frequency?: number | null;
  paidOnly?: boolean;
}

export interface ProblemDetail extends Problem {
  code: string | null;
  variants: string[];
  html?: string;
  hasLocalFile: boolean;
}

export interface DbCategory {
  id: string;
  label: string;
  dir_name: string | null;
  sort_order: number;
  enabled: boolean;
}

export interface Progress {
  [slug: string]: ProblemStatus;
}

export interface ProblemNote {
  id: number;
  slug: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface ReviewStats {
  dueToday: number;
  totalEnrolled: number;
  reviewedToday: number;
}

export interface ReviewQueueItem extends Problem {
  due_date: string;
}

export interface StudyLogEntry {
  id: number;
  slug: string;
  event: string;
  note: string | null;
  logged_at: string;
}
