// Buduje i uruchamia scripts/tests/wypozyczalnie.ts (rolldown z node_modules). Argumenty = lublin albo nazwy próbek.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(mkdtempSync(join(tmpdir(), 'wypozyczalnie-')), 'test.mjs');
execFileSync('npx', ['rolldown', 'scripts/tests/wypozyczalnie.ts', '--file', out, '--format', 'esm', '--platform', 'node'], { stdio: 'inherit' });
execFileSync('node', [out, ...process.argv.slice(2)], { stdio: 'inherit' });
