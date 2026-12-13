// Buduje i uruchamia scripts/tests/pogoda-lowisk.ts (rolldown z node_modules), jak siedliska.mjs.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(mkdtempSync(join(tmpdir(), 'pogoda-')), 'test.mjs');
execFileSync('npx', ['rolldown', 'scripts/tests/pogoda-lowisk.ts', '--file', out, '--format', 'esm', '--platform', 'node'], { stdio: 'inherit' });
execFileSync('node', [out], { stdio: 'inherit' });
