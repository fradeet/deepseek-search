import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
test('generated checker detects stale and untracked distribution files',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ds-generated-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const git=(args)=>{
    const r=spawnSync('git',args,{cwd:dir,encoding:'utf8'});assert.equal(r.status,0,r.stderr);
  };
  git(['-c','init.templateDir=','init']);
  mkdirSync(join(dir,'skills','deepseek-search'),{recursive:true});
  const metadata=join(dir,'skills','deepseek-search','SKILL.md');
  writeFileSync(metadata,'original');writeFileSync(join(dir,'THIRD_PARTY_NOTICES'),'licenses');
  git(['add','.']);git(['-c','user.name=Offline Test','-c','user.email=test@example.invalid',
    '-c','commit.gpgsign=false','commit','-m','fixture']);
  const check=()=>spawnSync(process.execPath,[resolve('scripts/check-generated.mjs')],{cwd:dir,encoding:'utf8'});
  assert.equal(check().status,0);
  writeFileSync(metadata,'stale');assert.equal(check().status,1);
  git(['checkout','--','skills/deepseek-search/SKILL.md']);
  writeFileSync(join(dir,'skills','deepseek-search','new-file'),'untracked');
  assert.equal(check().status,1);
});
