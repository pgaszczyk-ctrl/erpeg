// Buduje i uruchamia scripts/tests/dzungla.ts (rolldown). SWIAT=1 = także prawdziwa mapa świata i wysokości (sieć).
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'dzungla-'));
execFileSync('npx', ['rolldown', 'scripts/tests/dzungla.ts', '--dir', dir, '--format', 'esm', '--platform', 'node'], { stdio: ['ignore', 'ignore', 'inherit'] });
execFileSync('node', [join(dir, 'dzungla.js')], { stdio: 'inherit' });
