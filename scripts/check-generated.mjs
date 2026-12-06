import { spawnSync } from 'node:child_process';
const paths=['skills/deepseek-search','THIRD_PARTY_NOTICES'];
const r=spawnSync('git',['status','--porcelain','--untracked-files=all','--',...paths],{encoding:'utf8'});
if(r.status!==0 || r.stdout.trim()) {
  console.error('Generated distribution files are stale or untracked. Build and commit them before release.');
  console.error(r.stdout || r.stderr);process.exitCode=1;
}
