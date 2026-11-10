import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyzeText, classify } from '../src/analyzer.js';
import type { WordDictionary } from '../src/types.js';

const dictionary: WordDictionary = {
  positive: new Set(['amor', 'alegria']),
  negative: new Set(['medo', 'tristeza']),
  neutral: new Set(['mesa']),
};

test('classify aplica a regra de comparação entre positivas e negativas', () => {
  assert.equal(classify({ positive: 2, negative: 1, neutral: 0 }), 'high');
  assert.equal(classify({ positive: 1, negative: 2, neutral: 9 }), 'low');
  assert.equal(classify({ positive: 3, negative: 3, neutral: 0 }), 'neutral');
  assert.equal(classify({ positive: 0, negative: 0, neutral: 4 }), 'neutral');
});

test('classifica como alto astral quando há mais palavras positivas', () => {
  const result = analyzeText('Amor, amor e alegria. Mas também medo.', dictionary, 'texto.txt');

  assert.equal(result.counts.positive, 3);
  assert.equal(result.counts.negative, 1);
  assert.equal(result.astral, 'high');
  assert.equal(result.documentPath, 'texto.txt');
});

test('classifica como baixo astral quando há mais palavras negativas', () => {
  const result = analyzeText('Medo, medo, tristeza. Ainda assim, amor.', dictionary);

  assert.equal(result.counts.positive, 1);
  assert.equal(result.counts.negative, 3);
  assert.equal(result.astral, 'low');
});

test('classifica como neutro quando positivas e negativas empatam', () => {
  const result = analyzeText('amor medo', dictionary);

  assert.equal(result.counts.positive, 1);
  assert.equal(result.counts.negative, 1);
  assert.equal(result.astral, 'neutral');
});

test('é insensível a maiúsculas e minúsculas', () => {
  const result = analyzeText('AMOR Amor aMoR', dictionary);
  assert.equal(result.counts.positive, 3);
});

test('não conta pedaços de palavras', () => {
  const result = analyzeText('amoral amor-próprio amor', dictionary);
  assert.equal(result.counts.positive, 1);
});

test('palavras neutras são contabilizadas mas não classificam', () => {
  const result = analyzeText('mesa mesa mesa amor medo', dictionary);

  assert.equal(result.counts.neutral, 3);
  assert.equal(result.astral, 'neutral');
  assert.equal(result.totalWords, 5);
});

test('documento sem palavras do dicionário é neutro', () => {
  const result = analyzeText('nada aqui', dictionary);

  assert.deepEqual(result.counts, { positive: 0, negative: 0, neutral: 0 });
  assert.equal(result.astral, 'neutral');
  assert.deepEqual(result.matchedWords, []);
  assert.equal(result.totalWords, 2);
});

test('ranking ordena por ocorrências e desempata por categoria e nome', () => {
  const result = analyzeText('medo medo amor alegria', dictionary);

  assert.deepEqual(
    result.matchedWords.map((item) => [item.word, item.occurrences]),
    [
      ['medo', 2],
      ['alegria', 1],
      ['amor', 1],
    ],
  );
});
