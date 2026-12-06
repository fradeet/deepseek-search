import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
const preload=resolve('test/fixtures/mock-fetch.mjs');
const {version}=JSON.parse(readFileSync('package.json','utf8'));
test('standalone Skill has no adjacent package.json or node_modules and runs every command',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ds-standalone-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  cpSync('skills/deepseek-search',join(dir,'skill'),{recursive:true});
  assert.ok(!existsSync(join(dir,'package.json')));assert.ok(!existsSync(join(dir,'node_modules')));
  const script=join(dir,'skill','scripts','ds-search.mjs');
  const env={...process.env, HOME:dir,USERPROFILE:dir,XDG_CONFIG_HOME:dir,APPDATA:dir,
    DEEPSEEK_API_KEY:'dummy-test-key',DS_SEARCH_COUNT:undefined,DS_SEARCH_FORMAT:undefined,
    DS_SEARCH_TIMEOUT:undefined,DS_SEARCH_RETRIES:undefined,NODE_OPTIONS:undefined};
  for(const args of [['--help'],['--version'],['config','path'],['config','set','count','2'],
    ['config','show','-f','json'],['config','unset','count'],['doctor','-f','json'],
    ['search','x','-f','json'],['fetch','https://example.com','-f','json'],['doctor','--online','-f','json']]) {
    const r=spawnSync(process.execPath,['--import',preload,script,...args],{cwd:dir,env,encoding:'utf8'});
    assert.equal(r.status,0,r.stderr);assert.equal(r.stderr,'');
    if(args.includes('json')) assert.ok(JSON.parse(r.stdout));
    if(args[0]==='--version') assert.equal(r.stdout,version+'\n');
  }
  const offline=spawnSync(process.execPath,['--import',preload,script,'doctor'],{cwd:dir,env:{...env,MOCK_FORBID_NETWORK:'1'},encoding:'utf8'});
  assert.equal(offline.status,0,offline.stderr);
});
