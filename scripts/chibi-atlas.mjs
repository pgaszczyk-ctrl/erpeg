// Ready-made chibi frames (owner, 20 Dec 2026: „rozwiąż raz na zawsze problem niezaładowanych zasobów”).
// Draws ahead of time, with the game's own renderer (src/chibi/rysownik.ts), every frame the townsfolk and the
// creatures use while standing, breathing and walking, so the game no longer computes them live in its two workers:
//   public/chibi/ludzie.json + ludzie-<hash>.png – townsfolk and fixed characters (8 directions) and the hero's/party's
//     stand-in walkers (group 'Z'), loaded once at the start;
//   public/chibi/stwory/<kind>.json + <kind>-<hash>.png – one creature kind (16 directions), loaded when it is near.
// A frame keeps its key (Pracownia.klucz), its size and anchor; only the empty margin is cut off in the PNG and put
// back when the game makes the frame's texture, so it is pixel-for-pixel the worker's frame.
// Each manifest carries the renderer's version (scripts/chibi-atlas/wersja.mjs); the game ignores a different one.
// Skipped when the inputs did not change (`wejscie` hash). Usage: node scripts/chibi-atlas.mjs [--force] [--tylko kind,…]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { PNG } from 'pngjs';
import { wersjaRysownika } from './chibi-atlas/wersja.mjs';

const OUT = 'public/chibi';
const WEJSCIA = ['scripts/chibi-atlas.mjs', 'scripts/chibi-atlas/wejscie.ts', 'src/chibi/rysownik.ts', 'src/chibi/twarze.ts', 'src/chibi/zaprzeg.ts', 'src/chibi/pojazd.ts', 'src/chibi/promienieRoweru.ts',
  'src/chibi/strojeLudzi.ts', 'src/chibi/strojeStworow.ts', 'src/chibi/atlasPozy.ts', 'src/content/naPostaci.ts',
  'src/content/wygladPostaci.ts', 'src/objects/Slime.ts'];
/** Mimicry and „no spiders” looks take their size from this kind (StworyChibi.H uses the actor's own kind). */
const RODZAJ_WARIANTU = { przedziuch: 'pajak', 'przedziuch+': 'tkaczka', kopiec: 'stary_kopacz', glaz: 'kamiennik', 'skrzynia-zam': 'skrzyniak' };

if (!isMainThread) {
  // Worker thread: render the frames it is given.
  const m = await import(workerData.modul);
  parentPort.on('message', (zad) => {
    const wyniki = zad.map(([nr, o, k, faza, H]) => {
      const f = m.renderuj(o, (k * Math.PI * 2) / m.KATY, faza, H);
      return [nr, f.w, f.h, f.ox, f.oy, f.px];
    });
    parentPort.postMessage(wyniki);
  });
} else await glowny();

async function glowny() {
  const force = process.argv.includes('--force');
  const ti = process.argv.indexOf('--tylko');
  const tylko = ti > 0 ? new Set(process.argv[ti + 1].split(',')) : null;
  const wersja = wersjaRysownika();
  const h = createHash('sha256');
  for (const f of WEJSCIA) h.update(readFileSync(f));
  const wejscie = h.digest('hex').slice(0, 12);
  const indeks = join(OUT, 'ludzie.json');
  if (!force && !tylko && existsSync(indeks) && JSON.parse(readFileSync(indeks, 'utf8')).wejscie === wejscie) {
    console.log('chibi-atlas: up to date', wejscie);
    return;
  }
  const t0 = performance.now();
  const tmp = mkdtempSync(join(tmpdir(), 'chibi-atlas-'));
  const modul = join(tmp, 'wejscie.mjs');
  execFileSync(process.execPath, ['node_modules/rolldown/bin/cli.mjs', 'scripts/chibi-atlas/wejscie.ts', '--file', modul, '--format', 'esm', '--platform', 'node', '--log-level', 'warn'], { stdio: 'inherit' });
  const m = await import(modul);

  // Kind sizes from ENEMY_KINDS (one line per kind in src/objects/Slime.ts; Slime itself needs Phaser).
  const skale = {};
  for (const l of readFileSync('src/objects/Slime.ts', 'utf8').split('\n')) {
    const r = /^ {2}([a-z_]+): \{.*\bscale: ([\d.]+)/.exec(l);
    if (r) skale[r[1]] = +r[2];
  }

  /** Atlases: name → poses [prefix, o, H, k list, phases]. */
  const atlasy = new Map();
  const dodaj = (nazwa, grupa, H, pozy, kierunki) => {
    if (!atlasy.has(nazwa)) atlasy.set(nazwa, []);
    const ks = Array.from({ length: kierunki }, (_, i) => (i * m.KATY) / kierunki);
    for (const p of pozy) atlasy.get(nazwa).push({ prefix: `${grupa}|${H}|${JSON.stringify(p.o)}`, o: p.o, H, ks, fazy: p.fazy });
  };
  if (!tylko) {
    for (const plec of ['k', 'm']) for (const wiek of ['dziecko', 'dorosly', 'starszy']) for (let v = 0; v < m.WARIANTOW; v++) {
      const s = m.mieszkaniec(plec, wiek, v);
      dodaj('ludzie', 'N', s.H, m.pozyLudzi(s.o), m.KIERUNKI_LUDZI);
    }
    for (const s of Object.values(m.STALI)) dodaj('ludzie', 'N', s.H, m.pozyLudzi(s.o), m.KIERUNKI_LUDZI);
    dodaj('ludzie', 'P', 36, m.pozyRowerzystow(), 16);
    for (const o of Object.values(m.ZASTEPCZY)) dodaj('ludzie', 'Z', m.H_ZASTEPCZY, [{ o: m.zChodem(o), fazy: m.FAZY4 }], m.KIERUNKI_LUDZI);
  }
  for (const [klucz, st] of Object.entries(m.START_STWOROW)) {
    if (tylko && !tylko.has(klucz)) continue;
    const rodzaj = RODZAJ_WARIANTU[klucz] ?? klucz;
    if (!(rodzaj in skale)) throw Error(`chibi-atlas: no ENEMY_KINDS scale for ${rodzaj}`);
    dodaj('stwory/' + klucz, 'S', m.wysokoscStwora(st.wys, skale[rodzaj]), m.pozyStwora(st.o), m.KIERUNKI_STWOROW);
  }

  // Every frame to draw.
  const klatki = [];
  for (const [nazwa, pozy] of atlasy) for (const p of pozy) for (const k of p.ks) for (const faza of p.fazy)
    klatki.push({ nazwa, p, k, faza });
  const watkow = Math.max(1, Math.min(8, cpus().length));
  const watki = Array.from({ length: watkow }, () => new Worker(new URL(import.meta.url), { workerData: { modul } }));
  let nast = 0, gotowe = 0;
  await Promise.all(watki.map((w) => new Promise((ok, no) => {
    const dalej = () => {
      if (nast >= klatki.length) { w.terminate(); ok(); return; }
      const paczka = [];
      for (let i = 0; i < 24 && nast < klatki.length; i++, nast++) { const f = klatki[nast]; paczka.push([nast, f.p.o, f.k, f.faza, f.p.H]); }
      w.postMessage(paczka);
    };
    w.on('message', (wyniki) => {
      for (const [nr, fw, fh, ox, oy, px] of wyniki) Object.assign(klatki[nr], { w: fw, h: fh, ox, oy, px });
      gotowe += wyniki.length;
      if (process.stdout.isTTY) process.stdout.write(`\rchibi-atlas: ${gotowe}/${klatki.length}`);
      dalej();
    });
    w.on('error', no);
    dalej();
  })));
  if (process.stdout.isTTY) process.stdout.write('\n');

  // Pack each atlas: crop to the opaque box, shelves 1024 px wide.
  mkdirSync(join(OUT, 'stwory'), { recursive: true });
  let bajty = 0;
  for (const [nazwa, pozy] of atlasy) {
    const moje = klatki.filter((f) => f.nazwa === nazwa);
    for (const f of moje) {
      let x0 = f.w, y0 = f.h, x1 = -1, y1 = -1;
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.px[(y * f.w + x) * 4 + 3]) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      if (x1 < 0) throw Error(`chibi-atlas: empty frame in ${nazwa}`);
      Object.assign(f, { dx: x0, dy: y0, cw: x1 - x0 + 1, ch: y1 - y0 + 1 });
    }
    const SZER = nazwa === 'ludzie' ? 1024 : 512;
    const kolej = [...moje].sort((a, b) => b.ch - a.ch);
    let x = 0, y = 0, wiersz = 0;
    for (const f of kolej) {
      if (x + f.cw > SZER) { x = 0; y += wiersz + 1; wiersz = 0; }
      f.ax = x; f.ay = y; x += f.cw + 1; wiersz = Math.max(wiersz, f.ch);
    }
    const png = new PNG({ width: SZER, height: y + wiersz });
    png.data.fill(0);
    for (const f of moje) for (let r = 0; r < f.ch; r++) {
      const od = ((f.dy + r) * f.w + f.dx) * 4;
      png.data.set(f.px.subarray(od, od + f.cw * 4), ((f.ay + r) * SZER + f.ax) * 4);
    }
    const dane = PNG.sync.write(png, { colorType: 6, filterType: 0, deflateLevel: 9, deflateStrategy: 1 });
    const hash = createHash('sha256').update(dane).digest('hex').slice(0, 10);
    const plik = `${nazwa.split('/').pop()}-${hash}.png`;
    const katalog = join(OUT, nazwa.includes('/') ? nazwa.slice(0, nazwa.indexOf('/')) : '');
    for (const stary of readdirSync(katalog)) if (stary.startsWith(nazwa.split('/').pop() + '-') && stary.endsWith('.png')) rmSync(join(katalog, stary));
    writeFileSync(join(katalog, plik), dane);
    const manifest = {
      wersja, wejscie, png: plik,
      pozy: pozy.map((p) => ({ p: p.prefix, r: moje.filter((f) => f.p === p).map((f) => [f.k, f.faza, f.ax, f.ay, f.cw, f.ch, f.dx, f.dy, f.w, f.h, f.ox, f.oy]) })),
    };
    writeFileSync(join(OUT, nazwa + '.json'), JSON.stringify(manifest));
    bajty += dane.length;
  }
  rmSync(tmp, { recursive: true, force: true });
  console.log(`chibi-atlas: ${klatki.length} frames, ${atlasy.size} atlases, ${(bajty / 1024).toFixed(0)} kB PNG, ${((performance.now() - t0) / 1000).toFixed(0)} s (${watkow} threads)`);
}
