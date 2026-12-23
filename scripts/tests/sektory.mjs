// Buduje i uruchamia scripts/tests/sektory.ts (rolldown z node_modules).
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(mkdtempSync(join(tmpdir(), 'sektory-')), 'test.mjs');
execFileSync('npx', ['rolldown', 'scripts/tests/sektory.ts', '--file', out, '--format', 'esm', '--platform', 'node'], { stdio: ['ignore', 'ignore', 'inherit'] });
execFileSync('node', ['--expose-gc', out, ...process.argv.slice(2)], { stdio: 'inherit' });
