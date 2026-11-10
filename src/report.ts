import type { AnalysisResult, Astral, WordCategory } from './types.js';
import { WORD_CATEGORIES } from './types.js';

const ASTRAL_NAMES: Record<Astral, string> = {
  high: 'alto astral',
  low: 'baixo astral',
  neutral: 'neutro',
};

const ASTRAL_HEADLINES: Record<Astral, string> = {
  high: 'ALTO ASTRAL — predomínio de palavras positivas',
  low: 'BAIXO ASTRAL — predomínio de palavras negativas',
  neutral: 'NEUTRO — equilíbrio entre palavras positivas e negativas',
};

const CATEGORY_LABELS: Record<WordCategory, string> = {
  positive: 'Positivas',
  negative: 'Negativas',
  neutral: 'Neutras',
};

const numberFormat = new Intl.NumberFormat('pt-BR');

export interface ReportOptions {
  configPath: string;
  top?: number;
}

export function astralName(astral: Astral): string {
  return ASTRAL_NAMES[astral];
}

function formatCategorySection(
  category: WordCategory,
  result: AnalysisResult,
  top: number,
): string[] {
  const words = result.matchedWords.filter((item) => item.category === category);
  const lines = [
    `  ${CATEGORY_LABELS[category]} (${numberFormat.format(result.counts[category])} ocorrência(s))`,
  ];

  if (words.length === 0) {
    lines.push('    (nenhuma palavra encontrada)');
    return lines;
  }

  words.slice(0, top).forEach((item, index) => {
    lines.push(`    ${index + 1}. ${item.word} (${numberFormat.format(item.occurrences)})`);
  });

  if (words.length > top) {
    lines.push(`    ... e mais ${words.length - top} palavra(s)`);
  }

  return lines;
}

export function formatReport(result: AnalysisResult, options: ReportOptions): string {
  const top = options.top ?? 10;
  const rule = '='.repeat(64);
  const lines: string[] = [
    rule,
    '  ANALISADOR DE ASTRAL DE DOCUMENTOS',
    rule,
    `Documento     : ${result.documentPath}`,
    `Configuração  : ${options.configPath}`,
    `Palavras lidas: ${numberFormat.format(result.totalWords)}`,
    '',
    'Ocorrências de palavras do dicionário',
    `  Positivas: ${numberFormat.format(result.counts.positive)}`,
    `  Negativas: ${numberFormat.format(result.counts.negative)}`,
    `  Neutras  : ${numberFormat.format(result.counts.neutral)}`,
    '',
    `Resultado: ${ASTRAL_HEADLINES[result.astral]}`,
    '',
    'Ranking de palavras encontradas',
  ];

  for (const category of WORD_CATEGORIES) {
    lines.push(...formatCategorySection(category, result, top));
    lines.push('');
  }

  if (result.counts.positive === 0 && result.counts.negative === 0) {
    lines.push(
      'Observação: não foram encontradas palavras positivas nem negativas;',
      'o documento é neutro por ausência de sinais.',
      '',
    );
  }

  lines.push(
    'Regra de classificação:',
    '  positivas > negativas  => alto astral',
    '  negativas > positivas  => baixo astral',
    '  empate                 => neutro',
    'As palavras neutras são informativas e não alteram a classificação.',
    rule,
  );

  return lines.join('\n');
}
