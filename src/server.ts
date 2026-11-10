import { createServer } from 'node:http';
import { createRequestHandler } from './web.js';

const port = Number.parseInt(process.env.PORT ?? '3000', 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT inválida. Informe um número entre 1 e 65535.');
  process.exit(1);
}

const server = createServer(createRequestHandler());

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `A porta ${port} já está em uso. Encerre o outro processo ou use outra porta, por exemplo: PORT=3001 npm run web`,
    );
  } else {
    console.error(error);
  }
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Interface do Analisador de Astral: http://localhost:${port}`);
});
