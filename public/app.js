const TOP_WORDS = 10;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const elements = {
  document: document.querySelector('#document'),
  docStats: document.querySelector('#doc-stats'),
  fileInput: document.querySelector('#file-input'),
  analyzeButton: document.querySelector('#analyze-button'),
  analyzeLabel: document.querySelector('.primary-button__label'),
  error: document.querySelector('#error'),
  toggleConfig: document.querySelector('#toggle-config'),
  configBody: document.querySelector('#config-body'),
  resetConfig: document.querySelector('#reset-config'),
  positiveWords: document.querySelector('#words-positive'),
  negativeWords: document.querySelector('#words-negative'),
  neutralWords: document.querySelector('#words-neutral'),
  result: document.querySelector('#result'),
  badge: document.querySelector('#result-badge'),
  resultSummary: document.querySelector('#result-summary'),
  resultMeta: document.querySelector('#result-meta'),
  balance: document.querySelector('#balance'),
  balancePositive: document.querySelector('#balance-positive'),
  balanceNegative: document.querySelector('#balance-negative'),
  statPositive: document.querySelector('#stat-positive'),
  statNegative: document.querySelector('#stat-negative'),
  statNeutral: document.querySelector('#stat-neutral'),
  rankingPositive: document.querySelector('#ranking-positive'),
  rankingNegative: document.querySelector('#ranking-negative'),
  rankingNeutral: document.querySelector('#ranking-neutral'),
  footerYear: document.querySelector('#footer-year'),
};

const numberFormat = new Intl.NumberFormat('pt-BR');
const wordPattern = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function formatNumber(value) {
  return numberFormat.format(value);
}

function countWords(text) {
  return (text.match(wordPattern) ?? []).length;
}

function updateDocumentStats() {
  const total = countWords(elements.document.value);
  elements.docStats.textContent = `${formatNumber(total)} palavra${total === 1 ? '' : 's'}`;
}

function showError(message) {
  elements.error.textContent = message;
  elements.error.hidden = false;
}

function clearError() {
  elements.error.textContent = '';
  elements.error.hidden = true;
}

function setLoading(isLoading) {
  elements.analyzeButton.disabled = isLoading;
  elements.analyzeLabel.textContent = isLoading ? 'Analisando...' : 'Analisar astral';
}

function buildConfig() {
  return [
    '[positivas]',
    elements.positiveWords.value,
    '',
    '[negativas]',
    elements.negativeWords.value,
    '',
    '[neutras]',
    elements.neutralWords.value,
  ].join('\n');
}

async function loadDictionary() {
  const response = await fetch('/api/dictionary', {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Não foi possível carregar o dicionário padrão.');
  }

  const dictionary = await response.json();
  elements.positiveWords.value = (dictionary.positive ?? []).join('\n');
  elements.negativeWords.value = (dictionary.negative ?? []).join('\n');
  elements.neutralWords.value = (dictionary.neutral ?? []).join('\n');
}

async function loadSample(name) {
  const response = await fetch(`/api/exemplos/${encodeURIComponent(name)}`, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Não foi possível carregar o texto de exemplo.');
  }

  const sample = await response.json();
  elements.document.value = sample.text;
  updateDocumentStats();
  clearError();
  elements.document.focus();
}

function setBadge(astral, label) {
  elements.badge.classList.remove('badge--high', 'badge--low', 'badge--neutral');
  elements.badge.classList.add(`badge--${astral}`);
  elements.badge.textContent = label;
}

function buildSummary(astral, counts) {
  const { positive, negative } = counts;

  if (astral === 'high') {
    return `O texto tem ${formatNumber(positive)} ocorrências positivas contra ${formatNumber(negative)} negativas: o astral é alto.`;
  }

  if (astral === 'low') {
    return `O texto tem ${formatNumber(negative)} ocorrências negativas contra ${formatNumber(positive)} positivas: o astral é baixo.`;
  }

  if (positive + negative === 0) {
    return 'Não foram encontradas palavras positivas nem negativas no texto, por isso o resultado é neutro.';
  }

  return `Empate: ${formatNumber(positive)} ocorrências positivas e ${formatNumber(negative)} negativas.`;
}

function renderRanking(list, words) {
  list.replaceChildren();

  if (words.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'ranking__empty';
    empty.textContent = 'Nenhuma palavra encontrada.';
    list.append(empty);
    return;
  }

  words.slice(0, TOP_WORDS).forEach((item, index) => {
    const row = document.createElement('li');

    const rank = document.createElement('span');
    rank.className = 'rank-index';
    rank.textContent = `${index + 1}.`;

    const word = document.createElement('span');
    word.className = 'rank-word';
    word.textContent = item.word;

    const count = document.createElement('span');
    count.className = 'rank-count';
    count.textContent = formatNumber(item.occurrences);

    row.append(rank, word, count);
    list.append(row);
  });

  if (words.length > TOP_WORDS) {
    const more = document.createElement('li');
    more.className = 'ranking__more';
    more.textContent = `e mais ${formatNumber(words.length - TOP_WORDS)} palavra(s)`;
    list.append(more);
  }
}

function renderResult(data) {
  const counts = data.counts ?? { positive: 0, negative: 0, neutral: 0 };
  const astral = ['high', 'low', 'neutral'].includes(data.astral) ? data.astral : 'neutral';
  const labels = { high: 'Alto astral', low: 'Baixo astral', neutral: 'Neutro' };

  setBadge(astral, data.astralName ?? labels[astral]);
  elements.resultSummary.textContent = buildSummary(astral, counts);

  const totalMatches = counts.positive + counts.negative + counts.neutral;
  elements.resultMeta.textContent = `${formatNumber(data.totalWords ?? 0)} palavras lidas · ${formatNumber(totalMatches)} ocorrências do dicionário`;

  elements.statPositive.textContent = formatNumber(counts.positive);
  elements.statNegative.textContent = formatNumber(counts.negative);
  elements.statNeutral.textContent = formatNumber(counts.neutral);

  const classified = counts.positive + counts.negative;
  elements.balance.classList.toggle('balance--empty', classified === 0);
  elements.balancePositive.style.width =
    classified === 0 ? '0%' : `${(counts.positive / classified) * 100}%`;
  elements.balanceNegative.style.width =
    classified === 0 ? '0%' : `${(counts.negative / classified) * 100}%`;

  const matchedWords = Array.isArray(data.matchedWords) ? data.matchedWords : [];
  renderRanking(
    elements.rankingPositive,
    matchedWords.filter((item) => item.category === 'positive'),
  );
  renderRanking(
    elements.rankingNegative,
    matchedWords.filter((item) => item.category === 'negative'),
  );
  renderRanking(
    elements.rankingNeutral,
    matchedWords.filter((item) => item.category === 'neutral'),
  );

  elements.result.hidden = false;
  elements.result.scrollIntoView({
    behavior: reduceMotion ? 'auto' : 'smooth',
    block: 'start',
  });
}

async function analyze() {
  if (elements.analyzeButton.disabled) {
    return;
  }

  if (!elements.document.value.trim()) {
    showError('Cole ou carregue um texto para analisar.');
    elements.document.focus();
    return;
  }

  clearError();
  setLoading(true);

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: elements.document.value,
        config: buildConfig(),
      }),
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok || !payload) {
      const message =
        payload && typeof payload.error === 'string'
          ? payload.error
          : 'Falha ao analisar o texto. Tente novamente.';
      throw new Error(message);
    }

    renderResult(payload);
  } catch (error) {
    showError(error instanceof Error ? error.message : 'Erro inesperado.');
  } finally {
    setLoading(false);
  }
}

elements.document.addEventListener('input', updateDocumentStats);

elements.document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    void analyze();
  }
});

elements.analyzeButton.addEventListener('click', () => {
  void analyze();
});

elements.toggleConfig.addEventListener('click', () => {
  const expanded = elements.toggleConfig.getAttribute('aria-expanded') === 'true';
  elements.toggleConfig.setAttribute('aria-expanded', String(!expanded));
  elements.configBody.hidden = expanded;
  elements.toggleConfig.textContent = expanded
    ? 'Personalizar listas de palavras'
    : 'Ocultar listas de palavras';
});

elements.resetConfig.addEventListener('click', () => {
  loadDictionary()
    .then(clearError)
    .catch((error) => showError(error instanceof Error ? error.message : 'Erro inesperado.'));
});

document.querySelectorAll('[data-sample]').forEach((button) => {
  button.addEventListener('click', () => {
    loadSample(button.dataset.sample).catch((error) =>
      showError(error instanceof Error ? error.message : 'Erro inesperado.'),
    );
  });
});

elements.fileInput.addEventListener('change', async () => {
  const file = elements.fileInput.files?.[0];
  if (!file) {
    return;
  }

  if (file.size > MAX_FILE_BYTES) {
    showError('O arquivo deve ter no máximo 5 MB.');
    elements.fileInput.value = '';
    return;
  }

  try {
    elements.document.value = await file.text();
    updateDocumentStats();
    clearError();
  } catch {
    showError('Não foi possível ler o arquivo.');
  } finally {
    elements.fileInput.value = '';
  }
});

elements.footerYear.textContent = String(new Date().getFullYear());
updateDocumentStats();
loadDictionary().catch((error) =>
  showError(error instanceof Error ? error.message : 'Erro inesperado.'),
);
