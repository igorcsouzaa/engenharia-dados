export const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

export function normalizeWord(raw: string): string {
  return raw.normalize('NFC').toLocaleLowerCase('pt-BR');
}

export function tokenize(text: string): string[] {
  const matches = text.match(WORD_PATTERN);
  if (!matches) {
    return [];
  }
  return matches.map(normalizeWord);
}

export function isSingleWord(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return false;
  }
  const tokens = tokenize(trimmed);
  return tokens.length === 1 && tokens[0] === normalizeWord(trimmed);
}
