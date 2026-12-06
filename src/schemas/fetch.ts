import { z } from 'zod';
import { PositiveIntegerSchema, SharedOptions, UrlSchema } from './common.js';
export const FetchOptionsSchema = z.strictObject({ ...SharedOptions, maxChars: PositiveIntegerSchema.optional() })
  .superRefine((v, ctx) => { if (v.format === 'raw' && v.maxChars !== undefined)
    ctx.addIssue({ code: 'custom', message: 'Raw conflicts with truncation.' }); });
export const FetchRequestSchema = z.strictObject({ url: UrlSchema });
export const FetchResponseSchema = z.looseObject({ title: z.string(), content: z.string() });
