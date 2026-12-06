import { createClient } from '../client.js';
import { effectiveConfig } from '../config.js';
import { parse } from '../errors.js';
import { FetchOptionsSchema, FetchRequestSchema, FetchResponseSchema } from '../schemas/fetch.js';
import { normalizeFetch } from '../query.js';
import { fetchMarkdown } from '../formatters/markdown.js';
import { json } from '../formatters/json.js';
import { raw } from '../formatters/raw.js';
import { output } from '../output.js';
export async function fetchPage(url: string, input: unknown) {
  const cli = parse(FetchOptionsSchema, input);
  const request = parse(FetchRequestSchema, { url });
  const config = await effectiveConfig();
  const options = parse(FetchOptionsSchema, { ...cli, format:cli.format ?? config.format });
  const response = await createClient()('fetch', request, FetchResponseSchema,
    { timeout:options.timeout ?? config.fetchTimeout, retries:options.retries ?? config.retries }, process.env.DEEPSEEK_API_KEY);
  if (options.format === 'raw') return output(raw(response.raw), options.output);
  const data = normalizeFetch(url, response.data, options.maxChars);
  await output(options.format === 'json' ? json(data) : fetchMarkdown(data), options.output);
}
