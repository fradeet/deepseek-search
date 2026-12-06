# CLI reference

npm CLI: `ds-search search 'query' -n 10 -f json`.
Skill equivalent: `node "$SCRIPT" search 'query' -n 10 -f json`, where SCRIPT is
this Skill's absolute `scripts/ds-search.mjs` path. Node >=22, key in
DEEPSEEK_API_KEY, network to api.deepseek.com. Skill needs no npm or global CLI.

## Search

`search <query>`: query 1–128 Unicode code points after appending operators,
nonblank. No content/body option exists; requests always use need_content=false.

| Option | Short | Default / rule |
| --- | --- | --- |
| --count number | -n | 20; integer 1–50 |
| --question text | -q | omitted; original question 1–128 characters |
| --localization ip | | omitted; IPv4/IPv6, never inferred |
| --site domain | | repeatable; OR between included sites |
| --exclude-site domain | | repeatable; domains only |
| --lang languages | | comma-separated codes, e.g. zh,en |
| --after date | | YYYY or real YYYY-MM-DD |
| --before date | | YYYY or real YYYY-MM-DD |
| --exact phrase | | repeatable; reject embedded quotes/control characters |
| --exclude keyword | | repeatable; quote multiword phrases automatically |
| --min-score number | | local inclusive filter 0–3; conflicts with raw |
| --min-authority number | | local inclusive integer filter 0–4; unknown -1 fails; conflicts with raw |

Preserves native expression; appends site, exclude-site, lang, after, before,
exact, exclude, in that order and input order within each kind. Final length is
never silently shortened. Local filtering preserves order, makes no more calls,
and does not replenish results. count in output is the retained length.

## Fetch

`fetch <url>`: absolute HTTP(S) URL, host required, no credentials/control
characters, at most 8192 code points. Only DeepSeek receives the request.
`--max-chars number`: optional positive integer, local Unicode truncation without
ellipsis. Conflicts with raw. Output URL is the request URL. truncated indicates
local truncation only, not upstream completeness.

## Shared Search/Fetch options

| Option | Short | Default / rule |
| --- | --- | --- |
| --format format | -f | markdown / json / raw; markdown default |
| --output path | -o | stdout; file overwrites existing, parent must exist, no success message |
| --timeout ms | | per attempt: Search 30000, Fetch 60000; integer 1–2147483647 |
| --retries number | | 1 extra retry; integer 0–5 |

Numbers use decimal notation, not hex/exponent/Infinity. Raw conflicts are checked
before requests, including when raw comes from config. Output files use atomic
rename; failed writes exit 9. Plain outputs end in LF; raw preserves bytes.

## Configuration

Explicit options > environment > user config > defaults. Business defaults are
not set by Commander. Environment: DS_SEARCH_COUNT, DS_SEARCH_FORMAT,
DS_SEARCH_TIMEOUT (both commands), DS_SEARCH_RETRIES. Key only DEEPSEEK_API_KEY;
never persisted; no .env or cwd config is read. No custom base URL.

`config path` prints the actual path. Linux/macOS use absolute XDG_CONFIG_HOME or
~/.config, then deepseek-search/config.json. Windows uses APPDATA, falling back
to ~/AppData/Roaming. `config show [-f markdown|json]` prints merged nonsensitive
settings. Defaults: count=20, format=markdown, searchTimeout=30000,
fetchTimeout=60000, retries=1. `config set <key> <value>` and `config unset <key>`
allow those five keys only; success stdout is empty. Unsetting absent key succeeds.
Partial config is allowed; unknown fields or damaged JSON fail and are not
overwritten. Writes are atomic with POSIX mode 0600.

## Doctor and control commands

`doctor [-f markdown|json] [--online]` checks Node, version, key presence, config,
and fixed endpoint locally. --online may incur a charge: one Search for
`DeepSeek API documentation`, count 1, zero retries. Empty results still prove
connectivity, not relevant results. Config/Doctor default to Markdown regardless
of DS_SEARCH_FORMAT; raw unsupported. `--help`, `--version`, and root with no
arguments work without config/key/network. Reject unknown options and extra args.
Place options before `--` when a positional query starts with a dash.

## Output and errors

Search JSON and Fetch JSON are documented in [json-output.md](json-output.md).
Fetch Markdown is YAML frontmatter followed by unchanged body (except explicit
truncation). Search Markdown escapes untrusted headings/metadata. Raw validates
JSON and API schema first, preserving unknown fields and whitespace. A nonempty
Search content field is a protocol error even in raw.

All failures emit one sanitized JSON error document on stderr, no result stdout.
Exit: 0 success; 1 API/protocol/internal; 2 argument; 3 authentication; 4 balance;
5 rate limit; 6 network/timeout; 7 denied/unavailable; 8 config; 9 file.
Only HTTP 408/429/5xx retry; never local timeouts/uncertain network failures.
Backoff starts at 1000 ms with jitter, caps at 10000; Retry-After takes priority;
over 60 seconds returns the error instead of retrying early. Body limit 16 MiB.
A local timeout does not establish that the server did not process or bill it.
