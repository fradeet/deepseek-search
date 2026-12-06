import { z } from 'zod';
export const CliErrorSchema = z.strictObject({ error: z.strictObject({
  code: z.enum(['API_ERROR','INVALID_RESPONSE','INTERNAL_ERROR','INVALID_ARGUMENT',
    'AUTHENTICATION_FAILED','INSUFFICIENT_BALANCE','RATE_LIMITED','NETWORK_ERROR',
    'TIMEOUT','FETCH_DENIED','FETCH_UNAVAILABLE','INVALID_CONFIG','FILE_ERROR']),
  message: z.string(), status: z.number().int().nullable(), retryable: z.boolean(),
}) });
export type ErrorCode = z.infer<typeof CliErrorSchema>['error']['code'];
const exits: Record<ErrorCode, number> = { API_ERROR:1, INVALID_RESPONSE:1, INTERNAL_ERROR:1,
  INVALID_ARGUMENT:2, AUTHENTICATION_FAILED:3, INSUFFICIENT_BALANCE:4, RATE_LIMITED:5,
  NETWORK_ERROR:6, TIMEOUT:6, FETCH_DENIED:7, FETCH_UNAVAILABLE:7, INVALID_CONFIG:8, FILE_ERROR:9 };
export class CliError extends Error {
  constructor(public code: ErrorCode, message: string, public status: number | null = null,
    public retryable = false) { super(message); }
  get exitCode() { return exits[this.code]; }
  document() { return CliErrorSchema.parse({ error: { code:this.code, message:this.message,
    status:this.status, retryable:this.retryable } }); }
}
export function parse<T>(schema: z.ZodType<T>, value: unknown, code: ErrorCode = 'INVALID_ARGUMENT',
  message = 'Invalid argument value or option combination.'): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new CliError(code, message);
  return result.data;
}
