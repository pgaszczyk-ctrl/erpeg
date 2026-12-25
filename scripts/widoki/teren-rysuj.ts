import { mkdirSync, writeFileSync } from 'node:fs';
import { TEREN_MIEJSCA, motywWTerenie } from '../../src/content/cudaWTerenie';
import { zapiszRysunek } from '../../src/gen/rysunekBin';
import { rysunekWTerenie } from './rysunek-terenu';
mkdirSync('public/widoki/teren', { recursive: true });
const [cz, n, tylko] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]?.split(',')];
for (const id of Object.keys(TEREN_MIEJSCA).filter((i) => !tylko || tylko.includes(i)).filter((_, i) => i % n === cz)) {
  // 2 px rysunku na px mapy, jak cały świat z generatora.
  const m = motywWTerenie(id), a = rysunekWTerenie(m, 60), o = rysunekWTerenie(m, 60 * TEREN_MIEJSCA[id][2] * 2 / a.w), b = zapiszRysunek(o);
  writeFileSync(`public/widoki/teren/${id}.bin`, b); console.log(id.padEnd(16), `${o.w}×${o.h}`, `${(b.length / 1024).toFixed(0)} kB`);
}
