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
| Proxy Base URL | Yes | — | Deployed App Builder proxy URL, without a trailing slash. The block appends `/search` and `/gensearch`. |
| Content Source | Yes | `mgb` | Exact name of the indexed content source. |
| Content Source Type | Yes | `ACQUISITION` | Exact source type; the API accepts `AEM_AUTHOR`, `AEM_PUBLISH`, `ACQUISITION`, or `CUSTOM`. |
| Placeholder | No | `How can we help you?` | Search field placeholder and accessible label. |
| Disclaimer Text | No | `AI-generated answers may be inaccurate. Please verify with the linked sources.` | Optional notice shown under the generated answer. |
| AI Search Mode Enabled | No | `true` | Set to `false` to hide AI Mode and skip generative-answer requests. |
| Results Size | No | `10` | Results fetched per request, from 1 to 50. |
| Results Layout | No | `card` | Initial results layout: `card` or `list`. |
| Query Parameter | No | `q` | URL parameter used to prefill and share a search. |

Search requests use `POST {Proxy Base URL}/search`; generative requests use
`POST {Proxy Base URL}/gensearch`. The proxy forwards the request to Adobe
Content AI and adds `X-Api-Key` server-side. Never put the API key in the DA
block or browser code. Store it as a secret in the App Builder action
configuration. Restrict the proxy's allowed origins to the published MGB site,
and ensure the acquisition source is public for API-key authentication.

The proxy reads its upstream Content AI base URL from the server-side
`CONTENT_AI_BASE_URL` setting. For the MGB Cloud Manager environment, the
documented API host pattern suggests
`https://author-p152653-e1583760.adobeaemcloud.com/adobe/contentAI`; verify
the bucket with the environment's Content AI API configuration.

Deploy the proxy in `tools/content-ai-proxy` and set the returned base URL in
the DA block. The source name and type default to `mgb` and `ACQUISITION`.
