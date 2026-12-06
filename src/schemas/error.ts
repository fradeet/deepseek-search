import { z } from 'zod';
export { CliErrorSchema } from '../errors.js';
export const ApiErrorSchema = z.looseObject({ error: z.looseObject({ message: z.string(),
  type: z.string(), param: z.null(), code: z.union([z.string(), z.number()]).nullable() }) });
