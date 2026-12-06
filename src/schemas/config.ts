import { z } from 'zod';
import { CountSchema, FormatSchema, RetriesSchema, TimeoutSchema, ReportFormatSchema } from './common.js';
export const ConfigFields = { count: CountSchema, format: FormatSchema,
  searchTimeout: TimeoutSchema, fetchTimeout: TimeoutSchema, retries: RetriesSchema };
// Persisted JSON is typed: CLI numeric strings are converted before this boundary.
export const PartialConfigSchema = z.strictObject({ count: z.number().int().min(1).max(50).optional(),
  format: FormatSchema.optional(), searchTimeout: z.number().int().min(1).max(2147483647).optional(),
  fetchTimeout: z.number().int().min(1).max(2147483647).optional(), retries: z.number().int().min(0).max(5).optional() });
export const EffectiveConfigSchema = z.strictObject(ConfigFields);
export const ConfigKeySchema = z.enum(['count','format','searchTimeout','fetchTimeout','retries']);
export const ConfigOptionsSchema = z.strictObject({ format: ReportFormatSchema.optional() });
export const DoctorOptionsSchema = z.strictObject({ format: ReportFormatSchema.optional(), online: z.boolean().optional() });
export type EffectiveConfig = z.infer<typeof EffectiveConfigSchema>;
