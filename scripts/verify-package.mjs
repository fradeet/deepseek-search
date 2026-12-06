import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, rmSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
const temporary=mkdtempSync(join(tmpdir(),'ds-package-'));
const npm=process.platform==='win32' ? 'npm.cmd' : 'npm';
const pnpm=process.platform==='win32' ? 'pnpm.cmd' : 'pnpm';
function run(command,args,options={}) {
  const r=spawnSync(command,args,{encoding:'utf8',shell:process.platform==='win32' && (command===npm || command===pnpm),...options});
  assert.equal(r.status,0,`${command} failed:\n${r.stdout}\n${r.stderr}`);
  return r.stdout;
}
const digest=b=>createHash('sha256').update(b).digest('hex');
try {
  const entry=JSON.parse(run(pnpm,['--config.ignore-scripts=true','pack','--json','--pack-destination',temporary]));
  const expected=['LICENSE','README.md','README.zh-CN.md','THIRD_PARTY_NOTICES','dist/ds-search.mjs','package.json'].sort();
  assert.deepEqual(entry.files.map(f=>f.path).sort(),expected);
  const tarball=resolve(temporary,entry.filename);
  const metadata=JSON.parse(run('tar',['-xOf',tarball,'package/package.json']));
  assert.equal(metadata.name,'@fradeet/deepseek-search');
  assert.equal(metadata.version,JSON.parse(readFileSync('package.json','utf8')).version);
  assert.deepEqual(metadata.publishConfig,{access:'public',registry:'https://registry.npmjs.org/'});
  assert.equal(metadata.repository.url,'git+https://github.com/fradeet/deepseek-search.git');
  assert.deepEqual(metadata.bin,{'ds-search':'./dist/ds-search.mjs'});
  assert.ok(!metadata.dependencies);
  const prefix=join(temporary,'install');
  run(npm,['install','--global','--offline','--ignore-scripts','--no-audit','--no-fund',
    '--cache',join(temporary,'cache'),'--prefix',prefix,tarball]);
  const modules=process.platform==='win32' ? join(prefix,'node_modules') : join(prefix,'lib','node_modules');
  const installed=join(modules,'@fradeet','deepseek-search','dist','ds-search.mjs');
  assert.equal(digest(readFileSync(installed)),digest(readFileSync('dist/ds-search.mjs')));
  assert.equal(digest(readFileSync(installed)),digest(readFileSync('skills/deepseek-search/scripts/ds-search.mjs')));
  const bin=process.platform==='win32' ? join(prefix,'ds-search.cmd') : join(prefix,'bin','ds-search');
  assert.ok(existsSync(bin));
  const env={...process.env,HOME:temporary,USERPROFILE:temporary,XDG_CONFIG_HOME:temporary,APPDATA:temporary,
    DEEPSEEK_API_KEY:'',DS_SEARCH_FORMAT:undefined,NODE_OPTIONS:undefined};
  const r=spawnSync(bin,['--version'],{encoding:'utf8',env,shell:process.platform==='win32'});
  assert.equal(r.status,0,r.stderr); assert.equal(r.stdout.trim(),metadata.version);
  const mock=resolve('test/fixtures/mock-fetch.mjs');
  const response=run(process.execPath,['--import',mock,installed,'search','x','-f','json'],
    {cwd:temporary,env:{...env,DEEPSEEK_API_KEY:'dummy-test-key'}});
  assert.equal(JSON.parse(response).count,1);
  // Preserve the exact locally accepted archive; real publishing requires owner authorization.
  const destination=resolve('dist',`${metadata.name.replace('@','').replace('/','-')}-${metadata.version}.tgz`);cpSync(tarball,destination);
  console.log(`Package verified offline: ${metadata.name}@${metadata.version}; ${expected.length} files; ${destination}`);
  console.log(`Tarball SHA-256: ${digest(readFileSync(tarball))}`);
} finally { rmSync(temporary,{recursive:true,force:true}); }
