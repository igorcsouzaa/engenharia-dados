import { analyzeText, buildLookup } from './analyzer.js';
import { parseConfig } from './config.js';
import { DEMO_CONFIG, EXAMPLES } from './examples.js';
import { WORD_PATTERN, normalizeWord } from './text.js';
import type { AnalysisResult, Astral, WordCategory, WordDictionary } from './types.js';
import { WORD_CATEGORIES } from './types.js';

const CATEGORY_LABELS: Record<WordCategory, string> = {
  positive: 'Positivas',
  negative: 'Negativas',
  neutral: 'Neutras',
};

interface VerdictView {
  icon: string;
  title: string;
  description: string;
  rule: string;
}

function verdictView(result: AnalysisResult): VerdictView {
  const { positive, negative } = result.counts;
  const views: Record<Astral, VerdictView> = {
    high: {
      icon: '☀',
      title: 'ALTO ASTRAL',
      description: 'Predomínio de palavras positivas',
      rule: 'Positivas > negativas = alto astral',
    },
    low: {
      icon: '☁',
      title: 'BAIXO ASTRAL',
      description: 'Predomínio de palavras negativas',
      rule: 'Negativas > positivas = baixo astral',
    },
    neutral: {
      icon: '◐',
      title: 'NEUTRO',
      description:
        positive === 0 && negative === 0
          ? 'Nenhuma palavra positiva ou negativa encontrada'
          : 'Equilíbrio entre positivas e negativas',
      rule: 'Positivas = negativas = neutro',
    },
  };
  return views[result.astral];
}

/** Busca um elemento obrigatório da página; falha cedo se o HTML mudar. */
function $<T extends HTMLElement = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Elemento não encontrado na página: ${selector}`);
  }
  return element;
}

function escapeHtml(value: string): string {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return value.replace(/[&<>"']/g, (char) => entities[char] ?? char);
}

const formatNumber = (value: number) => value.toLocaleString('pt-BR');

const input = $<HTMLTextAreaElement>('#document-text');
const statusLine = $('#status');
const documentName = $('#document-name');
const exampleSelect = $<HTMLSelectElement>('#example-select');

let dictionary: WordDictionary = parseConfig(DEMO_CONFIG, 'dicionário de demonstração');

function highlight(text: string): string {
  const lookup = buildLookup(dictionary);
  const pattern = new RegExp(WORD_PATTERN.source, WORD_PATTERN.flags);
  let html = '';
  let last = 0;

  for (const match of text.matchAll(pattern)) {
    const word = match[0];
    const index = match.index ?? 0;
    html += escapeHtml(text.slice(last, index));
    const category = lookup.get(normalizeWord(word));
    html += category
      ? `<mark class="${category}">${escapeHtml(word)}</mark>`
      : escapeHtml(word);
    last = index + word.length;
  }

  return html + escapeHtml(text.slice(last));
}

function render(text: string, result: AnalysisResult): void {
  const { counts } = result;
  const view = verdictView(result);

  $('#verdict').className = `verdict ${result.astral}`;
  $('#verdict-icon').textContent = view.icon;
  $('#verdict-title').textContent = view.title;
  $('#verdict-description').textContent = view.description;
  $('#rule-equation').textContent = view.rule;
  $('#rule-proof').textContent =
    `${formatNumber(counts.positive)} positivas · ${formatNumber(counts.negative)} negativas`;
  $('#word-count').textContent = `${formatNumber(result.totalWords)} palavras`;

  const max = Math.max(counts.positive, counts.negative, counts.neutral, 1);
  $('#metrics').innerHTML = WORD_CATEGORIES.map(
    (category) => `
      <div class="metric">
        <div class="metric-top"><span>${CATEGORY_LABELS[category]}</span><strong>${formatNumber(counts[category])}</strong></div>
        <div class="track"><div class="fill ${category}" style="width:${(counts[category] / max) * 100}%"></div></div>
      </div>`,
  ).join('');

  $('#word-list').innerHTML = result.matchedWords.length
    ? result.matchedWords
        .slice(0, 14)
        .map(
          (item) =>
            `<span class="chip ${item.category}">${escapeHtml(item.word)} · ${item.occurrences}</span>`,
        )
        .join('')
    : '<span class="empty">Nenhuma palavra do dicionário foi encontrada.</span>';

  $('#highlighted-text').innerHTML = text
    ? highlight(text)
    : '<span class="empty">Insira um texto para ver os destaques.</span>';
}

function analyze(): void {
  const text = input.value;
  render(text, analyzeText(text, dictionary));
}

function isAstral(value: string | undefined): value is Astral {
  return value === 'high' || value === 'low' || value === 'neutral';
}

function loadExample(key: Astral): void {
  const example = EXAMPLES[key];
  input.value = example.text;
  documentName.textContent = `Exemplo: ${example.file}`;
  exampleSelect.value = key;
  analyze();
}

/** Lê o arquivo escolhido num <input type="file"> e limpa a seleção. */
async function readChosenFile(event: Event): Promise<{ name: string; text: string } | null> {
  const fileInput = event.target as HTMLInputElement;
  const file = fileInput.files?.[0];
  if (!file) {
    return null;
  }
  const text = (await file.text()).replace(/^﻿/, '');
  fileInput.value = '';
  return { name: file.name, text };
}

exampleSelect.addEventListener('change', () => {
  if (isAstral(exampleSelect.value)) {
    loadExample(exampleSelect.value);
  }
});

document.querySelectorAll<HTMLButtonElement>('[data-example]').forEach((button) => {
  button.addEventListener('click', () => {
    if (isAstral(button.dataset.example)) {
      loadExample(button.dataset.example);
    }
  });
});

$('#analyze-button').addEventListener('click', analyze);

input.addEventListener('input', () => {
  documentName.textContent = 'Texto inserido manualmente';
  analyze();
});

$('#text-file').addEventListener('change', async (event) => {
  const file = await readChosenFile(event);
  if (!file) return;
  input.value = file.text;
  documentName.textContent = `Arquivo: ${file.name}`;
  statusLine.textContent = `Texto carregado: ${file.name}`;
  analyze();
});

$('#config-file').addEventListener('change', async (event) => {
  const file = await readChosenFile(event);
  if (!file) return;
  try {
    dictionary = parseConfig(file.text, file.name);
    statusLine.textContent = `Configuração carregada: ${file.name}`;
    analyze();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    statusLine.textContent = `Configuração inválida: ${message}`;
  }
});

loadExample('high');
