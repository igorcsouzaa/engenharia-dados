import { tokenize } from './text.js';
import type {
  AnalysisResult,
  Astral,
  CategoryCounts,
  MatchedWord,
  WordCategory,
  WordDictionary,
} from './types.js';
import { WORD_CATEGORIES } from './types.js';

export function classify(counts: CategoryCounts): Astral {
  if (counts.positive > counts.negative) {
    return 'high';
  }
  if (counts.negative > counts.positive) {
    return 'low';
  }
  return 'neutral';
}

/** Índice palavra → categoria, para consultar cada palavra do texto em O(1). */
export function buildLookup(dictionary: WordDictionary): Map<string, WordCategory> {
  const lookup = new Map<string, WordCategory>();
  for (const category of WORD_CATEGORIES) {
    for (const word of dictionary[category]) {
      lookup.set(word, category);
    }
  }
  return lookup;
}

export function analyzeText(
  text: string,
  dictionary: WordDictionary,
  documentPath = '',
): AnalysisResult {
  const lookup = buildLookup(dictionary);

  const counts: CategoryCounts = { positive: 0, negative: 0, neutral: 0 };
  const occurrences = new Map<string, MatchedWord>();

  const tokens = tokenize(text);
  for (const token of tokens) {
    const category = lookup.get(token);
    if (!category) {
      continue;
    }

    counts[category] += 1;
    const known = occurrences.get(token);
    if (known) {
      known.occurrences += 1;
    } else {
      occurrences.set(token, { word: token, category, occurrences: 1 });
    }
  }

  const categoryOrder = new Map<WordCategory, number>(
    WORD_CATEGORIES.map((category, index) => [category, index]),
  );

  const matchedWords = [...occurrences.values()].sort((a, b) => {
    if (a.occurrences !== b.occurrences) {
      return b.occurrences - a.occurrences;
    }
    const categoryDiff =
      (categoryOrder.get(a.category) ?? 0) - (categoryOrder.get(b.category) ?? 0);
    if (categoryDiff !== 0) {
      return categoryDiff;
    }
    return a.word.localeCompare(b.word, 'pt-BR');
  });

  return {
    documentPath,
    totalWords: tokens.length,
    counts,
    matchedWords,
    astral: classify(counts),
  };
}
