// Buduje i uruchamia scripts/tests/dekoracje-miejsca.ts (rolldown z node_modules).
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(mkdtempSync(join(tmpdir(), 'dekoracje-miejsca-')), 'test.mjs');
execFileSync('npx', ['rolldown', 'scripts/tests/dekoracje-miejsca.ts', '--file', out, '--format', 'esm', '--platform', 'node'], { stdio: 'inherit' });
execFileSync('node', [out], { stdio: 'inherit' });
