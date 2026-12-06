import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
test('early pipe closure is silent and has no unhandled EPIPE',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'ds-pipe-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const child=spawn(process.execPath,['--import',resolve('test/fixtures/mock-fetch.mjs'),
    resolve('skills/deepseek-search/scripts/ds-search.mjs'),'fetch','https://example.com','-f','json'],{
    cwd:dir,env:{...process.env,HOME:dir,USERPROFILE:dir,XDG_CONFIG_HOME:dir,APPDATA:dir,
      DEEPSEEK_API_KEY:'dummy-test-key',DS_SEARCH_FORMAT:undefined,DS_SEARCH_TIMEOUT:undefined,
      DS_SEARCH_RETRIES:undefined,DS_SEARCH_COUNT:undefined,MOCK_LARGE:'1',NODE_OPTIONS:undefined},
    stdio:['ignore','pipe','pipe']});
  child.stdout.destroy();let stderr='';child.stderr.on('data',chunk=>{stderr+=chunk;});
  const code=await new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',resolve);});
  assert.equal(code,0,stderr);assert.equal(stderr,'');
});
