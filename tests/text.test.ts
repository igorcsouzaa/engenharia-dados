import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSingleWord, normalizeWord, tokenize } from '../src/text.js';

test('tokenize converte para minúsculas e ignora pontuação', () => {
  assert.deepEqual(tokenize('Olá, MUNDO! Tudo bem?'), ['olá', 'mundo', 'tudo', 'bem']);
});

test('tokenize preserva acentos e palavras com hífen ou apóstrofo', () => {
  assert.deepEqual(tokenize("Amor-próprio, d'água"), ['amor-próprio', "d'água"]);
});

test('normalizeWord unifica a palavra em NFC e minúsculas', () => {
  const decomposed = 'cafe\u0301';
  assert.equal(normalizeWord(decomposed), 'café');
});

test('isSingleWord aceita palavras válidas', () => {
  assert.equal(isSingleWord('coração'), true);
  assert.equal(isSingleWord('amor-próprio'), true);
  assert.equal(isSingleWord("d'água"), true);
  assert.equal(isSingleWord('  paz  '), true);
});

test('isSingleWord rejeita expressões, pontuação e vazio', () => {
  assert.equal(isSingleWord('bom dia'), false);
  assert.equal(isSingleWord('amor!'), false);
  assert.equal(isSingleWord(''), false);
});
