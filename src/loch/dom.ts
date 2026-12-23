// Wnętrze zajętego domu (właściciel, 6.12.2026: „zrób wejście do takiej chałupy… kształt wnętrza z obrysu OSM powiększony
// 3 razy i ilość pięter zależna od pięter z OSM; parterowy w 50 % ma piwnicę; trudność budynku 1–3, piwnica o klasę
// trudniejsza, piętro o 2 klasy trudniejsze niż parter itd.”). Plan w tym samym kształcie co lochy (PlanLochu), więc
// rysuje go, zaludnia i obsługuje LochWnetrze. Bez Phasera i DOM-u (scripts/tests/dom-plan.mjs liczy to w Node).
//
// Piętra: 1 = parter (wejście z ulicy), 2…n = piętra, 0 = piwnica. W planie domu:
//   schody  – droga „z powrotem”: na parterze drzwi na ulicę, na piętrze schody w dół, w piwnicy schody na parter;
//   zejscie – schody na wyższe piętro (jeśli jest);
//   piwnica – na parterze: zejście do piwnicy (jeśli dom ją ma).
// Klatka schodowa stoi w tym samym miejscu na każdym piętrze (dwa miejsca na przemian), więc wchodząc po schodach
// stajesz tam, gdzie byłeś piętro niżej.
import { rng } from '../rng';
import { DOM, LOCH, type RodzajLochu } from '../content/lochy';
import type { Frakcja } from '../content/przejete';
import { hashLochu, scianyPlanu, type Komnata, type PlanLochu } from './plan';

export interface OpisDomu {
  /** Obrys budynku (px mapy powierzchni, pierścienie: zewnętrzny + dziedzińce) i jego drzwi. */
  rings: number[][];
  drzwi: { x: number; y: number };
  frakcja: Frakcja;
  /** Pięter z parterem (1…DOM.maksPieter), piwnica, klasa trudności parteru (1…3). */
  pieter: number;
  piwnica: boolean;
  klasa: number;
  /** Najwyżej tyle kratek na bok (domyślnie DOM.maksBok). */
  maksBok?: number;
}

/** Obrysy domów, do których dziś schodzono (id mapy niesie resztę – tu tylko kształt; bez wpisu: prostokąt). */
const OBRYSY = new Map<number, { rings: number[][]; drzwi: { x: number; y: number } }>();
export function zapamietajObrys(seed: number, rings: number[][], drzwi: { x: number; y: number }) { OBRYSY.set(seed, { rings, drzwi }); }
export function obrysDomu(seed: number) { return OBRYSY.get(seed); }

/** Pięter, piwnica i trudność domu – z ziarna (ten sam dom tego samego dnia jest taki sam u każdego). */
export function cechyDomu(seed: number, poziomyOsm: number): { pieter: number; piwnica: boolean; klasa: number } {
  const r = rng(hashLochu(`dom:cechy:${seed}`));
  const pieter = Math.max(1, Math.min(DOM.maksPieter, Math.round(poziomyOsm) || 1));
  const [a, b] = DOM.klasa;
  const klasa = a + Math.floor(r() * (b - a + 1));
  const piwnica = r() < DOM.piwnica && pieter === 1;
  return { pieter, piwnica, klasa };
}

/** Wygląd domu (ten sam na każdym piętrze): ściany z desek albo cegły, ile steampunku. */
export function wygladDomu(seed: number): { sciany: 'deski' | 'cegla'; steampunk: 0 | 1 | 2 } {
  const rs = rng(hashLochu(`dom:wyglad:${seed}`));
  const sciany: 'deski' | 'cegla' = rs() < DOM.deski ? 'deski' : 'cegla';
  const u = rs();
  return { sciany, steampunk: u < DOM.steampunk[0] ? 0 : u < DOM.steampunk[0] + DOM.steampunk[1] ? 1 : 2 };
}

/** Klasa trudności piętra: parter = klasa domu, piwnica +1, każde piętro wyżej +2. */
export function klasaPietra(klasa: number, poziom: number) {
  return poziom === 0 ? klasa + DOM.piwnicaPlus : klasa + DOM.pietroPlus * Math.max(0, poziom - 1);
}

/** Na którym piętrze stoi skrzynia: najtrudniejsze (najwyższe piętro, inaczej piwnica, inaczej parter). */
export function pietroSkrzyni(o: { pieter: number; piwnica: boolean }) {
  return o.pieter >= 2 ? o.pieter : o.piwnica ? 0 : 1;
}

function wObrysie(rings: number[][], x: number, y: number) {
  let inside = false;
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Kąt głównych ścian obrysu (0…90°, liczony z długości krawędzi) i obrót wszystkiego tak, żeby stały równo z osiami. */
export function katScian(r: number[]): number {
  const kubly = new Float64Array(90);
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const dx = r[i] - r[j], dy = r[i + 1] - r[j + 1], d = Math.hypot(dx, dy);
    if (d < 1e-6) continue;
    let a = (Math.atan2(dy, dx) * 180) / Math.PI;
    a = ((a % 90) + 90) % 90;
    kubly[Math.round(a) % 90] += d;
  }
  let best = 0;
  for (let a = 1; a < 90; a++) if (kubly[a] > kubly[best]) best = a;
  // Dokładniej: średnia ważona kątów w kubełku ±1° wokół najlepszego.
  let s = 0, wsum = 0;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const dx = r[i] - r[j], dy = r[i + 1] - r[j + 1], d = Math.hypot(dx, dy);
    if (d < 1e-6) continue;
    let a = (Math.atan2(dy, dx) * 180) / Math.PI;
    a = ((a % 90) + 90) % 90;
    let roz = a - best;
    if (roz > 45) roz -= 90; else if (roz < -45) roz += 90;
    if (Math.abs(roz) <= 1.5) { s += roz * d; wsum += d; }
  }
  return best + (wsum ? s / wsum : 0);
}
let PROSTUJ = true;
/** Tylko do testów/porównań: wyłącza obracanie wnętrza. */
export function ustawProstowanie(on: boolean) { PROSTUJ = on; }
function wyprostuj(rings: number[][], drzwi: { x: number; y: number }) {
  if (!PROSTUJ) return { rings, drzwiObr: drzwi };
  let a = katScian(rings[0]);
  if (a > 45) a -= 90;
  if (Math.abs(a) < 0.5) return { rings, drzwiObr: drzwi };
  const z = rings[0];
  let cx = 0, cy = 0;
  for (let i = 0; i < z.length; i += 2) { cx += z[i]; cy += z[i + 1]; }
  cx /= z.length / 2; cy /= z.length / 2;
  const t = (-a * Math.PI) / 180, c = Math.cos(t), sn = Math.sin(t);
  const obr = (x: number, y: number) => ({ x: cx + (x - cx) * c - (y - cy) * sn, y: cy + (x - cx) * sn + (y - cy) * c });
  const nowe = rings.map((r) => { const o: number[] = []; for (let i = 0; i < r.length; i += 2) { const p = obr(r[i], r[i + 1]); o.push(p.x, p.y); } return o; });
  // Skrzydło pod innym kątem może się po obrocie rozsypać na schodki i wypaść – wtedy zostaje bez obrotu.
  if (poleMaski(nowe) < 0.9 * poleMaski(rings)) return { rings, drzwiObr: drzwi };
  return { rings: nowe, drzwiObr: obr(drzwi.x, drzwi.y) };
}
/** Ile kratek podłogi zostanie z obrysu po usunięciu wypustek na 1 kratkę (jak w planDomu, bez limitów rozmiaru). */
function poleMaski(rings: number[][]) {
  const T = LOCH.kratka, k = DOM.powiekszenie, z = rings[0];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < z.length; i += 2) { x0 = Math.min(x0, z[i]); x1 = Math.max(x1, z[i]); y0 = Math.min(y0, z[i + 1]); y1 = Math.max(y1, z[i + 1]); }
  const w = Math.ceil(((x1 - x0) * k) / T) + 2, h = Math.ceil(((y1 - y0) * k) / T) + 2;
  if (w * h > 40000) return 1;
  const g = new Uint8Array(w * h);
  for (let ty = 1; ty < h - 1; ty++) for (let tx = 1; tx < w - 1; tx++) if (wObrysie(rings, x0 + ((tx - 0.5) * T) / k, y0 + ((ty - 0.5) * T) / k)) g[ty * w + tx] = 1;
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (g[i] && (g[i - 1] + g[i + 1] === 0 || g[i - w] + g[i + w] === 0)) g[i] = 0;
  }
  let n = 0;
  for (let i = 0; i < g.length; i++) n += g[i];
  return n;
}

export function planDomu(o: OpisDomu, seed: number, poziom: number): PlanLochu {
  const T = LOCH.kratka, Sc = LOCH.sciana;
  const surowe = o.rings.length && o.rings[0].length >= 6 ? o.rings : [[0, 0, 20, 0, 20, 14, 0, 14]];
  // Wnętrze obrócone tak, żeby główne ściany leżały równo z kratkami (bez schodków na domach pod kątem).
  const { rings, drzwiObr } = wyprostuj(surowe, o.drzwi);
  const zew = rings[0];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < zew.length; i += 2) { x0 = Math.min(x0, zew[i]); x1 = Math.max(x1, zew[i]); y0 = Math.min(y0, zew[i + 1]); y1 = Math.max(y1, zew[i + 1]); }
  // Powiększenie: ×3 (właściciel), ale nie mniej niż DOM.minBok i nie więcej niż DOM.maksBok kratek na bok.
  const bok = Math.max(1, Math.min(x1 - x0, y1 - y0)), dlugi = Math.max(1, x1 - x0, y1 - y0);
  let k = DOM.powiekszenie;
  k = Math.max(k, (DOM.minBok * T) / bok);
  k = Math.min(k, ((o.maksBok ?? DOM.maksBok) * T) / dlugi);
  const M = Sc + 2;
  const fw = Math.ceil(((x1 - x0) * k) / T), fh = Math.ceil(((y1 - y0) * k) / T);
  const w = fw + 2 * M, h = fh + 2 * M;
  /** Kratka planu → punkt mapy powierzchni (środek kratki). */
  const naMape = (tx: number, ty: number) => ({ x: x0 + ((tx - M + 0.5) * T) / k, y: y0 + ((ty - M + 0.5) * T) / k });
  const zMapy = (x: number, y: number) => ({ x: Math.floor(((x - x0) * k) / T) + M, y: Math.floor(((y - y0) * k) / T) + M });
  const obrys = new Uint8Array(w * h);
  for (let ty = M; ty < M + fh; ty++) for (let tx = M; tx < M + fw; tx++) {
    const p = naMape(tx, ty);
    if (wObrysie(rings, p.x, p.y)) obrys[ty * w + tx] = 1;
  }
  const at = (g: Uint8Array, x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : g[y * w + x]);
  // Wąskie wypustki (1 kratka): precz – nikt się tam nie zmieści.
  for (let pass = 0; pass < 2; pass++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!obrys[y * w + x]) continue;
    const poz = at(obrys, x - 1, y) + at(obrys, x + 1, y), pion = at(obrys, x, y - 1) + at(obrys, x, y + 1);
    if (poz === 0 || pion === 0) obrys[y * w + x] = 0;
  }
  // Pusty obrys (zdegenerowany kształt): prostokąt w środku.
  if (!obrys.some((v) => v)) for (let y = M; y < M + Math.max(6, fh); y++) for (let x = M; x < M + Math.max(6, fw); x++) if (x < w - M && y < h - M) obrys[y * w + x] = 1;

  // Kratki z zapasem (wokół same podłogi) – na schody.
  const zapas = (g: Uint8Array, x: number, y: number) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!at(g, x + dx, y + dy)) return false; return true; };
  const bfs = (g: Uint8Array, sx: number, sy: number) => {
    const d = new Int32Array(w * h).fill(-1);
    if (!at(g, sx, sy)) return d;
    const q = [sy * w + sx];
    d[q[0]] = 0;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], cx = c % w, cy = (c - cx) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (!at(g, nx, ny) || d[ny * w + nx] >= 0) continue;
        d[ny * w + nx] = d[c] + 1;
        q.push(ny * w + nx);
      }
    }
    return d;
  };
  const najblizsza = (g: Uint8Array, x: number, y: number, warunek: (x: number, y: number) => boolean = () => true) => {
    let best = { x: M, y: M }, bd = Infinity;
    for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
      if (!at(g, tx, ty) || !warunek(tx, ty)) continue;
      const d = (tx - x) ** 2 + (ty - y) ** 2;
      if (d < bd) { bd = d; best = { x: tx, y: ty }; }
    }
    return best;
  };

  // Drzwi z ulicy: kratka obrysu najbliższa drzwiom budynku (na brzegu – tam, gdzie wchodzi się z zewnątrz).
  const dz = zMapy(drzwiObr.x, drzwiObr.y);
  const drzwi = najblizsza(obrys, dz.x, dz.y, (x, y) => at(obrys, x, y - 1) === 1 || at(obrys, x, y + 1) === 1);
  // Klatka schodowa (to samo miejsce na każdym piętrze): K1 najdalej od drzwi z zapasem, K2 obok (3–5 kratek).
  const odDrzwi = bfs(obrys, drzwi.x, drzwi.y);
  let K1 = drzwi, kd = -1;
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const d = odDrzwi[ty * w + tx];
    if (d > kd && zapas(obrys, tx, ty) && Math.abs(tx - drzwi.x) + Math.abs(ty - drzwi.y) > 3) { kd = d; K1 = { x: tx, y: ty }; }
  }
  if (kd < 0) K1 = najblizsza(obrys, Math.round(M + fw / 2), Math.round(M + fh / 2));
  let K2 = K1, k2d = Infinity;
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const d = Math.abs(tx - K1.x) + Math.abs(ty - K1.y);
    if (d < 3 || !at(obrys, tx, ty) || odDrzwi[ty * w + tx] < 0) continue;
    const s = Math.abs(d - 4) + (ty !== K1.y ? 0.5 : 0) + (zapas(obrys, tx, ty) ? 0 : 3);
    if (s < k2d) { k2d = s; K2 = { x: tx, y: ty }; }
  }

  // To piętro: własne ściany działowe (ziarno piętra), te same zewnętrzne.
  const r = rng(hashLochu(`dom:${seed}:${poziom}`));
  const losuj = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const g = obrys.slice();
  type Prost = { x0: number; y0: number; x1: number; y1: number };
  const pokoje: Prost[] = [];
  const dziel = (p: Prost, glebia: number) => {
    const pw = p.x1 - p.x0, ph = p.y1 - p.y0;
    const pionowo = pw >= ph;
    const L = pionowo ? pw : ph;
    if (glebia > 8 || L <= DOM.pokojDo || L < 9) { pokoje.push(p); return; }
    const c = (pionowo ? p.x0 : p.y0) + losuj(4, L - 5);
    // Ściana 1 kratka grubości z drzwiami 2 kratki szerokości (tam, gdzie po obu stronach jest podłoga).
    const drzwiMozliwe: number[] = [];
    const [a0, a1] = pionowo ? [p.y0, p.y1] : [p.x0, p.x1];
    for (let t = a0; t < a1 - 1; t++) {
      const ok = (u: number) => pionowo ? at(obrys, c - 1, u) && at(obrys, c + 1, u) && at(obrys, c, u) : at(obrys, u, c - 1) && at(obrys, u, c + 1) && at(obrys, u, c);
      if (ok(t) && ok(t + 1)) drzwiMozliwe.push(t);
    }
    if (!drzwiMozliwe.length) { pokoje.push(p); return; }
    const d0 = drzwiMozliwe[Math.floor(r() * drzwiMozliwe.length)];
    for (let t = a0; t < a1; t++) {
      if (t === d0 || t === d0 + 1) continue;
      if (pionowo) g[t * w + c] = 0; else g[c * w + t] = 0;
    }
    if (pionowo) { dziel({ x0: p.x0, y0: p.y0, x1: c, y1: p.y1 }, glebia + 1); dziel({ x0: c + 1, y0: p.y0, x1: p.x1, y1: p.y1 }, glebia + 1); }
    else { dziel({ x0: p.x0, y0: p.y0, x1: p.x1, y1: c }, glebia + 1); dziel({ x0: p.x0, y0: c + 1, x1: p.x1, y1: p.y1 }, glebia + 1); }
  };
  dziel({ x0: M, y0: M, x1: M + fw, y1: M + fh }, 0);

  // Miejsca schodów tego piętra.
  const pod = (q: { x: number; y: number }) => q;
  const A = (n: number) => (n % 2 === 1 ? K2 : K1); // schody z piętra n na n+1
  const schody = poziom === 1 ? pod(drzwi) : poziom === 0 ? pod(K1) : pod(A(poziom - 1));
  const zejscie = poziom >= 1 && poziom < o.pieter ? pod(A(poziom)) : null;
  const piwnica = poziom === 1 && o.piwnica ? pod(K1) : null;
  // Wokół schodów i drzwi bez ścian działowych (przejście zawsze wolne).
  for (const q of [schody, zejscie, piwnica]) if (q) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(obrys, q.x + dx, q.y + dy)) g[(q.y + dy) * w + q.x + dx] = 1;
  // Schody na inne piętra muszą być osiągalne: gdy ściany działowe je odcięły, przebij przejście najkrótszą drogą po obrysie.
  let odSchodow = bfs(g, schody.x, schody.y);
  for (const q of [zejscie, piwnica]) {
    if (!q || odSchodow[q.y * w + q.x] >= 0) continue;
    const d = bfs(obrys, schody.x, schody.y);
    let c = { ...q };
    for (let n = 0; n < w * h && d[c.y * w + c.x] > 0; n++) {
      g[c.y * w + c.x] = 1;
      const nast = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy })).find((v) => at(obrys, v.x, v.y) && d[v.y * w + v.x] === d[c.y * w + c.x] - 1);
      if (!nast) break;
      c = nast;
    }
    odSchodow = bfs(g, schody.x, schody.y);
  }
  // Ściany działowe potrafią odgrodzić kawałek domu bez drzwi: przebij w nich przejście (2 kratki, gdzie się da).
  for (let proba = 0; proba < 60; proba++) {
    let otwarta = -1;
    for (let i = 0; i < w * h && otwarta < 0; i++) {
      if (!obrys[i] || g[i]) continue;
      const x = i % w, y = (i - x) / w;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const a = (y - dy) * w + x - dx, b = (y + dy) * w + x + dx;
        if (!at(g, x - dx, y - dy) || !at(g, x + dx, y + dy)) continue;
        if ((odSchodow[a] >= 0) !== (odSchodow[b] >= 0)) { otwarta = i; break; }
      }
    }
    if (otwarta < 0) break;
    g[otwarta] = 1;
    const x = otwarta % w, y = (otwarta - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = (y + dy) * w + x + dx;
      if (at(obrys, x + dx, y + dy) && !g[n]) {
        const pion = dx === 0;
        const ok = pion ? at(g, x + dx - 1, y + dy) && at(g, x + dx + 1, y + dy) : at(g, x + dx, y + dy - 1) && at(g, x + dx, y + dy + 1);
        if (ok) { g[n] = 1; break; }
      }
    }
    odSchodow = bfs(g, schody.x, schody.y);
  }
  // Start: dwie kratki od schodów w głąb.
  let start = schody;
  { let bd = Infinity; for (let i = 0; i < w * h; i++) { const d = odSchodow[i]; if (d < 0) continue; const s = Math.abs(d - 2); if (s < bd) { bd = s; start = { x: i % w, y: Math.floor(i / w) }; } } }
  // Kawałki odcięte od schodów (obrys i ściany działowe je odgrodziły): skała.
  for (let i = 0; i < w * h; i++) if (g[i] && odSchodow[i] < 0) g[i] = 0;
  const maxD = Math.max(1, ...Array.from(odSchodow).filter((d) => d >= 0));

  // Komnaty = pokoje (ich dostępna podłoga).
  const komnaty: Komnata[] = [];
  for (const p of pokoje) {
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity, n = 0, sd = 0;
    for (let ty = p.y0; ty < p.y1; ty++) for (let tx = p.x0; tx < p.x1; tx++) {
      if (!at(g, tx, ty)) continue;
      n++; sd += odSchodow[ty * w + tx];
      bx0 = Math.min(bx0, tx); by0 = Math.min(by0, ty); bx1 = Math.max(bx1, tx + 1); by1 = Math.max(by1, ty + 1);
    }
    if (!n) continue;
    const c = najblizsza(g, (bx0 + bx1) / 2, (by0 + by1) / 2, (tx, ty) => tx >= p.x0 && tx < p.x1 && ty >= p.y0 && ty < p.y1);
    komnaty.push({ x0: bx0, y0: by0, x1: bx1, y1: by1, cx: c.x, cy: c.y, glebokosc: sd / n / maxD, wejscie: false, skarb: false, duza: n >= 9 });
  }
  const wKomnacie = (k: Komnata, q: { x: number; y: number }) => q.x >= k.x0 && q.x < k.x1 && q.y >= k.y0 && q.y < k.y1;
  const wej = komnaty.find((k) => wKomnacie(k, start));
  // Wejście ma swoją komnatę tylko, gdy jest więcej pokoi (jednoizbowa chałupa: lokatorzy w tej jednej izbie).
  if (wej && komnaty.length > 1) wej.wejscie = true;
  // Skrzynia: najdalsza kratka od schodów z zapasem; skarb = jej pokój.
  let skrzynia = start, sd = -1;
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const d = odSchodow[ty * w + tx];
    if (d <= sd || !at(g, tx, ty - 1) && !at(g, tx, ty + 1)) continue;
    if ([zejscie, piwnica].some((q) => q && Math.abs(q.x - tx) <= 2 && Math.abs(q.y - ty) <= 2)) continue;
    sd = d; skrzynia = { x: tx, y: ty };
  }
  const skarbK = komnaty.find((k) => wKomnacie(k, skrzynia)) ?? komnaty[komnaty.length - 1];
  if (skarbK) { skarbK.skarb = true; skarbK.duza = true; if (komnaty.length === 1) skarbK.wejscie = false; }
  const maSkrzynie = poziom === pietroSkrzyni(o);

  // Lampy na północnych ścianach pokoi, graty na podłodze.
  const pochodnie: { x: number; y: number }[] = [];
  for (const k of komnaty) {
    if (!k.duza) continue;
    for (let x = k.x0 + 1 + (k.cx % 2); x < k.x1 - 1; x += LOCH.pochodniaCo) {
      const y = k.y0 - 1;
      if (!at(g, x, y) && at(g, x, y + 1) && Math.abs(x - schody.x) > 1 && Math.abs(x - skrzynia.x) > 1) pochodnie.push({ x, y });
    }
  }
  const ozdoby: PlanLochu['ozdoby'] = [];
  const zajete = [schody, start, zejscie, piwnica, maSkrzynie ? skrzynia : null];
  const wolne = (x: number, y: number) => at(g, x, y) && !zajete.some((q) => q && Math.abs(q.x - x) <= 1 && Math.abs(q.y - y) <= 2) && !ozdoby.some((q) => Math.abs(q.x - x) < 2 && Math.abs(q.y - y) < 2);
  // Wygląd domu (ten sam na każdym piętrze): ściany z desek albo cegły, ile steampunku.
  const { sciany, steampunk } = wygladDomu(seed);
  type Ozdoba = PlanLochu['ozdoby'][number]['co'];
  const lista: Ozdoba[] = [
    ...(o.frakcja === 'bandyci' ? ['beczka', 'skrzynka', 'beczka', 'worki', 'swiece', 'kosci', 'lancuch', 'stol'] as const : ['gruz', 'swiece', 'skrzynka', 'kaluza', 'kosci', 'gruz', 'worki'] as const),
    'regal', 'stol', 'beczka', 'skrzynka', 'krata',
    ...(steampunk >= 1 ? ['rury', 'rury', 'krata', 'beczka'] as const : []),
    ...(steampunk >= 2 ? ['kociol', 'zebatka', 'rury', 'kociol', 'zebatka'] as const : []),
  ];
  for (const k of komnaty) {
    if (r() < 0.5) ozdoby.push({ x: k.x0, y: k.y0, co: 'pajeczyna', r: r() });
    const ile = losuj(2, Math.max(2, Math.min(9, Math.round((k.x1 - k.x0) * (k.y1 - k.y0) / 14))));
    for (let i = 0; i < ile; i++) {
      const x = losuj(k.x0, k.x1 - 1), y = losuj(k.y0, k.y1 - 1);
      const co = lista[Math.floor(r() * lista.length)];
      // Regał i kocioł stoją pod ścianą (górny rząd pokoju), reszta gdziekolwiek.
      const yy = co === 'regal' || co === 'kociol' ? k.y0 + 1 : y;
      if (wolne(x, yy)) ozdoby.push({ x, y: yy, co, r: r() });
    }
  }
  const rodzaj: RodzajLochu = 'dom';
  return {
    rodzaj, seed, w, h, T, siatka: g, komnaty, schody, start, skrzynia, sciany: scianyPlanu(g, w, h, Sc), pochodnie, ozdoby,
    poziom, normalne: o.pieter, ukryty: false, ukrytyPoziom: false, maSkrzynie, zejscie, ukryte: null, skala: 'zwykly', zyly: [],
    piwnica, klasa: klasaPietra(o.klasa, poziom), dom: { frakcja: o.frakcja, pieter: o.pieter, maPiwnice: o.piwnica, sciany, steampunk },
  };
}
