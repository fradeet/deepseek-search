# Implementation and release evidence

Specification: `docs/PLAN.md` (the supplied plan; no root PLAN.md existed).
Phases are tracked in its Section 12.

## Engineering decisions

- Tests compile strict TypeScript with tsc into ignored `.test-build/`, then run
  JavaScript node:test files. This supports Node 22.0.0 without TS stripping.
- Repository initially contained a GPL-3.0 license and no implementation. The
  plan explicitly selects an MIT draft; original text is preserved in
  `docs/ORIGINAL-LICENSE.GPL-3.0`. Owner must confirm licensing rights before
  release. This does not claim third-party GPL rights can be relicensed.
- Third-party notices are generated from actual esbuild metafile input packages,
  include their complete license texts, and are copied into the Skill.
- Installation uses the official npm registry explicitly; local machine default
  was a mirror. Sandbox network required dependency-download escalation.

## Official documentation consulted (2026-12-06)

- https://api-docs.deepseek.com/zh-cn/api/search/
- https://api-docs.deepseek.com/zh-cn/api/fetch/
- https://docs.npmjs.com/trusted-publishers/
- https://www.skills.sh/docs/cli

Search/Fetch documented schemas agree with the plan. The CLI deliberately uses
its stricter IP and nonempty-content constraints. Skills telemetry can be
opted out with DISABLE_TELEMETRY=1. No live API request was made.

## Release gates

No publish, push, release creation, account changes or paid API requests are
permitted by this task. Live API compatibility, npm package availability/scope
rights, GitHub ownership/public visibility, npm OIDC setup and skills.sh public
indexing require owner validation. Local tests cannot prove these conditions.

## Demonstrated bundle compatibility adjustment

The initial ESM bundle failed `--version` with `Dynamic require of "node:events"
is not supported` from Commander 14.0.3's CommonJS implementation. Per plan
11.1's conditional allowance, the banner now adds Node's createRequire using
import.meta.url. No npm runtime dependency or external package lookup is added;
metafile verification allows only Node built-ins. Consulted official references:
https://nodejs.org/api/module.html#modulecreaterequirefilename and
https://esbuild.github.io/api/#banner. Standalone tests validate this workaround.

## Validation tooling discrepancy

The skill-creator quick_validate.py was executed in an isolated temporary Python
venv (PyYAML 6.0.3). Its older allowlist rejects `compatibility`, which is
explicitly required by the project plan and supported by the current official
https://agentskills.io/specification. Kept the required contract. Independently
parsed YAML and validated the official field allowlist, name/directory match,
description and compatibility length limits, metadata string types and version.
The real Skills installer also parsed/discovered/installed the complete Skill.
No product feature was removed to accommodate the older validator.

Stream cancellation can reject according to Node's documented Web Streams API
(https://nodejs.org/docs/latest-v22.x/api/webstreams.html#readablestreamcancelreason).
Cancellation cleanup failures therefore do not replace an already-known HTTP
error or size-limit classification; a rejecting-stream test covers this case.

## Original npm-based acceptance (2026-12-06; superseded by pnpm migration below)

- Section 12 phases A–E implemented in sequence; phase checks passed before
  advancing. Initial foundation: 2 tests; contracts/client: 20; full CLI: 30;
  standalone distribution: 31; final expanded regression suite: 37 tests.
- `npm ci --offline --cache=/private/tmp/deepseek-npm-cache
  --registry=https://registry.npmjs.org/` succeeded using downloaded locked
  artifacts. No dependency fallback or unlocked install was needed.
- `npm run typecheck`, `npm run build`, `npm test`, `npm run verify:bundle`,
  `npm pack --dry-run`, and `node scripts/verify-package.mjs` passed.
  All 37 node:test cases pass, zero skipped/cancelled, on macOS with Node
  24.16.0 and the separately downloaded exact minimum Node 22.0.0 runtime.
- `npm audit --include=dev --audit-level=high
  --registry=https://registry.npmjs.org/` returned **0 vulnerabilities**. Includes
  Commander and Zod although they are build-time devDependencies.
- Final bundle/Skill SHA-256:
  `0259ac3b63c9d3f16716d514d0aa8ca1557a8d59ed9a39002b81b2546ad2e4c9`.
  Version 0.1.0, executable .mjs, only Node built-in external imports. No
  package.json or node_modules needed by copied Skill. Help/version/config/
  doctor/search/fetch and online Doctor (mock only) execute independently.
- Accepted archive: `dist/fradeet-deepseek-search-0.1.0.tgz`, SHA-256
  `b70fb03578d4cd90762ee5be75fd7ad624e4035c22f46ae86d3af0b111d80836`.
  Exactly six files: package.json, dist/ds-search.mjs, both READMEs, LICENSE,
  THIRD_PARTY_NOTICES. Scoped name, public/official registry, repository, bin,
  no runtime dependencies checked. Offline global tarball installation and
  actual `ds-search --version` bin invocation passed; installed mock Search
  passed. Installed npm/Skill/built bytes match. Tarball is preserved locally.
- Skills installer 1.10.1 (temporary tool, not a project dependency) ran local
  `add <absolute-repo> --list` and `add <absolute-repo> --skill deepseek-search
  --agent codex --copy -y`, with isolated HOME/XDG/APPDATA/CODEX_HOME and
  DISABLE_TELEMETRY=1. It discovered one Skill and installed its full script,
  four references, license and notices into the temporary project. Script hash
  and standalone version matched. Temporary install was deleted; developer
  agent configuration was not changed. This is **local**, not remote discovery.
- Fetch frontmatter parsed with a real YAML parser and round-tripped quotes,
  embedded newline, NUL, NEL, Unicode line/paragraph separators and emoji;
  tests verify body preservation and Unicode truncation.
- Release identity checks reject a different repository, branch or mismatched
  version tag. Stale-generation checker tests cover both edits and untracked
  generated files. CI requires generated assets to be in the local commit;
  repeat builds must leave the checkout clean. LF attributes prevent platform
  checkout line endings from changing distribution bytes.
- CI defines Linux/macOS/Windows x Node 22.0.0/24 checks. Only macOS execution
  has actually occurred here; GitHub CI and OIDC publication were not run.
  Workflow YAML parses, release defaults to preparation, publishing needs an
  exact version tag, target repository, protected npm-release environment,
  ENABLE_NPM_PUBLISH=true and explicit publish=true. No token fallback.

### Locked development dependencies

| Dependency | Version | Distribution role |
| --- | --- | --- |
| commander | 14.0.3 | bundled CLI parser; MIT |
| zod | 4.6.7 | bundled runtime schemas; MIT |
| esbuild | 0.28.2 | build only |
| typescript | 7.0.2 | type check/test compilation only |
| @types/node | 22.20.7 | compile only |

All package engines support Node 22; exact minimum was exercised, not merely
inferred from engine ranges. Node 24.16.0 / npm 11.13.0 is the host toolchain.

### Remaining external release gates

Implementation is complete and locally accepted. Before publication the owner
must confirm MIT rights, scope/package availability and publication permissions,
repository rights/public status, successful remote matrix CI, configured npm
OIDC publisher/environment, live paid API compatibility (separate authorization),
and post-publication registry installation/remote Skill discovery/indexing.
These are unverified, not failed or silently skipped tests. No paid API calls,
npm publish, remote pushes, releases or account changes were performed.


## Authorized pnpm migration (2026-12-06)

User requested switching to pnpm. Development now uses pnpm 10.34.5, pinned in
package.json, with pnpm-lock.yaml imported from the original lockfile. All five
direct dependency versions remain unchanged. package-lock.json was removed.
The project .npmrc fixes the official registry; pnpm-workspace.yaml permits only
esbuild's required dependency build script. No global user settings were changed.

Prepack, development documentation, plan commands, CI installation/cache/audit
and release preparation now use pnpm. Frozen installs check manifest/lockfile
synchronization; the bundle verifier checks that the pnpm lockfile and exact
packageManager pin exist. pnpm lockfiles record importer dependencies, not a
root package name/version as npm lockfiles did; package identity remains checked
in package.json and the packed manifest. No production CLI or output contract
changed. Public npm consumer installation and npm's guarded OIDC publication
client remain part of the existing distribution contract.

The package verifier consumes pnpm pack's JSON object (not npm pack's array),
handles its absolute filename, verifies the same six-file archive, and performs
an offline npm global installation to prove public consumer compatibility.
`--config.ignore-scripts=true` skips redundant prepack execution only inside
that verifier; `pnpm pack --dry-run` separately exercised the real prepack hook.

Verification after migration:

- `pnpm install --frozen-lockfile` and offline frozen re-install passed.
- `pnpm run typecheck`, `pnpm run build`, `pnpm test`,
  `pnpm run verify:bundle`, `pnpm pack --dry-run` and the package verifier passed.
- All 37 tests pass on Node 24.16.0 and Node 22.0.0, no skips.
- `pnpm audit --audit-level=high --registry=https://registry.npmjs.org/` reports
  no known vulnerabilities (includes the bundled development dependencies).
- Bundle SHA-256 (dist and Skill):
  `ce1eec6036916480394d08e715daf9d9bd3e7f19720bc95b80554410f042a956`.
  esbuild now records pnpm's virtual-store source paths in generated comments,
  so the bundle hash differs from the original npm build; both channels match.
- Updated preserved tarball: `dist/fradeet-deepseek-search-0.1.0.tgz`, SHA-256
  `ec687d8d1e3fc39d79158cad26ad5de759076321c6af00ae9c90dce806698366`.

Official references: https://pnpm.io/10.x/cli/pack and
https://pnpm.io/10.x/settings#onlybuiltdependencies. Publishing and remote CI
remain unexecuted; all previously recorded external release gates still apply.


## Authorized CI trigger change (2026-12-06)

CI now triggers only on pushed tags matching `v*`, such as `v0.1.0`. Branch
pushes and pull requests no longer trigger it. The existing six-job matrix and
all checks are unchanged. Release preparation/publication remains manually
triggered with its existing authorization guards. Release instructions now
require local checks before authorized tag push, then successful tag CI before
manual release dispatch.

Validated workflow YAML and compared the job definitions with the previous
version; no job or release workflow changes. No tag was pushed or remote CI run.
Official trigger semantics:
https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onpushbranchestagsbranches-ignoretags-ignore
