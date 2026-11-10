import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { createRequestHandler } from '../src/web.js';

async function withServer(run: (baseUrl: string) => Promise<void>): Promise<void> {
  const server = createServer(createRequestHandler());

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const { port } = address as AddressInfo;

  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test('GET / entrega a página da interface', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /text\/html/);

    const html = await response.text();
    assert.match(html, /Analisador de Astral/);
    assert.match(html, /id="document"/);
  });
});

test('GET /styles.css e /app.js entregam os arquivos estáticos', async () => {
  await withServer(async (baseUrl) => {
    const css = await fetch(`${baseUrl}/styles.css`);
    assert.equal(css.status, 200);
    assert.match(css.headers.get('content-type') ?? '', /text\/css/);

    const app = await fetch(`${baseUrl}/app.js`);
    assert.equal(app.status, 200);
    assert.match(app.headers.get('content-type') ?? '', /javascript/);
  });
});

test('POST /api/analyze classifica o texto sem diferenciar maiúsculas', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Amor, alegria e AMOR. Mas havia medo.',
        config: '[positivas]\namor\nalegria\n[negativas]\nmedo\n',
      }),
    });

    assert.equal(response.status, 200);

    const body = (await response.json()) as {
      astral: string;
      totalWords: number;
      counts: { positive: number; negative: number; neutral: number };
      matchedWords: Array<{ word: string; category: string; occurrences: number }>;
    };

    assert.equal(body.astral, 'high');
    assert.equal(body.counts.positive, 3);
    assert.equal(body.counts.negative, 1);
    assert.ok(
      body.matchedWords.some((item) => item.word === 'amor' && item.occurrences === 2),
    );
    assert.ok(body.totalWords > 0);
  });
});

test('POST /api/analyze rejeita dicionário inválido com mensagem explicativa', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'amor',
        config: '[positivas]\namor\n[negativas]\nAMOR\n',
      }),
    });

    assert.equal(response.status, 400);
    const body = (await response.json()) as { error: string };
    assert.match(body.error, /já foi declarada como positiva/);
  });
});

test('POST /api/analyze rejeita JSON inválido', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ texto inválido',
    });

    assert.equal(response.status, 400);
    const body = (await response.json()) as { error: string };
    assert.match(body.error, /JSON válido/);
  });
});

test('GET /api/dictionary devolve as listas do config.txt', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/dictionary`);
    assert.equal(response.status, 200);

    const body = (await response.json()) as {
      positive: string[];
      negative: string[];
      neutral: string[];
    };

    assert.ok(body.positive.includes('amor'));
    assert.ok(body.negative.includes('medo'));
    assert.ok(body.neutral.includes('mesa'));
  });
});

test('GET /api/exemplos/alto devolve o texto de exemplo', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/exemplos/alto`);
    assert.equal(response.status, 200);

    const body = (await response.json()) as { name: string; text: string };
    assert.equal(body.name, 'alto');
    assert.match(body.text, /sol/);

    const missing = await fetch(`${baseUrl}/api/exemplos/inexistente`);
    assert.equal(missing.status, 404);
  });
});

test('rota desconhecida devolve 404', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/pagina-inexistente`);
    assert.equal(response.status, 404);
  });
});
