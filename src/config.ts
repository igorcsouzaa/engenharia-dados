import { readFileSync } from 'node:fs';
import { isSingleWord, normalizeWord } from './text.js';
import type { WordCategory, WordDictionary } from './types.js';

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

const SECTION_ALIASES: ReadonlyMap<string, WordCategory> = new Map([
  ['positivas', 'positive'],
  ['positiva', 'positive'],
  ['negativas', 'negative'],
  ['negativa', 'negative'],
  ['neutras', 'neutral'],
  ['neutra', 'neutral'],
]);

const CATEGORY_LABELS: Record<WordCategory, string> = {
  positive: 'positiva',
  negative: 'negativa',
  neutral: 'neutra',
};

export function parseConfig(
  content: string,
  sourceName = 'config.txt',
): WordDictionary {
  const sets: Record<WordCategory, Set<string>> = {
    positive: new Set(),
    negative: new Set(),
    neutral: new Set(),
  };
  const owners = new Map<string, WordCategory>();
  let currentSection: WordCategory | null = null;

  const lines = content.replace(/^\uFEFF/, '').split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const line = rawLine.trim();

    if (line === '' || line.startsWith('#') || line.startsWith('//')) {
      return;
    }

    if (line.startsWith('[') && line.endsWith(']')) {
      const sectionName = line.slice(1, -1).trim().toLocaleLowerCase('pt-BR');
      const category = SECTION_ALIASES.get(sectionName);
      if (!category) {
        throw new ConfigError(
          `${sourceName}:${lineNumber}: seção desconhecida "${line}". ` +
            'Use [positivas], [negativas] ou [neutras].',
        );
      }
      currentSection = category;
      return;
    }

    if (currentSection === null) {
      throw new ConfigError(
        `${sourceName}:${lineNumber}: a palavra "${line}" aparece antes de qualquer seção.`,
      );
    }

    if (!isSingleWord(line)) {
      throw new ConfigError(
        `${sourceName}:${lineNumber}: "${line}" não é uma palavra válida. ` +
          'Cadastre uma palavra por linha (letras, números, hífen ou apóstrofo).',
      );
    }

    const word = normalizeWord(line);
    const existingCategory = owners.get(word);

    if (existingCategory === currentSection) {
      return;
    }

    if (existingCategory) {
      throw new ConfigError(
        `${sourceName}:${lineNumber}: a palavra "${word}" já foi declarada ` +
          `como ${CATEGORY_LABELS[existingCategory]}.`,
      );
    }

    owners.set(word, currentSection);
    sets[currentSection].add(word);
  });

  return {
    positive: sets.positive,
    negative: sets.negative,
    neutral: sets.neutral,
  };
}

export function loadConfig(path: string): WordDictionary {
  let content: string;
  try {
    content = readFileSync(path, 'utf8');
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new ConfigError(`Não foi possível ler a configuração "${path}": ${reason}`);
  }
  return parseConfig(content, path);
}
