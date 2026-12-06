import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
test('release identity guard accepts only the target repository and matching version tag',()=>{
  const version=JSON.parse(readFileSync('package.json','utf8')).version;
  for(const [repo,ref,expected] of [['fradeet/deepseek-search',`refs/tags/v${version}`,0],
    ['other/deepseek-search',`refs/tags/v${version}`,1],['fradeet/deepseek-search','refs/heads/main',1],
    ['fradeet/deepseek-search','refs/tags/v99.0.0',1]]) {
    const r=spawnSync(process.execPath,['scripts/check-release.mjs'],{
      env:{...process.env,GITHUB_REPOSITORY:repo,GITHUB_REF:ref},encoding:'utf8'});
    assert.equal(r.status,expected);
  }
});
