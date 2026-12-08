# Content AI search

The `content-ai-search` block combines Content AI search results with an optional
generative answer. It reads a query from the configured URL parameter (default
`q`) on page load and when the form is submitted. The Search Results tab
supports card or list layouts and cursor-based "Load more" pagination. AI Mode
shows the generated answer and its linked sources.

## Authoring

Configure these rows in the block:

| Key | Required | Default | Description |
| --- | --- | --- | --- |
| Base URL | Yes | — | Content AI service base URL, without a trailing slash. The block appends `/search` and `/gensearch`. |
| Content Source | Yes | — | Name of the indexed content source. |
| Content Source Type | Yes | — | Type of the configured content source. |
| Placeholder | No | `How can we help you?` | Search field placeholder and accessible label. |
| Disclaimer Text | No | `AI-generated answers may be inaccurate. Please verify with the linked sources.` | Optional notice shown under the generated answer. |
| AI Search Mode Enabled | No | `true` | Set to `false` to hide AI Mode and skip generative-answer requests. |
| Results Size | No | `10` | Results fetched per request, from 1 to 50. |
| Results Layout | No | `card` | Initial results layout: `card` or `list`. |
| Query Parameter | No | `q` | URL parameter used to prefill and share a search. |

Search requests use `POST {Base URL}/search` with vector and full-text query
clauses; generative requests use `POST {Base URL}/gensearch`. Both send
`contentSource: { name, type }`. The service must allow browser requests from
the published MGB origin with CORS enabled. Configure the MGB endpoint and
content source in authoring; do not use another site's service settings.

The DA.live page content is separate from this repository. Add the block to a
page and configure its service values in DA.live after the block is deployed.
