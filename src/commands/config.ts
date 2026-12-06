import { configPath, effectiveConfig, updateConfig } from '../config.js';
import { parse } from '../errors.js';
import { ConfigOptionsSchema } from '../schemas/config.js';
import { ConfigOutputSchema } from '../schemas/output.js';
import { json } from '../formatters/json.js';
import { reportMarkdown } from '../formatters/markdown.js';
import { output } from '../output.js';
export { updateConfig };
export const printConfigPath = () => output(configPath() + '\n');
export async function showConfig(input: unknown) {
  const o = parse(ConfigOptionsSchema, input);
  const data = parse(ConfigOutputSchema, await effectiveConfig(), 'INVALID_CONFIG');
  await output(o.format === 'json' ? json(data) : reportMarkdown('Configuration',data));
}
