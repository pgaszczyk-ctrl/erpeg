// Każde z miejsc z listy cudów ma widok: pliki są, dają się odczytać, a gotowy kadr nie jest pusty ani jednobarwny.
import { readFileSync, existsSync } from 'node:fs';
import { CUDA } from '../../src/content/cudaSwiata';
import { WIELKIE_WODOSPADY } from '../../src/content/wielkieWodospady';
import { kadrZeStrony, WIDOKI, WIDOKI_TERENU, ZE_STRON, maTeren, rysunkiWidoku } from '../../src/content/widoki';
import { czytajRysunek } from '../../src/gen/rysunekBin';
import { nowy } from '../../src/gen/wspolne';
import { PANORAMA_MS, PUSTY_TEREN, czytajWidok, kameraTerenu, przygotujTeren, rysujTeren } from '../../src/gen/widokTerenu';
const [cz, n] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 1)], ids = Object.keys(WIDOKI);
const zle: string[] = []; let sprawdzone = 0;
const wodospady = new Set(Object.keys(WIELKIE_WODOSPADY));
for (const id of ids) if (!CUDA.some((c) => c.id === id)) zle.push(`${id}: widok bez miejsca na liście`);
for (const c of CUDA) if (!WIDOKI_TERENU.has(c.id) && !wodospady.has(c.id)) zle.push(`${c.id}: brak widoku`);
const lista = CUDA.map((c) => c.id).filter((i) => WIDOKI_TERENU.has(i)).filter((_, i) => i % n === cz);
const plik = (p: string) => { if (!existsSync(p)) throw new Error(`brak ${p}`); return new Uint8Array(readFileSync(p)); };
const boh = nowy(8, 8);
// Budowle na obrysach OSM mają widok z ośmiu stron: sprawdzamy każdą.
for (const id of lista) for (const strona of id in ZE_STRON ? [0, 1, 2, 3, 4, 5, 6, 7] : [0]) try {
  const k = kadrZeStrony(id, strona), rys = Object.fromEntries(rysunkiWidoku(k).map((r) => [r, czytajRysunek(plik(`public/widoki/rys/${r}.bin`))]));
  const s = przygotujTeren(maTeren(id) ? czytajWidok(plik(`public/widoki/${id}.bin`)) : PUSTY_TEREN, k, boh, 1, undefined, 'zwykla', 5, [], [], rys);
  for (const [w, h, t] of [[320, 180, PANORAMA_MS], [627, 290, 5200]] as const) {
    if (strona && w > 400) continue;
    const o = nowy(w, h); rysujTeren(o, s, kameraTerenu(s, t), t);
    const licz = new Map<number, number>(); let puste = 0, pion = 0;
    for (const p of o.px) { if (!(p >>> 24)) puste++; licz.set(p, (licz.get(p) ?? 0) + 1); }
    // Pionowe smugi = ściana wody albo dziura w danych.
    if (maTeren(id)) for (let i = 0; i < w; i += 3) { let r = 0; for (let j = 1; j < h * 0.6; j++) if (o.px[j * w + i] === o.px[(j - 1) * w + i]) r++; if (r > h * 0.5) pion++; }
    if (puste > 0) zle.push(`${id} ${w}px: ${puste} pustych punktów`);
    if (licz.size < 40) zle.push(`${id} ${w}px: tylko ${licz.size} barw`);
    if (Math.max(...licz.values()) > w * h * 0.4) zle.push(`${id} ${w}px: jedna barwa na ${Math.round(Math.max(...licz.values()) / w / h * 100)} % kadru`);
    if (pion > w / 3 * 0.35) zle.push(`${id} ${w}px: gładkie kolumny ${pion}`);
  }
  sprawdzone++;
} catch (e) { zle.push(`${id}@${strona}: ${(e as Error).message}`); }
if (zle.length) { console.log(zle.join('\n')); process.exit(1); }
console.log(`część ${cz + 1}/${n}: ${sprawdzone} widoków w porządku`);
