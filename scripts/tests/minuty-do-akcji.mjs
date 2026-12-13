// Buduje i uruchamia scripts/tests/minuty-do-akcji.ts (rolldown z node_modules).
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(mkdtempSync(join(tmpdir(), 'minuty-do-akcji-')), 'test.mjs');
execFileSync('npx', ['rolldown', 'scripts/tests/minuty-do-akcji.ts', '--file', out, '--format', 'esm', '--platform', 'node'], { stdio: 'inherit' });
execFileSync('node', [out], { stdio: 'inherit' });
