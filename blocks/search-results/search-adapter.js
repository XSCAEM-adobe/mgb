/*
 * search-results data adapter.
 *
 * This module is the ONLY place the search-results block gets data from.
 * To connect a real search provider, replace the body of `search()` with a
 * call to that provider and map its response to the shape documented below.
 * The block UI does not need to change. See blocks/search-results/README.md.
 *
 * Default implementation: fetch a JSON dataset once (the block's "Source"
 * config row, defaulting to the bundled sample), then filter, count facets,
 * sort and paginate in the browser.
 */

export const DEFAULT_SOURCE = '/blocks/search-results/sample-results.json';

const datasets = new Map();

/**
 * Normalise a dataset into an array of { title, url, category, description }.
 * Accepts a bare array, { results: [] } or a query-index style { data: [] }.
 */
function normalise(json) {
  let items = [];
  if (Array.isArray(json)) items = json;
  else if (json && Array.isArray(json.results)) items = json.results;
  else if (json && Array.isArray(json.data)) items = json.data;
  return items
    .filter((item) => item && item.title && item.url)
    .map((item, index) => ({
      title: String(item.title),
      url: String(item.url),
      category: String(item.category || ''),
      description: String(item.description || ''),
      index,
    }));
}

async function loadDataset(source) {
  if (!datasets.has(source)) {
    const promise = fetch(source)
      .then((resp) => {
        if (!resp.ok) throw new Error(`search-results: failed to load ${source} (${resp.status})`);
        return resp.json();
      })
      .then(normalise)
      .catch((error) => {
        datasets.delete(source);
        throw error;
      });
    datasets.set(source, promise);
  }
  return datasets.get(source);
}

export function tokenize(query) {
  return String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);
}

function labelFor(value, config) {
  return (config.facetLabels && config.facetLabels[value]) || value;
}

/* relevance: every term must match; title hits weigh most */
function score(item, terms, config) {
  const title = item.title.toLowerCase();
  const description = item.description.toLowerCase();
  const category = `${item.category} ${labelFor(item.category, config)}`.toLowerCase();
  const weights = terms.map((term) => {
    let weight = 0;
    if (title.includes(term)) weight += 3;
    if (category.includes(term)) weight += 2;
    if (description.includes(term)) weight += 1;
    return weight;
  });
  if (weights.some((weight) => weight === 0)) return 0;
  return weights.reduce((sum, weight) => sum + weight, 0);
}

/**
 * Run a search.
 *
 * @param {object} params
 * @param {string} params.query search terms
 * @param {string[]} params.categories selected raw category values (OR-ed)
 * @param {'relevance'|'title'} params.sort sort order
 * @param {number} params.page 1-based page number
 * @param {number} params.pageSize results per page
 * @param {object} params.config { source, facetLabels }
 * @returns {Promise<{ total: number,
 *   results: { title: string, url: string, category: string, description: string }[],
 *   facets: { value: string, label: string, count: number }[] }>}
 */
export async function search({
  query = '',
  categories = [],
  sort = 'relevance',
  page = 1,
  pageSize = 10,
  config = {},
} = {}) {
  const terms = tokenize(query);
  if (!terms.length) return { total: 0, results: [], facets: [] };

  const items = await loadDataset(config.source || DEFAULT_SOURCE);
  const matched = items
    .map((item) => ({ item, score: score(item, terms, config) }))
    .filter((entry) => entry.score > 0);

  // facet counts ignore the category selection so other values stay selectable
  const counts = matched.reduce((acc, { item }) => {
    if (item.category) acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});
  const facets = Object.keys(counts)
    .sort((a, b) => a.localeCompare(b))
    .map((value) => ({ value, label: labelFor(value, config), count: counts[value] }));

  const filtered = categories.length
    ? matched.filter(({ item }) => categories.includes(item.category))
    : matched;

  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'title') {
      return a.item.title.localeCompare(b.item.title, undefined, { sensitivity: 'base', numeric: true })
        || a.item.index - b.item.index;
    }
    return b.score - a.score || a.item.index - b.item.index;
  });

  const size = Math.max(1, Number(pageSize) || 10);
  const start = (Math.max(1, Number(page) || 1) - 1) * size;
  const results = sorted.slice(start, start + size).map(({ item }) => ({
    title: item.title,
    url: item.url,
    category: item.category,
    description: item.description,
  }));

  return { total: sorted.length, results, facets };
}
