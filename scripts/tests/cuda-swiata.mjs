// Cuda świata (src/content/cudaSwiata.ts). Bez argumentów: poprawność listy (chwila).
// SWIAT=1: każde miejsce na prawdziwej mapie gry – czy jest gdzie stanąć i dokąd odejść (sieć, ok. 25 min); TYLKO=angel,etna = wybrane.
// SPIS=1: zapisuje docs/cuda-swiata.md dla właściciela.
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'cuda-'));
execFileSync('npx', ['rolldown', 'scripts/tests/cuda-swiata.ts', '--dir', dir, '--format', 'esm', '--platform', 'node'], { stdio: ['ignore', 'ignore', 'inherit'] });
const plik = join(dir, 'cuda-swiata.js');
execFileSync('node', [plik], { stdio: 'inherit', env: process.env });
if (process.env.SWIAT) {
  const n = process.env.TYLKO ? 1 : 3; // trzy naraz: serwer map mają też gracze
  const wyniki = (await Promise.all([...Array(n).keys()].map((k) => new Promise((ok, zle) => {
    const out = join(dir, `w${k}.json`);
    execFile('node', [plik, `${k}/${n}`, out, ...(process.env.TYLKO ? [process.env.TYLKO] : [])], (e, _o, s) => (e ? zle(Error(s.slice(0, 800))) : ok(JSON.parse(readFileSync(out)))));
  })))).flat();
  for (const w of wyniki) console.log(w.id, w.blad ?? `${w.stanieM ?? 'BRAK MIEJSCA'} m od punktu, ${w.wys} m n.p.m. | ${w.traf ?? w.obok}`);
  const zle = wyniki.filter((w) => w.blad || w.stanieM === null);
  console.log(zle.length ? `NIEDOSTĘPNE: ${zle.map((w) => w.id)}` : `PASS: ${wyniki.length} dostępnych`);
  process.exit(zle.length ? 1 : 0);
}
