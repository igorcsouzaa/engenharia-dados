import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { analyzeText } from '../src/analyzer.js';
import { parseConfig } from '../src/config.js';

const projectRoot = new URL('../', import.meta.url);

function read(relativePath: string): string {
  return readFileSync(new URL(relativePath, projectRoot), 'utf8');
}

const dictionary = parseConfig(read('config.txt'), 'config.txt');

const scenarios = [
  { file: 'exemplos/texto-alto-astral.txt', expected: 'high' },
  { file: 'exemplos/texto-baixo-astral.txt', expected: 'low' },
  { file: 'exemplos/texto-neutro.txt', expected: 'neutral' },
] as const;

for (const scenario of scenarios) {
  test(`${scenario.file} é classificado como ${scenario.expected}`, () => {
    const result = analyzeText(read(scenario.file), dictionary, scenario.file);

    assert.equal(result.astral, scenario.expected);

    if (scenario.expected === 'high') {
      assert.ok(result.counts.positive > result.counts.negative);
    }

    if (scenario.expected === 'low') {
      assert.ok(result.counts.negative > result.counts.positive);
    }

    if (scenario.expected === 'neutral') {
      assert.equal(result.counts.positive, result.counts.negative);
      assert.ok(result.counts.positive > 0);
    }
  });
}
