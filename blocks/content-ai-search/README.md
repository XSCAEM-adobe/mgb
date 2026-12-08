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
| Base URL | Yes | `https://author-p152653-e1583760.adobeaemcloud.com/adobe/contentAI` | AEM Content AI API base URL, without a trailing slash. The block appends `/content-sources/search` and `/content-sources/gensearch`. |
| API Key | Yes | — | Adobe Developer Console API Key (Client ID), restricted to the published MGB site origin. |
| Content Source | Yes | `mgb` | Exact name of the indexed content source. |
| Content Source Type | Yes | `ACQUISITION` | Exact source type; the API accepts `AEM_AUTHOR`, `AEM_PUBLISH`, `ACQUISITION`, or `CUSTOM`. |
| Placeholder | No | `How can we help you?` | Search field placeholder and accessible label. |
| Disclaimer Text | No | `AI-generated answers may be inaccurate. Please verify with the linked sources.` | Optional notice shown under the generated answer. |
| AI Search Mode Enabled | No | `true` | Set to `false` to hide AI Mode and skip generative-answer requests. |
| Results Size | No | `10` | Results fetched per request, from 1 to 50. |
| Results Layout | No | `card` | Initial results layout: `card` or `list`. |
| Query Parameter | No | `q` | URL parameter used to prefill and share a search. |

Search requests use `POST {Base URL}/content-sources/search` with vector and
full-text query clauses; generative requests use
`POST {Base URL}/content-sources/gensearch`. Both send
`contentSource: { name, type }` and the `X-Api-Key` header. The API key is
visible to site visitors in the published page, so use the API Key credential
type intended for browser integrations and restrict its allowed domain to the
published MGB site origin. The content source must allow public access for
API-key authentication.

The base URL follows the AEM Content AI API server pattern
`https://{bucket}.adobeaemcloud.com/adobe/contentAI`. For the MGB Cloud
Manager environment provided, the default uses
`author-p152653-e1583760.adobeaemcloud.com`; verify the environment tier with
the Content AI API configuration if your setup uses a different bucket.

The DA.live page content is separate from this repository. Add the block to a
page and configure its API Key in DA.live after the block is deployed. The
source name, source type, and MGB API base URL are prefilled from the supplied
Content AI configuration details.
