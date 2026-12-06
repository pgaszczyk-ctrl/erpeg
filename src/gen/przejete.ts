// Wygląd przejętego budynku (właściciel, 6 Dec 2026: „mroczniejsze, wybite okna, brud dookoła”): wszystko kodem,
// w rzucie i palecie generatora. Okna, sadza i dziury w dachu – w budynek() (gen/budynki.ts); brud na ziemi –
// w kawałku mapy przed budynkami (map/ziemia09.ts).
import { type Obraz, hex, hash, mieszaj, OBRYS } from './wspolne';

/** Co budynek dostaje od okupanta (z content/przejete.ts FRAKCJE, przekazane do workera jako zwykłe liczby). */
export interface Zaniedbanie {
  frakcja: string;
  deski: number;
  zar: number;
  ton: string;
}

const WNETRZE = ['#100c12', '#1a1418'].map(hex);
const SZKLO = ['#2a3450', '#56709a', '#8aa2c0'].map(hex);
const DESKI = ['#3a2a1c', '#5a4028', '#6e5232', '#2a1e14'].map(hex);
const ZAR = ['#3a1a10', '#6a2e14', '#a85a24'].map(hex);
const KROKIEW = ['#2e2018', '#4a3424'].map(hex);

/**
 * Szyba okna zajętego budynku: (u, v) piksel w oknie ww × wh, `nr`/`f` numer okna i poziomu.
 * Zabite deskami (poziome, krzywo przybite) albo wybite: ciemne wnętrze, odłamki szkła przy ramie, czasem żar w środku.
 */
export function oknoPrzejete(u: number, v: number, ww: number, wh: number, nr: number, f: number, seed: number, z: Zaniedbanie, noc: boolean) {
  if (hash(nr, f, seed + 71) < z.deski) {
    const krzywo = hash(nr, f, seed + 72) < 0.5 ? 1 : 0;
    const rzad = Math.floor((v + (krzywo && u > ww / 2 ? 1 : 0)) / 2);
    if ((v + (krzywo && u > ww / 2 ? 1 : 0)) % 2 === 1 && hash(nr, rzad, seed + 74) < 0.5) return WNETRZE[0]; // szpara między deskami
    if (u === 1 && rzad % 2 === 0) return OBRYS; // gwóźdź
    return DESKI[(rzad + nr) % 3];
  }
  // Wybite: odłamki zostają przy ramie, w rogach.
  const odRamy = Math.min(u, v, ww - 1 - u, wh - 1 - v);
  if (odRamy <= 1 && hash(u + nr * 7, v + f * 5, seed + 75) < 0.45 - odRamy * 0.2) return SZKLO[hash(u, v, seed + 76) < 0.3 ? 2 : u + v < ww ? 1 : 0];
  if (hash(nr, f, seed + 73) < z.zar) {
    const d = Math.hypot(u - (ww - 1) / 2, v - wh * 0.3) / Math.max(ww, wh);
    return d < 0.22 ? ZAR[noc ? 2 : 1] : d < 0.42 ? ZAR[noc ? 1 : 0] : WNETRZE[1];
  }
  return WNETRZE[(u + v + nr) % 5 === 0 ? 1 : 0];
}

/** Sadza na ścianie: smugi spływające spod okapu i nad oknami (współrzędne ściany: wzdłuż, wysokość nad ziemią). */
export function sadza(c: number, along: number, hh: number, H: number, krawedz: number, seed: number) {
  const pas = Math.floor((along + krawedz * 17) / 3);
  const dl = H * (0.25 + 0.6 * hash(pas, 5, seed + 81));
  if (hash(pas, 3, seed + 80) < 0.42 && hh > H - dl) return mieszaj(c, OBRYS, 0.35 * ((hh - (H - dl)) / dl) + 0.15);
  // Zacieki od ziemi (wilgoć, błoto) i brud przy cokole.
  if (hh < 3 + 2 * hash(Math.floor(along / 2), 9, seed + 82)) return mieszaj(c, hex('#2a2218'), 0.4);
  return c;
}

/**
 * Dach zajętego budynku: kilka nieregularnych dziur (kratka 16 px, ok. co piąta), brzeg z połamanych dachówek, w środku
 * ciemne wnętrze i krokwie; do tego ciemne zacieki mchu/sadzy w łatach. Zwraca kolor albo 0 (zostaje dach).
 */
export function dziuraWDachu(x: number, y: number, d: number, seed: number, c: number): number {
  if (d < 2.5) return c;
  const K = 16, gx = Math.floor(x / K), gy = Math.floor(y / K);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = gx + i, cy = gy + j;
    if (hash(cx, cy, seed + 90) > 0.2) continue;
    const sx = cx * K + K * hash(cx, cy, seed + 91), sy = cy * K + K * hash(cx, cy, seed + 92), r = 3 + 4.5 * hash(cx, cy, seed + 93);
    const kat = Math.atan2(y - sy, x - sx);
    // Postrzępiony obrys: promień zmienia się z kątem (trzy fale o losowych fazach).
    const rr = r * (1 + 0.28 * Math.sin(kat * 3 + 6 * hash(cx, cy, seed + 95)) + 0.18 * Math.sin(kat * 5 + 6 * hash(cx, cy, seed + 96)));
    const dd = Math.hypot(x - sx, (y - sy) * 1.15) + (hash(x, y, seed + 94) - 0.5) * 1.2;
    if (dd > rr + 1.2) continue;
    if (dd > rr) return mieszaj(c, OBRYS, 0.55); // połamany brzeg pokrycia
    const krokiew = (Math.floor(x + y * 0.35) % 4 + 4) % 4 === 0;
    return krokiew ? KROKIEW[dd < rr - 1 ? 1 : 0] : WNETRZE[(x + y) % 7 === 0 ? 1 : 0];
  }
  const n = hash(x >> 2, y >> 2, seed + 97) * 0.65 + hash(x, y, seed + 98) * 0.35;
  if (n < 0.16) return mieszaj(c, hash(x >> 3, y >> 3, seed + 99) < 0.5 ? hex('#22301c') : OBRYS, 0.4); // mech / sadza
  return c;
}

/** Cały obraz budynku wpada w ciemny ton okupanta (bez przezroczystych pikseli). */
export function przyciemnij(o: Obraz, z: Zaniedbanie) {
  const t = hex(z.ton);
  for (let k = 0; k < o.px.length; k++) {
    const c = o.px[k];
    if (!(c >>> 24)) continue;
    // Najpierw szarzej (kolory wyblakłe, brudne), potem w ciemny ton okupanta.
    const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255, l = (r * 3 + g * 6 + b) / 10;
    const sz = (v: number) => Math.round(v + (l - v) * 0.4);
    const szary = ((c & 0xff000000) | (sz(b) << 16) | (sz(g) << 8) | sz(r)) >>> 0;
    o.px[k] = ((c & 0xff000000) | (mieszaj(szary, t, 0.45) & 0xffffff)) >>> 0;
  }
}

// ------------------------------------------------------------------------- brud wokół budynku (na ziemi)

const BLOTO = ['#3a3024', '#4a3c2c', '#2c2620'].map(hex);
const POPIOL = ['#4a4646', '#6a6460', '#2e2a2a'].map(hex);
const SMIECI = ['#8a7a5a', '#a89a78', '#5a6a4a', '#7a3a2a', '#c8c0a8'].map(hex);
const MIEDZ = ['#5a2e18', '#8a4a26', '#b8683a'].map(hex);

/**
 * Brud dookoła zajętego budynku: ciemne błoto/popiół w łatach (gęściej przy ścianie), gruz, śmieci, deski, a u chochlików
 * popiół i ścinki miedzi, u bandytów skrzynki i beczki. `odl(x, y)` = odległość od ściany (px generatora, ≤ 0 w środku),
 * `mozna(x, y)` = czy to ziemia, na której wolno brudzić (nie woda).
 */
export function brudWokol(o: Obraz, X0: number, Y0: number, ramka: [number, number, number, number], R: number, z: Zaniedbanie, seed: number, odl: (x: number, y: number) => number, mozna: (x: number, y: number) => boolean) {
  const [a, b, c, d] = ramka;
  const xa = Math.max(X0, Math.floor(a - R)), xb = Math.min(X0 + o.w - 1, Math.ceil(c + R));
  const ya = Math.max(Y0, Math.floor(b - R)), yb = Math.min(Y0 + o.h - 1, Math.ceil(d + R));
  if (xa > xb || ya > yb) return;
  const chochliki = z.frakcja === 'chochliki';
  const LATA = chochliki ? POPIOL : BLOTO;
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    const dist = odl(x, y);
    if (dist <= 0 || dist > R || !mozna(x, y)) continue;
    const k = (y - Y0) * o.w + (x - X0);
    const blisko = 1 - dist / R;
    // Łaty: szum z dwóch skal (świat, więc bez szwów między kawałkami).
    const n = hash(x >> 3, y >> 3, seed + 101) * 0.45 + hash(x >> 2, y >> 2, seed + 102) * 0.4 + hash(x, y, seed + 106) * 0.15;
    if (n < 0.25 + blisko * 0.85) o.px[k] = mieszaj(o.px[k], LATA[hash(x, y, seed + 105) < 0.2 ? 2 : n < blisko * 0.6 ? 0 : 1], 0.6 + blisko * 0.35);
    // Drobny gruz i śmieci: pojedyncze piksele, gęściej przy ścianie.
    const r = hash(x, y, seed + 103);
    if (r < 0.025 * blisko) o.px[k] = SMIECI[Math.floor(hash(x, y, seed + 104) * SMIECI.length)];
    else if (r < 0.05 * blisko) o.px[k] = mieszaj(o.px[k], OBRYS, 0.6);
  }
  // Większe rzeczy na kratce 10 px: deska, kupka gruzu, a do tego skrzynka/beczka (bandyci) albo ścinki miedzi (chochliki).
  const K = 13;
  for (let gy = Math.floor(ya / K); gy <= Math.floor(yb / K); gy++) for (let gx = Math.floor(xa / K); gx <= Math.floor(xb / K); gx++) {
    const h = hash(gx, gy, seed + 110);
    if (h > 0.4) continue;
    const x = gx * K + Math.floor(hash(gx, gy, seed + 111) * K), y = gy * K + Math.floor(hash(gx, gy, seed + 112) * K);
    const dist = odl(x, y);
    if (dist < 2 || dist > R * 0.85 || !mozna(x, y)) continue;
    const put = (px: number, py: number, kol: number) => { if (px >= X0 && py >= Y0 && px < X0 + o.w && py < Y0 + o.h && odl(px, py) > 0) o.px[(py - Y0) * o.w + (px - X0)] = kol; };
    const rodzaj = Math.floor(hash(gx, gy, seed + 113) * 4);
    if (rodzaj === 0) { // deska
      const dl = 5 + Math.floor(hash(gx, gy, seed + 114) * 4), pion = hash(gx, gy, seed + 115) < 0.4;
      for (let t = 0; t < dl; t++) { put(x + (pion ? 0 : t), y + (pion ? t : 0), DESKI[t % 4 === 3 ? 0 : 1]); put(x + (pion ? 1 : t), y + (pion ? t : 1), DESKI[3]); }
    } else if (rodzaj === 1) { // gruz: kilka kamieni
      for (let t = 0; t < 5; t++) { const px = x + Math.floor(hash(t, gx, seed + 116) * 5) - 2, py = y + Math.floor(hash(t, gy, seed + 117) * 3) - 1; put(px, py, POPIOL[1]); put(px + 1, py, POPIOL[0]); put(px, py + 1, POPIOL[2]); }
    } else if (chochliki) { // ścinki miedzi i nadpalona plama
      for (let t = -2; t <= 2; t++) for (let s = -1; s <= 1; s++) if (Math.abs(t) + Math.abs(s) < 3) put(x + t, y + s, POPIOL[2]);
      put(x - 1, y, MIEDZ[2]); put(x, y, MIEDZ[1]); put(x + 2, y - 1, MIEDZ[0]); put(x + 1, y + 1, MIEDZ[2]);
    } else if (rodzaj === 2) { // skrzynka 5×4
      for (let s = 0; s < 4; s++) for (let t = 0; t < 5; t++) put(x + t, y + s, s === 0 || t === 0 || t === 4 || s === 3 ? OBRYS : (t + s) % 3 === 0 ? DESKI[0] : DESKI[2]);
      for (let t = 1; t < 6; t++) put(x + t, y + 4, mieszaj(DESKI[3], OBRYS, 0.5)); // cień
    } else { // przewrócona beczka 6×4
      for (let s = 0; s < 4; s++) for (let t = 0; t < 6; t++) put(x + t, y + s, s === 0 || s === 3 || t === 0 || t === 5 ? OBRYS : t === 2 ? POPIOL[2] : s === 1 ? DESKI[2] : DESKI[1]);
    }
  }
}
