// Bygger offline-filen for testene i en midlertidig mappe (offline/ lagres ikke i lageret).
// Krever esbuild, se «Bygge offline-filen» i README.md. OFFLINE_FILE=<sti> tester en fil som alt er bygget.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

async function build() {
  if (process.env.OFFLINE_FILE) return path.resolve(process.env.OFFLINE_FILE);
  try { await import(process.env.ESBUILD_MODULE || 'esbuild'); } catch { return null; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openplot-offline-'));
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  execFileSync(process.execPath, [path.join(root, 'tools/build-offline.mjs'), `--out=${dir}`], { cwd: root, stdio: 'pipe' });
  return path.join(dir, 'UrticaOpenPlot.html');
}

/** Stien til offline-filen, eller null uten esbuild. */
export const offlineFile = await build();
/** Verdien til skip for tester som trenger filen. */
export const noOffline = offlineFile ? false : 'esbuild er ikke installert (sett ESBUILD_MODULE)';
