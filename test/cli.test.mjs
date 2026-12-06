import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync, statSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { configPath } from '../.test-build/config.js';
const preload = resolve('test/fixtures/mock-fetch.mjs');
const cli = resolve('.test-build/cli.js');
export function sandbox(t, entry = cli) {
  const dir = mkdtempSync(join(tmpdir(),'ds-search-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const env = {...process.env, HOME:dir,USERPROFILE:dir,XDG_CONFIG_HOME:dir,APPDATA:dir,
    DEEPSEEK_API_KEY:'dummy-test-key',DS_SEARCH_COUNT:undefined,DS_SEARCH_FORMAT:undefined,
    DS_SEARCH_TIMEOUT:undefined,DS_SEARCH_RETRIES:undefined, NODE_OPTIONS:undefined};
  return {dir,env,run:(args,extra={})=>spawnSync(process.execPath,['--import',preload,entry,...args],
    {cwd:dir,env:{...env,...extra},encoding:'utf8'})};
}
const doc = r => { assert.equal(r.status,0,r.stderr); assert.equal(r.stderr,''); return JSON.parse(r.stdout); };
test('Search Markdown stays readable in CLI, files and standalone Skill; JSON/raw stay original',t=>{
  const url='https://www.alfredapp.com/help/why-choose-alfred/#1';
  const summary='# Why Choose Alfred?\nAn award-winning app.\n- Search your Mac\n## Snippets &amp; Text Expansion\n`C:\\Users\\name`';
  const response={results:[{title:'Why Choose Alfred?',url,summary,snippet:'',content:'',
    site_name:null,site_icon:null,date:null,rerank_score:1.7,authority:3}]};
  const raw=' '+JSON.stringify(response)+'\n';
  for(const entry of [cli,resolve('skills/deepseek-search/scripts/ds-search.mjs')]) {
    const s=sandbox(t,entry), extra={MOCK_RAW:raw};
    const r=s.run(['search','Alfred'],extra);
    assert.equal(r.status,0,r.stderr);assert.equal(r.stderr,'');
    assert.ok(r.stdout.includes('- URL: '+url+'\n'));
    assert.ok(r.stdout.endsWith(summary+'\n'));
    const path=join(s.dir,'result.md');
    const file=s.run(['search','Alfred','-o',path],extra);
    assert.equal(file.status,0,file.stderr);assert.equal(file.stdout,'');
    assert.equal(readFileSync(path,'utf8'),r.stdout);
    assert.equal(doc(s.run(['search','Alfred','-f','json'],extra)).results[0].summary,summary);
    const original=s.run(['search','Alfred','-f','raw'],extra);
    assert.equal(original.status,0,original.stderr);assert.equal(original.stdout,raw);
  }
});
test('CLI and standalone Skill send 20 results by default',t=>{
  for(const entry of [cli,resolve('skills/deepseek-search/scripts/ds-search.mjs')]) {
    const s=sandbox(t,entry), log=join(s.dir,'requests');
    doc(s.run(['search','x','-f','json'],{MOCK_REQUEST_LOG:log}));
    assert.deepEqual(JSON.parse(readFileSync(log,'utf8').trim()).body,
      {query:'x',count:20,need_content:false});
  }
});
test('search/fetch process outputs, filters, flags and raw bytes',t=>{
  const s=sandbox(t);
  const data=doc(s.run(['search','native OR term','--site','a.com','--site','b.com','-n','1','-f','json']));
  assert.equal(data.query,'native OR term site:a.com OR site:b.com'); assert.equal(data.count,1);
  assert.ok(!('content' in data.results[0]));
  assert.equal(doc(s.run(['search','x','--min-authority','4','--min-score','3','-f','json'])).count,0);
  const f=doc(s.run(['fetch','https://example.com','--max-chars','10','-f','json']));
  assert.deepEqual(f,{url:'https://example.com',title:'Article',content:'# Body\n\na😀',truncated:true});
  const raw=' { "results" : [], "extra" : true } \n';
  const r=s.run(['search','x','-f','raw'],{MOCK_RAW:raw});assert.equal(r.stdout,raw);assert.equal(r.status,0);
  assert.equal(s.run(['search','-f','json','--','-term']).status,0);
});
test('syntax, missing key, raw conflicts and invalid arguments never yield results',t=>{
  const s=sandbox(t);
  for (const args of [['search','x','--content'],['search','x','-c'],['search','x','--need-content'],
    ['search','x','extra'],['fetch','https://x.com','extra'],['doctor','extra'],['wat'],['search'],
    ['search','x','--count','1x'],['search','x','-f','raw','--min-score','0'],
    ['fetch','https://x.com','-f','raw','--max-chars','1'],['fetch','https://u:p@x.com']]) {
    const r=s.run(args,{MOCK_FORBID_NETWORK:'1'});assert.equal(r.status,2,args.join(' '));
    assert.equal(r.stdout,''); assert.equal(JSON.parse(r.stderr).error.code,'INVALID_ARGUMENT');
  }
  const r=s.run(['search','x'],{DEEPSEEK_API_KEY:''});assert.equal(r.status,3);assert.equal(r.stdout,'');
  for (const flag of ['--help','--version']) assert.equal(s.run([flag],{DS_SEARCH_FORMAT:'bad',DEEPSEEK_API_KEY:''}).status,0);
  assert.equal(s.run([],{MOCK_FORBID_NETWORK:'1'}).status,0);
});
test('HTTP failure stderr is single sanitized JSON and uses correct exit',t=>{
  const s=sandbox(t);
  for (const [status,exit] of [[401,3],[402,4],[403,7],[404,7],[429,5],[500,1],[504,6]]) {
    const r=s.run(['search','x','--retries','0'],{MOCK_STATUS:String(status)});
    assert.equal(r.status,exit); assert.equal(r.stdout,'');assert.equal(JSON.parse(r.stderr).error.status,status);
    assert.ok(!r.stderr.includes('dummy-test-key'));assert.ok(!r.stderr.includes('upstream secret'));
  }
});
test('configuration precedence, strict files, atomic updates and no key persistence',t=>{
  const s=sandbox(t);
  const path=s.run(['config','path']).stdout.trim();
  assert.equal(path,join(s.dir,'deepseek-search','config.json'));
  assert.equal(doc(s.run(['config','show','-f','json'])).count,20);
  assert.equal(s.run(['config','set','count','5']).stdout,'');
  assert.equal(doc(s.run(['config','show','-f','json'])).count,5);
  const log=join(s.dir,'requests');
  doc(s.run(['search','x','-f','json','-n','7'],{DS_SEARCH_COUNT:'6',MOCK_REQUEST_LOG:log}));
  assert.equal(JSON.parse(readFileSync(log,'utf8').trim()).body.count,7);
  assert.equal(doc(s.run(['config','show','-f','json'],{DS_SEARCH_COUNT:'6'})).count,6);
  assert.equal(s.run(['config','unset','count']).status,0);
  assert.deepEqual(JSON.parse(readFileSync(path,'utf8')),{});
  assert.equal(s.run(['config','unset','count']).status,0);
  assert.equal(s.run(['config','set','apiKey','secret']).status,2);
  assert.equal(s.run(['config','set','count','5oops']).status,2);
  if(process.platform!=='win32') assert.equal(statSync(path).mode & 0o777,0o600);
  assert.deepEqual(readdirSync(join(s.dir,'deepseek-search')),['config.json']);
  for(const text of ['{','{"unknown":1}','{"count":"5"}']) {
    writeFileSync(path,text);
    assert.equal(s.run(['config','show']).status,8);
    assert.equal(s.run(['config','set','count','2']).status,8);
    assert.equal(readFileSync(path,'utf8'),text);
  }
  writeFileSync(path,'{}');
  assert.equal(s.run(['config','show'],{DS_SEARCH_TIMEOUT:'bad'}).status,8);
  assert.equal(s.run(['config','show'],{DS_SEARCH_FORMAT:'raw'}).status,0); // report default remains Markdown
  assert.equal(s.run(['search','x','--min-score','0'],{DS_SEARCH_FORMAT:'raw',MOCK_FORBID_NETWORK:'1'}).status,2);
  assert.equal(doc(s.run(['config','show','-f','json'],{DS_SEARCH_TIMEOUT:'123'})).fetchTimeout,123);
});
test('output files overwrite atomically, no stdout, failure exit 9',t=>{
  const s=sandbox(t);const path=join(s.dir,'result.json');writeFileSync(path,'old');
  const r=s.run(['search','x','-f','json','-o',path]);assert.equal(r.status,0);assert.equal(r.stdout,'');
  assert.equal(JSON.parse(readFileSync(path,'utf8')).count,1);
  for(const p of [s.dir,join(s.dir,'absent','out')]){
    const f=s.run(['search','x','-o',p]);assert.equal(f.status,9);assert.equal(f.stdout,'');
  }
  assert.ok(readdirSync(s.dir).every(f=>!f.endsWith('.tmp')));
});
test('doctor offline never calls network; online probe is fixed and unretried',t=>{
  const s=sandbox(t);
  const r=doc(s.run(['doctor','-f','json'],{MOCK_FORBID_NETWORK:'1'}));assert.equal(r.connectivity,'not_checked');
  assert.equal(s.run(['doctor'],{DEEPSEEK_API_KEY:''}).status,3);
  const path=join(s.dir,'requests');
  assert.equal(doc(s.run(['doctor','--online','-f','json'],{MOCK_REQUEST_LOG:path})).connectivity,'ok');
  assert.deepEqual(JSON.parse(readFileSync(path,'utf8').trim()).body,{query:'DeepSeek API documentation',count:1,need_content:false});
  assert.equal(s.run(['doctor','--online'],{MOCK_STATUS:'429'}).status,5);
  assert.equal(s.run(['doctor','-f','raw']).status,2);
});
test('config path uses XDG absolute fallback and Windows APPDATA',()=>{
  assert.equal(configPath({XDG_CONFIG_HOME:'relative'},'linux','/home/test'),join('/home/test','.config','deepseek-search','config.json'));
  assert.equal(configPath({APPDATA:'/app'},'win32','/home/test'),join('/app','deepseek-search','config.json'));
});
test('raw rejects unexpected Search content, page strings remain inert, unknown env is ignored',t=>{
  const s=sandbox(t);
  const malicious='$(touch SHOULD_NOT_EXIST); `echo injected` <script>bad()</script>';
  const response={results:[{title:malicious,url:'https://example.com',summary:malicious,snippet:'',content:'',
    site_name:null,site_icon:null,date:null,rerank_score:1,authority:-1}]};
  const r=doc(s.run(['search','x','-f','json'],{MOCK_RAW:JSON.stringify(response),UNRELATED_ENV:'anything'}));
  assert.equal(r.results[0].title,malicious);
  assert.ok(!readdirSync(s.dir).includes('SHOULD_NOT_EXIST'));
  response.results[0].content='unexpected body';
  const failed=s.run(['search','x','-f','raw'],{MOCK_RAW:JSON.stringify(response)});
  assert.equal(failed.status,1);assert.equal(failed.stdout,'');
  assert.equal(JSON.parse(failed.stderr).error.code,'INVALID_RESPONSE');
});
