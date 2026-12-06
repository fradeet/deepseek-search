import { z } from 'zod';
import { CountSchema, FormatSchema, RetriesSchema, TimeoutSchema } from './common.js';
export const EnvSchema = z.strictObject({ DS_SEARCH_COUNT: CountSchema.optional(),
  DS_SEARCH_FORMAT: FormatSchema.optional(), DS_SEARCH_TIMEOUT: TimeoutSchema.optional(),
  DS_SEARCH_RETRIES: RetriesSchema.optional() });
export const ApiKeySchema = z.string().min(1).refine(s => !/[\s\u0000-\u001f\u007f-\u009f]/u.test(s));
