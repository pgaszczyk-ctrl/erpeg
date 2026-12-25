// Cuda w świecie gry: miejsca na żywej mapie → src/content/cudaWTerenie.json, potem rysunki → public/widoki/teren.
// node scripts/widoki/teren.mjs [id,id]   (RYSUJ=1 = bez szukania, same rysunki)
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const z = (p, o) => execFileSync('node', ['node_modules/rolldown/bin/cli.mjs', p, '--file', o, '--format', 'esm', '--platform', 'node'], { stdio: ['ignore', 'ignore', 'inherit'] });
const cel = 'src/content/cudaWTerenie.json', N = 3, naraz = (f, a) => Promise.all([...Array(N).keys()].map((k) => new Promise((ok) => spawn('node', [f, String(k), String(N), ...a(k)], { stdio: 'inherit' }).on('close', ok))));
const tylko = process.argv[2] ? [process.argv[2]] : [];
if (!process.env.RYSUJ) {
  z('scripts/widoki/teren.ts', '.cache/teren.mjs');
  await naraz('.cache/teren.mjs', (k) => [`.cache/teren${k}.json`, ...tylko]);
  const j = JSON.parse(readFileSync(cel, 'utf8'));
  for (let k = 0; k < N; k++) Object.assign(j, JSON.parse(readFileSync(`.cache/teren${k}.json`, 'utf8')));
  writeFileSync(cel, `{\n${Object.keys(j).sort().map((k) => `  "${k}": [${j[k].join(', ')}]`).join(',\n')}\n}\n`);
}
z('scripts/widoki/teren-rysuj.ts', '.cache/teren-r.mjs');
await naraz('.cache/teren-r.mjs', () => tylko);
