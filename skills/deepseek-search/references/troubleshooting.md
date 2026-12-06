# Troubleshooting

Failures emit exactly one stderr JSON document:

```json
{"error":{"code":"INSUFFICIENT_BALANCE","message":"DeepSeek API balance is insufficient.","status":402,"retryable":false}}
```

status is HTTP code or null; retryable describes the category, not a guarantee
that CLI will retry. Never parse stderr as results. Messages are sanitized;
upstream bodies, sensitive URL parameters, headers and stacks are not printed.

| Exit / code | Recovery |
| --- | --- |
| 0 | Success, including empty results. Refine empty queries or widen constraints. |
| 1 API_ERROR | Check API service/status and argument scope. |
| 1 INVALID_RESPONSE | Upstream JSON/schema/body limit mismatch; inspect compatibility, do not bypass validation or expose unexpected Search content. |
| 1 INTERNAL_ERROR | Report CLI version and safe reproduction, no key. |
| 2 INVALID_ARGUMENT | Read help, shorten final query, fix values, remove raw/filter conflicts. |
| 3 AUTHENTICATION_FAILED | Set valid DEEPSEEK_API_KEY in environment; do not print it or save to config. Avoid repeated attempts until fixed. |
| 4 INSUFFICIENT_BALANCE | Restore API balance before retrying. |
| 5 RATE_LIMITED | Wait, lower call rate; honor Retry-After. |
| 6 NETWORK_ERROR / TIMEOUT | Check connectivity; raise --timeout if needed. Do not assume server did not process or charge; no automatic retry for uncertain local failures. |
| 7 FETCH_DENIED / FETCH_UNAVAILABLE | Page may be inaccessible or restricted; choose another source, do not bypass access controls. |
| 8 INVALID_CONFIG | Fix indicated user config/env; unknown keys and broken JSON are rejected. config path locates it; damaged files are not overwritten. |
| 9 FILE_ERROR | Check parent exists, target is not a directory, and read/write permissions. |

Need Node.js >=22; report a missing runtime instead of automatically installing
packages. Skill runs `node <absolute-skill-dir>/scripts/ds-search.mjs`, needs no
npm CLI or jq. No .env is read automatically. `doctor` is offline and checks key
presence/config/runtime only, not balance or connectivity. `doctor --online`
may incur one Search charge and uses zero retries; empty results prove API
connectivity but not relevance. Raw still validates schemas and is not a way to
recover invalid upstream content. Local truncated=false does not prove upstream
Fetch completeness.
