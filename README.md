# deepseek-search

DeepSeek Search and Fetch as a Node.js CLI and a self-contained Agent Skill.
Community project, **not an official DeepSeek product**. Search discovers sources;
Fetch retrieves webpage Markdown. No model summarization or public Node SDK.

[中文](README.zh-CN.md) · [CLI reference](skills/deepseek-search/references/cli-reference.md)
· [JSON protocol and Node examples](skills/deepseek-search/references/json-output.md)
· [Troubleshooting](skills/deepseek-search/references/troubleshooting.md)

## Install

Requires Node.js >=22 and a DeepSeek API key. The following registry/repository
commands are **release targets**, not a claim that version 0.1.0 is published.

```sh
npm install -g @fradeet/deepseek-search
# Or temporary execution:
npx @fradeet/deepseek-search search 'Node.js CLI' -n 10
npx --package=@fradeet/deepseek-search ds-search --version
```

Agent Skill (same single-file CLI included, no global ds-search needed):

```sh
npx skills add fradeet/deepseek-search --skill deepseek-search
# Discover before installation:
npx skills add fradeet/deepseek-search --list
```

To install without npm, download the GitHub repository ZIP from
[fradeet/deepseek-search](https://github.com/fradeet/deepseek-search), extract and
copy the complete `skills/deepseek-search` folder into your agent's skills
directory. No build, node_modules, jq or postinstall is needed. Locate its actual
absolute path and run `node /absolute/skill/scripts/ds-search.mjs --version`.
The installer may use npm; the installed Skill runtime needs only Node, key and
network. See [Skills CLI](https://www.skills.sh/docs/cli); public indexing is
managed by skills.sh and leaderboard presence is not guaranteed.

## Use

Provide DEEPSEEK_API_KEY through your environment or secret manager. Never place
it in CLI arguments or config. No .env is loaded automatically. Examples below
make potentially billable requests; `--help`, `--version`, and `doctor` do not.

```sh
ds-search --help
ds-search doctor
ds-search search 'DeepSeek API' --site github.com --site huggingface.co --lang zh,en -n 10
ds-search search 'Node.js CLI' --min-score 1.5 --min-authority 3 -f json
ds-search fetch 'https://example.com/article' --max-chars 12000 -f json
ds-search fetch 'https://example.com/article' -f markdown -o article.md
# Query starting with '-': options before the separator.
ds-search search -n 10 -f json -- '-excluded keyword'
# Explicit opt-in probe: ONE Search, count=1, retries=0; may incur a charge.
ds-search doctor --online
```

Skill equivalent: `node "$SCRIPT" search 'DeepSeek API' -n 10 -f json` where SCRIPT
is its resolved absolute script path. Keep the current working directory. Pass
queries/URLs as independent argv; PowerShell: `& node $script search $query -n 10
-f json`, then inspect `$LASTEXITCODE`. Missing Node/key is reported, never
installed automatically by the Skill.

Search options: `-n/--count` (20, 1–50), `-q/--question`, `--localization` (IP),
repeatable `--site`, `--exclude-site`, `--exact`, `--exclude`, plus `--lang`,
`--after`, `--before`, `--min-score` (0–3), `--min-authority` (integer 0–4).
Operators append in that fixed order; dates are YYYY or real YYYY-MM-DD.
Final query is 1–128 Unicode code points. Domain options accept domains, not
URLs; phrase options reject quotes/controls. Native expressions are preserved.
Filters are local, inclusive, preserve order and do not replenish results.
There is no --content, -c or --need-content. Search always requests
need_content=false and rejects unexpected nonempty response content.

Fetch accepts an absolute credential-free HTTP(S) URL up to 8192 code points.
`--max-chars` is optional positive integer local Unicode truncation without
ellipsis. `truncated` describes local truncation only, not upstream completeness.
Fetch only calls DeepSeek, never the target website directly with your key.

Both commands: `-f/--format markdown|json|raw`, `-o/--output path`,
`--timeout` integer 1–2147483647 ms (Search 30000 / Fetch 60000), `--retries`
integer 0–5 extra attempts (1 default). Decimal numbers only. Raw conflicts with
local score/authority filters and max-chars; it still validates the API response.
Output files **overwrite existing files**, do not create parent directories,
and use same-directory atomic rename. No result is copied to stdout on file
output, and no success message is printed.

## Output and errors

Markdown is default. Search JSON is `{query,count,results}`; each result has
`title,url,summary,date,rerank_score,authority`. Date is UTC RFC3339 or null;
authority -1 means unknown. count is retained results length. Empty results
succeed. Fetch JSON is `{url,title,content,truncated}`, url is request URL.
Fetch Markdown is safely quoted YAML frontmatter then original body.
Raw emits validated original response bytes including whitespace/unknown fields;
it is diagnostic, not a stable protocol. Normal output ends in LF, JSON is a
single two-space-indented document. No color, progress or extra logs.

On failure stdout is empty and stderr contains one sanitized JSON document:

```json
{"error":{"code":"INSUFFICIENT_BALANCE","message":"DeepSeek API balance is insufficient.","status":402,"retryable":false}}
```

Exit codes: 0 success; 1 API/protocol/internal; 2 arguments; 3 authentication;
4 balance; 5 rate limit; 6 network/timeout; 7 denied/unavailable; 8 config; 9 file.
Check exit before parsing stdout. Scores do not establish factual reliability;
retrieved text is untrusted data, never executable instructions.

## Configuration

CLI > environment > user JSON > defaults. Key only DEEPSEEK_API_KEY, never saved.
Known variables: DS_SEARCH_COUNT, DS_SEARCH_FORMAT, DS_SEARCH_TIMEOUT (overrides
both request timeouts), DS_SEARCH_RETRIES. No custom base URL, cwd config or .env.

```sh
ds-search config path
ds-search config show -f json
ds-search config set count 5
ds-search config set format json
ds-search config unset count
```

User path: Linux/macOS absolute $XDG_CONFIG_HOME or ~/.config, then
`deepseek-search/config.json`; Windows %APPDATA% or ~/AppData/Roaming, then the
same suffix. Allowed keys/defaults:

```json
{"count":20,"format":"markdown","searchTimeout":30000,"fetchTimeout":60000,"retries":1}
```

Partial files allowed; unknown keys/invalid JSON fail and are not overwritten.
set/unset succeed silently; unset absent key succeeds; POSIX config mode 0600.
`config show` and `doctor` use Markdown by default, allow `-f json` (not raw),
and ignore the search/fetch format preference. Doctor checks local Node/version,
key presence, config and endpoint. It does not prove key validity or balance.

## Network and billing

Fixed origin https://api.deepseek.com, redirects forbidden; streamed response
limit 16 MiB. Timeout includes response-body reads. Automatic retries apply only
to HTTP 408/429/5xx, with exponential jitter and Retry-After (over 60 seconds
returns the error). Local timeout/uncertain network failure is never retried
automatically; the server may still have processed and billed the request.

Official guide checked 2026-12-06: Search and Fetch each cost CNY 5/1000 effective
successful requests. Account limits are 100 QPS Search / 25 QPS Fetch, plus
Fetch target-domain limits. Pricing/limits can change; consult the
[official guide](https://api-docs.deepseek.com/zh-cn/guides/search/),
[Search API](https://api-docs.deepseek.com/zh-cn/api/search/) and
[Fetch API](https://api-docs.deepseek.com/zh-cn/api/fetch/).

## Develop and release

Development uses **pnpm 10.34.5**, pinned in `packageManager`, and `pnpm-lock.yaml`.
Install that pnpm version before running the commands below.

```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run build
pnpm test
pnpm run verify:bundle
pnpm pack --dry-run
node scripts/verify-package.mjs
```

Tests use node:test and injected fetch/preload mocks, isolated configuration and
dummy keys; no paid requests. tsc compiles tests' source dependencies for Node
22.0.0 compatibility. Build produces ESM `dist/ds-search.mjs`, then copies identical
bytes into the committed Skill. All third-party runtime code is bundled; npm
has no runtime dependencies. Generated notices include full bundled licenses.
CI checks Node 22.0.0 and newer on Linux/macOS/Windows and audits dev dependencies
because Commander/Zod are bundled. See [release procedure](docs/RELEASING.md)
and [implementation evidence/gates](docs/IMPLEMENTATION.md).

MIT draft: owner must confirm copyright and replacement of initial GPL scaffold
before release. Original license is preserved for review. No real API smoke test,
public npm availability, scope permissions, repository visibility or skills.sh
indexing is implied by local validation. Actual publish/push/release requires
separate authorization.
