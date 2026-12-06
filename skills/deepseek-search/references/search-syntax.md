# Search syntax

Native query expressions are preserved. Structured options only append operators;
the caller is responsible for their semantic combination.

| Native syntax | CLI |
| --- | --- |
| site:github.com | --site github.com |
| site:github.com OR site:huggingface.co | --site github.com --site huggingface.co |
| -site:example.com | --exclude-site example.com |
| lang:zh,en | --lang zh,en |
| after:2024 | --after 2024 |
| before:2025-06-01 | --before 2025-06-01 |
| "exact phrase" | --exact 'exact phrase' |
| -word | --exclude word |
| -"two words" | --exclude 'two words' |

Order appended: site, exclude-site, lang, after, before, exact, exclude. Repeated
options retain input order. Domains exclude scheme/path/whitespace, dates must
exist, and language codes are individually checked. Structured phrases reject
quotes, newlines and controls rather than guess escaping rules. Use raw query
expressions for complex syntax supported by DeepSeek.

The whole final query must fit 128 Unicode code points. Shorten it yourself if
operators exceed the limit. Site/date constraints run upstream; --min-score
(0–3) and --min-authority (0–4) filter locally and inclusively, preserving order
without extra requests or replacement results. Unknown authority -1 never meets
a minimum authority filter. Scores are relevance signals, not truth guarantees.
