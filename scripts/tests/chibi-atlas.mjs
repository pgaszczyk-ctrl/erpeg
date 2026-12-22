// The ready-made chibi frames (scripts/chibi-atlas.mjs) are the worker's frames, pixel for pixel, and up to date:
// every atlas carries the current renderer version and every pose the game asks for (townsfolk, fixed characters,
// stand-in walkers, every creature kind) is in it. Run after the generator: node scripts/tests/chibi-atlas.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { wersjaRysownika } from '../chibi-atlas/wersja.mjs';

const modul = join(mkdtempSync(join(tmpdir(), 'chibi-atlas-test-')), 'w.mjs');
execFileSync(process.execPath, ['node_modules/rolldown/bin/cli.mjs', 'scripts/chibi-atlas/wejscie.ts', '--file', modul, '--format', 'esm', '--platform', 'node', '--log-level', 'warn'], { stdio: 'inherit' });
const m = await import(modul);
const wersja = wersjaRysownika();

const czytaj = (nazwa) => {
  const man = JSON.parse(readFileSync(`public/chibi/${nazwa}.json`, 'utf8'));
  const dir = nazwa.includes('/') ? nazwa.slice(0, nazwa.lastIndexOf('/') + 1) : '';
  return { man, png: PNG.sync.read(readFileSync(`public/chibi/${dir}${man.png}`)) };
};

// 1) Up to date: version and every pose the game builds today.
const ludzie = czytaj('ludzie');
assert.equal(ludzie.man.wersja, wersja, 'ludzie.json was made by another renderer version – run node scripts/chibi-atlas.mjs');
const prefiksy = new Set(ludzie.man.pozy.map((p) => p.p));
const chcemy = [];
for (const plec of ['k', 'm']) for (const wiek of ['dziecko', 'dorosly', 'starszy']) for (let v = 0; v < m.WARIANTOW; v++) {
  const s = m.mieszkaniec(plec, wiek, v);
  for (const p of m.pozyLudzi(s.o)) chcemy.push(`N|${s.H}|${JSON.stringify(p.o)}`);
}
for (const s of Object.values(m.STALI)) for (const p of m.pozyLudzi(s.o)) chcemy.push(`N|${s.H}|${JSON.stringify(p.o)}`);
for (const o of Object.values(m.ZASTEPCZY)) chcemy.push(`Z|${m.H_ZASTEPCZY}|${JSON.stringify(m.zChodem(o))}`);
for(const p of m.pozyRowerzystow()) chcemy.push(`P|36|${JSON.stringify(p.o)}`);
const brak = chcemy.filter((p) => !prefiksy.has(p));
assert.equal(brak.length, 0, `poses missing from the townsfolk atlas (outdated): ${brak.slice(0, 2).join(' / ')}`);
let stworow = 0;
for (const [klucz, st] of Object.entries(m.START_STWOROW)) {
  const a = czytaj('stwory/' + klucz);
  assert.equal(a.man.wersja, wersja, `stwory/${klucz} is outdated`);
  for (const p of m.pozyStwora(st.o)) assert(a.man.pozy.some((x) => x.p.endsWith('|' + JSON.stringify(p.o))), `stwory/${klucz}: pose missing`);
  stworow++;
}

// 2) Pixel for pixel: a sample of frames drawn again and compared with the atlas's (margins put back).
const probki = [];
const zAtlasu = (a, nazwa, ile) => {
  const wszystkie = a.man.pozy.flatMap((p) => p.r.map((r) => ({ p: p.p, r })));
  for (let i = 0; i < ile; i++) probki.push({ a, nazwa, ...wszystkie[Math.floor((i * 7919) % wszystkie.length)] });
};
zAtlasu(ludzie, 'ludzie', 40);
for (const k of ['wilk', 'szkielet', 'koziol', 'pajak', 'kopiec', 'krasnolud_wodz']) zAtlasu(czytaj('stwory/' + k), k, 4);
for (const { a, nazwa, p, r } of probki) {
  const [k, faza, ax, ay, cw, ch, dx, dy, w, h, ox, oy] = r;
  const [, H, ...json] = p.split('|');
  const f = m.renderuj(JSON.parse(json.join('|')), (k * Math.PI * 2) / m.KATY, faza, +H);
  assert.equal(f.w, w, `${nazwa}: width`); assert.equal(f.h, h, `${nazwa}: height`);
  assert.equal(f.ox, ox, `${nazwa}: anchor x`); assert.equal(f.oy, oy, `${nazwa}: anchor y`);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const wAtlasie = x >= dx && x < dx + cw && y >= dy && y < dy + ch;
    const j = ((ay + y - dy) * a.png.width + ax + x - dx) * 4;
    // A fully transparent pixel's colour is never shown: only its alpha must match.
    for (let c = f.px[i + 3] === 0 ? 3 : 0; c < 4; c++) {
      const v = wAtlasie ? a.png.data[j + c] : 0;
      assert.equal(v, f.px[i + c], `${nazwa} ${p.slice(0, 40)} k${k} f${faza}: pixel ${x},${y} channel ${c}`);
    }
  }
}
console.log(`OK: ${chcemy.length} townsfolk poses + ${stworow} creature kinds up to date (renderer ${wersja}); ${probki.length} frames identical pixel for pixel`);
