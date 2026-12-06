import { build } from 'esbuild';
import { readFile, writeFile, mkdir, copyFile, chmod } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { isBuiltin } from 'node:module';
const pkg = JSON.parse(await readFile('package.json','utf8'));
await mkdir('dist',{recursive:true});
const result = await build({ entryPoints:['src/cli.ts'], outfile:'dist/ds-search.mjs', bundle:true,
  platform:'node', target:'node22', format:'esm', packages:'bundle', splitting:false,
  minify:false, sourcemap:false, treeShaking:true, legalComments:'inline', metafile:true,
  define:{__VERSION__:JSON.stringify(pkg.version)}, banner:{js:'#!/usr/bin/env node\nimport { createRequire as __createRequire } from "node:module";\nconst require = __createRequire(import.meta.url);'} });
for (const output of Object.values(result.metafile.outputs)) for (const item of output.imports)
  if (item.external && !isBuiltin(item.path)) throw new Error(`External runtime dependency: ${item.path}`);
await writeFile('dist/metafile.json',JSON.stringify(result.metafile,null,2)+'\n');
const packages = new Map();
for (const input of Object.keys(result.metafile.inputs).filter(p=>p.includes('node_modules/'))) {
  let dir = dirname(resolve(input));
  while (dir !== dirname(dir)) {
    try {
      const p = JSON.parse(await readFile(join(dir,'package.json'),'utf8'));
      if (p.name && p.version) { packages.set(p.name,{...p,dir}); break; }
    } catch (e) { if (e.code !== 'ENOENT') throw e; }
    dir = dirname(dir);
  }
}
let notices = 'Third-party software bundled in ds-search.mjs\n\n';
for (const [,p] of [...packages].sort(([a],[b])=>a.localeCompare(b))) {
  let license;
  for (const name of ['LICENSE','LICENSE.md','LICENSE.txt']) {
    try { license = await readFile(join(p.dir,name),'utf8'); break; }
    catch (e) { if(e.code!=='ENOENT') throw e; }
  }
  if(!license) throw new Error(`Missing license for ${p.name}`);
  notices += `===== ${p.name}@${p.version} (${p.license}) =====\n${license.trim()}\n\n`;
}
await writeFile('THIRD_PARTY_NOTICES',notices);
const skill = 'skills/deepseek-search';
await mkdir(`${skill}/scripts`,{recursive:true});
await copyFile('dist/ds-search.mjs',`${skill}/scripts/ds-search.mjs`);
for(const name of ['LICENSE','THIRD_PARTY_NOTICES']) await copyFile(name,`${skill}/${name}`);
const text=await readFile(`${skill}/SKILL.md`,'utf8');
if(!/^  version: "[^"]+"$/m.test(text)) throw new Error('Missing Skill metadata.version');
await writeFile(`${skill}/SKILL.md`,text.replace(/^  version: "[^"]+"$/m,`  version: "${pkg.version}"`));
for(const path of ['dist/ds-search.mjs',`${skill}/scripts/ds-search.mjs`]) await chmod(path,0o755);
