import { z } from 'zod';
import { parse } from './errors.js';
import { QuerySchema } from './schemas/common.js';
import { SearchOutputSchema, FetchOutputSchema } from './schemas/output.js';
import { SearchResponseSchema, type SearchOptions } from './schemas/search.js';
import { FetchResponseSchema } from './schemas/fetch.js';
export function buildQuery(query: string, o: SearchOptions) {
  parse(QuerySchema, query, 'INVALID_ARGUMENT', 'Query must contain 1–128 Unicode characters and not be blank.');
  const parts = [query];
  if (o.site?.length) parts.push(o.site.map(s => `site:${s}`).join(' OR '));
  parts.push(...(o.excludeSite ?? []).map(s => `-site:${s}`));
  if (o.lang !== undefined) parts.push(`lang:${o.lang}`);
  if (o.after !== undefined) parts.push(`after:${o.after}`);
  if (o.before !== undefined) parts.push(`before:${o.before}`);
  parts.push(...(o.exact ?? []).map(s => `"${s}"`));
  parts.push(...(o.exclude ?? []).map(s => /\s/u.test(s) ? `-"${s}"` : `-${s}`));
  return parse(QuerySchema, parts.join(' '), 'INVALID_ARGUMENT', 'Final query must contain 1–128 Unicode characters; shorten the query or operators.');
}
export function normalizeSearch(query: string, response: z.infer<typeof SearchResponseSchema>, o: SearchOptions) {
  const results = response.results.filter(r => (o.minScore === undefined || r.rerank_score >= o.minScore)
    && (o.minAuthority === undefined || r.authority >= o.minAuthority)).map(r => ({
    title:r.title, url:r.url, summary:r.summary, date:r.date, rerank_score:r.rerank_score, authority:r.authority,
  }));
  return parse(SearchOutputSchema, { query, count:results.length, results }, 'INVALID_RESPONSE');
}
export function normalizeFetch(url: string, response: z.infer<typeof FetchResponseSchema>, max?: number) {
  const chars = [...response.content];
  return parse(FetchOutputSchema, { url, title:response.title,
    content:max === undefined ? response.content : chars.slice(0, max).join(''),
    truncated:max !== undefined && chars.length > max }, 'INVALID_RESPONSE');
}
