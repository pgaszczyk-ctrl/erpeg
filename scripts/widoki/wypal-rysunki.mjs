// Uruchamia wypal-rysunki.ts na kilku rdzeniach.
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
execFileSync('node', ['node_modules/rolldown/bin/cli.mjs', 'scripts/widoki/wypal-rysunki.ts', '--file', '.cache/wypal-rysunki.mjs', '--format', 'esm', '--platform', 'node'], { stdio: 'ignore' });
let lista = process.argv.slice(2);
if (!lista.length) lista = ['src/gen/motywyBudowle.ts', 'src/gen/motywyNatury.ts', 'src/gen/motywySkal.ts', 'src/gen/tla.ts'].flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/^ {2}(\w+): \(\) =>/gm)].map((m) => m[1]));
await Promise.all([0, 1, 2].map(async () => { for (let x; (x = lista.shift());) await new Promise((ok) => spawn('node', ['.cache/wypal-rysunki.mjs', x], { stdio: 'inherit' }).on('close', ok)); }));
