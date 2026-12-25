// Duże budowle z ośmiu stron do „Popatrz”: node scripts/widoki/strony.mjs [id…]  (STRONY=0,2 = tylko te)
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
execFileSync('node', ['node_modules/rolldown/bin/cli.mjs', 'scripts/widoki/teren/strony.ts', '--file', '.cache/strony.mjs', '--format', 'esm', '--platform', 'node'], { stdio: ['ignore', 'ignore', 'inherit'] });
const ids = process.argv.slice(2).length ? process.argv.slice(2) : [...readFileSync('src/content/widoki.ts', 'utf8').match(/ZE_STRON[^=]*= \{(.*)\}/)[1].matchAll(/(\w+): \[/g)].map((m) => m[1]);
const lista = ids.flatMap((i) => (process.env.STRONY ?? '0,1,2,3,4,5,6,7').split(',').map((s) => [i, s]));
await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = lista.shift());) await new Promise((ok) => spawn('node', ['.cache/strony.mjs', ...x], { stdio: 'inherit' }).on('close', ok)); }));
