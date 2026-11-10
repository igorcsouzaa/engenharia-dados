import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ConfigError, parseConfig } from '../src/config.js';

test('lê as três seções, ignora comentários e normaliza as palavras', () => {
  const dictionary = parseConfig(`
    # comentário
    [positivas]
    Amor
    // outro comentário
    PAZ

    [negativas]
    Medo

    [neutras]
    Mesa
  `);

  assert.deepEqual([...dictionary.positive].sort(), ['amor', 'paz']);
  assert.deepEqual([...dictionary.negative], ['medo']);
  assert.deepEqual([...dictionary.neutral], ['mesa']);
});

test('aceita nomes de seção no singular', () => {
  const dictionary = parseConfig('[positiva]\namor\n[negativa]\nmedo\n[neutra]\nmesa');
  assert.equal(dictionary.positive.has('amor'), true);
  assert.equal(dictionary.negative.has('medo'), true);
  assert.equal(dictionary.neutral.has('mesa'), true);
});

test('rejeita palavra antes de qualquer seção', () => {
  assert.throws(
    () => parseConfig('amor\n[positivas]', 'config.txt'),
    (error: unknown) =>
      error instanceof ConfigError &&
      /antes de qualquer seção/.test(error.message),
  );
});

test('rejeita seção desconhecida informando a linha', () => {
  assert.throws(
    () => parseConfig('[positivas]\namor\n[duvidosas]\nmesa', 'config.txt'),
    (error: unknown) =>
      error instanceof ConfigError && /config\.txt:3/.test(error.message),
  );
});

test('rejeita a mesma palavra em categorias diferentes', () => {
  assert.throws(
    () => parseConfig('[positivas]\namor\n[negativas]\nAMOR'),
    (error: unknown) =>
      error instanceof ConfigError &&
      /já foi declarada como positiva/.test(error.message),
  );
});

test('ignora repetição dentro da mesma seção', () => {
  const dictionary = parseConfig('[positivas]\namor\namor\n');
  assert.equal(dictionary.positive.size, 1);
});

test('rejeita expressões com espaço', () => {
  assert.throws(
    () => parseConfig('[positivas]\nmuito bom'),
    (error: unknown) =>
      error instanceof ConfigError && /não é uma palavra válida/.test(error.message),
  );
});
