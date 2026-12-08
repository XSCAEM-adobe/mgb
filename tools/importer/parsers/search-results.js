/* eslint-disable */
/* global WebImporter */
/**
 * search-results parser (source: .search-filters-container .search-results).
 * The source block is empty after cleanup (results, sort, pagination and the
 * facet sidebar are rendered client-side from Coveo). Emit the configuration
 * block documented in blocks/search-results/README.md: key | value rows with
 * the source site's labels. No Source row: the block falls back to its
 * bundled sample dataset. Multi-value entries are one paragraph per line.
 */
const CONFIG = [
  ['Query parameter', 'q'],
  ['Results summary', 'Showing {start} - {end} of {total} results for "{query}"'],
  ['Sort label', 'Sort by'],
  ['Sort options', ['Best Match = relevance', 'A-Z = title']],
  ['Filter heading', 'Narrow By Category'],
  ['Facet pill label', 'Category'],
  ['Facet values', [
    'Provider = Doctor',
    'Health And Wellness = Health Article',
    'Health Wellness = Patient Story',
  ]],
  ['Clear filters label', 'Clear filters'],
  ['Items per page label', 'Items per page'],
  ['Items per page options', '10, 50, 100'],
  ['Pagination labels', 'Previous | Next'],
  ['No results heading', 'Filter Results'],
  ['No filters message', 'No filters available'],
  ['No results message', 'No matches found'],
  ['Mobile filter labels', 'Filter | Filters | Show {count} results'],
];

export default function parse(element, { document }) {
  const cells = CONFIG.map(([key, value]) => {
    if (!Array.isArray(value)) return [key, value];
    return [key, value.map((line) => {
      const p = document.createElement('p');
      p.textContent = line;
      return p;
    })];
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'search-results', cells });
  element.replaceWith(block);
}
