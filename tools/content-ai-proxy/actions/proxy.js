/* eslint-disable no-underscore-dangle -- Adobe I/O Runtime provides __ow_* request parameters. */

const JSON_HEADERS = { 'Content-Type': 'application/json' };

function getAllowedOrigin(origin, configuredOrigins) {
  if (!origin) return '';
  const allowedOrigins = String(configuredOrigins || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return allowedOrigins.includes(origin) ? origin : '';
}

function getCorsHeaders(origin) {
  if (!origin) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
}

function parseBody(params) {
  const rawBody = params.__ow_body;
  if (typeof rawBody === 'object' && rawBody !== null) return rawBody;
  if (typeof rawBody !== 'string' || !rawBody) return null;
  // Raw web actions may deliver the body as plain text or base64, with or
  // without an encoding flag, so try plain JSON first, then base64.
  const candidates = [rawBody, Buffer.from(rawBody, 'base64').toString('utf8')];
  if (params.__ow_isBase64Encoded) candidates.reverse();
  for (const text of candidates) {
    try {
      return JSON.parse(text);
    } catch (error) {
      // try next candidate
    }
  }
  return null;
}

function jsonResponse(statusCode, body, headers = {}) {
  return {
    statusCode,
    headers: { ...JSON_HEADERS, ...headers },
    body: JSON.stringify(body),
  };
}

export default function createHandler(endpoint, fetchImpl = fetch) {
  if (!['search', 'gensearch'].includes(endpoint)) {
    throw new Error(`Unsupported Content AI proxy endpoint: ${endpoint}`);
  }

  return async function main(params) {
    const requestHeaders = params.__ow_headers || {};
    const origin = getAllowedOrigin(
      requestHeaders.origin || requestHeaders.Origin,
      params.ALLOWED_ORIGINS,
    );
    const corsHeaders = getCorsHeaders(origin);
    const method = String(params.__ow_method || 'POST').toUpperCase();

    if (!origin) return jsonResponse(403, { error: 'Origin is not allowed' });
    if (method === 'OPTIONS') return { statusCode: 204, headers: corsHeaders };
    if (method !== 'POST') {
      return jsonResponse(405, { error: 'POST only' }, corsHeaders);
    }

    const {
      CONTENT_AI_API_KEY: apiKey,
      CONTENT_AI_BASE_URL: configuredBaseUrl,
      CONTENT_AI_SOURCE_NAME: sourceName,
      CONTENT_AI_SOURCE_TYPE: sourceType,
    } = params;
    if (!apiKey || !configuredBaseUrl || !sourceName || !sourceType) {
      return jsonResponse(500, { error: 'Proxy is not configured' }, corsHeaders);
    }

    const payload = parseBody(params);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonResponse(400, { error: 'A JSON request body is required' }, corsHeaders);
    }
    if (payload.contentSource?.name !== sourceName || payload.contentSource?.type !== sourceType) {
      return jsonResponse(403, { error: 'Content source is not allowed' }, corsHeaders);
    }

    let baseUrl;
    try {
      const url = new URL(configuredBaseUrl);
      if (url.protocol !== 'https:') throw new Error('HTTPS is required');
      baseUrl = url.href.replace(/\/+$/, '');
    } catch (error) {
      return jsonResponse(500, { error: 'Proxy Content AI URL is invalid' }, corsHeaders);
    }

    try {
      const response = await fetchImpl(`${baseUrl}/content-sources/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': apiKey,
        },
        body: JSON.stringify(payload),
      });
      return {
        statusCode: response.status,
        headers: { ...corsHeaders, ...JSON_HEADERS },
        body: await response.text(),
      };
    } catch (error) {
      return jsonResponse(502, { error: 'Content AI request failed' }, corsHeaders);
    }
  };
}
