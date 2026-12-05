/*
 * search-results: faceted site-search results page (facet sidebar, results
 * summary, sort, facet pills, paginated result list, items per page).
 * Authored content is configuration only (key | value rows). Data comes from
 * ./search-adapter.js, which can be swapped for any search provider.
 */
import { toClassName } from '../../scripts/aem.js';
import { search, DEFAULT_SOURCE } from './search-adapter.js';

const DEFAULTS = {
  source: DEFAULT_SOURCE,
  'query-parameter': 'q',
  'results-summary': 'Showing {start} - {end} of {total} results for "{query}"',
  'sort-label': 'Sort by',
  'sort-options': ['Best Match = relevance', 'A-Z = title'],
  'filter-heading': 'Narrow By Category',
  'facet-pill-label': 'Category',
  'facet-values': [
    'Provider = Doctor',
    'Health And Wellness = Health Article',
    'Health Wellness = Patient Story',
  ],
  'clear-filters-label': 'Clear filters',
  'items-per-page-label': 'Items per page',
  'items-per-page-options': ['10', '50', '100'],
  'pagination-labels': ['Previous', 'Next'],
  'no-results-heading': 'Filter Results',
  'no-filters-message': 'No filters available',
  'no-results-message': 'No matches found',
  'mobile-filter-labels': ['Filter', 'Filters', 'Show {count} results'],
  'empty-query-message': '',
};

let instanceCount = 0;

/* cell -> list of trimmed lines (paragraphs, list items or line breaks) */
function cellLines(cell) {
  const clone = cell.cloneNode(true);
  clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  clone.querySelectorAll('p, li').forEach((line) => line.append('\n'));
  return clone.textContent.split('\n').map((line) => line.trim()).filter(Boolean);
}

function readConfig(block) {
  const raw = {};
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (!cells.length) return;
    const link = cells[cells.length - 1].querySelector('a[href]');
    if (cells.length === 1) {
      // base search model: a single-cell row with a link is the data source
      if (link) raw.source = link.getAttribute('href');
      return;
    }
    const key = toClassName(cells[0].textContent);
    if (!key) return;
    raw[key] = key === 'source' && link ? link.getAttribute('href') : cellLines(cells[1]);
  });

  const lines = (key) => {
    const value = raw[key] !== undefined ? raw[key] : DEFAULTS[key];
    return Array.isArray(value) ? value : [value];
  };
  const text = (key) => lines(key).join(' ').trim();
  const split = (key, sep) => lines(key)
    .flatMap((line) => line.split(sep))
    .map((part) => part.trim())
    .filter(Boolean);
  const pairs = (key) => lines(key)
    .map((line) => line.split('='))
    .filter((parts) => parts.length >= 2)
    .map(([left, ...rest]) => [left.trim(), rest.join('=').trim()])
    .filter(([left, right]) => left && right);

  const pagination = split('pagination-labels', '|');
  const mobile = split('mobile-filter-labels', '|');
  const sortOptions = pairs('sort-options')
    .map(([label, value]) => ({ label, value: value.toLowerCase() }))
    .filter((option) => ['relevance', 'title'].includes(option.value));
  const pageSizes = split('items-per-page-options', /[,|]/)
    .map((size) => parseInt(size, 10))
    .filter((size) => size > 0);

  return {
    source: text('source') || DEFAULT_SOURCE,
    queryParam: text('query-parameter') || 'q',
    summary: text('results-summary'),
    sortLabel: text('sort-label'),
    sortOptions: sortOptions.length ? sortOptions : [{ label: 'Best Match', value: 'relevance' }, { label: 'A-Z', value: 'title' }],
    filterHeading: text('filter-heading'),
    pillLabel: text('facet-pill-label'),
    facetLabels: Object.fromEntries(pairs('facet-values')),
    clearLabel: text('clear-filters-label'),
    pageSizeLabel: text('items-per-page-label'),
    pageSizes: pageSizes.length ? pageSizes : [10, 50, 100],
    prevLabel: pagination[0] || 'Previous',
    nextLabel: pagination[1] || 'Next',
    noResultsHeading: text('no-results-heading'),
    noFiltersMessage: text('no-filters-message'),
    noResultsMessage: text('no-results-message'),
    mobileToggleLabel: mobile[0] || 'Filter',
    mobilePanelHeading: mobile[1] || 'Filters',
    mobileShowLabel: mobile[2] || 'Show {count} results',
    emptyQueryMessage: text('empty-query-message'),
  };
}

function format(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, name) => (
    values[name] !== undefined ? String(values[name]) : match));
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([name, value]) => {
    if (value === false || value === undefined || value === null) return;
    if (name === 'className') node.className = value;
    else node.setAttribute(name, value === true ? '' : value);
  });
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}

function safeHref(url) {
  try {
    const parsed = new URL(url, window.location.href);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '#';
  } catch (e) {
    return '#';
  }
}

/* 1 2 3 … 84 style page list */
export function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (v, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 1, total - 2].forEach((p) => pages.add(p));
  return [...pages]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b)
    .reduce((acc, p) => {
      const prev = acc[acc.length - 1];
      if (typeof prev === 'number' && p - prev > 1) acc.push('gap');
      acc.push(p);
      return acc;
    }, []);
}

function readQuery(param) {
  const { searchParams } = new URL(window.location.href);
  return (searchParams.get(param) || '').trim();
}

export default async function decorate(block) {
  const config = readConfig(block);
  instanceCount += 1;
  const uid = `search-results-${instanceCount}`;
  const mobileQuery = window.matchMedia('(width < 900px)');

  const state = {
    query: readQuery(config.queryParam),
    categories: [],
    sort: config.sortOptions[0].value,
    page: 1,
    pageSize: config.pageSizes[0],
    total: 0,
  };
  let requestId = 0;

  /* ---------- build the shell ---------- */
  const prompt = el('p', { className: 'search-results-prompt' }, config.emptyQueryMessage);

  const toggle = el('button', {
    type: 'button',
    className: 'search-results-filter-toggle',
    'aria-expanded': 'false',
    'aria-controls': `${uid}-facets`,
  });

  const facetHeading = el('h2', { className: 'search-results-facets-heading', id: `${uid}-facet-heading` }, config.filterHeading);
  const facetList = el('ul', { className: 'search-results-facet-list', 'aria-labelledby': `${uid}-facet-heading` });
  const noFilters = el('p', { className: 'search-results-no-filters', hidden: true }, config.noFiltersMessage);
  const facetClear = el('button', { type: 'button', className: 'search-results-clear', hidden: true }, config.clearLabel);
  const panelClose = el('button', { type: 'button', className: 'search-results-panel-close', 'aria-label': 'Close' });
  const panelHeader = el(
    'div',
    { className: 'search-results-panel-header' },
    el('p', { className: 'search-results-panel-heading' }, config.mobilePanelHeading),
    panelClose,
  );
  const showResults = el('button', { type: 'button', className: 'search-results-show-results' });
  const facets = el(
    'div',
    { className: 'search-results-facets', id: `${uid}-facets`, role: 'group' },
    panelHeader,
    el('div', { className: 'search-results-facet-group' }, facetHeading, facetList, noFilters, facetClear),
    showResults,
  );
  facets.setAttribute('aria-label', config.mobilePanelHeading);

  const summary = el('p', { className: 'search-results-summary', role: 'status', 'aria-live': 'polite' });
  const sortSelect = el('select', { id: `${uid}-sort`, className: 'search-results-sort-select' });
  sortSelect.append(...config.sortOptions.map(({ label, value }) => el('option', { value }, label)));
  const sort = el(
    'div',
    { className: 'search-results-sort' },
    el('label', { for: `${uid}-sort` }, config.sortLabel),
    sortSelect,
  );
  const toolbar = el('div', { className: 'search-results-toolbar' }, summary, sort);

  const pillList = el('ul', { className: 'search-results-pill-list' });
  const pillClear = el('button', { type: 'button', className: 'search-results-clear' }, config.clearLabel);
  const pills = el('div', { className: 'search-results-pills', hidden: true }, pillList, pillClear);

  const list = el('ul', { className: 'search-results-list' });
  const noResults = el('p', { className: 'search-results-no-results', hidden: true }, config.noResultsMessage);

  const prev = el('button', { type: 'button', className: 'search-results-prev' }, config.prevLabel);
  const next = el('button', { type: 'button', className: 'search-results-next' }, config.nextLabel);
  const pageItems = el('ul', { className: 'search-results-pages' });
  const pagination = el('nav', { className: 'search-results-pagination', 'aria-label': 'Pagination' }, prev, pageItems, next);

  const sizeSelect = el('select', { id: `${uid}-size`, className: 'search-results-size-select' });
  sizeSelect.append(...config.pageSizes.map((size) => el('option', { value: String(size) }, String(size))));
  const pageSize = el(
    'div',
    { className: 'search-results-page-size' },
    el('label', { for: `${uid}-size` }, config.pageSizeLabel),
    sizeSelect,
  );

  const main = el(
    'div',
    { className: 'search-results-main' },
    toolbar,
    pills,
    list,
    noResults,
    pagination,
    pageSize,
  );
  const layout = el('div', { className: 'search-results-layout' }, toggle, facets, main);

  block.textContent = '';
  block.append(prompt, layout);

  /* ---------- mobile panel ---------- */
  function setPanel(open) {
    block.classList.toggle('search-results-panel-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) panelClose.focus();
  }

  /* ---------- rendering ---------- */
  function labelFor(value) {
    return config.facetLabels[value] || value;
  }

  function renderFacets(facetData) {
    facetList.textContent = '';
    facetList.append(...facetData.map(({ value, label, count }) => {
      const id = `${uid}-facet-${toClassName(value)}`;
      const input = el('input', {
        type: 'checkbox',
        id,
        value,
        checked: state.categories.includes(value),
      });
      return el(
        'li',
        { className: 'search-results-facet' },
        input,
        el('label', { for: id }, `${label} (${count})`),
      );
    }));
    const none = !facetData.length;
    noFilters.hidden = !none;
    facetHeading.textContent = none ? config.noResultsHeading : config.filterHeading;
    facetClear.hidden = !state.categories.length;
  }

  function renderPills() {
    pillList.textContent = '';
    pillList.append(...state.categories.map((value) => {
      const text = `${config.pillLabel}: ${labelFor(value)}`;
      const remove = el('button', {
        type: 'button',
        className: 'search-results-pill',
        'data-value': value,
        'aria-label': `Remove ${text}`,
      }, text);
      return el('li', {}, remove);
    }));
    pills.hidden = !state.categories.length;
  }

  /* title text with its last word kept on one line with the trailing chevron */
  function titleLink(result) {
    const words = String(result.title || '').trim().split(/\s+/);
    const last = words.pop();
    return el(
      'a',
      { href: safeHref(result.url) },
      words.length ? `${words.join(' ')} ` : null,
      el('span', { className: 'search-results-title-end' }, last),
    );
  }

  function renderResults(results) {
    list.textContent = '';
    list.append(...results.map((result) => el(
      'li',
      { className: 'search-results-item' },
      result.category ? el('p', { className: 'search-results-tag' }, labelFor(result.category)) : null,
      el('h2', { className: 'search-results-title' }, titleLink(result)),
      result.description ? el('p', { className: 'search-results-description' }, result.description) : null,
    )));
  }

  function renderPagination(totalPages) {
    pageItems.textContent = '';
    pageItems.append(...pageList(state.page, totalPages).map((p) => {
      if (p === 'gap') return el('li', { className: 'search-results-gap', 'aria-hidden': 'true' }, '…');
      const current = p === state.page;
      return el('li', {}, el('button', {
        type: 'button',
        className: 'search-results-page',
        'data-page': String(p),
        'aria-current': current ? 'page' : false,
        'aria-label': `Page ${p}`,
      }, String(p)));
    }));
    prev.disabled = state.page <= 1;
    next.disabled = state.page >= totalPages;
    pagination.hidden = totalPages <= 1;
  }

  function renderSummary() {
    const start = state.total ? (state.page - 1) * state.pageSize + 1 : 0;
    const end = Math.min(state.page * state.pageSize, state.total);
    summary.textContent = '';
    if (!state.total) return;
    /* the query is emphasised, like the source summary line */
    const values = { start, end, total: state.total };
    config.summary.split(/(\{query\})/).forEach((part) => {
      if (part === '{query}') summary.append(el('span', { className: 'search-results-query' }, state.query));
      else if (part) summary.append(format(part, values));
    });
  }

  function renderMobileLabels() {
    const count = state.categories.length;
    toggle.textContent = count ? `${config.mobileToggleLabel} (${count})` : config.mobileToggleLabel;
    showResults.textContent = format(config.mobileShowLabel, { count: state.total });
  }

  async function run() {
    requestId += 1;
    const current = requestId;
    const hasQuery = !!state.query;
    block.classList.toggle('search-results-empty-query', !hasQuery);
    prompt.hidden = hasQuery || !config.emptyQueryMessage;
    layout.hidden = !hasQuery;
    if (!hasQuery) {
      summary.textContent = '';
      return;
    }

    block.classList.add('search-results-loading');
    let data;
    try {
      data = await search({
        query: state.query,
        categories: state.categories,
        sort: state.sort,
        page: state.page,
        pageSize: state.pageSize,
        config: { source: config.source, facetLabels: config.facetLabels },
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);
      data = { total: 0, results: [], facets: [] };
    }
    if (current !== requestId) return;
    block.classList.remove('search-results-loading');

    state.total = data.total;
    const totalPages = Math.max(1, Math.ceil(data.total / state.pageSize));
    if (state.page > totalPages && data.total) {
      state.page = totalPages;
      run();
      return;
    }

    renderFacets(data.facets);
    renderPills();
    renderResults(data.results);
    renderSummary();
    renderPagination(totalPages);
    renderMobileLabels();
    const none = !data.total;
    noResults.hidden = !none;
    toolbar.hidden = none;
    pageSize.hidden = none;
    block.classList.toggle('search-results-no-matches', none);
  }

  function goTo(page) {
    state.page = page;
    run().then(() => {
      if (block.getBoundingClientRect().top < 0) block.scrollIntoView({ block: 'start' });
    });
  }

  function setCategories(categories) {
    state.categories = categories;
    state.page = 1;
    run();
  }

  /* ---------- events ---------- */
  facetList.addEventListener('change', (e) => {
    const input = e.target.closest('input[type="checkbox"]');
    if (!input) return;
    const selected = state.categories.filter((value) => value !== input.value);
    setCategories(input.checked ? [...selected, input.value] : selected);
  });
  pillList.addEventListener('click', (e) => {
    const pill = e.target.closest('.search-results-pill');
    if (pill) setCategories(state.categories.filter((value) => value !== pill.dataset.value));
  });
  [facetClear, pillClear].forEach((button) => button.addEventListener('click', () => setCategories([])));

  sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    goTo(1);
  });
  sizeSelect.addEventListener('change', () => {
    state.pageSize = parseInt(sizeSelect.value, 10);
    goTo(1);
  });
  prev.addEventListener('click', () => goTo(Math.max(1, state.page - 1)));
  next.addEventListener('click', () => goTo(state.page + 1));
  pageItems.addEventListener('click', (e) => {
    const button = e.target.closest('.search-results-page');
    if (button) goTo(parseInt(button.dataset.page, 10));
  });

  toggle.addEventListener('click', () => setPanel(toggle.getAttribute('aria-expanded') !== 'true'));
  panelClose.addEventListener('click', () => {
    setPanel(false);
    toggle.focus();
  });
  showResults.addEventListener('click', () => {
    setPanel(false);
    main.scrollIntoView({ block: 'start' });
  });
  block.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && block.classList.contains('search-results-panel-open')) {
      setPanel(false);
      toggle.focus();
    }
  });
  mobileQuery.addEventListener('change', () => setPanel(false));

  /* keep in sync with the URL (?q=) on history navigation */
  window.addEventListener('popstate', () => {
    const query = readQuery(config.queryParam);
    if (query === state.query) return;
    state.query = query;
    state.categories = [];
    state.page = 1;
    run();
  });

  /*
   * Same-page searches: other blocks (e.g. search-tabbed) may dispatch
   * `search-results:query` with { detail: { query } } to search in place.
   * The URL is updated with pushState so reload/share keep the query.
   */
  document.addEventListener('search-results:query', (e) => {
    const query = String((e.detail && e.detail.query) || '').trim();
    const url = new URL(window.location.href);
    const { searchParams } = url;
    if (query) searchParams.set(config.queryParam, query);
    else searchParams.delete(config.queryParam);
    window.history.pushState({}, '', url);
    state.query = query;
    state.categories = [];
    state.page = 1;
    run();
  });

  sortSelect.value = state.sort;
  sizeSelect.value = String(state.pageSize);
  await run();
}
