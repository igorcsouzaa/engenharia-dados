#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { analyzeText } from './analyzer.js';
import { loadConfig } from './config.js';
import { astralName, formatReport } from './report.js';

const USAGE = `Analisador de astral de documentos (PRJ.ED.14)

Uso:
  npm run dev -- --texto <arquivo> [opções]
  npm start -- --texto <arquivo> [opções]

Opções:
  -t, --texto <arquivo>   Documento a analisar (também pode ser o 1º argumento posicional)
  -c, --config <arquivo>  Dicionário de palavras (padrão: config.txt)
      --top <n>           Máximo de palavras por categoria no ranking (padrão: 10)
      --json              Imprime o resultado em JSON
  -h, --help              Mostra esta ajuda

Exemplo:
  npm run dev -- --texto exemplos/texto-alto-astral.txt
`;

function parseCliArgs() {
  return parseArgs({
    options: {
      config: { type: 'string', short: 'c', default: 'config.txt' },
      texto: { type: 'string', short: 't' },
      top: { type: 'string', default: '10' },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    allowPositionals: true,
    strict: true,
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function readDocument(path: string): string {
  try {
    return readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
  } catch (error) {
    throw new Error(`Não foi possível ler o documento "${path}": ${errorMessage(error)}`);
  }
}

function main(): number {
  let parsed: ReturnType<typeof parseCliArgs>;

  try {
    parsed = parseCliArgs();
  } catch (error) {
    console.error(`Erro: ${errorMessage(error)}`);
    console.error('');
    console.error(USAGE);
    return 1;
  }

  const { values, positionals } = parsed;

  if (values.help) {
    console.log(USAGE);
    return 0;
  }

  if (positionals.length > 1) {
    console.error('Erro: informe somente um documento por execução.');
    return 1;
  }

  const documentPath = values.texto ?? positionals[0];
  if (!documentPath) {
    console.error('Erro: informe o documento a analisar com --texto <arquivo>.');
    console.error('');
    console.error(USAGE);
    return 1;
  }

  const configPath = values.config ?? 'config.txt';
  const rawTop = values.top ?? '10';
  const top = Number(rawTop);
  if (!Number.isInteger(top) || top < 1) {
    console.error(`Erro: valor inválido para --top: "${rawTop}". Use um inteiro maior que zero.`);
    return 1;
  }

  try {
    const dictionary = loadConfig(configPath);
    const content = readDocument(documentPath);
    const result = analyzeText(content, dictionary, documentPath);

    if (values.json) {
      console.log(
        JSON.stringify(
          {
            documentPath,
            configPath,
            totalWords: result.totalWords,
            counts: result.counts,
            astral: result.astral,
            astralName: astralName(result.astral),
            matchedWords: result.matchedWords,
          },
          null,
          2,
        ),
      );
    } else {
      console.log(formatReport(result, { configPath, top }));
    }
  } catch (error) {
    console.error(`Erro: ${errorMessage(error)}`);
    return 1;
  }

  return 0;
}

process.exitCode = main();
