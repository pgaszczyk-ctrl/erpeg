// Test widoków cudów świata (widoki.ts) w czterech częściach naraz: node scripts/tests/widoki.mjs
import { execFileSync, spawn } from 'node:child_process';
execFileSync('node', ['node_modules/rolldown/bin/cli.mjs', 'scripts/tests/widoki.ts', '--file', '.cache/t-widoki.mjs', '--format', 'esm', '--platform', 'node'], { stdio: ['ignore', 'ignore', 'inherit'] });
const w = await Promise.all([0, 1, 2, 3].map((i) => new Promise((ok) => spawn('node', ['.cache/t-widoki.mjs', String(i), '4'], { stdio: 'inherit' }).on('close', ok))));
process.exit(w.some(Boolean) ? 1 : 0);
