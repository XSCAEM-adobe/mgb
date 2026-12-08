import { readBlockConfig } from '../../scripts/aem.js';

const DEFAULT_BASE_URL = 'https://author-p152653-e1583760.adobeaemcloud.com/adobe/contentAI';
const DEFAULT_CONTENT_SOURCE = 'mgb';
const DEFAULT_CONTENT_SOURCE_TYPE = 'ACQUISITION';
const MAX_RESULTS_SIZE = 50;
let instanceCount = 0;

function isSafeUrl(value) {
  if (typeof value !== 'string' || !value) return '';
  try {
    const url = new URL(value, window.location.href);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch (error) {
    return '';
  }
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function readConfig(block) {
  const raw = readBlockConfig(block);
  const resultSize = Number.parseInt(raw['results-size'], 10);
  return {
    baseUrl: String(raw['base-url'] || DEFAULT_BASE_URL).trim().replace(/\/+$/, ''),
    apiKey: String(raw['api-key'] || '').trim(),
    contentSource: String(raw['content-source'] || DEFAULT_CONTENT_SOURCE).trim(),
    contentSourceType: String(raw['content-source-type'] || DEFAULT_CONTENT_SOURCE_TYPE).trim(),
    placeholder: String(raw.placeholder || 'How can we help you?').trim(),
    disclaimer: String(
      raw['disclaimer-text']
      || 'AI-generated answers may be inaccurate. Please verify with the linked sources.',
    ).trim(),
    aiEnabled: String(raw['ai-search-mode-enabled'] || 'true').toLowerCase() !== 'false',
    resultsSize: Math.min(Math.max(resultSize || 10, 1), MAX_RESULTS_SIZE),
    resultsLayout: String(raw['results-layout'] || 'card').toLowerCase() === 'list' ? 'list' : 'card',
    queryParameter: String(raw['query-parameter'] || 'q').trim() || 'q',
  };
}

function fulltextBoost(query) {
  const tokens = query.trim().split(/\s+/).length;
  return tokens > 1 ? 1 / (5 * tokens) : 1;
}

function buildSearchQuery(query) {
  return {
    type: 'composite',
    operator: 'OR',
    queries: [
      { type: 'vector', text: query, options: { numCandidates: 50, boost: 1 } },
      {
        type: 'fulltext',
        text: query,
        options: {
          boost: fulltextBoost(query),
          operator: 'AND',
          matchStrategy: 'COMBINED_FIELDS',
        },
      },
    ],
  };
}

async function postJson(url, payload, apiKey, signal) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': apiKey,
    },
    body: JSON.stringify(payload),
    signal,
  });
  if (!response.ok) throw new Error(`Content AI request failed (${response.status})`);
  return response.json();
}

async function fetchResults(config, query, cursor, signal) {
  const data = await postJson(`${config.baseUrl}/content-sources/search`, {
    contentSource: { name: config.contentSource, type: config.contentSourceType },
    query: buildSearchQuery(query),
    queryOptions: {
      pagination: {
        limit: config.resultsSize,
        ...(cursor ? { cursor } : {}),
      },
    },
  }, config.apiKey, signal);
  if (!data || !Array.isArray(data.results)) throw new Error('Invalid Content AI search response');
  return data;
}

async function fetchAnswer(config, query, signal) {
  const data = await postJson(`${config.baseUrl}/content-sources/gensearch`, {
    contentSource: { name: config.contentSource, type: config.contentSourceType },
    query,
  }, config.apiKey, signal);
  if (!data || typeof data !== 'object' || typeof data.result !== 'string') {
    throw new Error('Invalid Content AI answer response');
  }
  return data;
}

function metadataFor(item) {
  const data = item.data || item;
  return { data, metadata: data.metadata || {} };
}

function resolveResultUrl(item) {
  const { data, metadata } = metadataFor(item);
  const nested = metadata.meta && typeof metadata.meta === 'object' ? metadata.meta : {};
  return isSafeUrl(
    metadata.canonicalUrl
    || metadata.canonical
    || nested.canonical
    || nested['og:url']
    || metadata.url
    || metadata.source
    || data.source,
  );
}

function labelFromUrl(url) {
  try {
    const parts = new URL(url, window.location.href).pathname.split('/').filter(Boolean);
    const slug = decodeURIComponent(parts[parts.length - 1] || '')
      .replace(/\.(html?|php|aspx?)$/i, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    return slug.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
  } catch (error) {
    return url;
  }
}

function excerptFromText(value, title) {
  if (typeof value !== 'string') return '';
  const heading = String(title || '').trim().toLowerCase();
  const line = value.split('\n')
    .map((part) => part
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/^[\s>#*+\-\d.)]+/, '')
      .replace(/[*_`]/g, '')
      .replace(/\s+/g, ' ')
      .trim())
    .find((part) => part.length >= 40 && part.toLowerCase() !== heading);
  if (!line) return '';
  if (line.length <= 160) return line;
  const cut = line.slice(0, 160);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1)).replace(/[\s,;:.-]+$/, '')}…`;
}

function appendInlineText(element, text) {
  const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let offset = 0;
  let match = pattern.exec(text);
  while (match) {
    if (match.index > offset) {
      element.append(document.createTextNode(text.slice(offset, match.index)));
    }
    const [, boldText, linkText, linkUrl] = match;
    if (boldText) {
      const strong = makeElement('strong');
      strong.textContent = boldText;
      element.append(strong);
    } else {
      const href = isSafeUrl(linkUrl);
      if (href) {
        const link = makeElement('a');
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = linkText;
        element.append(link);
      } else {
        element.append(document.createTextNode(linkText));
      }
    }
    offset = pattern.lastIndex;
    match = pattern.exec(text);
  }
  if (offset < text.length) element.append(document.createTextNode(text.slice(offset)));
}

function renderAnswerText(container, answer) {
  container.replaceChildren();
  let paragraph = [];
  let list;
  const flushParagraph = () => {
    if (!paragraph.length) return;
    const element = makeElement('p');
    appendInlineText(element, paragraph.join(' '));
    container.append(element);
    paragraph = [];
  };
  const lines = String(answer || '').split(/\r?\n/);
  lines.forEach((line) => {
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (bullet) {
      flushParagraph();
      if (!list) {
        list = makeElement('ul');
        container.append(list);
      }
      const item = makeElement('li');
      appendInlineText(item, bullet[1]);
      list.append(item);
    } else if (!line.trim()) {
      flushParagraph();
      list = null;
    } else {
      list = null;
      paragraph.push(line.trim());
    }
  });
  flushParagraph();
}

function resultIdentity(item) {
  const { data, metadata } = metadataFor(item);
  return item.id || resolveResultUrl(item) || `${metadata.title || data.title || ''}|${metadata.description || ''}`;
}

function renderResult(item, layout) {
  const { data, metadata } = metadataFor(item);
  const nested = metadata.meta && typeof metadata.meta === 'object' ? metadata.meta : {};
  const url = resolveResultUrl(item);
  const title = metadata.title || data.title || data.name || (url && labelFromUrl(url)) || item.id || 'Untitled';
  const description = (typeof metadata.description === 'string' && metadata.description.trim())
    || excerptFromText(data.text, title);
  const image = isSafeUrl(metadata.image || nested.image);
  const link = makeElement(url ? 'a' : 'div', `cmp-content-ai-search__${layout === 'list' ? 'row' : 'card'}`);
  if (url) link.href = url;

  if (image) {
    const imageEl = makeElement(
      'img',
      `cmp-content-ai-search__${layout === 'list' ? 'row' : 'card'}-image`,
    );
    imageEl.src = image;
    imageEl.alt = '';
    imageEl.loading = 'lazy';
    link.append(imageEl);
  }

  const body = makeElement('div', `cmp-content-ai-search__${layout === 'list' ? 'row' : 'card'}-body`);
  body.append(makeElement('h3', `cmp-content-ai-search__${layout === 'list' ? 'row' : 'card'}-title`, title));
  if (description) {
    body.append(makeElement(
      'p',
      `cmp-content-ai-search__${layout === 'list' ? 'row' : 'card'}-description`,
      description,
    ));
  }
  link.append(body);

  const result = makeElement('li', 'cmp-content-ai-search__item');
  result.append(link);
  return result;
}

function renderSource(hit) {
  const metadata = (hit.data && hit.data.metadata) || hit.metadata || {};
  const url = isSafeUrl(metadata.url || metadata.source || hit.source);
  const title = metadata.title || (url && labelFromUrl(url)) || hit.id || 'Source';
  const chip = makeElement(url ? 'a' : 'span', 'cmp-content-ai-search__source-chip', title);
  if (url) {
    chip.href = url;
    chip.target = '_blank';
    chip.rel = 'noopener';
  }
  const item = makeElement('li');
  item.append(chip);
  return item;
}

export default function decorate(block) {
  const config = readConfig(block);
  instanceCount += 1;
  const id = `content-ai-search-${instanceCount}`;
  let layout = config.resultsLayout;
  let activeTab = 'results';
  let resultsRequest = 0;
  let answerRequest = 0;
  let resultsController;
  let answerController;
  let nextCursor;
  let query = '';
  let results = [];

  const form = makeElement('form', 'cmp-content-ai-search__form');
  form.setAttribute('role', 'search');
  const field = makeElement('div', 'cmp-content-ai-search__field');
  const input = makeElement('input', 'cmp-content-ai-search__input');
  input.type = 'text';
  input.name = config.queryParameter;
  input.autocomplete = 'off';
  input.placeholder = config.placeholder;
  input.setAttribute('aria-label', config.placeholder);
  const clear = makeElement('button', 'cmp-content-ai-search__clear', '×');
  clear.type = 'button';
  clear.setAttribute('aria-label', 'Clear search');
  clear.hidden = true;
  field.append(input, clear);
  const submit = makeElement('button', 'cmp-content-ai-search__submit', 'Search');
  submit.type = 'submit';
  form.append(field, submit);

  const tabList = makeElement('div', 'cmp-content-ai-search__tabs');
  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', 'Search mode');
  const resultsTab = makeElement('button', 'cmp-content-ai-search__tab', 'Search Results');
  resultsTab.type = 'button';
  resultsTab.id = `${id}-tab-results`;
  resultsTab.setAttribute('role', 'tab');
  resultsTab.setAttribute('aria-selected', 'true');
  resultsTab.setAttribute('aria-controls', `${id}-panel-results`);
  const aiTab = makeElement('button', 'cmp-content-ai-search__tab', 'AI Mode');
  aiTab.type = 'button';
  aiTab.id = `${id}-tab-ai`;
  aiTab.setAttribute('role', 'tab');
  aiTab.setAttribute('aria-selected', 'false');
  aiTab.setAttribute('aria-controls', `${id}-panel-ai`);
  aiTab.tabIndex = -1;
  tabList.append(resultsTab, aiTab);

  const resultsPanel = makeElement('div', 'cmp-content-ai-search__panel');
  resultsPanel.id = `${id}-panel-results`;
  resultsPanel.setAttribute('role', 'tabpanel');
  resultsPanel.setAttribute('aria-labelledby', resultsTab.id);
  const resultsStatus = makeElement('p', 'cmp-content-ai-search__status');
  resultsStatus.setAttribute('role', 'status');
  resultsStatus.setAttribute('aria-live', 'polite');
  resultsStatus.hidden = true;
  const resultsError = makeElement('p', 'cmp-content-ai-search__error');
  resultsError.setAttribute('role', 'alert');
  resultsError.hidden = true;
  const toolbar = makeElement('div', 'cmp-content-ai-search__results-toolbar');
  toolbar.hidden = true;
  const layoutToggle = makeElement('div', 'cmp-content-ai-search__layout-toggle');
  layoutToggle.setAttribute('role', 'group');
  layoutToggle.setAttribute('aria-label', 'Results layout');
  const cardsButton = makeElement('button', 'cmp-content-ai-search__layout-btn', 'Cards');
  cardsButton.type = 'button';
  const listButton = makeElement('button', 'cmp-content-ai-search__layout-btn', 'List');
  listButton.type = 'button';
  layoutToggle.append(cardsButton, listButton);
  toolbar.append(layoutToggle);
  const resultList = makeElement('ul', 'cmp-content-ai-search__results');
  resultList.setAttribute('aria-label', 'Search results');
  resultList.hidden = true;
  const loadMore = makeElement('button', 'cmp-content-ai-search__load-more', 'Load more results');
  loadMore.type = 'button';
  loadMore.hidden = true;
  const loadMoreError = makeElement('p', 'cmp-content-ai-search__load-more-error');
  loadMoreError.setAttribute('role', 'alert');
  loadMoreError.textContent = 'Could not load more results. Please try again.';
  loadMoreError.hidden = true;
  resultsPanel.append(resultsStatus, resultsError, toolbar, resultList, loadMoreError, loadMore);

  const answerPanel = makeElement('div', 'cmp-content-ai-search__panel');
  answerPanel.id = `${id}-panel-ai`;
  answerPanel.setAttribute('role', 'tabpanel');
  answerPanel.setAttribute('aria-labelledby', aiTab.id);
  answerPanel.hidden = true;
  const answerStatus = makeElement('p', 'cmp-content-ai-search__status');
  answerStatus.setAttribute('role', 'status');
  answerStatus.setAttribute('aria-live', 'polite');
  answerStatus.textContent = 'Generating answer…';
  answerStatus.hidden = true;
  const answerError = makeElement('p', 'cmp-content-ai-search__error');
  answerError.setAttribute('role', 'alert');
  answerError.textContent = 'Something went wrong generating the answer. Please try again.';
  answerError.hidden = true;
  const retry = makeElement('button', 'cmp-content-ai-search__retry', 'Try again');
  retry.type = 'button';
  retry.hidden = true;
  const answerCard = makeElement('section', 'cmp-content-ai-search__summary-card');
  answerCard.hidden = true;
  const answerHeader = makeElement('div', 'cmp-content-ai-search__summary-header');
  answerHeader.append(makeElement('span', 'cmp-content-ai-search__summary-icon'));
  const answerHeading = makeElement('div');
  answerHeading.append(
    makeElement('p', 'cmp-content-ai-search__summary-title', 'Generative answer'),
    makeElement('p', 'cmp-content-ai-search__summary-attribution', 'Powered by Content AI'),
  );
  answerHeader.append(answerHeading);
  const answerText = makeElement('div', 'cmp-content-ai-search__summary-text');
  const sourcesSection = makeElement('div', 'cmp-content-ai-search__sources-section');
  sourcesSection.append(makeElement('p', 'cmp-content-ai-search__sources-label', 'Sources'));
  const sources = makeElement('ul', 'cmp-content-ai-search__sources');
  sourcesSection.append(sources);
  answerCard.append(answerHeader, answerText, sourcesSection);
  if (config.disclaimer) {
    answerCard.append(makeElement('p', 'cmp-content-ai-search__disclaimer', config.disclaimer));
  }
  answerPanel.append(answerStatus, answerError, retry, answerCard);

  block.replaceChildren(form, tabList, resultsPanel, answerPanel);
  block.classList.add('cmp-content-ai-search');
  block.classList.toggle('cmp-content-ai-search--list', layout === 'list');
  block.classList.toggle('cmp-content-ai-search--card', layout !== 'list');
  tabList.hidden = !config.aiEnabled;
  answerPanel.hidden = true;
  if (!config.aiEnabled) resultsPanel.removeAttribute('role');

  function syncLayoutButtons() {
    cardsButton.setAttribute('aria-pressed', String(layout === 'card'));
    listButton.setAttribute('aria-pressed', String(layout === 'list'));
  }

  function syncTabs(tab) {
    activeTab = tab;
    const showAnswer = tab === 'ai';
    resultsTab.setAttribute('aria-selected', String(!showAnswer));
    resultsTab.tabIndex = showAnswer ? -1 : 0;
    aiTab.setAttribute('aria-selected', String(showAnswer));
    aiTab.tabIndex = showAnswer ? 0 : -1;
    resultsPanel.hidden = showAnswer;
    answerPanel.hidden = !showAnswer;
  }

  function clearResults() {
    resultsRequest += 1;
    answerRequest += 1;
    if (resultsController) resultsController.abort();
    if (answerController) answerController.abort();
    nextCursor = null;
    results = [];
    resultsStatus.hidden = true;
    resultsError.hidden = true;
    loadMore.hidden = true;
    loadMoreError.hidden = true;
    resultList.replaceChildren();
    resultList.hidden = true;
    toolbar.hidden = true;
    answerStatus.hidden = true;
    answerError.hidden = true;
    retry.hidden = true;
    answerCard.hidden = true;
  }

  function renderResults() {
    resultList.replaceChildren();
    if (!results.length) {
      const empty = makeElement('li', 'cmp-content-ai-search__empty', 'No results found.');
      resultList.append(empty);
    } else {
      results.forEach((item) => resultList.append(renderResult(item, layout)));
    }
    resultList.hidden = false;
    loadMore.hidden = !nextCursor;
  }

  function renderAnswerResponse(data) {
    renderAnswerText(answerText, data.result);
    sources.replaceChildren();
    (Array.isArray(data.hits) ? data.hits : [])
      .filter((hit) => hit && typeof hit === 'object')
      .forEach((hit) => sources.append(renderSource(hit)));
    sourcesSection.hidden = !sources.children.length;
    answerCard.hidden = false;
  }

  function isConfigured() {
    return !!(config.baseUrl && config.apiKey && config.contentSource && config.contentSourceType);
  }

  function updateUrl(value, push) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(config.queryParameter, value);
    else url.searchParams.delete(config.queryParameter);
    if (push) window.history.pushState({}, '', url);
    else window.history.replaceState({}, '', url);
  }

  async function runResultsSearch(value) {
    resultsRequest += 1;
    const request = resultsRequest;
    if (resultsController) resultsController.abort();
    resultsController = new AbortController();
    results = [];
    nextCursor = null;
    resultsError.hidden = true;
    loadMoreError.hidden = true;
    loadMore.hidden = true;
    resultsStatus.textContent = 'Searching…';
    resultsStatus.hidden = false;
    resultList.replaceChildren();
    resultList.hidden = true;
    toolbar.hidden = true;
    if (!isConfigured()) {
      resultsStatus.hidden = true;
      resultsError.textContent = 'Add a domain-restricted API Key to enable search.';
      resultsError.hidden = false;
      return;
    }
    try {
      const data = await fetchResults(config, value, null, resultsController.signal);
      if (request !== resultsRequest) return;
      results = data.results.filter((item) => item && typeof item === 'object');
      nextCursor = data.cursor || null;
      resultsStatus.hidden = true;
      toolbar.hidden = false;
      renderResults();
    } catch (error) {
      if (request !== resultsRequest || error.name === 'AbortError') return;
      // eslint-disable-next-line no-console
      console.error(error);
      resultsStatus.hidden = true;
      resultsError.textContent = 'Something went wrong loading search results. Please try again.';
      resultsError.hidden = false;
    }
  }

  async function runGenerativeSearch(value) {
    answerRequest += 1;
    const request = answerRequest;
    if (answerController) answerController.abort();
    answerController = new AbortController();
    answerCard.hidden = true;
    answerError.hidden = true;
    retry.hidden = true;
    answerStatus.hidden = false;
    if (!isConfigured()) {
      answerStatus.hidden = true;
      answerError.textContent = 'Add a domain-restricted API Key to enable AI Mode.';
      answerError.hidden = false;
      return;
    }
    try {
      const data = await fetchAnswer(config, value, answerController.signal);
      if (request !== answerRequest) return;
      answerStatus.hidden = true;
      renderAnswerResponse(data);
    } catch (error) {
      if (request !== answerRequest || error.name === 'AbortError') return;
      // eslint-disable-next-line no-console
      console.error(error);
      answerStatus.hidden = true;
      answerError.hidden = false;
      retry.hidden = false;
    }
  }

  function runQuery(value, pushUrl = false) {
    query = value.trim();
    input.value = query;
    clear.hidden = !query;
    updateUrl(query, pushUrl);
    if (!query) {
      clearResults();
      return;
    }
    runResultsSearch(query);
    if (config.aiEnabled) runGenerativeSearch(query);
  }

  async function runLoadMore() {
    if (!nextCursor || !query) return;
    const cursor = nextCursor;
    loadMore.disabled = true;
    loadMoreError.hidden = true;
    try {
      const data = await fetchResults(config, query, cursor, resultsController.signal);
      const known = new Set(results.map(resultIdentity));
      data.results.filter((item) => item && typeof item === 'object').forEach((item) => {
        if (!known.has(resultIdentity(item))) results.push(item);
      });
      nextCursor = data.cursor && data.cursor !== cursor ? data.cursor : null;
      renderResults();
    } catch (error) {
      if (error.name === 'AbortError') return;
      // eslint-disable-next-line no-console
      console.error(error);
      loadMoreError.hidden = false;
    } finally {
      loadMore.disabled = false;
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    runQuery(input.value, true);
  });
  input.addEventListener('input', () => {
    clear.hidden = !input.value;
    if (!input.value) runQuery('');
  });
  clear.addEventListener('click', () => {
    input.value = '';
    runQuery('', true);
    input.focus();
  });
  resultsTab.addEventListener('click', () => syncTabs('results'));
  aiTab.addEventListener('click', () => syncTabs('ai'));
  [resultsTab, aiTab].forEach((tab) => tab.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const next = activeTab === 'results' ? 'ai' : 'results';
    syncTabs(next);
    (next === 'ai' ? aiTab : resultsTab).focus();
  }));
  cardsButton.addEventListener('click', () => {
    layout = 'card';
    block.classList.remove('cmp-content-ai-search--list');
    block.classList.add('cmp-content-ai-search--card');
    syncLayoutButtons();
    if (results.length) renderResults();
  });
  listButton.addEventListener('click', () => {
    layout = 'list';
    block.classList.remove('cmp-content-ai-search--card');
    block.classList.add('cmp-content-ai-search--list');
    syncLayoutButtons();
    if (results.length) renderResults();
  });
  loadMore.addEventListener('click', runLoadMore);
  retry.addEventListener('click', () => runGenerativeSearch(query));
  window.addEventListener('popstate', () => {
    const value = new URL(window.location.href).searchParams.get(config.queryParameter) || '';
    runQuery(value);
  });

  syncLayoutButtons();
  const initialQuery = new URL(window.location.href).searchParams.get(config.queryParameter);
  if (initialQuery && initialQuery.trim()) runQuery(initialQuery);
}
