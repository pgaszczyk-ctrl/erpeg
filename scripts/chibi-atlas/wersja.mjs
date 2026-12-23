// The chibi renderer's version: a hash of the files that draw a frame. The game gets it as __WERSJA_RYSOWNIKA__
// (vite.config.ts) and ignores a frame atlas or a device-cached frame made by another version.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
export const PLIKI_RYSOWNIKA = ['src/chibi/rysownik.ts', 'src/chibi/twarze.ts', 'src/chibi/zaprzeg.ts', 'src/chibi/pojazd.ts', 'src/chibi/promienieRoweru.ts'];
export function wersjaRysownika(root = '.') {
  const h = createHash('sha256');
  for (const f of PLIKI_RYSOWNIKA) h.update(readFileSync(`${root}/${f}`));
  return h.digest('hex').slice(0, 12);
}
