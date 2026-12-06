import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { isBuiltin } from 'node:module';
import { spawnSync } from 'node:child_process';
const hash = b => createHash('sha256').update(b).digest('hex');
const pkg=JSON.parse(await readFile('package.json','utf8'));
const lock=JSON.parse(await readFile('package-lock.json','utf8'));
assert.equal(pkg.name,'@fradeet/deepseek-search');
assert.equal(lock.name,pkg.name); assert.equal(lock.packages[''].name,pkg.name);
assert.equal(lock.version,pkg.version); assert.equal(lock.packages[''].version,pkg.version);
assert.deepEqual(pkg.publishConfig,{access:'public',registry:'https://registry.npmjs.org/'});
assert.equal(pkg.repository.url,'git+https://github.com/fradeet/deepseek-search.git');
assert.deepEqual(pkg.bin,{'ds-search':'./dist/ds-search.mjs'});
assert.ok(!pkg.dependencies && !pkg.exports && !pkg.main && !pkg.private);
const dist=await readFile('dist/ds-search.mjs');
const skill=await readFile('skills/deepseek-search/scripts/ds-search.mjs');
assert.equal(hash(dist),hash(skill));
assert.ok(dist.toString().startsWith('#!/usr/bin/env node\n'));
const metadata=await readFile('skills/deepseek-search/SKILL.md','utf8');
assert.ok(metadata.includes(`  version: "${pkg.version}"`));
for(const file of ['dist/ds-search.mjs','skills/deepseek-search/scripts/ds-search.mjs']) {
  const r=spawnSync(process.execPath,[file,'--version'],{encoding:'utf8'});
  assert.equal(r.status,0,r.stderr); assert.equal(r.stdout.trim(),pkg.version);
}
const meta=JSON.parse(await readFile('dist/metafile.json','utf8'));
assert.equal(Object.keys(meta.outputs).length,1);
for(const o of Object.values(meta.outputs)) for(const i of o.imports) assert.ok(!i.external || isBuiltin(i.path),i.path);
for(const name of ['LICENSE','THIRD_PARTY_NOTICES']) assert.equal(hash(await readFile(name)),hash(await readFile(`skills/deepseek-search/${name}`)));
const notices=await readFile('THIRD_PARTY_NOTICES','utf8');
for(const name of ['commander','zod']) {
  const p=JSON.parse(await readFile(`node_modules/${name}/package.json`,'utf8'));
  assert.ok(notices.includes(`${p.name}@${p.version}`));
  assert.ok(notices.includes((await readFile(`node_modules/${name}/LICENSE`,'utf8')).trim()));
}
for(const name of ['cli-reference','search-syntax','json-output','troubleshooting'])
  assert.ok((await readFile(`skills/deepseek-search/references/${name}.md`)).length>100);
console.log(`Bundle verified: ${pkg.version}, SHA-256 ${hash(dist)}`);
