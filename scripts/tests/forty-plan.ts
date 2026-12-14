// Forty osadnicze (src/forty/plan.ts) na prawdziwej mapie Lublina (.cache/lublin-full.json): wszystkie kratki 2 km,
// a dla każdego fortu: ≥ minDomow domów, w środku żadnej szkoły/szpitala/usługi, mur nie wchodzi na dom, wodę ani
// pas tranzytu (szosa, droga główna, tory, rzeka), linie tranzytowe całe poza murem i przejezdne, przez bramy da się
// wyjść (flood fill), a z zamkniętymi bramami – nie; ten sam fort dwa razy; brak fortu ≤ 3 km od domu.
// Rysunki w work/forty/*.png (Miłocin i kilka innych). Uruchom: node scripts/tests/forty-plan.mjs
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { CityMap, PX_PER_M } from '../../src/map/CityMap';
import { planujFort, type Fort } from '../../src/forty/plan';
import { terenFortu } from '../../src/forty/teren';
import { FORT, FORT_PILOTAZ } from '../../src/content/forty';
import { wWielokacie, odlegloscOdObrysu, odlOdcinka } from '../../src/siedliska/kolizje';

const M = PX_PER_M;
const full = JSON.parse(readFileSync('.cache/lublin-full.json', 'utf8'));
const city = new CityMap(full);
const teren = terenFortu(city);
let zle = 0;
const blad = (...a: unknown[]) => { console.log('BŁĄD', ...a); zle++; };
const K = FORT.kratkaM * M;
const t0 = performance.now();
const forty: Fort[] = [];
const dom = city.fromLatLon(51.2465, 22.5684); // dom gracza w centrum Lublina
for (let cx = Math.floor(city.minX / K); cx <= Math.floor(city.width / K); cx++)
  for (let cy = Math.floor(city.minY / K); cy <= Math.floor(city.height / K); cy++) {
    const f = planujFort(city.id, cx, cy, teren, M, dom);
    if (f) forty.push(f);
  }
// Pilotaż: oba fragmenty Miłocina muszą dać fort.
const piloty: Fort[] = [];
for (const p of FORT_PILOTAZ) {
  const q = city.fromLatLon(p.lat, p.lon);
  const f = planujFort(city.id, Math.floor(q.x / K), Math.floor(q.y / K), teren, M, dom, { ...q, id: p.id, zaloga: p.zaloga });
  if (!f) blad('pilot bez fortu', p.id); else { piloty.push(f); forty.push(f); }
}
const czas = performance.now() - t0;
console.log(`fortów: ${forty.length}, czas ${(czas / 1000).toFixed(1)} s`);

// Ten sam fort drugi raz (nowa mapa, nowy teren).
{
  const c2 = new CityMap(full), t2 = terenFortu(c2);
  for (const f of forty.slice(0, 6)) {
    const [cx, cy] = f.id.split(':fort:')[1].split(',').map(Number);
    const g = planujFort(c2.id, cx, cy, t2, M, dom);
    if (!g || JSON.stringify(g.obrys) !== JSON.stringify(f.obrys) || JSON.stringify(g.fort.grupy) !== JSON.stringify(f.fort.grupy)) blad('inny fort przy drugim planowaniu', f.id);
  }
}

const bbox = (r: number[]) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); y0 = Math.min(y0, r[i + 1]); x1 = Math.max(x1, r[i]); y1 = Math.max(y1, r[i + 1]); } return { x0, y0, x1, y1 }; };

/** Flood fill na rastrze 1 m: czy z punktu w środku da się wyjść poza ramkę (ściany fortu + budynki blokują). */
function wyjscie(f: Fort, sciany: number[]) {
  const R = { x0: f.ramka.x0 - 20 * M, y0: f.ramka.y0 - 20 * M, x1: f.ramka.x1 + 20 * M, y1: f.ramka.y1 + 20 * M };
  const g = 1 * M, W = Math.ceil((R.x1 - R.x0) / g), H = Math.ceil((R.y1 - R.y0) / g);
  const blok = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = R.x0 + (i + 0.5) * g, y = R.y0 + (j + 0.5) * g;
    let b = false;
    for (let k = 0; k < sciany.length && !b; k += 4) if (odlOdcinka(x, y, sciany[k], sciany[k + 1], sciany[k + 2], sciany[k + 3]) < 1.6) b = true;
    if (!b) for (const q of city.query({ x0: x - 1, y0: y - 1, x1: x + 1, y1: y + 1 }).buildings) if (!q.open && q.rings.length && wWielokacie(q.rings[0], x, y)) { b = true; break; }
    blok[j * W + i] = b ? 1 : 0;
  }
  const sx = Math.floor((f.fort.rada.x - R.x0) / g), sy = Math.floor((f.fort.rada.y - R.y0) / g);
  const seen = new Uint8Array(W * H), stos = [sy * W + sx];
  if (blok[sy * W + sx]) return null;
  seen[sy * W + sx] = 1;
  while (stos.length) {
    const k = stos.pop()!, x = k % W, y = (k / W) | 0;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (y + dy) * W + x + dx; if (!seen[q] && !blok[q]) { seen[q] = 1; stos.push(q); } }
  }
  return false;
}

const statystyki: string[] = [];
for (const f of forty) {
  const F = f.fort;
  if (F.domy.length < FORT.minDomow) blad(f.id, 'za mało domów', F.domy.length);
  // Budynki w środku: żadnej usługi/zakazanego.
  const wSrodku = teren.budynki(f.ramka).filter((b) => wWielokacie(f.obrys, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2));
  for (const b of wSrodku) if (b.rola === 'zakazany' || b.rola === 'usluga') blad(f.id, 'w środku', b.rola, b.id);
  // Mur: nie na budynku.
  for (let k = 0; k < f.sciany.length; k += 4) {
    const mx = (f.sciany[k] + f.sciany[k + 2]) / 2, my = (f.sciany[k + 1] + f.sciany[k + 3]) / 2;
    for (const b of city.query({ x0: mx - 2, y0: my - 2, x1: mx + 2, y1: my + 2 }).buildings) if (!b.open && b.rings.length && wWielokacie(b.rings[0], mx, my)) blad(f.id, 'mur w budynku', b.id);
  }
  // Tranzyt: każda próbka linii tranzytowej w okolicy poza murem, z zapasem, i nie zablokowana.
  let probek = 0;
  for (const l of city.query(f.ramka).lines) {
    if (!FORT.tranzyt.includes(l.kind) || l.bridge) continue;
    for (let k = 0; k + 3 < l.pts.length; k += 2) {
      const L = Math.hypot(l.pts[k + 2] - l.pts[k], l.pts[k + 3] - l.pts[k + 1]), n = Math.max(1, Math.ceil(L / (2 * M)));
      for (let u = 0; u <= n; u++) {
        const x = l.pts[k] + ((l.pts[k + 2] - l.pts[k]) * u) / n, y = l.pts[k + 1] + ((l.pts[k + 3] - l.pts[k + 1]) * u) / n;
        if (x < f.ramka.x0 || x > f.ramka.x1 || y < f.ramka.y0 || y > f.ramka.y1) continue;
        probek++;
        if (wWielokacie(f.obrys, x, y)) blad(f.id, 'tranzyt w środku fortu', l.kind);
        else if (odlegloscOdObrysu(f.obrys, x, y) < l.width / 2 + FORT.odTraktuM * 0.55 * M) blad(f.id, 'mur za blisko tranzytu', l.kind, (odlegloscOdObrysu(f.obrys, x, y) / M).toFixed(1));
      }
    }
  }
  // Szczeliny: każdy punkt obrysu (co 0,5 m) leży na palisadzie albo w świetle bramy.
  {
    const o = f.obrys, n = o.length / 2;
    let dziura = false;
    for (let i = 0; i < n && !dziura; i++) {
      const ax = o[i * 2], ay = o[i * 2 + 1], bx = o[((i + 1) % n) * 2], by = o[((i + 1) % n) * 2 + 1];
      const L = Math.ceil(Math.hypot(bx - ax, by - ay) / (0.5 * M));
      for (let q = 0; q <= L && !dziura; q++) {
        const x = ax + ((bx - ax) * q) / L, y = ay + ((by - ay) * q) / L;
        let ok = f.bramy.some((b) => Math.hypot(b.x - x, b.y - y) < b.szer / 2 + 0.5 * M);
        for (let k = 0; k < f.sciany.length && !ok; k += 4) if (odlOdcinka(x, y, f.sciany[k], f.sciany[k + 1], f.sciany[k + 2], f.sciany[k + 3]) < 1.6) ok = true;
        if (!ok) { blad(f.id, 'szczelina w murze', (x / M).toFixed(0), (y / M).toFixed(0)); dziura = true; }
      }
    }
  }
  // Przez bramy da się wyjść; mur bez bram (cały obrys) zamyka środek.
  const otw = wyjscie(f, f.sciany);
  if (otw === null) blad(f.id, 'drzwi rady w budynku');
  else if (!otw) blad(f.id, 'z fortu nie da się wyjść przez bramy');
  const zamk: number[] = [];
  for (let i = 0, n = f.obrys.length / 2; i < n; i++) zamk.push(f.obrys[i * 2], f.obrys[i * 2 + 1], f.obrys[((i + 1) % n) * 2], f.obrys[((i + 1) % n) * 2 + 1]);
  if (wyjscie(f, zamk)) blad(f.id, 'obrys nie zamyka środka');
  const bb = bbox(f.obrys);
  const ll = city.toLatLon(f.x, f.y);
  statystyki.push(`${f.id.split(':fort:')[1]} ${ll.lat.toFixed(4)},${ll.lon.toFixed(4)} ${F.zaloga} domów ${F.domy.length} bram ${f.bramy.length} wież ${f.wieze.length} grup ${F.grupy.length} (${F.grupy.map((g) => g.rola[0]).join('')}) ${((bb.x1 - bb.x0) / M).toFixed(0)}×${((bb.y1 - bb.y0) / M).toFixed(0)} m mur ${(f.sciany.length / 4 * FORT.palCoM).toFixed(0)} m${F.schody ? ', schody na mur' : ''}, tranzyt-próbek ${probek}`);
  if (Math.hypot(f.x - dom.x, f.y - dom.y) < FORT.odDomuKm * 1000 * M) blad(f.id, 'fort za blisko domu');
}
for (const s of statystyki) console.log(' ', s);

// Rysunki: fort na tle budynków, dróg i wody.
function png(path: string, f: Fort) {
  const S = 2; // px obrazu na metr
  const R = { x0: f.ramka.x0 - 60 * M, y0: f.ramka.y0 - 60 * M, x1: f.ramka.x1 + 60 * M, y1: f.ramka.y1 + 60 * M };
  const W = Math.ceil(((R.x1 - R.x0) / M) * S), H = Math.ceil(((R.y1 - R.y0) / M) * S);
  const px = new Uint8Array(W * H * 3).fill(0);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = R.x0 + ((i + 0.5) / S) * M, y = R.y0 + ((j + 0.5) / S) * M;
    let c = [206, 214, 186];
    const k = city.areaKindsAt(x, y);
    if (k.includes('water')) c = [120, 160, 210]; else if (k.includes('forest')) c = [150, 180, 130]; else if (k.includes('farmland')) c = [222, 214, 170];
    if (wWielokacie(f.obrys, x, y)) c = c.map((v) => v * 0.82) as number[];
    px.set(c, (j * W + i) * 3);
  }
  const plot = (x: number, y: number, c: number[], r = 0) => {
    const i0 = Math.round(((x - R.x0) / M) * S), j0 = Math.round(((y - R.y0) / M) * S);
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const i = i0 + di, j = j0 + dj; if (i >= 0 && j >= 0 && i < W && j < H) px.set(c, (j * W + i) * 3); }
  };
  const linia = (pts: number[], c: number[], w: number) => { for (let k = 0; k + 3 < pts.length; k += 2) { const L = Math.hypot(pts[k + 2] - pts[k], pts[k + 3] - pts[k + 1]) / M * S * 2; for (let u = 0; u <= L; u++) plot(pts[k] + (pts[k + 2] - pts[k]) * u / L, pts[k + 1] + (pts[k + 3] - pts[k + 1]) * u / L, c, w); } };
  for (const l of city.query(R).lines) {
    const c = FORT.tranzyt.includes(l.kind) ? (l.kind === 'rail' ? [60, 60, 60] : l.kind === 'river' ? [70, 110, 200] : [220, 120, 40]) : [170, 150, 120];
    linia(l.pts, c, Math.max(0, Math.round((l.width / M) * S / 2 - 0.5)));
  }
  const domy = new Set(f.fort.domy);
  for (const b of teren.budynki(R)) {
    const c = domy.has(b.id) ? [150, 60, 50] : b.rola === 'swiatynia' ? [200, 180, 60] : [110, 100, 110];
    for (let y = b.y0; y < b.y1; y += M / S) for (let x = b.x0; x < b.x1; x += M / S) if (wWielokacie(b.rings[0], x, y)) plot(x, y, c);
  }
  linia([...f.obrys, f.obrys[0], f.obrys[1]], [250, 250, 240], 0);
  for (let k = 0; k < f.sciany.length; k += 4) linia(f.sciany.slice(k, k + 4), [40, 30, 20], 1);
  for (const b of f.bramy) plot(b.x, b.y, [40, 200, 80], 3);
  for (const w of f.wieze) plot(w.x, w.y, [90, 60, 30], 3);
  for (const g of f.fort.grupy) for (const s of g.sklad) plot(s.x, s.y, g.rola === 'rada' ? [200, 0, 200] : [220, 30, 30], 2);
  plot(f.fort.sklad.x, f.fort.sklad.y, [250, 200, 0], 4);
  plot(f.fort.maszyna.x, f.fort.maszyna.y, [255, 140, 0], 3);
  if (f.fort.schody) { plot(f.fort.schody.x, f.fort.schody.y, [0, 200, 255], 3); linia(f.fort.chodnik, [0, 200, 255], 0); }
  // PNG
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let j = 0; j < H; j++) { raw[j * (W * 3 + 1)] = 0; Buffer.from(px.buffer, j * W * 3, W * 3).copy(raw, j * (W * 3 + 1) + 1); }
  const crc = (b: Buffer) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
  const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
mkdirSync('work/forty', { recursive: true });
const milocin = city.fromLatLon(51.271, 22.314);
const posort = [...forty].sort((a, b) => Math.hypot(a.x - milocin.x, a.y - milocin.y) - Math.hypot(b.x - milocin.x, b.y - milocin.y));
const blisko = posort.filter((f) => Math.hypot(f.x - milocin.x, f.y - milocin.y) < 2500 * M);
console.log(`przy Miłocinie (≤ 2,5 km): ${blisko.length}`);
for (const [i, f] of piloty.entries()) png(`work/forty/pilot-${i + 1}.png`, f);
for (const [i, f] of [...blisko, ...posort.filter((q) => !blisko.includes(q)).slice(0, 4)].entries()) png(`work/forty/${i < blisko.length ? 'milocin' : 'fort'}-${i}.png`, f);
if (!forty.length) blad('żadnego fortu na mapie Lublina');
if (zle) { console.log(`${zle} błędów`); process.exit(1); }
console.log('OK');
