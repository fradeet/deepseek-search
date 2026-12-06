import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
for (const flag of ['--help', '--version']) test(flag + ' needs no configuration', () => {
  const r = spawnSync(process.execPath, ['.test-build/cli.js', flag], {
    env: { ...process.env, DEEPSEEK_API_KEY: '', DS_SEARCH_FORMAT: 'invalid' }, encoding: 'utf8' });
  assert.equal(r.status, 0); assert.equal(r.stderr, ''); assert.ok(r.stdout.length);
});
