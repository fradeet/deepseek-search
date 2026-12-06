import { createClient } from '../client.js';
import { effectiveConfig } from '../config.js';
import { API_ORIGIN } from '../constants.js';
import { CliError, parse } from '../errors.js';
import { ApiKeySchema } from '../schemas/env.js';
import { DoctorOptionsSchema } from '../schemas/config.js';
import { DoctorOutputSchema } from '../schemas/output.js';
import { SearchRequestSchema, SearchResponseSchema } from '../schemas/search.js';
import { json } from '../formatters/json.js';
import { reportMarkdown } from '../formatters/markdown.js';
import { output } from '../output.js';
export async function doctor(input: unknown, version: string) {
  const o = parse(DoctorOptionsSchema, input);
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 22) throw new CliError('INVALID_CONFIG', 'Node.js 22 or newer is required.');
  const config = await effectiveConfig();
  const key = parse(ApiKeySchema, process.env.DEEPSEEK_API_KEY, 'AUTHENTICATION_FAILED', 'Set DEEPSEEK_API_KEY to a valid API key.');
  if (o.online) await createClient()('search', parse(SearchRequestSchema,
    {query:'DeepSeek API documentation',count:1,need_content:false}), SearchResponseSchema,
  {timeout:config.searchTimeout,retries:0}, key);
  const data = parse(DoctorOutputSchema, { node:process.versions.node, version, apiKeyConfigured:true,
    configValid:true, endpoint:API_ORIGIN, online:!!o.online, connectivity:o.online ? 'ok' : 'not_checked' });
  await output(o.format === 'json' ? json(data) : reportMarkdown('Doctor', data));
}
