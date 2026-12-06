import { randomUUID } from 'node:crypto';
import { mkdir, open, rename, unlink } from 'node:fs/promises';
import { dirname, basename, join } from 'node:path';
import { CliError } from './errors.js';
export async function atomicWrite(path: string, content: string | Uint8Array, config = false) {
  const dir = dirname(path);
  const temp = join(dir, `.${basename(path)}.${randomUUID()}.tmp`);
  try {
    if (config) await mkdir(dir, { recursive:true, mode:0o700 });
    const handle = await open(temp, 'wx', 0o600);
    try { await handle.writeFile(content); await handle.sync(); }
    finally { await handle.close(); }
    await rename(temp, path);
  } catch {
    throw new CliError('FILE_ERROR', 'Unable to write file. Check the path and permissions.');
  } finally { await unlink(temp).catch(() => {}); }
}
export async function output(content: string | Uint8Array, path?: string) {
  if (path !== undefined) return atomicWrite(path, content);
  await new Promise<void>((resolve, reject) => {
    process.stdout.write(content, error => {
      if (!error || ('code' in error && error.code === 'EPIPE')) resolve();
      else reject(new CliError('FILE_ERROR', 'Unable to write stdout.'));
    });
  });
}
