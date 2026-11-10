import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeText } from './analyzer.js';
import { ConfigError, loadConfig, parseConfig } from './config.js';
import { astralName } from './report.js';
import type { WordDictionary } from './types.js';

const PROJECT_ROOT = fileURLToPath(new URL('../', import.meta.url));
const PUBLIC_DIR = join(PROJECT_ROOT, 'public');
const CONFIG_PATH = join(PROJECT_ROOT, 'config.txt');

const MAX_BODY_BYTES = 5 * 1024 * 1024;
const MAX_TEXT_LENGTH = 2_000_000;
const MAX_CONFIG_LENGTH = 200_000;

const STATIC_ROUTES: Record<string, { file: string; type: string }> = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/styles.css': { file: 'styles.css', type: 'text/css; charset=utf-8' },
  '/app.js': { file: 'app.js', type: 'text/javascript; charset=utf-8' },
};

const EXAMPLES: Record<string, string> = {
  alto: 'exemplos/texto-alto-astral.txt',
  baixo: 'exemplos/texto-baixo-astral.txt',
  neutro: 'exemplos/texto-neutro.txt',
};

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export type RequestHandler = (req: IncomingMessage, res: ServerResponse) => void;

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function sendText(
  res: ServerResponse,
  status: number,
  body: string,
  type = 'text/plain; charset=utf-8',
): void {
  res.writeHead(status, {
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function sendStatic(res: ServerResponse, file: string, type: string): void {
  try {
    const content = readFileSync(join(PUBLIC_DIR, file));
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': content.byteLength,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(content);
  } catch {
    sendText(res, 500, 'Arquivo da interface não encontrado.');
  }
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  let tooLarge = false;

  for await (const chunk of req) {
    if (tooLarge) {
      continue;
    }
    const buffer = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
    size += buffer.byteLength;
    if (size > MAX_BODY_BYTES) {
      tooLarge = true;
      chunks.length = 0;
      continue;
    }
    chunks.push(buffer);
  }

  if (tooLarge) {
    throw new HttpError(413, 'O texto enviado é muito grande (limite de 5 MB).');
  }

  return Buffer.concat(chunks).toString('utf8');
}

function parseAnalyzePayload(raw: string): { text: string; config: string } {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'O corpo da requisição deve ser um JSON válido.');
  }

  if (typeof payload !== 'object' || payload === null) {
    throw new HttpError(400, 'Envie um objeto JSON com os campos "text" e "config".');
  }

  const { text, config } = payload as Record<string, unknown>;

  if (typeof text !== 'string') {
    throw new HttpError(400, 'O campo "text" deve conter o texto do documento.');
  }
  if (typeof config !== 'string') {
    throw new HttpError(400, 'O campo "config" deve conter as listas de palavras.');
  }
  if (text.length > MAX_TEXT_LENGTH) {
    throw new HttpError(413, 'O documento excede o limite de 2 milhões de caracteres.');
  }
  if (config.length > MAX_CONFIG_LENGTH) {
    throw new HttpError(413, 'O dicionário excede o limite de 200 mil caracteres.');
  }

  return { text, config };
}

async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader('Referrer-Policy', 'no-referrer');

  const url = new URL(req.url ?? '/', 'http://localhost');
  const { pathname } = url;

  if (req.method === 'GET' && STATIC_ROUTES[pathname]) {
    const route = STATIC_ROUTES[pathname];
    if (route) {
      sendStatic(res, route.file, route.type);
      return;
    }
  }

  if (req.method === 'GET' && pathname === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && pathname === '/api/dictionary') {
    try {
      const dictionary = loadConfig(CONFIG_PATH);
      sendJson(res, 200, {
        positive: [...dictionary.positive],
        negative: [...dictionary.negative],
        neutral: [...dictionary.neutral],
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new HttpError(500, `Não foi possível carregar o dicionário padrão: ${reason}`);
    }
    return;
  }

  if (req.method === 'GET' && pathname.startsWith('/api/exemplos/')) {
    const name = pathname.slice('/api/exemplos/'.length);
    const file = EXAMPLES[name];
    if (!file) {
      throw new HttpError(404, 'Exemplo não encontrado.');
    }
    try {
      const text = readFileSync(join(PROJECT_ROOT, file), 'utf8');
      sendJson(res, 200, { name, text });
    } catch {
      throw new HttpError(500, 'Não foi possível carregar o exemplo.');
    }
    return;
  }

  if (pathname === '/api/analyze') {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      sendJson(res, 405, { error: 'Use o método POST para analisar um texto.' });
      return;
    }

    const raw = await readBody(req);
    const { text, config } = parseAnalyzePayload(raw);

    let dictionary: WordDictionary;
    try {
      dictionary = parseConfig(config, 'dicionário da interface');
    } catch (error) {
      if (error instanceof ConfigError) {
        throw new HttpError(400, error.message);
      }
      throw error;
    }

    const result = analyzeText(text, dictionary, 'texto da interface');
    sendJson(res, 200, {
      totalWords: result.totalWords,
      counts: result.counts,
      astral: result.astral,
      astralName: astralName(result.astral),
      matchedWords: result.matchedWords,
    });
    return;
  }

  if (pathname.startsWith('/api/')) {
    throw new HttpError(404, 'Rota de API não encontrada.');
  }

  sendText(res, 404, 'Página não encontrada.');
}

export function createRequestHandler(): RequestHandler {
  return (req, res) => {
    handleRequest(req, res).catch((error: unknown) => {
      if (res.headersSent) {
        res.end();
        return;
      }
      if (error instanceof HttpError) {
        sendJson(res, error.status, { error: error.message });
        return;
      }
      console.error(error);
      sendJson(res, 500, { error: 'Erro interno no servidor.' });
    });
  };
}
