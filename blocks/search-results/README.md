# search-results

Custom **search** block. Purpose: faceted site-search results page: 'Narrow By Category' facet sidebar with counts, results summary, Sort by, removable facet pills, result list (category tag, title link with chevron, description), numbered pagination with ellipsis, Items per page; facets collapse behind a 'Filter (n)' panel on mobile.

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: configuration only: optional key | value rows (Source, Query parameter, Results summary, Sort label, Sort options, Filter heading, Facet pill label, Facet values, Clear filters label, Items per page label, Items per page options, Pagination labels, No results heading, No filters message, No results message, Mobile filter labels, Empty query message). Every row is optional; an empty block uses the source labels and the bundled sample dataset. Results come from search-adapter.js at runtime and are never authored..

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)

## Configuration rows

Each row is two cells: key | value. Keys are case-insensitive. Multi-value
entries go one per line (separate paragraphs or line breaks). Every row is
optional; the defaults below are the source site's labels.

| Key | Default | Notes |
| --- | --- | --- |
| Source | `/blocks/search-results/sample-results.json` | JSON dataset URL used by the default adapter (text or link). A single-cell row containing a link is also read as the Source. |
| Query parameter | `q` | URL parameter holding the query. |
| Results summary | `Showing {start} - {end} of {total} results for "{query}"` | Placeholders: `{start}`, `{end}`, `{total}`, `{query}`. |
| Sort label | `Sort by` | |
| Sort options | `Best Match = relevance` / `A-Z = title` | `Label = value`; values `relevance` or `title`. First option is the default. |
| Filter heading | `Narrow By Category` | |
| Facet pill label | `Category` | Pill text is `{label}: {facet}`. |
| Facet values | `Provider = Doctor` / `Health And Wellness = Health Article` / `Health Wellness = Patient Story` | `raw = Label` display names for category values; unmapped values show as-is. Also used for the result tag. |
| Clear filters label | `Clear filters` | |
| Items per page label | `Items per page` | |
| Items per page options | `10, 50, 100` | Comma, `|` or one per line. First is the default. |
| Pagination labels | `Previous \| Next` | |
| No results heading | `Filter Results` | Replaces the facet heading when there are no facets. |
| No filters message | `No filters available` | |
| No results message | `No matches found` | |
| Mobile filter labels | `Filter \| Filters \| Show {count} results` | Toggle, panel heading, close button. |
| Empty query message | (none) | Shown when there is no `?q=`; empty means the block renders nothing. |

The block reads `?q=` on load and on back/forward navigation. Another block on
the same page can search in place (and update the URL with `pushState`) by
dispatching:

```js
document.dispatchEvent(new CustomEvent('search-results:query', { detail: { query: 'heart' } }));
```

## Data adapter (swapping the search provider)

All data access lives in `blocks/search-results/search-adapter.js`. The block
only calls one function:

```js
export async function search({ query, categories, sort, page, pageSize, config })
// query      string, the search terms
// categories string[], selected raw category values (OR-ed)
// sort       'relevance' | 'title'
// page       1-based page number
// pageSize   results per page
// config     { source, facetLabels } from the block's configuration rows
// returns    { total, results: [{ title, url, category, description }],
//              facets: [{ value, label, count }] }
```

The default implementation fetches the JSON dataset at `config.source` once,
matches every query term (case-insensitive) against title, description and
category, counts facets on the query matches (ignoring the category
selection), then filters, sorts and paginates in the browser. The dataset may
be a bare array, `{ "results": [] }` or a query-index style `{ "data": [] }` of
`{ title, url, category, description }` items.

To use a real search service:

1. Replace the body of `search()` in `search-adapter.js` with a call to the
   provider (server-side proxy recommended, so no keys ship to the browser).
2. Map the provider's response to the return shape above: `total` is the
   filtered hit count, `results` is the current page only, `facets` lists the
   category values with counts (use `config.facetLabels[value] || value` for
   `label`).
3. Keep the export name and signature. `search-results.js` and the CSS do not
   change. Delete `sample-results.json` and the Source row once the new
   provider is live.

## Sample data

`sample-results.json` holds the 10 results of a real source search for
"cardiology" plus 25 illustrative items across every category (Condition,
General, Health And Wellness, Health Wellness, Location, Provider, Service,
Treatment), so demo searches like "cancer", "heart", "doctor" and
"primary care" return results. Items marked "(sample)" and the extra
locations/articles are fictitious demo data, not real providers or pages.
