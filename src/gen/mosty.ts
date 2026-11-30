// Mosty i wiadukty rysowane kodem (właściciel, 30.11.2026: „mosty czy wiadukty warto pokazać wyraźniej – mogą być
// kamienne, drewniane, liany w dżunglach; na wsi nie ma potrzeby robić gigantycznych skrzyżowań”).
// Pomost idzie wzdłuż linii drogi oznaczonej w OSM jako most: nawierzchnia w poprzek/wzdłuż (płyty, deski, deski
// z przerwami), balustrady po obu stronach, cień na tym, co pod spodem (woda, droga), filary w wodzie.
import { type Obraz, hex, hash, mieszaj, skladowe, rgb, alfa, OBRYS } from './wspolne';

export type StylMostu = 'kamien' | 'drewno' | 'liny' | 'wiszacy';
/** Most w px generatora (współrzędne świata): łamana, szerokość pomostu, styl. */
export interface Most { pts: number[]; w: number; styl: StylMostu; seed: number; /** village: drawn only over water */ wies?: boolean }

const KAMIEN = ['#d8d2c4', '#bdb6a6', '#a39b8b', '#857d6f', '#655e54'].map(hex);
const DREWNO = ['#c99a62', '#a87a48', '#8a6036', '#6a4626', '#4a3020'].map(hex);
const LINA = ['#d9c08a', '#b39a64', '#7d6a40'].map(hex);
const LIANA = ['#6fae4a', '#4f8a36', '#356626'].map(hex);
const STAL = ['#b9c2c8', '#8d989f', '#66717a', '#47505a', '#2e343c'].map(hex);
const MOSIADZ_M = ['#f1d27a', '#c99a3e', '#8a6224'].map(hex);

function przyciemnij(c: number, t: number) {
  const [r, g, b] = skladowe(c);
  return rgb(r * (1 - t) + 18 * t, g * (1 - t) + 16 * t, b * (1 - t) + 34 * t, alfa(c));
}

/** Najbliższy punkt łamanej: odległość, położenie wzdłuż (px od początku) i strona (+ po lewej od kierunku). */
function rzut(pts: number[], dl: number[], x: number, y: number) {
  let best = Infinity, s = 0, strona = 1, nx = 0, ny = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], ay = pts[i + 1], bx = pts[i + 2], by = pts[i + 3];
    const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / L2));
    const px = ax + vx * t, py = ay + vy * t, d = Math.hypot(x - px, y - py);
    if (d < best) {
      best = d; const L = Math.sqrt(L2); s = dl[i / 2] + t * L;
      const cr = vx * (y - ay) - vy * (x - ax); strona = cr >= 0 ? 1 : -1;
      nx = -vy / L; ny = vx / L;
    }
  }
  return { d: best, s, strona, nx, ny };
}

/**
 * Maluje most na kawałku `o` (lewy górny róg X0, Y0 w px generatora). `woda(x, y)` mówi, czy pod spodem jest woda
 * (filary tylko w wodzie). Kolejność: cień → filary → pomost → balustrady → obwódka.
 */
export function malujMost(o: Obraz, m: Most, X0: number, Y0: number, woda: (x: number, y: number) => boolean) {
  const pts = m.pts;
  if (pts.length < 4) return;
  const dl = [0];
  for (let i = 0; i + 3 < pts.length; i += 2) dl.push(dl[dl.length - 1] + Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]));
  const dlug = dl[dl.length - 1];
  const pol = m.w / 2, por = m.styl === 'liny' ? 1.5 : 2.2; // pół szerokości pomostu, grubość balustrady
  const zas = pol + por + 1;
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (let i = 0; i < pts.length; i += 2) { a = Math.min(a, pts[i]); b = Math.min(b, pts[i + 1]); c = Math.max(c, pts[i]); d = Math.max(d, pts[i + 1]); }
  // Wiszący: przęsła co ~56 px (nisko podwieszony, częste pylony), tyle samo przęseł na całej długości.
  const przeslo = dlug / Math.max(1, Math.round(dlug / 56));
  const CX = 4, CY = 7; // cień na SE (światło z NW, pomost nad ziemią)
  const x0 = Math.max(X0, Math.floor(a - zas)), y0 = Math.max(Y0, Math.floor(b - zas));
  const x1 = Math.min(X0 + o.w - 1, Math.ceil(c + zas + CX)), y1 = Math.min(Y0 + o.h - 1, Math.ceil(d + zas + CY));
  if (x0 > x1 || y0 > y1) return;
  const W = x1 - x0 + 1, H = y1 - y0 + 1;
  // Klasy pikseli: 1 pomost, 2 balustrada; plus s i strona do wzorów.
  const kl = new Uint8Array(W * H), sv = new Float32Array(W * H), tv = new Float32Array(W * H);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const r = rzut(pts, dl, x + 0.5, y + 0.5);
    // Końce mostu ucięte prosto (bez okrągłych czap), z małym zapasem na przyczółek.
    if (r.s <= 0.01 || r.s >= dlug - 0.01) continue;
    const q = (y - y0) * W + (x - x0);
    if (r.d <= pol) kl[q] = 1; else if (r.d <= pol + por) kl[q] = 2; else continue;
    sv[q] = r.s; tv[q] = r.d * r.strona;
  }
  const k = (x: number, y: number) => (x < x0 || y < y0 || x > x1 || y > y1 ? 0 : kl[(y - y0) * W + (x - x0)]);
  const ustaw = (x: number, y: number, col: number) => { const i = (y - Y0) * o.w + (x - X0); if (i >= 0 && i < o.px.length) o.px[i] = col; };
  const wez = (x: number, y: number) => o.px[(y - Y0) * o.w + (x - X0)];

  // Cień pod mostem (gęsty na wodzie i drodze, rozproszony brzeg).
  if (m.styl !== 'liny') for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (k(x, y)) continue;
    if (k(x - CX, y - CY) || k(x - CX + 1, y - CY + 2) || k(x - 2, y - 3)) ustaw(x, y, przyciemnij(wez(x, y), woda(x, y) ? 0.42 : 0.34));
  }
  // Filary w wodzie (kamień: łuki co ~34 px, drewno: pale co ~16 px), pod południową krawędzią pomostu.
  if (m.styl !== 'liny') {
    const co = m.styl === 'kamien' ? 34 : m.styl === 'wiszacy' ? przeslo : 16;
    for (let s = m.styl === 'wiszacy' ? przeslo : co / 2 + (m.seed % 7); s < dlug - 4; s += co) {
      let i = 0; while (i + 1 < dl.length - 1 && dl[i + 1] < s) i++;
      const t = (s - dl[i]) / Math.max(1e-6, dl[i + 1] - dl[i]);
      const cx = Math.round(pts[i * 2] + (pts[i * 2 + 2] - pts[i * 2]) * t), cy = Math.round(pts[i * 2 + 1] + (pts[i * 2 + 3] - pts[i * 2 + 1]) * t);
      const sz = m.styl === 'drewno' ? 1 : 3;
      for (let dx = -sz; dx <= sz; dx++) {
        const x = cx + dx;
        let ye = cy; while (ye < y1 + 1 && k(x, ye + 1)) ye++;
        for (let j = 1; j <= (m.styl === 'kamien' ? 6 : 5); j++) {
          const y = ye + j;
          if (x < x0 || y < y0 || x > x1 || y > y1 || !woda(x, y)) break;
          const col = m.styl === 'wiszacy' ? STAL[dx === -sz ? 1 : dx === sz ? 4 : 2] : m.styl === 'kamien' ? KAMIEN[dx === -sz ? 1 : dx === sz ? 4 : j > 4 ? 3 : 2] : DREWNO[dx < 0 ? 2 : 3];
          ustaw(x, y, j === 1 ? przyciemnij(col, 0.35) : col);
        }
      }
    }
  }
  // Pomost.
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const q = (y - y0) * W + (x - x0);
    if (kl[q] !== 1) continue;
    // Kamienny i wiszący: nawierzchnia zostaje taka jak droga (właściciel: „nie licuje się z drogą – dodaj tylko boczki”).
    if (m.styl === 'kamien' || m.styl === 'wiszacy') continue;
    const s = sv[q], t = tv[q];
    let col: number;
    {
      // Deski w poprzek: 3 px wzdłuż, szpara co deskę; w moście linowym co trzecia deska brakuje.
      const nr = Math.floor(s / 3), wDesce = s - nr * 3;
      const brak = m.styl === 'liny' && hash(nr, 1, m.seed) < 0.18;
      if (brak) continue; // przez dziurę widać to, co pod mostem
      const szpara = wDesce < 0.7;
      const ton = hash(nr, 7, m.seed);
      col = szpara ? DREWNO[4] : DREWNO[ton < 0.3 ? 0 : ton < 0.75 ? 1 : 2];
      if (!szpara && Math.abs(Math.abs(t) - pol * 0.55) < 0.5 && m.styl === 'drewno') col = DREWNO[3]; // gwoździe/legary
    }
    // Światło z NW: krawędź pomostu od strony światła jaśniejsza.
    if (!k(x - 1, y - 1) || !k(x, y - 1)) col = mieszaj(col, hex('#ffffff'), 0.18);
    ustaw(x, y, col);
  }
  // Balustrady.
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const q = (y - y0) * W + (x - x0);
    if (kl[q] !== 2) continue;
    const s = sv[q];
    let col: number;
    if (m.styl === 'kamien') {
      const slupek = (s % 12) < 2.2;
      col = KAMIEN[!k(x, y - 1) ? 0 : slupek ? 1 : 2];
      if (!k(x, y + 1)) col = KAMIEN[4];
    } else if (m.styl === 'wiszacy') {
      // Stalowy dźwigar z nitami i mosiężną poręczą od strony światła.
      col = !k(x, y - 1) ? MOSIADZ_M[1] : STAL[(s % 4) < 1 ? 1 : 2];
      if (!k(x, y + 1)) col = STAL[4];
    } else if (m.styl === 'drewno') {
      const slupek = (s % 8) < 1.6;
      col = slupek ? DREWNO[3] : DREWNO[!k(x, y - 1) ? 0 : 1];
      if (!k(x, y + 1)) col = DREWNO[4];
    } else {
      // Liny z lianami: jasna lina, co kawałek liść.
      col = hash(x, y, m.seed + 3) < 0.28 ? LIANA[hash(y, x, m.seed) < 0.5 ? 0 : 1] : LINA[(s % 10) < 1.5 ? 2 : 0];
    }
    ustaw(x, y, col);
  }
  // Obwódka atramentem wokół mostu.
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (k(x, y)) continue;
    if (k(x - 1, y) || k(x + 1, y) || k(x, y - 1) || k(x, y + 1)) {
      // Na końcach (przyczółki) obwódka tylko w poprzek – nie odcinać drogi od mostu.
      const r = rzut(pts, dl, x + 0.5, y + 0.5);
      if (r.d <= pol + 0.3 && (r.s <= 0.6 || r.s >= dlug - 0.6)) continue;
      ustaw(x, y, m.styl === 'liny' ? mieszaj(OBRYS, wez(x, y), 0.4) : OBRYS);
    }
  }
  if (m.styl === 'wiszacy') nadMostem(o, m, pts, dl, dlug, pol + por - 0.5, przeslo, X0, Y0);
}

/** Wiszący most: pylony na obu brzegach pomostu co przęsło, liny nośne zwisające nisko między nimi i wieszaki.
 *  Wysokość h rysowana jak ściany budynków: punkt (x, y) na wysokości h → (x − 0.35·h, y − h). */
function nadMostem(o: Obraz, m: Most, pts: number[], dl: number[], dlug: number, bok: number, przeslo: number, X0: number, Y0: number) {
  const SKOS = 0.35, HP = 22, HMIN = 7; // wysokość pylonu i najniższy punkt liny (px generatora)
  const ustaw = (x: number, y: number, col: number) => {
    const xi = Math.round(x), yi = Math.round(y);
    if (xi < X0 || yi < Y0 || xi >= X0 + o.w || yi >= Y0 + o.h) return;
    o.px[(yi - Y0) * o.w + (xi - X0)] = col;
  };
  const punkt = (s: number) => {
    let i = 0; while (i + 1 < dl.length - 1 && dl[i + 1] < s) i++;
    const L = Math.max(1e-6, dl[i + 1] - dl[i]), t = (s - dl[i]) / L;
    const ax = pts[i * 2], ay = pts[i * 2 + 1], vx = pts[i * 2 + 2] - ax, vy = pts[i * 2 + 3] - ay;
    return { x: ax + vx * t, y: ay + vy * t, nx: -vy / L, ny: vx / L };
  };
  const wys = (s: number) => { // lina: przy pylonie HP, w środku przęsła HMIN (parabola)
    const u = (s % przeslo) / przeslo;
    return HMIN + (HP - 2 - HMIN) * (2 * u - 1) ** 2;
  };
  const strony = [-1, 1].sort((a, b) => { const p = punkt(dlug / 2); return (p.y + p.ny * bok * a) - (p.y + p.ny * bok * b); }); // dalsza (północna) najpierw
  for (const st of strony) {
    const brzeg = (s: number) => { const p = punkt(s); return { x: p.x + p.nx * bok * st, y: p.y + p.ny * bok * st }; };
    // Wieszaki co 5 px, potem lina (gruba 2 px: ciemna i jasna od światła).
    for (let s = 2; s < dlug - 2; s += 5) {
      const b = brzeg(s), h = wys(s);
      for (let z = 0; z <= h; z += 0.5) ustaw(b.x - SKOS * z, b.y - z, STAL[(Math.round(s / 5) & 1) ? 1 : 0]);
    }
    let poprz: { x: number; y: number } | null = null;
    for (let s = 0; s <= dlug; s += 0.5) {
      const b = brzeg(s), h = wys(s) + (s < 1 || s > dlug - 1 ? 0 : 0);
      const q = { x: b.x - SKOS * h, y: b.y - h };
      ustaw(q.x, q.y, STAL[3]); ustaw(q.x, q.y - 1, STAL[0]);
      poprz = q;
    }
    void poprz;
    // Pylony: na obu końcach i co przęsło – stalowa kratownica 3 px z mosiężną głowicą.
    for (let s = 0; s <= dlug + 0.01; s += przeslo) {
      const b = brzeg(Math.min(dlug - 0.5, Math.max(0.5, s)));
      for (let z = 0; z <= HP; z += 0.5) {
        const x = b.x - SKOS * z, y = b.y - z;
        ustaw(x - 1.5, y, OBRYS); ustaw(x + 1.5, y, OBRYS);
        ustaw(x - 0.5, y, STAL[(Math.round(z) % 4) < 1 ? 0 : 1]); ustaw(x + 0.5, y, STAL[(Math.round(z * 2) % 7) < 1 ? 1 : 3]);
      }
      const g = { x: b.x - SKOS * HP, y: b.y - HP };
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 0; j++) ustaw(g.x + i, g.y + j, Math.abs(i) === 2 || j === -2 ? OBRYS : MOSIADZ_M[i < 0 ? 0 : 1]);
      ustaw(g.x, g.y - 1, MOSIADZ_M[0]);
    }
  }
  void m;
}

/** Styl mostu: dżungla (Afryka, Ameryka Łacińska, Azja w tropikach) poza miastem – linowy z lianami; ścieżki,
 *  wsie i północ – drewniany; reszta – kamienny. */
export function stylMostu(region: string, lat: number, kind: string, zabudowa: number, dlugM = 0): StylMostu {
  const sciezka = kind === 'path' || kind === 'track' || kind === 'steps' || kind === 'footway' || kind === 'cycleway';
  const tropik = Math.abs(lat) < 23.5 && (region === 'afryka' || region === 'ameryka_lacinska' || region === 'azja');
  if (tropik && (sciezka || zabudowa < 0.3)) return 'liny';
  if (sciezka || zabudowa < 0.3 || (region === 'polnoc' && zabudowa < 0.6)) return 'drewno';
  // Duże mosty (≥ 120 m na drodze dla wozów) – wiszące, z lekkim industrialem (właściciel, 30.11.2026).
  if (dlugM >= 120 && (kind === 'major' || kind === 'medium' || kind === 'minor')) return 'wiszacy';
  return 'kamien';
}
