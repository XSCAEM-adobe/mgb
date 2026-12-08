# MGB Content AI proxy

The Content AI Search block runs in the browser, so it must not contain the
Adobe API key. These App Builder web actions forward only search and generative
search requests, add the key on the server, and restrict browser origins and
the content source.

## Configure and deploy

1. In Adobe Developer Console, add **AEM Content AI Services** to an App Builder
   project and create an API Key credential. The MGB acquisition source must be
   public for API-key authentication.
2. Select the Runtime workspace for that project with `aio app use`.
3. Copy `.env.example` to `.env`. Set `CONTENT_AI_API_KEY` to the credential,
   confirm `CONTENT_AI_BASE_URL` for the MGB environment, and list the exact
   published MGB origin in `ALLOWED_ORIGINS`.
4. Run `aio app deploy`, then `aio app get-url --json`. The shared proxy base URL
   is the Runtime web URL for the `content-ai` package; the block appends
   `/search` and `/gensearch`.
5. In DA, set the block's **Content AI Proxy Base URL** to that Runtime URL.
   The key remains in the App Builder action configuration and is never placed
   in DA content or sent by the browser.

The API base URL pattern for this environment is
`https://author-p152653-e1583760.adobeaemcloud.com/adobe/contentAI`. Confirm the
bucket and API key setup with the environment's Content AI Configuration.

## Local checks

Run the proxy unit tests with:

```sh
npm test
```
