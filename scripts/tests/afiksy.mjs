// Buduje i uruchamia scripts/tests/afiksy.ts (rolldown), jak pogoda-lowisk.mjs.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(mkdtempSync(join(tmpdir(), 'afiksy-')), 'test.mjs');
execFileSync('npx', ['rolldown', 'scripts/tests/afiksy.ts', '--file', out, '--format', 'esm', '--platform', 'node'], { stdio: 'ignore' });
execFileSync('node', [out], { stdio: 'inherit' });
