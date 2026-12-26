// Duże cuda na mapę gry → public/widoki/teren/<id>.bin i src/content/cudaWTerenie.json.  node scripts/widoki/teren.mjs [id…]
// Najpierw obrysy z mapy świata: node scripts/widoki/osm-obrysy.mjs (→ .cache/osm.json).
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
execFileSync('node', ['node_modules/rolldown/bin/cli.mjs', 'scripts/widoki/teren/wypal.ts', '--file', '.cache/wypal-teren.mjs', '--format', 'esm', '--platform', 'node'], { stdio: ['ignore', 'ignore', 'inherit'] });
const cel = 'src/content/cudaWTerenie.json', J = existsSync(cel) ? JSON.parse(readFileSync(cel, 'utf8')) : {}, lista = process.argv.slice(2), zrobione = [];
if (!lista.length) lista.push(...[...readFileSync('scripts/widoki/teren/budowle.ts', 'utf8').matchAll(/(?:^ {2}|, )(\w+): \(\) => /gm)].map((m) => m[1]), ...Array.from({ length: 14 }, (_, i) => `wielkimur${i || ''}`));
await Promise.all([0, 1, 2].map(async () => { for (let x; (x = lista.shift());) if (!await new Promise((ok) => spawn('node', ['.cache/wypal-teren.mjs', x], { stdio: 'inherit' }).on('close', ok))) zrobione.push(x); }));
for (const i of zrobione) J[i] = JSON.parse(readFileSync(`.cache/miejsce-${i}.json`, 'utf8'));
writeFileSync(cel, `{\n${Object.keys(J).filter((k) => J[k].ll).sort().map((k) => `  "${k}": ${JSON.stringify(J[k])}`).join(',\n')}\n}\n`);
