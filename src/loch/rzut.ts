// Podziemia w rzucie budynków (właściciel, 23.12.2026: „nowe ściany i podłogi lepiej pasują do stylu gry”): punkt na
// wysokości z rysuje się o (−0,35·z, −z) dalej, więc widać południową (jasną) i wschodnią (ciemną) stronę każdej ściany.
// Czysty rachunek na pikselach, bez Phasera i DOM-u. 2 px płótna = 1 px mapy. Kolizje zostają na kratkach planu.
//
// Ściana nigdy nie zasłania podłogi o więcej niż WARGA px: cienka przegroda jest więc niższa, a mur od strony gracza
// ścięty. Wszystko liczy się wzdłuż skośnych linii (0,35 px w bok na 1 px w górę), bo promień widoku biegnie po takiej.

const WARGA = 6, TUSZ = [30, 26, 36] as const;
export type RGB = readonly [number, number, number];
export interface KoloryRzutu { plyta: string[]; spoina: string; wierzch: string; lico: string; licoCien: string; akcent: string }
export interface OpisRzutu {
  W: number; H: number; t: number; seed: number;
  /** Podłoga na kratce? */
  pod: (tx: number, ty: number) => boolean;
  K: KoloryRzutu;
  podloga: 'plyty' | 'deski' | 'ziemia' | 'marmur';
  sciana: 'cegla' | 'deski' | 'ziemia' | 'marmur';
  /** Pełna wysokość ściany (px płótna). */
  wys: number;
  /** Organiczne, obłe ściany (jaskinie, nory, tunele). */
  oble?: boolean;
  korzenie?: boolean; stemple?: boolean; pyl?: boolean; mech?: number; ubytki?: number; listwa?: boolean;
  /** Mosiężna rura pod stropem: 1 – rura, 2 – także manometry i zawory. */
  rura?: 0 | 1 | 2;
  /** Okno nad tą kratką podłogi (0 – brak, 1 – całe, 2 – wybite, 3 – zabite deskami). */
  okno?: (tx: number, ty: number) => 0 | 1 | 2 | 3;
  /** Kapiąca woda: szansa na kratkę szerokości ściany. */
  kapanie?: number;
}
export interface Kapanie { x: number; y0: number; y1: number }

export const rgb = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const h2 = (a: number, b: number) => { let n = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Gładki szum 0..1 o oczku s px. */
export function szumW(x: number, y: number, s: number) {
  const u = x / s, v = y / s, a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, p = f * f * (3 - 2 * f), q = g * g * (3 - 2 * g);
  const k = h2(a, b), l = h2(a + 1, b), m = h2(a, b + 1), n = h2(a + 1, b + 1);
  return k + (l - k) * p + (m - k) * q + (k - l - m + n) * p * q;
}

export function malujRzut(o: OpisRzutu): { px: Uint8ClampedArray<ArrayBuffer>; kapie: Kapanie[] } {
  const { W, H, t, seed, pod, K } = o, N = W * H, px = new Uint8ClampedArray(N * 4), S = seed % 9973;
  const tw = Math.ceil(W / t), th = Math.ceil(H / t);
  // --- podłoga czy skała
  const F = new Uint8Array(N), brzeg = o.oble ? new Uint8Array(N) : null;
  const rog = (cx: number, cy: number) => (+pod(cx - 1, cy - 1) + +pod(cx, cy - 1) + +pod(cx - 1, cy) + +pod(cx, cy)) / 4;
  /** Kratki, wokół których (2 kratki) nie ma podłogi – sam ciemny wierzch. */
  const pusta = new Uint8Array(tw * th);
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    let jest = false;
    for (let b = -1; b <= 3 && !jest; b++) for (let a = -2; a <= 2; a++) if (pod(tx + a, ty + b)) { jest = true; break; }
    pusta[ty * tw + tx] = jest ? 0 : 1;
    if (!jest) continue;
    const X0 = tx * t, Y0 = ty * t, X1 = Math.min(W, X0 + t), Y1 = Math.min(H, Y0 + t);
    if (!o.oble) { if (pod(tx, ty)) for (let Y = Y0; Y < Y1; Y++) F.fill(1, Y * W + X0, Y * W + X1); continue; }
    const a = rog(tx, ty), b = rog(tx + 1, ty), c = rog(tx, ty + 1), d = rog(tx + 1, ty + 1);
    if (a + b + c + d === 0) continue;
    if (a + b + c + d === 4) { for (let Y = Y0; Y < Y1; Y++) F.fill(1, Y * W + X0, Y * W + X1); continue; }
    for (let Y = Y0; Y < Y1; Y++) for (let X = X0; X < X1; X++) {
      const u = (X - X0) / t, v = (Y - Y0) / t, f = a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
      const g = f + (szumW(X + S, Y, 13) - .5) * .3 + (szumW(X, Y + S, 5) - .5) * .13;
      if (g > .5) { F[Y * W + X] = 1; brzeg![Y * W + X] = Math.max(0, Math.round(255 * (1 - (g - .5) / .4))); }
    }
  }
  /** Im dalej od podłogi, tym ciemniejsza skała – w głębi czerń, ta sama co poza mapą (gładko między rogami kratek). */
  const bl = new Float32Array((tw + 1) * (th + 1)).fill(9);
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) if (pod(tx, ty))
    for (let b = -4; b <= 5; b++) for (let a = -4; a <= 5; a++) {
      const x = tx + a, y = ty + b; if (x < 0 || y < 0 || x > tw || y > th) continue;
      const d = Math.hypot(Math.max(0, -a, a - 1), Math.max(0, -b, b - 1)), i = y * (tw + 1) + x; if (d < bl[i]) bl[i] = d;
    }
  const glab = (X: number, Y: number) => {
    const tx = Math.floor(X / t), ty = Math.floor(Y / t), u = X / t - tx, v = Y / t - ty, i = ty * (tw + 1) + tx, w = tw + 1;
    const d = (bl[i] * (1 - u) + bl[i + 1] * u) * (1 - v) + (bl[i + w] * (1 - u) + bl[i + w + 1] * u) * v;
    return Math.max(0, Math.min(1, (d - 1) / 2.6));
  };
  const skala = (X: number, Y: number) => { ust(W1, .92 + .16 * h2(X >> 2, Y >> 2)); const g = glab(X, Y) + (h2(X, Y) - .5) * .06; if (g > 0) mix([5, 4, 10], Math.min(1, g)); };
  const f = (X: number, Y: number) => X >= 0 && Y >= 0 && X < W && Y < H ? F[Y * W + X] : 0;
  const skos = new Int16Array(H + o.wys + 2);
  for (let y = 0; y < skos.length; y++) skos[y] = Math.floor(.35 * y);
  // Jak daleko (w górę, po skosie) od piksela skały jest podłoga: 0 = sama podłoga; najwyżej 250.
  const D = new Uint8Array(N);
  for (let Y = 0; Y < H; Y++) {
    const dx = Y ? skos[Y] - skos[Y - 1] : 0;
    for (let X = 0; X < W; X++) {
      const i = Y * W + X;
      if (F[i]) continue;
      D[i] = Y && X >= dx ? Math.min(250, D[i - W - dx] + 1) : 250;
    }
  }
  // --- cień ścian na podłodze (światło z północnego zachodu)
  const cien = new Uint8Array(N);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const i = Y * W + X;
    if (!F[i]) { cien[i] = 20; continue; }
    const j = i - 1 - (Y && (X & 1) ? W : 0);
    if (X && cien[j] > 1) cien[i] = cien[j] - 1;
  }

  const pal = K.plyta.map(rgb), W1 = rgb(K.wierzch), L = rgb(K.lico), C = rgb(K.licoCien), AK = rgb(K.akcent), SP = rgb(K.spoina);
  let R = 0, G = 0, B = 0;
  const ust = (c: ArrayLike<number>, m = 1) => { R = c[0] * m; G = c[1] * m; B = c[2] * m; };
  const razy = (m: number) => { R *= m; G *= m; B *= m; };
  const mix = (c: ArrayLike<number>, a: number) => { R += (c[0] - R) * a; G += (c[1] - G) * a; B += (c[2] - B) * a; };
  const MOS = [[90, 61, 24], [168, 118, 46], [168, 118, 46], [228, 184, 96], [168, 118, 46]] as const;
  const PIACH = o.pyl ? [92, 84, 74] : [176, 152, 110], MECH = o.pyl ? [34, 32, 36] : AK;
  const JASNY = [[236, 230, 218], [227, 220, 205], [239, 233, 222]], CIEMNY = [[59, 53, 66], [51, 46, 58], [64, 57, 70]], ZLOTO = [212, 175, 55], ZLOTO2 = [138, 106, 30];

  const ziemia = (X: number, Y: number, i: number) => {
    const q = szumW(X, Y + S, 30) * .6 + szumW(X + S, Y, 9) * .4;
    ust(pal[Math.max(0, Math.min(pal.length - 1, Math.floor(q * 4.6 - .4)))], .94 + .12 * h2(X >> 1, Y >> 1));
    const zaspa = szumW(X + 500, Y + 300 + S, 31);
    if (zaspa > .64) mix(PIACH, Math.min(.3, (zaspa - .64) * 1.6));
    const bl = brzeg![i] / 255;
    if (bl > .2) { const m = szumW(X + 900, Y + S, 11) * .7 + h2(X >> 1, Y >> 1) * .3; if (m > .55) mix(MECH, Math.min(.5, (m - .5) * 1.7) * bl); }
    const k = h2(Math.floor(X / 3) + S, Math.floor(Y / 3));
    if (k > .986) razy(X % 3 === 0 || Y % 3 === 0 ? 1.4 : 1.2); else if (k < .012) razy(.62);
  };
  const plyty = (X: number, Y: number) => {
    const b = Math.floor(Y / 18), u = X + (b & 1) * 14, a = Math.floor(u / 28), fu = u % 28, fv = Y % 18, q = h2(a + S, b);
    if (fu < 1 || fv < 1) { ust(SP); return; }
    ust(pal[Math.floor(q * (pal.length - .01))], fu < 2 || fv < 2 ? 1.16 : .94 + .12 * h2(X >> 1, Y >> 1));
    // Odprysk na rogu, rysa przez płytę, plama mchu przy spoinie.
    if (q > .94 && fu + fv < 9) razy(.6);
    if (q < .07 && Math.abs(fu - 9 - fv * .5 - (h2(Y >> 1, a) * 3 | 0)) < 1) razy(.55);
    if (o.mech && (fu < 5 || fv < 4) && szumW(X, Y + S, 17) > .68) mix(AK, .4);
  };
  const deski = (X: number, Y: number) => {
    const b = Math.floor(Y / 7), u = X + Math.floor(h2(b, S) * 60), a = Math.floor(u / 46);
    ust(pal[Math.floor(h2(a, b + S) * (pal.length - .01))]);
    if (Y % 7 === 0 || u % 46 === 0) razy(.55); else razy((Y % 7 === 1 ? 1.1 : .95) + .1 * (szumW(X * .25, Y * 3, 4) - .3));
    if ((u % 46 === 2 || u % 46 === 44) && Y % 7 === 3) razy(.55);
  };
  const marmur = (X: number, Y: number) => {
    const a = Math.floor(X / 32), b = Math.floor(Y / 32), c = (a + b) & 1;
    if (X % 32 === 0 || Y % 32 === 0) { ust(ZLOTO2); return; }
    ust((c ? CIEMNY : JASNY)[Math.floor(h2(a + S, b) * 2.99)]);
    const z = szumW(X + a * 77, Y * .6 + b * 131, 12) + (szumW(X, Y, 4) - .5) * .25;
    if (Math.abs(z - .5) < .025) mix(c ? [200, 190, 210] : [120, 108, 96], c ? .3 : .55);
    if (!c && X % 32 < 9 && Y % 32 === 3) mix([255, 255, 255], .5);
  };

  const kapie: Kapanie[] = [];
  const RM = [[1, 0], [.71, .71], [0, 1], [-.71, .71], [-1, 0], [-.71, -.71], [0, -1], [.71, -.71]];
  /** Lico: punkt terenu (X, Y) pod ścianą, wysokość z, wysokość tej ściany h. */
  const lico = (X: number, Y: number, z: number, h: number) => {
    let nx = 0, ny = 0;
    for (const r of [2, 4]) for (const [a, b] of RM) if (f(Math.round(X + a * r), Math.round(Y + b * r))) { nx += a; ny += b; }
    const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
    const jas = Math.max(.22, Math.min(1, .62 * ny - .35 * nx + .42)), poludnie = Math.abs(ny) >= Math.abs(nx);
    const a = poludnie ? X : Y;
    ust([C[0] * .82 + (L[0] - C[0] * .82) * jas, C[1] * .82 + (L[1] - C[1] * .82) * jas, C[2] * .82 + (L[2] - C[2] * .82) * jas]);
    const sw = .45 + .6 * jas, wysoka = h > 20;
    if (o.sciana === 'ziemia') {
      razy(.86 + .32 * szumW(a, z * 2.2, 7));
      if (Math.floor(a / 3 + 3 * szumW(a, z, 9)) % 5 === 0) razy(.84);
      if (z > h - 3) razy(1.1);
      if (o.korzenie && Math.floor(a + 3 * Math.sin(z * .45)) % 37 < 2 && z > h * .3) ust([K.lico === '#94693f' ? 109 : 92, 76, 48], sw + .15);
      if (o.stemple && wysoka) {
        const m = a % 52; if (m < 6) ust([157, 115, 67], sw * (m < 1 || m >= 5 ? .5 : m < 3 ? 1.1 : .92));
        if (z > h - 6) ust([138, 98, 56], sw * (z === h - 5 ? .5 : z > h - 2 ? 1.12 : 1));
      }
      if (o.mech && z < h * .45 && szumW(a, z * 1.5, 8) > .7) mix(AK, .35);
    } else if (o.sciana === 'marmur') {
      const m = a % 64;
      if (Math.abs(szumW(a, z * .7, 11) - .5) < .025) mix([120, 108, 96], .5);
      if (wysoka && m < 9) razy(m === 0 || m === 8 ? .7 : m < 3 ? 1.08 : 1);
      if (z > h - 4) ust(z === h - 3 ? ZLOTO2 : ZLOTO, sw); else if (z <= 4) ust(z === 4 ? ZLOTO : CIEMNY[0], sw);
    } else if (o.sciana === 'deski') {
      const b = Math.floor(a / 7), q = h2(b, S);
      razy(.86 + .28 * q + .1 * (szumW(a * 3, z * .4, 4) - .5));
      if (a % 7 === 0) razy(.5); else if (a % 7 === 1) razy(1.1);
      if ((z === 8 || z === h - 7) && a % 7 === 3) razy(.45);
    } else {
      const r = Math.floor(z / 5), u = a + (r & 1) * 5, b = Math.floor(u / 10), q = h2(b + S, r + (poludnie ? 0 : 57));
      razy(.86 + .28 * q);
      if (z % 5 === 0 || u % 10 === 0) razy(.62);
      else if (o.ubytki && q < o.ubytki && z > 4) razy(u % 10 < 8 ? .32 : .7);
      if (o.mech && z < h * .55 && szumW(a, z * 1.5, 8) > 1 - o.mech) mix(AK, .4);
    }
    if (o.listwa && z <= 5) ust([90, 60, 38], sw * (z === 5 ? 1.4 : 1));
    if (o.okno && poludnie && wysoka && ny > .7) {
      const tx = Math.floor(X / t), co = o.okno(tx, Math.floor(Y / t) + 1), u = X % t;
      if (co && u >= 1 && u < 15 && z > 11 && z < 27) {
        if (u < 3 || u > 12 || z < 13 || z > 24) ust([107, 74, 46], z === 12 ? 1.25 : 1);
        else if (co === 3) { ust([42, 28, 20]); if ((z + (u >> 3)) % 4 < 3) ust([134, 100, 66], z % 4 === 0 ? .8 : 1); }
        else if (u === 7 || u === 8 || z === 19) ust([107, 74, 46]);
        else { ust([143, 180, 196], u + z > 26 && u + z < 30 ? 1.3 : 1); if (co === 2 && u > 8 && z < 19) ust([24, 26, 36]); }
        return;
      }
    }
    if (o.rura && wysoka) {
      const r = z - (h - 10);
      if (r >= 0 && r < 5) ust(MOS[r], (.55 + .5 * jas) * (a % 60 < 4 ? 1.22 : a % 60 === 4 || a % 60 === 59 ? .5 : 1));
      else if (o.rura === 2) {
        // Manometr pod rurą albo pion z czerwonym zaworem.
        const kom = Math.floor(a / 48), los = h2(kom + S, poludnie ? 3 : 4), u = a % 48;
        if (los < .3) { const d = Math.hypot(u - 24, z - (h - 16)); if (d < 5) { if (d > 4) ust(TUSZ); else if (d > 3) ust(MOS[3], sw); else ust([232, 224, 204], sw + .1); if (d < 3 && (u === 24 && z >= h - 16)) ust([176, 32, 32]); } }
        else if (los < .55 && r < 0) { if (u > 21 && u < 27) ust(u === 22 || u === 26 ? TUSZ : MOS[u === 23 ? 3 : 1], sw); if (z > 11 && z < 15 && u > 19 && u < 29) ust([192, 48, 48], sw); }
      }
    }
  };

  // --- obraz: dla każdego piksela najwyższy punkt, który się na niego rzutuje
  const kl = new Uint8Array(N); // 0 podłoga, 1 lico, 2 wierzch
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const i = Y * W + X;
    if (pusta[Math.floor(Y / t) * tw + Math.floor(X / t)]) { skala(X, Y); kl[i] = 2; }
    else {
      let zz = -1, gi = i, hh = 0;
      if (F[i] ? !(F[Math.min(N - 1, i + W * WARGA)] && F[Math.min(N - 1, i + W * 3)]) : true)
        for (let z = F[i] ? WARGA : o.wys; z >= 0; z--) {
          const y = Y + z; if (y >= H) continue;
          const x = X + skos[y] - skos[Y]; if (x >= W) continue;
          const g = y * W + x; if (F[g]) continue;
          const h = Math.min(o.wys, Math.max(WARGA, D[g]));
          if (h >= z) { zz = z; gi = g; hh = h; break; }
        }
      const gx = gi % W, gy = (gi - gx) / W;
      if (zz < 0) {
        if (o.podloga === 'ziemia') ziemia(X, Y, i); else if (o.podloga === 'plyty') plyty(X, Y); else if (o.podloga === 'deski') deski(X, Y); else marmur(X, Y);
        razy(1 - .021 * cien[i]);
        let ao = 0; for (let k = 1; k < 6; k++) if (!f(X, Y - k)) ao++;
        razy(1 - .05 * ao);
      } else if (zz < hh) { kl[i] = 1; lico(gx, gy, zz, hh); }
      else {
        kl[i] = 2;
        let bl = false; for (const [a, b] of RM) if (f(Math.round(gx + a * 6), Math.round(gy + b * 6))) { bl = true; break; }
        if (bl || D[gi] < 7) ust([C[0] * .75 + L[0] * .25, C[1] * .75 + L[1] * .25, C[2] * .75 + L[2] * .25], .9 + .22 * szumW(gx, gy, 4));
        else skala(X, Y);
      }
    }
    px[i * 4] = R; px[i * 4 + 1] = G; px[i * 4 + 2] = B; px[i * 4 + 3] = 255;
  }
  // --- kapiąca woda: mokry zaciek na południowym licu, krople spadają pod ścianę
  if (o.kapanie) for (let ty = 1; ty + 2 < th; ty++) for (let tx = 1; tx + 1 < tw; tx++) {
    if (pod(tx, ty) || !pod(tx, ty + 1) || !pod(tx, ty + 2) || pod(tx, ty - 1) || h2(tx + S, ty * 7) >= o.kapanie) continue;
    let y = (ty + 1) * t + 6; const X = tx * t + 4 + Math.floor(h2(ty, tx) * (t - 8));
    while (y > 0 && f(X, y)) y--;
    const wys = Math.min(o.wys, D[y * W + X]) - 3;
    for (let z = 1; z < wys; z++) for (const [a, c, m] of [[0, [170, 215, 240], .4], [-1, [15, 25, 40], .4]] as const) {
      const x = X - Math.floor(.35 * z) + a, j = ((y - z) * W + x) * 4;
      if (j >= 0) for (let k = 0; k < 3; k++) px[j + k] += (c[k] - px[j + k]) * m;
    }
    for (let b = -3; b <= 3; b++) for (let a = -8; a <= 8; a++) {
      const d = a * a / 64 + b * b / 9; if (d > 1) continue;
      const j = ((y + 7 + b) * W + X + a) * 4, c = d > .7 ? [150, 195, 220] : [30, 50, 76], m = d > .7 ? .35 : .6;
      for (let k = 0; k < 3; k++) px[j + k] += (c[k] - px[j + k]) * m;
    }
    kapie.push({ x: X, y0: y - wys, y1: y + 7 });
  }
  // --- tusz na krawędziach, jaśniejszy brzeg wierzchu
  for (let Y = 1; Y < H; Y++) for (let X = 1; X < W; X++) {
    const i = Y * W + X, k = kl[i];
    if (k !== kl[i - 1] || k !== kl[i - W]) { px[i * 4] = TUSZ[0]; px[i * 4 + 1] = TUSZ[1]; px[i * 4 + 2] = TUSZ[2]; }
    else if (k === 2 && ((Y + 1 < H && kl[i + W] !== 2) || kl[i + 1] !== 2)) { px[i * 4] = L[0] * .92; px[i * 4 + 1] = L[1] * .92; px[i * 4 + 2] = L[2] * .92; }
  }
  return { px, kapie };
}
