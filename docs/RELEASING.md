# Release procedure

Release target: `@fradeet/deepseek-search` 0.1.0, CLI `ds-search`, Skill
`deepseek-search`, tag `v0.1.0`, repository `fradeet/deepseek-search`. No actual
release, publish, push or account setting change is authorized by implementation.

Development/build/packing use pnpm 10.34.5 (packageManager pin). npm is retained
for public consumer installation tests and the explicitly guarded npm OIDC
publication protocol; this does not introduce an npm runtime dependency.

1. Owner confirms MIT rights (including original GPL scaffold replacement), npm
   `fradeet` scope ownership, package availability/version, repository permissions
   and public visibility. `npm whoami` and `npm view @fradeet/deepseek-search
   --registry=https://registry.npmjs.org/` can assist but do not establish publish
   rights. Do not rename or overwrite a package when ownership is unclear.
2. From a clean checkout run `pnpm install --frozen-lockfile`, typecheck, build, test, verify:bundle,
   check-generated.mjs, pnpm audit --audit-level=high, pnpm pack --dry-run, then
   `node scripts/verify-package.mjs`. The latter inspects the exact archive file
   list, scoped identity, registry/public access, repository, bin, offline global
   installation and CLI/Skill hashes, and preserves it in dist/. Save its digest.
   Default tests are offline mocks, never real API compatibility evidence.
3. Commit generated Skill, metadata, licenses and notices together with source
   (only after reviewing all changes). Run the local checks above, then create
   and push the version tag (e.g. v0.1.0) only with release authorization. CI
   runs only on pushed v* tags, not branch pushes or pull requests. Wait for
   Linux/macOS/Windows and Node 22.0.0/newer checks to pass before dispatching
   the manual release workflow on that same tag. Default publish=false only
   prepares an archive.
4. First publication may precede the npm settings needed for Trusted Publishing.
   If so, after explicit owner authorization, use npm login and npm whoami with
   current npm 2FA requirements, then publish **the accepted tarball**, not a
   rebuilt directory:

   ```sh
   npm publish dist/fradeet-deepseek-search-0.1.0.tgz --access public --registry=https://registry.npmjs.org/
   ```

5. For later releases prefer npm Trusted Publishing. Configure npm's publisher
   owner `fradeet`, repository `deepseek-search`, filename `release.yml`,
   environment `npm-release`, and explicitly permit direct npm publish. Add
   required reviewers to GitHub environment npm-release. Workflow uses a
   GitHub-hosted runner, Node 24 (>=22.14.0), npm 11 (>=11.5.1), id-token:write,
   contents:read, public access, official registry, provenance. It has no token
   fallback. Only after owner verifies settings enable repository variable
   ENABLE_NPM_PUBLISH=true; explicit manual publish=true is also required.
   PRs and ordinary CI never publish. The publish job downloads the previously
   tested tarball, checks its digest and never rebuilds. No token is committed.
6. After authorized publication verify official registry metadata and public
   access:

   ```sh
   npm view @fradeet/deepseek-search@0.1.0 name version bin repository.url --registry=https://registry.npmjs.org/
   npm install -g @fradeet/deepseek-search@0.1.0
   ds-search --version
   npx skills add fradeet/deepseek-search --list
   npx skills add fradeet/deepseek-search --skill deepseek-search
   ```

   Use an isolated environment. Compare installed npm/Skill version and hash;
   verify references, licenses and scripts survived installation. With separate
   permission run an actual paid API smoke test. Create GitHub Release with
   changelog and install instructions only when authorized. Confirm GitHub/npm
   public pages; skills.sh indexing and leaderboard timing are external gates.

Official sources checked 2026-12-06:
[scoped packages](https://docs.npmjs.com/creating-and-publishing-scoped-public-packages/),
[Trusted Publishing](https://docs.npmjs.com/trusted-publishers/),
[Skills CLI](https://www.skills.sh/docs/cli),
[Skills FAQ](https://www.skills.sh/docs/faq).

Local Skills installer validation is possible without publishing: run
`skills add /absolute/local/repository --list` and `skills add
/absolute/local/repository --skill deepseek-search --agent codex --copy -y`
in a private temporary project, with HOME/XDG_CONFIG_HOME/APPDATA/CODEX_HOME
isolated and DISABLE_TELEMETRY=1. Do not add any installed Skill to the developer's
real global environment. This proves local discovery and copying, not public
GitHub installation or skills.sh indexing.
