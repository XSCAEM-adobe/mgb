import assert from 'node:assert/strict';
import test from 'node:test';
import createHandler from './actions/proxy.js';

const origin = 'https://main--mgb--xscaem-adobe.aem.page';
const config = {
  CONTENT_AI_API_KEY: 'test-key',
  CONTENT_AI_BASE_URL: 'https://author-p152653-e1583760.adobeaemcloud.com/adobe/contentAI/',
  CONTENT_AI_SOURCE_NAME: 'mgb',
  CONTENT_AI_SOURCE_TYPE: 'ACQUISITION',
  ALLOWED_ORIGINS: origin,
};
const payload = {
  contentSource: { name: 'mgb', type: 'ACQUISITION' },
  query: 'checking',
};

function requestParams(overrides = {}) {
  return {
    ...config,
    __ow_method: 'POST',
    __ow_headers: { origin },
    __ow_body: JSON.stringify(payload),
    ...overrides,
  };
}

test('allows preflight requests from configured origins', async () => {
  const handler = createHandler('search');
  const response = await handler(requestParams({ __ow_method: 'OPTIONS' }));

  assert.equal(response.statusCode, 204);
  assert.equal(response.headers['Access-Control-Allow-Origin'], origin);
});

test('rejects origins not in the exact allowlist', async () => {
  let called = false;
  const handler = createHandler('search', async () => {
    called = true;
  });
  const response = await handler(requestParams({
    __ow_headers: { origin: 'https://other.example' },
  }));

  assert.equal(response.statusCode, 403);
  assert.equal(called, false);
});

test('forwards search to the fixed Adobe endpoint with the key server-side', async () => {
  let request;
  const handler = createHandler('search', async (url, options) => {
    request = { url, options };
    return { status: 200, text: async () => '{"results":[]}' };
  });
  const response = await handler(requestParams());

  assert.equal(request.url, 'https://author-p152653-e1583760.adobeaemcloud.com/adobe/contentAI/content-sources/search');
  assert.equal(request.options.headers['X-Api-Key'], 'test-key');
  assert.equal(request.options.headers.Origin, undefined);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body, '{"results":[]}');
});

test('rejects requests for a different content source', async () => {
  const handler = createHandler('search', async () => {
    throw new Error('Upstream should not be called');
  });
  const response = await handler(requestParams({
    __ow_body: JSON.stringify({
      ...payload,
      contentSource: { name: 'another-source', type: 'ACQUISITION' },
    }),
  }));

  assert.equal(response.statusCode, 403);
});

test('decodes base64 request bodies', async () => {
  let forwarded;
  const handler = createHandler('gensearch', async (url, options) => {
    forwarded = { url, body: JSON.parse(options.body) };
    return { status: 200, text: async () => '{"result":"ok"}' };
  });
  const response = await handler(requestParams({
    __ow_body: Buffer.from(JSON.stringify(payload)).toString('base64'),
    __ow_isBase64Encoded: true,
  }));

  assert.equal(response.statusCode, 200);
  assert.equal(forwarded.url.endsWith('/content-sources/gensearch'), true);
  assert.deepEqual(forwarded.body, payload);
});
