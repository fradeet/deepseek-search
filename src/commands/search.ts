import { createClient } from '../client.js';
import { effectiveConfig } from '../config.js';
import { parse } from '../errors.js';
import { SearchOptionsSchema, SearchRequestSchema, SearchResponseSchema } from '../schemas/search.js';
import { buildQuery, normalizeSearch } from '../query.js';
import { searchMarkdown } from '../formatters/markdown.js';
import { json } from '../formatters/json.js';
import { raw } from '../formatters/raw.js';
import { output } from '../output.js';
export async function search(query: string, input: unknown) {
  const cli = parse(SearchOptionsSchema, input);
  const config = await effectiveConfig();
  const options = parse(SearchOptionsSchema, { ...cli, format:cli.format ?? config.format });
  const request = parse(SearchRequestSchema, { query:buildQuery(query, options), count:options.count ?? config.count,
    need_content:false, ...(options.question === undefined ? {} : {ori_question:options.question}),
    ...(options.localization === undefined ? {} : {localization:options.localization}) });
  const response = await createClient()('search', request, SearchResponseSchema,
    { timeout:options.timeout ?? config.searchTimeout, retries:options.retries ?? config.retries }, process.env.DEEPSEEK_API_KEY);
  if (options.format === 'raw') return output(raw(response.raw), options.output);
  const data = normalizeSearch(request.query, response.data, options);
  await output(options.format === 'json' ? json(data) : searchMarkdown(data), options.output);
}
