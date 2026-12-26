// Wielkie wodospady (src/content/wielkieWodospady.ts). Bez argumentów: lista i rysunki (chwila).
// SZUKAJ=1: na prawdziwej mapie gry szuka miejsca na ścianę każdego (sieć, kilka minut) i zapisuje src/content/wielkieWodospady.json;
// TYLKO=angel,kaieteur = wybrane, reszta zostaje.
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'wodospady-'));
execFileSync('npx', ['rolldown', 'scripts/tests/wielkie-wodospady.ts', '--dir', dir, '--format', 'esm', '--platform', 'node'], { stdio: ['ignore', 'ignore', 'inherit'] });
const plik = join(dir, 'wielkie-wodospady.js');
if (!process.env.SZUKAJ) execFileSync('node', [plik], { stdio: 'inherit' });
else {
  const n = process.env.TYLKO ? 1 : 3;
  const w = (await Promise.all([...Array(n).keys()].map((k) => new Promise((ok, zle) => {
    const out = join(dir, `w${k}.json`);
    execFile('node', [plik, `${k}/${n}`, out, ...(process.env.TYLKO ? [process.env.TYLKO] : [])], (e, _o, s) => (e ? zle(Error(s.slice(0, 800))) : ok(JSON.parse(readFileSync(out)))));
  })))).flat();
  const cel = 'src/content/wielkieWodospady.json', json = JSON.parse(readFileSync(cel));
  for (const q of w) { console.log(JSON.stringify(q)); if (q.stopa) json[q.id] = q.stopa; else delete json[q.id]; }
  writeFileSync(cel, `{\n${Object.keys(json).sort().map((k) => `  "${k}": [${json[k].join(', ')}]`).join(',\n')}\n}\n`);
}
