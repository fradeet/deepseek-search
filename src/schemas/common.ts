import { z } from 'zod';
import { isIP } from 'node:net';
export const unicodeString = (max: number) => z.string().refine(s => s.trim().length > 0 && [...s].length <= max);
export const QuerySchema = unicodeString(128);
export const FormatSchema = z.enum(['markdown', 'json', 'raw']);
export const ReportFormatSchema = z.enum(['markdown', 'json']);
export const decimal = (min: number, max: number, integer = true) => z.union([
  z.number(), z.string().regex(integer ? /^-?\d+$/ : /^-?\d+(?:\.\d+)?$/).transform(Number),
]).pipe(integer ? z.number().int().min(min).max(max) : z.number().min(min).max(max));
export const CountSchema = decimal(1, 50);
export const TimeoutSchema = decimal(1, 2147483647);
export const RetriesSchema = decimal(0, 5);
export const RequestOptionsSchema = z.strictObject({ timeout:TimeoutSchema, retries:RetriesSchema });
export const ScoreSchema = decimal(0, 3, false);
export const AuthorityFilterSchema = decimal(0, 4);
export const PositiveIntegerSchema = decimal(1, Number.MAX_SAFE_INTEGER);
export const IpSchema = z.string().refine(s => isIP(s) !== 0);
export const UrlSchema = unicodeString(8192).refine(s => {
  if (/[\u0000-\u0020\u007f-\u009f]/u.test(s)) return false;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && !!u.host && !u.username && !u.password; }
  catch { return false; }
});
export const DomainSchema = z.string().max(253).refine(s =>
  s.includes('.') && s.split('.').every(label => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label)));
export const LanguagesSchema = z.string().refine(s => s.split(',').every(v => /^[a-z]{2,3}(?:-[a-z]{2})?$/i.test(v)));
export const DateSchema = z.string().refine(s => {
  if (/^\d{4}$/.test(s)) return Number(s) >= 1;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s.startsWith('0000')) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s;
});
export const PhraseSchema = unicodeString(128).refine(s => !/["\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(s));
export const UtcDateSchema = z.iso.datetime({ offset: true }).refine(s => /(?:Z|\+00:00)$/.test(s));
export const SharedOptions = {
  format: FormatSchema.optional(), output: z.string().min(1).optional(),
  timeout: TimeoutSchema.optional(), retries: RetriesSchema.optional(),
};
