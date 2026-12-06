import { z } from 'zod';
import { UtcDateSchema } from './common.js';
import { EffectiveConfigSchema } from './config.js';
export const SearchOutputSchema = z.strictObject({ query: z.string(), count: z.number().int().min(0),
  results: z.array(z.strictObject({ title: z.string(), url: z.string(), summary: z.string(),
    date: UtcDateSchema.nullable(), rerank_score: z.number().min(0).max(3),
    authority: z.number().int().min(-1).max(4) })) }).refine(v => v.count === v.results.length);
export const FetchOutputSchema = z.strictObject({ url: z.string(), title: z.string(),
  content: z.string(), truncated: z.boolean() });
export const ConfigOutputSchema = EffectiveConfigSchema;
export const DoctorOutputSchema = z.strictObject({ node: z.string(), version: z.string(),
  apiKeyConfigured: z.literal(true), configValid: z.literal(true), endpoint: z.literal('https://api.deepseek.com'),
  online: z.boolean(), connectivity: z.enum(['not_checked','ok']) });
export type SearchOutput = z.infer<typeof SearchOutputSchema>;
export type FetchOutput = z.infer<typeof FetchOutputSchema>;
