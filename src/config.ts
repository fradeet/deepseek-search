import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { CliError, parse } from './errors.js';
import { atomicWrite } from './output.js';
import { EnvSchema } from './schemas/env.js';
import { ConfigFields, ConfigKeySchema, EffectiveConfigSchema, PartialConfigSchema } from './schemas/config.js';
const defaults = { count:10, format:'markdown', searchTimeout:30000, fetchTimeout:60000, retries:1 };
export function configPath(env: NodeJS.ProcessEnv = process.env, platform: string = process.platform, home = homedir()) {
  const base = platform === 'win32' ? env.APPDATA || join(home, 'AppData', 'Roaming')
    : env.XDG_CONFIG_HOME && isAbsolute(env.XDG_CONFIG_HOME) ? env.XDG_CONFIG_HOME : join(home, '.config');
  return join(base, 'deepseek-search', 'config.json');
}
export async function readConfig(path = configPath()) {
  let text: string;
  try { text = await readFile(path, 'utf8'); }
  catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return {};
    throw new CliError('FILE_ERROR', 'Unable to read configuration file.');
  }
  let data: unknown;
  try { data = JSON.parse(text); }
  catch { throw new CliError('INVALID_CONFIG', 'Configuration file is not valid JSON.'); }
  return parse(PartialConfigSchema, data, 'INVALID_CONFIG', 'Configuration contains invalid or unknown fields.');
}
export async function effectiveConfig(env: NodeJS.ProcessEnv = process.env) {
  const file = await readConfig(configPath(env));
  const e = parse(EnvSchema, { DS_SEARCH_COUNT:env.DS_SEARCH_COUNT, DS_SEARCH_FORMAT:env.DS_SEARCH_FORMAT,
    DS_SEARCH_TIMEOUT:env.DS_SEARCH_TIMEOUT, DS_SEARCH_RETRIES:env.DS_SEARCH_RETRIES },
  'INVALID_CONFIG', 'Invalid DS_SEARCH configuration environment variable.');
  return parse(EffectiveConfigSchema, { ...defaults, ...file,
    ...(e.DS_SEARCH_COUNT === undefined ? {} : {count:e.DS_SEARCH_COUNT}),
    ...(e.DS_SEARCH_FORMAT === undefined ? {} : {format:e.DS_SEARCH_FORMAT}),
    ...(e.DS_SEARCH_TIMEOUT === undefined ? {} : {searchTimeout:e.DS_SEARCH_TIMEOUT,fetchTimeout:e.DS_SEARCH_TIMEOUT}),
    ...(e.DS_SEARCH_RETRIES === undefined ? {} : {retries:e.DS_SEARCH_RETRIES}),
  }, 'INVALID_CONFIG');
}
export async function updateConfig(keyInput: unknown, value: unknown, unset = false) {
  const key = parse(ConfigKeySchema, keyInput, 'INVALID_ARGUMENT', 'Unknown configuration key.');
  const path = configPath();
  const current: z.infer<typeof PartialConfigSchema> = await readConfig(path);
  if (unset) delete current[key];
  else {
    const parsed = parse<string | number>(ConfigFields[key], value);
    const next = parse(PartialConfigSchema, {...current, [key]:parsed});
    await atomicWrite(path, JSON.stringify(next,null,2) + '\n', true);
    return;
  }
  await atomicWrite(path, JSON.stringify(current,null,2) + '\n', true);
}
