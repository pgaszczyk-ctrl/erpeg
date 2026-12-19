// Buduje i uruchamia scripts/tests/zagadki-poziomy.ts (rolldown z node_modules), jak pogoda-lowisk.mjs.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(mkdtempSync(join(tmpdir(), 'zagadki-')), 'test.mjs');
execFileSync('npx', ['rolldown', 'scripts/tests/zagadki-poziomy.ts', '--file', out, '--format', 'esm', '--platform', 'node'], { stdio: 'inherit' });
// quizzes.ts ciągnie api.ts/version.ts, które czytają zmienne Vite – w Node ich nie ma.
writeFileSync(out, readFileSync(out, 'utf8').replaceAll('import.meta.env', '({})'));
execFileSync('node', [out], { stdio: 'inherit' });
