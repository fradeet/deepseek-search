import { Command, CommanderError } from 'commander';
import { CliError } from './errors.js';
import { search } from './commands/search.js';
import { fetchPage } from './commands/fetch.js';
import { showConfig, printConfigPath, updateConfig } from './commands/config.js';
import { doctor } from './commands/doctor.js';
declare const __VERSION__: string;
const version = typeof __VERSION__ === 'string' ? __VERSION__ : '0.0.0-development';
const program = new Command().name('ds-search').description('DeepSeek web search and fetch')
  .version(version).exitOverride().configureOutput({ writeErr: () => {} });
program.allowExcessArguments(false);
program.hook('preAction', (_root, command) => { command.allowExcessArguments(false); });
const common = (c: Command) => c.option('-f, --format <format>', 'markdown (default), json, raw')
  .option('-o, --output <path>', 'Write UTF-8 file, overwrite existing; parent must exist')
  .option('--timeout <ms>', 'Per-attempt timeout: search 30000, fetch 60000 ms')
  .option('--retries <number>', 'Extra HTTP retries, 0–5 (default 1)');
const collect = (value: string, previous: string[] = []) => [...previous, value];
common(program.command('search <query>').description('Search the web without page bodies').allowExcessArguments(false))
  .option('-n, --count <number>', 'Result count 1–50 (default 10)')
  .option('-q, --question <text>', 'Original question, 1–128 Unicode characters')
  .option('--localization <ip>', 'Explicit IPv4 or IPv6')
  .option('--site <domain>', 'Include domain; repeatable', collect)
  .option('--exclude-site <domain>', 'Exclude domain; repeatable', collect)
  .option('--lang <languages>', 'Comma-separated language codes')
  .option('--after <date>', 'YYYY or YYYY-MM-DD')
  .option('--before <date>', 'YYYY or YYYY-MM-DD')
  .option('--exact <phrase>', 'Exact phrase; repeatable', collect)
  .option('--exclude <keyword>', 'Exclude word or phrase; repeatable', collect)
  .option('--min-score <number>', 'Local score filter, 0–3; conflicts with raw')
  .option('--min-authority <number>', 'Local authority filter, 0–4; conflicts with raw')
  .action(async (query: string, options: unknown) => search(query, options));
common(program.command('fetch <url>').description('Fetch webpage Markdown via DeepSeek').allowExcessArguments(false))
  .option('--max-chars <number>', 'Truncate locally by Unicode characters; conflicts with raw')
  .action(async (url: string, options: unknown) => fetchPage(url, options));
const config = program.command('config').description('Manage non-sensitive user configuration').allowExcessArguments(false);
config.command('show').allowExcessArguments(false).option('-f, --format <format>', 'markdown (default), json')
  .action(async (options: unknown) => showConfig(options));
config.command('path').allowExcessArguments(false).action(printConfigPath);
config.command('set <key> <value>').allowExcessArguments(false)
  .action(async (key: string, value: string) => updateConfig(key, value));
config.command('unset <key>').allowExcessArguments(false)
  .action(async (key: string) => updateConfig(key, undefined, true));
config.action(() => { config.help(); });
program.command('doctor').allowExcessArguments(false).description('Local checks; --online makes one potentially billable Search request')
  .option('--online', 'Probe Search once; may incur API charges, no retries')
  .option('-f, --format <format>', 'markdown (default), json')
  .action(async (options: unknown) => doctor(options, version));
process.stdout.on('error', error => { if (error.code !== 'EPIPE') process.exitCode = 9; });
try {
  await program.parseAsync(process.argv.length === 2 ? [...process.argv, '--help'] : process.argv);
} catch (error) {
  if (!(error instanceof CommanderError && error.exitCode === 0)) {
    const failure = error instanceof CliError ? error : error instanceof CommanderError
      ? new CliError('INVALID_ARGUMENT', 'Invalid command syntax. Use --help.')
      : new CliError('INTERNAL_ERROR', 'Unexpected internal error.');
    await new Promise<void>(resolve => process.stderr.write(JSON.stringify(failure.document(), null, 2) + '\n', () => resolve()));
    process.exitCode = failure.exitCode;
  }
}
