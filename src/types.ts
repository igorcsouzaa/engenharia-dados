export type WordCategory = 'positive' | 'negative' | 'neutral';

export const WORD_CATEGORIES: readonly WordCategory[] = [
  'positive',
  'negative',
  'neutral',
];

export interface WordDictionary {
  readonly positive: ReadonlySet<string>;
  readonly negative: ReadonlySet<string>;
  readonly neutral: ReadonlySet<string>;
}

export interface CategoryCounts {
  positive: number;
  negative: number;
  neutral: number;
}

export interface MatchedWord {
  word: string;
  category: WordCategory;
  occurrences: number;
}

export type Astral = 'high' | 'low' | 'neutral';

export interface AnalysisResult {
  documentPath: string;
  totalWords: number;
  counts: CategoryCounts;
  matchedWords: MatchedWord[];
  astral: Astral;
}
