// Buduje i uruchamia scripts/tests/flora.ts (rolldown). CZAS=1 = też czas malowania.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'flora-'));
execFileSync('npx', ['rolldown', 'scripts/tests/flora.ts', '--dir', dir, '--format', 'esm', '--platform', 'node'], { stdio: ['ignore', 'ignore', 'inherit'] });
execFileSync('node', [join(dir, 'flora.js')], { stdio: 'inherit' });
