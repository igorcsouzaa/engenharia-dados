"use strict";
(() => {
  // src/text.ts
  var WORD_PATTERN = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
  function normalizeWord(raw) {
    return raw.normalize("NFC").toLocaleLowerCase("pt-BR");
  }
  function tokenize(text) {
    const matches = text.match(WORD_PATTERN);
    if (!matches) {
      return [];
    }
    return matches.map(normalizeWord);
  }
  function isSingleWord(value) {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return false;
    }
    const tokens = tokenize(trimmed);
    return tokens.length === 1 && tokens[0] === normalizeWord(trimmed);
  }

  // src/types.ts
  var WORD_CATEGORIES = [
    "positive",
    "negative",
    "neutral"
  ];

  // src/analyzer.ts
  function classify(counts) {
    if (counts.positive > counts.negative) {
      return "high";
    }
    if (counts.negative > counts.positive) {
      return "low";
    }
    return "neutral";
  }
  function buildLookup(dictionary2) {
    const lookup = /* @__PURE__ */ new Map();
    for (const category of WORD_CATEGORIES) {
      for (const word of dictionary2[category]) {
        lookup.set(word, category);
      }
    }
    return lookup;
  }
  function analyzeText(text, dictionary2, documentPath = "") {
    const lookup = buildLookup(dictionary2);
    const counts = { positive: 0, negative: 0, neutral: 0 };
    const occurrences = /* @__PURE__ */ new Map();
    const tokens = tokenize(text);
    for (const token of tokens) {
      const category = lookup.get(token);
      if (!category) {
        continue;
      }
      counts[category] += 1;
      const known = occurrences.get(token);
      if (known) {
        known.occurrences += 1;
      } else {
        occurrences.set(token, { word: token, category, occurrences: 1 });
      }
    }
    const categoryOrder = new Map(
      WORD_CATEGORIES.map((category, index) => [category, index])
    );
    const matchedWords = [...occurrences.values()].sort((a, b) => {
      if (a.occurrences !== b.occurrences) {
        return b.occurrences - a.occurrences;
      }
      const categoryDiff = (categoryOrder.get(a.category) ?? 0) - (categoryOrder.get(b.category) ?? 0);
      if (categoryDiff !== 0) {
        return categoryDiff;
      }
      return a.word.localeCompare(b.word, "pt-BR");
    });
    return {
      documentPath,
      totalWords: tokens.length,
      counts,
      matchedWords,
      astral: classify(counts)
    };
  }

  // src/config.ts
  var ConfigError = class extends Error {
    constructor(message) {
      super(message);
      this.name = "ConfigError";
    }
  };
  var SECTION_ALIASES = /* @__PURE__ */ new Map([
    ["positivas", "positive"],
    ["positiva", "positive"],
    ["negativas", "negative"],
    ["negativa", "negative"],
    ["neutras", "neutral"],
    ["neutra", "neutral"]
  ]);
  var CATEGORY_LABELS = {
    positive: "positiva",
    negative: "negativa",
    neutral: "neutra"
  };
  function parseConfig(content, sourceName = "config.txt") {
    const sets = {
      positive: /* @__PURE__ */ new Set(),
      negative: /* @__PURE__ */ new Set(),
      neutral: /* @__PURE__ */ new Set()
    };
    const owners = /* @__PURE__ */ new Map();
    let currentSection = null;
    const lines = content.replace(/^\uFEFF/, "").split(/\r?\n/);
    lines.forEach((rawLine, index) => {
      const lineNumber = index + 1;
      const line = rawLine.trim();
      if (line === "" || line.startsWith("#") || line.startsWith("//")) {
        return;
      }
      if (line.startsWith("[") && line.endsWith("]")) {
        const sectionName = line.slice(1, -1).trim().toLocaleLowerCase("pt-BR");
        const category = SECTION_ALIASES.get(sectionName);
        if (!category) {
          throw new ConfigError(
            `${sourceName}:${lineNumber}: se\xE7\xE3o desconhecida "${line}". Use [positivas], [negativas] ou [neutras].`
          );
        }
        currentSection = category;
        return;
      }
      if (currentSection === null) {
        throw new ConfigError(
          `${sourceName}:${lineNumber}: a palavra "${line}" aparece antes de qualquer se\xE7\xE3o.`
        );
      }
      if (!isSingleWord(line)) {
        throw new ConfigError(
          `${sourceName}:${lineNumber}: "${line}" n\xE3o \xE9 uma palavra v\xE1lida. Cadastre uma palavra por linha (letras, n\xFAmeros, h\xEDfen ou ap\xF3strofo).`
        );
      }
      const word = normalizeWord(line);
      const existingCategory = owners.get(word);
      if (existingCategory === currentSection) {
        return;
      }
      if (existingCategory) {
        throw new ConfigError(
          `${sourceName}:${lineNumber}: a palavra "${word}" j\xE1 foi declarada como ${CATEGORY_LABELS[existingCategory]}.`
        );
      }
      owners.set(word, currentSection);
      sets[currentSection].add(word);
    });
    return {
      positive: sets.positive,
      negative: sets.negative,
      neutral: sets.neutral
    };
  }

  // src/examples.ts
  var EXAMPLES = {
    high: { file: "texto-alto-astral.txt", text: "Naquela manh\xE3, o sol entrou pela janela e encheu a sala de luz. Ana abriu a porta com um sorriso, porque sabia que aquele dia seria leve. Na mesa, havia p\xE3o quente e flores colhidas no jardim. Ela sentiu gratid\xE3o pela amizade dos vizinhos e pelo carinho de cada gesto simples.\n\nO livro sobre a cadeira contava uma hist\xF3ria de coragem. Ana leu uma p\xE1gina em voz alta e sentiu esperan\xE7a. Do lado de fora, a cidade acordava tranquila, e o rel\xF3gio da rua marcava a hora com paz.\n\n\xC0 tarde, ela encontrou os amigos na pra\xE7a. Houve abra\xE7o, risadas e planos para o futuro. O sonho de abrir uma pequena livraria parecia poss\xEDvel outra vez. Era uma conquista pequena, mas cheia de alegria.\n\nQuando a noite chegou, Ana olhou para o c\xE9u e agradeceu. N\xE3o havia medo nem tristeza naquele dia: s\xF3 a certeza de que a vida pode ser doce e generosa." },
    low: { file: "texto-baixo-astral.txt", text: "A noite chegou pesada, e o medo voltou. Clara fechou a porta e a janela, mas a escurid\xE3o parecia entrar pelos cantos da casa. Na mesa, o livro continuava aberto na mesma p\xE1gina, como um lembrete de que a hist\xF3ria n\xE3o teria um final feliz.\n\nEla lembrou da guerra que vira na televis\xE3o, dos gritos, do sangue nas ruas da cidade. Sentiu uma tristeza profunda e uma solid\xE3o que nenhum abra\xE7o parecia curar. As flores do jardim haviam murchado, e o rel\xF3gio da sala marcava as horas como uma condena\xE7\xE3o.\n\nClara chorou. Sentia raiva de si mesma, culpa por tudo e um cansa\xE7o que n\xE3o passava. O espelho mostrava um rosto feio, marcado pela ang\xFAstia. \xC0 tarde, o telefone tocou, mas ela n\xE3o atendeu; a rejei\xE7\xE3o j\xE1 morava ali dentro.\n\nQuando a manh\xE3 enfim chegou, n\xE3o havia sol, apenas uma luz cinzenta. Para Clara, aquele tempo parecia uma derrota sem fim, e cada dia era um pesadelo que voltava." },
    neutral: { file: "texto-neutro.txt", text: "Era uma manh\xE3 de ter\xE7a-feira na cidade. O rel\xF3gio da sala marcava oito horas quando Jo\xE3o abriu a porta, pegou o p\xE3o na mesa e saiu para a rua. O carro demorou a pegar, e ele esperou, tranquilo, observando a janela do vizinho.\n\nNo caminho, encontrou um livro esquecido no banco da pra\xE7a. Leu a primeira p\xE1gina em p\xE9, sem pressa. Havia uma hist\xF3ria sobre uma festa antiga, com m\xFAsica e flores no sal\xE3o. Jo\xE3o sorriu, mas logo lembrou de uma dor no joelho e de uma conta atrasada. Sentiu raiva do tr\xE2nsito e um medo pequeno, do tamanho de uma manh\xE3 comum.\n\nChegou ao trabalho \xE0s nove. Conversou com a chefe, recebeu uma not\xEDcia boa e depois uma not\xEDcia ruim. \xC0 tarde, almo\xE7ou sozinho, olhando o movimento da rua. Pensou na alegria de uma viagem e na tristeza de uma despedida, nas duas coisas ao mesmo tempo, como quem pesa dois pratos iguais.\n\nQuando voltou para casa, o sol j\xE1 tinha ido embora. Jo\xE3o abriu a janela, colocou \xE1gua no copo e sentou na cadeira. O dia tinha sido apenas um dia: nem bom, nem mau, apenas tempo." }
  };
  var DEMO_CONFIG = `[positivas]
amor
am\xE1vel
amavel
amizade
afeto
carinho
alegria
alegre
feliz
felicidade
sorriso
sorrisos
sorrir
riso
risos
risada
risadas
esperan\xE7a
esperanca
sonho
sonhos
bonito
bonita
lindo
linda
maravilhoso
maravilhosa
leve
leveza
paz
tranquilidade
tranquilo
tranquila
gratid\xE3o
gratidao
abra\xE7o
abraco
abra\xE7os
abracos
beijo
beijos
luz
sol
flor
flores
doce
gentil
gentileza
generoso
generosa
entusiasmo
animado
animada
sereno
serena
cuidado
uni\xE3o
uniao
sucesso
vit\xF3ria
vitoria
conquista
coragem
confian\xE7a
confianca
bondade
bondoso
bondosa
calor
aconchego

[negativas]
\xF3dio
odio
tristeza
triste
melancolia
medo
medos
ang\xFAstia
angustia
solid\xE3o
solidao
dor
dores
sofrimento
sofrer
desespero
raiva
grosseiro
grosseira
cruel
crueldade
viol\xEAncia
violencia
morte
l\xE1grima
lagrima
l\xE1grimas
lagrimas
fracasso
derrota
pesadelo
pesadelos
escurid\xE3o
escuridao
feio
feia
horr\xEDvel
horrivel
terr\xEDvel
terrivel
inveja
culpa
vergonha
abandono
rejei\xE7\xE3o
rejeicao
cansado
cansada
cansa\xE7o
cansaco
exausto
exausta
doente
doen\xE7a
doenca
guerra
sangue
grito
gritos
choro
chorar
chorou
perda
luto
briga
inseguran\xE7a
inseguranca
car\xEAncia
carencia
m\xE1goa
magua

[neutras]
mesa
mesas
cadeira
cadeiras
janela
janelas
porta
portas
tempo
cidade
livro
livros
p\xE1gina
pagina
p\xE1ginas
paginas
carro
rua
ruas
\xE1gua
agua
p\xE3o
pao
rel\xF3gio
relogio
manh\xE3
manha
tarde
noite
noites
casa
casas
sala
banco
pra\xE7a
praca
trabalho
telefone
espelho
jardim
escola
escrit\xF3rio
escritorio
parede
teto
ch\xE3o
chao
copo
prato
roupa
sapato
calend\xE1rio
calendario
caminho
movimento
hora
horas
minuto
minutos
dia
dias
semana
m\xEAs
mes
ano
anos
nome
palavra
palavras
texto
documento
hist\xF3ria
historia
`;

  // src/main.ts
  var CATEGORY_LABELS2 = {
    positive: "Positivas",
    negative: "Negativas",
    neutral: "Neutras"
  };
  function verdictView(result) {
    const { positive, negative } = result.counts;
    const views = {
      high: {
        icon: "\u2600",
        title: "ALTO ASTRAL",
        description: "Predom\xEDnio de palavras positivas",
        rule: "Positivas > negativas = alto astral"
      },
      low: {
        icon: "\u2601",
        title: "BAIXO ASTRAL",
        description: "Predom\xEDnio de palavras negativas",
        rule: "Negativas > positivas = baixo astral"
      },
      neutral: {
        icon: "\u25D0",
        title: "NEUTRO",
        description: positive === 0 && negative === 0 ? "Nenhuma palavra positiva ou negativa encontrada" : "Equil\xEDbrio entre positivas e negativas",
        rule: "Positivas = negativas = neutro"
      }
    };
    return views[result.astral];
  }
  function $(selector) {
    const element = document.querySelector(selector);
    if (!element) {
      throw new Error(`Elemento n\xE3o encontrado na p\xE1gina: ${selector}`);
    }
    return element;
  }
  function escapeHtml(value) {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return value.replace(/[&<>"']/g, (char) => entities[char] ?? char);
  }
  var formatNumber = (value) => value.toLocaleString("pt-BR");
  var input = $("#document-text");
  var statusLine = $("#status");
  var documentName = $("#document-name");
  var exampleSelect = $("#example-select");
  var dictionary = parseConfig(DEMO_CONFIG, "dicion\xE1rio de demonstra\xE7\xE3o");
  function highlight(text) {
    const lookup = buildLookup(dictionary);
    const pattern = new RegExp(WORD_PATTERN.source, WORD_PATTERN.flags);
    let html = "";
    let last = 0;
    for (const match of text.matchAll(pattern)) {
      const word = match[0];
      const index = match.index ?? 0;
      html += escapeHtml(text.slice(last, index));
      const category = lookup.get(normalizeWord(word));
      html += category ? `<mark class="${category}">${escapeHtml(word)}</mark>` : escapeHtml(word);
      last = index + word.length;
    }
    return html + escapeHtml(text.slice(last));
  }
  function render(text, result) {
    const { counts } = result;
    const view = verdictView(result);
    $("#verdict").className = `verdict ${result.astral}`;
    $("#verdict-icon").textContent = view.icon;
    $("#verdict-title").textContent = view.title;
    $("#verdict-description").textContent = view.description;
    $("#rule-equation").textContent = view.rule;
    $("#rule-proof").textContent = `${formatNumber(counts.positive)} positivas \xB7 ${formatNumber(counts.negative)} negativas`;
    $("#word-count").textContent = `${formatNumber(result.totalWords)} palavras`;
    const max = Math.max(counts.positive, counts.negative, counts.neutral, 1);
    $("#metrics").innerHTML = WORD_CATEGORIES.map(
      (category) => `
      <div class="metric">
        <div class="metric-top"><span>${CATEGORY_LABELS2[category]}</span><strong>${formatNumber(counts[category])}</strong></div>
        <div class="track"><div class="fill ${category}" style="width:${counts[category] / max * 100}%"></div></div>
      </div>`
    ).join("");
    $("#word-list").innerHTML = result.matchedWords.length ? result.matchedWords.slice(0, 14).map(
      (item) => `<span class="chip ${item.category}">${escapeHtml(item.word)} \xB7 ${item.occurrences}</span>`
    ).join("") : '<span class="empty">Nenhuma palavra do dicion\xE1rio foi encontrada.</span>';
    $("#highlighted-text").innerHTML = text ? highlight(text) : '<span class="empty">Insira um texto para ver os destaques.</span>';
  }
  function analyze() {
    const text = input.value;
    render(text, analyzeText(text, dictionary));
  }
  function isAstral(value) {
    return value === "high" || value === "low" || value === "neutral";
  }
  function loadExample(key) {
    const example = EXAMPLES[key];
    input.value = example.text;
    documentName.textContent = `Exemplo: ${example.file}`;
    exampleSelect.value = key;
    analyze();
  }
  async function readChosenFile(event) {
    const fileInput = event.target;
    const file = fileInput.files?.[0];
    if (!file) {
      return null;
    }
    const text = (await file.text()).replace(/^﻿/, "");
    fileInput.value = "";
    return { name: file.name, text };
  }
  exampleSelect.addEventListener("change", () => {
    if (isAstral(exampleSelect.value)) {
      loadExample(exampleSelect.value);
    }
  });
  document.querySelectorAll("[data-example]").forEach((button) => {
    button.addEventListener("click", () => {
      if (isAstral(button.dataset.example)) {
        loadExample(button.dataset.example);
      }
    });
  });
  $("#analyze-button").addEventListener("click", analyze);
  input.addEventListener("input", () => {
    documentName.textContent = "Texto inserido manualmente";
    analyze();
  });
  $("#text-file").addEventListener("change", async (event) => {
    const file = await readChosenFile(event);
    if (!file) return;
    input.value = file.text;
    documentName.textContent = `Arquivo: ${file.name}`;
    statusLine.textContent = `Texto carregado: ${file.name}`;
    analyze();
  });
  $("#config-file").addEventListener("change", async (event) => {
    const file = await readChosenFile(event);
    if (!file) return;
    try {
      dictionary = parseConfig(file.text, file.name);
      statusLine.textContent = `Configura\xE7\xE3o carregada: ${file.name}`;
      analyze();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      statusLine.textContent = `Configura\xE7\xE3o inv\xE1lida: ${message}`;
    }
  });
  loadExample("high");
})();
