# Analisador de Astral de Documentos

Projeto TypeScript para o enunciado **PRJ.ED.14**: uma ferramenta com **interface web** e
**linha de comando** que avalia o "astral" de um texto com base em um dicionário
configurável de palavras positivas, negativas e neutras. O resultado pode apoiar, por
exemplo, um psicólogo na decisão de recomendar (ou não) uma leitura a um paciente.

## Como a classificação funciona

1. O programa lê o dicionário definido em `config.txt`.
2. O documento é dividido em palavras, com comparação **insensível a
   maiúsculas/minúsculas**.
3. As ocorrências de cada palavra são contadas e agrupadas por categoria.
4. A classificação segue a regra:

| Condição | Classificação |
| --- | --- |
| positivas > negativas | **alto astral** |
| negativas > positivas | **baixo astral** |
| positivas = negativas | **neutro** |

Palavras **neutras** são contabilizadas apenas para fins informativos: não alteram a
classificação. Um documento sem palavras positivas nem negativas também é classificado
como neutro.

## Requisitos

- Node.js 20.6 ou superior (testado com Node 24)
- npm

## Instalação

```bash
npm install
```

## Interface visual (web)

A forma mais simples de usar o projeto é pela interface no navegador:

```bash
npm run web
```

Depois abra **http://localhost:3000**. Na interface é possível:

- colar o texto no campo principal ou carregar um arquivo `.txt`;
- carregar os textos de exemplo (alto, baixo e neutro);
- personalizar as listas de palavras positivas, negativas e neutras;
- ver a classificação, as contagens, o equilíbrio positivo/negativo e o ranking de palavras.

Se a porta 3000 estiver ocupada, use outra:

```bash
PORT=3001 npm run web
```

No PowerShell: `$env:PORT=3001; npm run web`.

Para servir a versão compilada:

```bash
npm run build
npm run web:start
```

A interface também funciona offline: o servidor Node entrega o HTML, o CSS e o JavaScript
e expõe uma pequena API local (`/api/dictionary`, `/api/analyze` e `/api/exemplos/:nome`).

## Uso pela linha de comando

Modo desenvolvimento (executa o TypeScript diretamente com `tsx`):

```bash
npm run dev -- --texto exemplos/texto-alto-astral.txt
```

Modo compilado:

```bash
npm run build
npm start -- --texto exemplos/texto-alto-astral.txt
```

O documento também pode ser passado como argumento posicional:

```bash
npm run dev -- exemplos/texto-baixo-astral.txt --top 5
```

### Opções da CLI

| Opção | Descrição |
| --- | --- |
| `-t, --texto <arquivo>` | Documento a analisar (ou 1º argumento posicional) |
| `-c, --config <arquivo>` | Dicionário de palavras (padrão: `config.txt`) |
| `--top <n>` | Máximo de palavras por categoria no ranking (padrão: 10) |
| `--json` | Imprime o resultado em JSON, útil para integrar com outros sistemas |
| `-h, --help` | Exibe a ajuda |

Exemplo de saída:

```text
================================================================
  ANALISADOR DE ASTRAL DE DOCUMENTOS
================================================================
Documento     : exemplos/texto-alto-astral.txt
Configuração  : config.txt
Palavras lidas: 154

Ocorrências de palavras do dicionário
  Positivas: 19
  Negativas: 2
  Neutras  : 20

Resultado: ALTO ASTRAL — predomínio de palavras positivas

Ranking de palavras encontradas
  Positivas (19 ocorrência(s))
    1. abraço (1)
    2. alegria (1)
    ...
```

O código de saída é `0` em caso de sucesso e `1` para erros de uso, leitura de arquivo
ou configuração inválida.

## Formato do `config.txt`

O arquivo é dividido em três seções. Cada linha contém uma única palavra; linhas em
branco e linhas iniciadas por `#` ou `//` são ignoradas.

```ini
[positivas]
amor
alegria
esperança

[negativas]
medo
tristeza
solidão

[neutras]
mesa
tempo
cidade
```

Regras de validação:

- a mesma palavra não pode aparecer em duas seções;
- palavras são normalizadas para minúsculas;
- expressões com espaço não são aceitas (cadastre uma palavra por linha);
- nomes de seção no singular (`[positiva]`, `[negativa]`, `[neutra]`) também funcionam;
- os erros informam arquivo e linha para facilitar a correção.

O dicionário de exemplo já inclui formas flexionadas comuns (plurais e femininos) para
reduzir falsos negativos, já que o analisador não faz stemming.

## Estrutura do projeto

```text
.
├── config.txt                  # dicionário de exemplo
├── exemplos/
│   ├── texto-alto-astral.txt
│   ├── texto-baixo-astral.txt
│   └── texto-neutro.txt
├── public/
│   ├── index.html              # interface web
│   ├── styles.css
│   └── app.js
├── src/
│   ├── index.ts                # entrada da CLI (argumentos, leitura de arquivos)
│   ├── server.ts               # servidor da interface web
│   ├── web.ts                  # rotas HTTP e API JSON
│   ├── config.ts               # parser e validação do config.txt
│   ├── text.ts                 # normalização e tokenização
│   ├── analyzer.ts             # contagem das ocorrências e classificação
│   ├── report.ts               # relatório textual e rótulos
│   └── types.ts                # tipos compartilhados
└── tests/
    ├── config.test.ts
    ├── text.test.ts
    ├── analyzer.test.ts
    ├── integration.test.ts
    └── web.test.ts
```

## Testes

```bash
npm test
npm run typecheck
```

Os testes cobrem o parser do dicionário (comentários, seções, duplicidades e erros de
formato), a tokenização (acentos, hífen, apóstrofo e caixa), a regra de classificação, os
textos de exemplo e as rotas HTTP da interface (página, arquivos estáticos, API de análise,
dicionário, exemplos e erros).

## Decisões e limitações

- **Caixa**: `Amor`, `AMOR` e `amor` são a mesma palavra.
- **Acentos são significativos**: `voce` e `você` são palavras diferentes. Cadastre as
  variantes desejadas no dicionário.
- **Sem stemming**: `casa` não conta ocorrências de `casas`. O dicionário deve listar as
  formas que se deseja considerar.
- **Palavra inteira**: `amor` não é contado dentro de `amoral`; a tokenização respeita
  limites de palavra e mantém hífen/apóstrofo (`amor-próprio`, `d'água`).
- **Empate**: qualquer empate entre positivas e negativas resulta em neutro, inclusive
  quando ambas as contagens são zero.

## Possíveis evoluções

- suporte a expressões de múltiplas palavras;
- análise por capítulo/seção com evolução do astral ao longo do texto;
- pesos diferentes por palavra;
- idioma configurável para normalização e exibição.
