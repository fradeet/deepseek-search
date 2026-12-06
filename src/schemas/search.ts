import { z } from 'zod';
import { AuthorityFilterSchema, CountSchema, DateSchema, DomainSchema, IpSchema,
  LanguagesSchema, PhraseSchema, QuerySchema, ScoreSchema, SharedOptions, UtcDateSchema } from './common.js';
export const SearchOptionsSchema = z.strictObject({
  ...SharedOptions, count: CountSchema.optional(), question: QuerySchema.optional(),
  localization: IpSchema.optional(), site: z.array(DomainSchema).optional(),
  excludeSite: z.array(DomainSchema).optional(), lang: LanguagesSchema.optional(),
  after: DateSchema.optional(), before: DateSchema.optional(), exact: z.array(PhraseSchema).optional(),
  exclude: z.array(PhraseSchema).optional(), minScore: ScoreSchema.optional(),
  minAuthority: AuthorityFilterSchema.optional(),
}).superRefine((v, ctx) => {
  if (v.format === 'raw' && (v.minScore !== undefined || v.minAuthority !== undefined))
    ctx.addIssue({ code: 'custom', message: 'Raw conflicts with local filters.' });
});
export const SearchRequestSchema = z.strictObject({ query: QuerySchema, count: CountSchema,
  need_content: z.literal(false), ori_question: QuerySchema.optional(), localization: IpSchema.optional() });
export const SearchResultSchema = z.looseObject({
  title: z.string(), url: z.string(), snippet: z.string(), summary: z.string(), content: z.literal(''),
  site_name: z.string().nullable(), site_icon: z.string().nullable(), date: UtcDateSchema.nullable(),
  rerank_score: z.number().min(0).max(3), authority: z.number().int().min(-1).max(4),
});
export const SearchResponseSchema = z.looseObject({ results: z.array(SearchResultSchema) });
export type SearchOptions = z.infer<typeof SearchOptionsSchema>;
