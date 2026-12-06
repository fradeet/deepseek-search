import { z } from 'zod';
import { API_ORIGIN, MAX_RESPONSE_BYTES } from './constants.js';
import { CliError, parse } from './errors.js';
import { retryDelay } from './retry.js';
import { RequestOptionsSchema } from './schemas/common.js';
import { ApiKeySchema } from './schemas/env.js';
import { SearchRequestSchema } from './schemas/search.js';
import { FetchRequestSchema } from './schemas/fetch.js';
export function httpError(status: number) {
  const retryable = status === 408 || status === 429 || status >= 500;
  switch (status) {
    case 401: return new CliError('AUTHENTICATION_FAILED', 'DeepSeek API authentication failed.', status, false);
    case 402: return new CliError('INSUFFICIENT_BALANCE', 'DeepSeek API balance is insufficient.', status, false);
    case 403: return new CliError('FETCH_DENIED', 'DeepSeek API denied access.', status, false);
    case 404: return new CliError('FETCH_UNAVAILABLE', 'Requested resource is unavailable.', status, false);
    case 429: return new CliError('RATE_LIMITED', 'DeepSeek API rate limit exceeded.', status, true);
    case 408: case 504: return new CliError('TIMEOUT', 'DeepSeek API request timed out.', status, true);
    default: return new CliError('API_ERROR', 'DeepSeek API request failed.', status, retryable);
  }
}
// Function dependencies are structural capabilities, not copies of data contracts.
export function createClient(deps: { fetch?: typeof fetch; now?: () => number;
  sleep?: (ms: number) => Promise<void>; random?: () => number; maxBytes?: number } = {}) {
  const requestFetch = deps.fetch ?? globalThis.fetch;
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? (ms => new Promise(resolve => setTimeout(resolve, ms)));
  return async function request<T>(endpoint: 'search' | 'fetch',
    body: z.infer<typeof SearchRequestSchema> | z.infer<typeof FetchRequestSchema>,
    schema: z.ZodType<T>, options: z.infer<typeof RequestOptionsSchema>, key: unknown) {
    const apiKey = parse(ApiKeySchema, key, 'AUTHENTICATION_FAILED', 'Set DEEPSEEK_API_KEY to a valid API key.');
    for (let attempt = 0; ; attempt++) {
      const controller = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; controller.abort(); }, options.timeout);
      let wait: number | undefined;
      try {
        const response = await requestFetch(`${API_ORIGIN}/v1/tools/${endpoint}`, {
          method:'POST', headers:{ Authorization:`Bearer ${apiKey}`, 'Content-Type':'application/json' },
          body:JSON.stringify(body), redirect:'error', signal:controller.signal,
        });
        if (response.status !== 200) {
          const failure = httpError(response.status);
          wait = retryDelay(response.headers.get('retry-after'), attempt, now(), (deps.random ?? Math.random)());
          await response.body?.cancel().catch(() => {});
          if (!failure.retryable || attempt >= options.retries || wait > 60000) throw failure;
        } else {
          const chunks: Uint8Array[] = [];
          let size = 0;
          const reader = response.body?.getReader();
          if (reader) {
            try {
              for (;;) {
                const chunk = await reader.read();
                if (chunk.done) break;
                size += chunk.value.byteLength;
                if (size > (deps.maxBytes ?? MAX_RESPONSE_BYTES)) {
                  controller.abort(); await reader.cancel().catch(() => {});
                  throw new CliError('INVALID_RESPONSE', 'API response exceeds the size limit.');
                }
                chunks.push(chunk.value);
              }
            } finally { reader.releaseLock(); }
          }
          const raw = Buffer.concat(chunks);
          let json: unknown;
          try { json = JSON.parse(new TextDecoder('utf-8', { fatal:true }).decode(raw)); }
          catch { throw new CliError('INVALID_RESPONSE', 'DeepSeek API returned invalid JSON.'); }
          const data = parse(schema, json, 'INVALID_RESPONSE', 'DeepSeek API response does not match the expected schema.');
          return { data, raw };
        }
      } catch (error) {
        if (error instanceof CliError) throw error;
        if (timedOut) throw new CliError('TIMEOUT', 'Request timed out; server processing and billing are uncertain.', null, true);
        throw new CliError('NETWORK_ERROR', 'Network request failed; server processing is uncertain.', null, true);
      } finally { clearTimeout(timer); }
      if (wait !== undefined) await sleep(wait);
    }
  };
}
