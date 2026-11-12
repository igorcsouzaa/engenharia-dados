# Analisador de Astral de Documentos

Projeto para o enunciado **PRJ.ED.14**: uma página web que avalia o "astral" de um texto
com base em um dicionário configurável de palavras positivas, negativas e neutras. O
resultado pode apoiar, por exemplo, um psicólogo na decisão de recomendar (ou não) uma
leitura a um paciente.

## Como rodar

Para só usar a página, abra `web/index.html` em um navegador moderno. O `web/app.js`
compilado já está no repositório.

Na página você pode:

- escolher um dos textos de exemplo (alto astral, baixo astral, neutro);
- colar um texto na área de edição ou carregar um arquivo `.txt`;
- carregar o `config.txt` da raiz do projeto para usar o dicionário completo;
- ver as contagens, as palavras encontradas e o texto com destaques.

No fim da página há uma seção **Como funciona**, que explica os passos da análise com
trechos do código.

## Desenvolvimento (TypeScript)

O código fica em `src/` e é compilado com esbuild para um único `web/app.js`, que roda
direto do arquivo, sem servidor. Requer Node.js 20.6 ou superior.

```bash
npm install          # uma vez
npm run build        # compila src/*.ts → web/app.js
npm run watch        # recompila a cada alteração
npm run typecheck    # checagem de tipos (tsc)
npm test             # testes de text, config e analyzer
```

Depois de compilar, recarregue `web/index.html`. Não edite `web/app.js` à mão: ele é
sobrescrito a cada build.

## Como a classificação funciona

1. A página carrega o dicionário (o de demonstração, em `src/examples.ts`, ou um
   `config.txt` enviado pelo botão).
2. O texto é dividido em palavras, com comparação **insensível a maiúsculas/minúsculas**.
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
- nomes de seção no singular (`[positiva]`, `[negativa]`, `[neutra]`) também funcionam.

## Estrutura do projeto

```text
.
├── config.txt              # dicionário completo (carregue pela página)
├── exemplos/               # textos .txt de exemplo para carregar
├── src/
│   ├── main.ts             # liga a página aos módulos (eventos, renderização)
│   ├── examples.ts         # textos de exemplo e dicionário inicial da página
│   ├── config.ts           # parser e validação do config.txt
│   ├── text.ts             # normalização e tokenização
│   ├── analyzer.ts         # contagem das ocorrências e classificação
│   └── types.ts            # tipos compartilhados
├── tests/                  # testes de text, config e analyzer
└── web/
    ├── index.html          # estrutura da página
    ├── styles.css          # visual
    └── app.js              # gerado por `npm run build` (não editar)
```

### Onde mexer

| Quero mudar… | Onde |
| --- | --- |
| as palavras do dicionário inicial | `src/examples.ts` → `DEMO_CONFIG` |
| o dicionário completo | `config.txt` (depois carregue pela página) |
| os textos de exemplo da página | `src/examples.ts` → `EXAMPLES` |
| a regra de alto/baixo/neutro | `src/analyzer.ts` → `classify` |
| ignorar acentos ou tratar plural | `src/text.ts` → `normalizeWord` |
| o formato do config | `src/config.ts` → `parseConfig` |
| o que aparece na tela | `src/main.ts` |
| estrutura e visual da página | `web/index.html`, `web/styles.css` |

Depois de mexer em `src/`, rode `npm run build`.

## Decisões e limitações

- **Caixa**: `Amor`, `AMOR` e `amor` são a mesma palavra.
- **Acentos são significativos**: `voce` e `você` são palavras diferentes. Cadastre as
  variantes desejadas no dicionário.
- **Sem stemming**: `casa` não conta ocorrências de `casas`.
- **Palavra inteira**: `amor` não é contado dentro de `amoral`; hífen e apóstrofo são
  mantidos (`amor-próprio`, `d'água`).
- **Empate**: qualquer empate entre positivas e negativas resulta em neutro, inclusive
  quando ambas as contagens são zero.
- A ferramenta conta palavras; não interpreta negação, ironia ou contexto.
