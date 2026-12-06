import { spawnSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
const run = (args) => {
  const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
rmSync('.test-build', { recursive: true, force: true });
run(['node_modules/typescript/bin/tsc']);
run(['--test', ...readdirSync('test').filter(f => f.endsWith('.test.mjs')).map(f => `test/${f}`)]);
