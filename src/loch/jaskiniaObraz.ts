// Wejście do jaskini rysowane kodem w pikselach świata (właściciel, 7 Dec 2026: „wejście do jaskini wygląda koszmarnie;
// ma mieć rumowisko i wejście w głąb, cieniowane”). Skalny pagór z kilku zaokrąglonych głazów (kule oświetlone
// z północnego zachodu, 4 tony skały, mech na wierzchu), w środku łukowy otwór schodzący w głąb kilkoma coraz ciemniejszymi
// pierścieniami (szachownica Bayera między nimi), u stóp rumowisko drobnych kamieni i żwir. Obrys #1e1a24, cień na
// południowy wschód. Piksel płótna = piksel świata = pół piksela mapy (pokazywane w skali 1/2, NEAREST).

const INK = [0x1e, 0x1a, 0x24];
const SKALA = [[0x3c, 0x34, 0x2c], [0x5a, 0x4e, 0x40], [0x7a, 0x6a, 0x56], [0x99, 0x87, 0x6c], [0xb4, 0xa2, 0x86]];
const MECH = [[0x4a, 0x63, 0x34], [0x63, 0x80, 0x44]];
const GLAB = [[0x2e, 0x27, 0x21], [0x1f, 0x1a, 0x17], [0x13, 0x10, 0x0e], [0x09, 0x08, 0x07]];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export interface ObrazJaskini { canvas: HTMLCanvasElement; w: number; h: number; /** Środek progu otworu (zaczepienie). */ ox: number; oy: number }

/** `skala` 1 = zwykła jaskinia; większe/mniejsze rysowane od nowa (bez rozmywania przy skalowaniu). */
export function obrazJaskini(seed: number, skala = 1): ObrazJaskini {
  const r = rng(seed);
  const W = Math.round(66 * skala), H = Math.round(56 * skala);
  const cx = W / 2, podl = H - Math.round(10 * skala); // podłoga otworu (próg)
  // Głazy: (x, y środka podstawy, promień, spłaszczenie). Tylna masa, łuk wokół otworu, rumowisko z przodu.
  type G = { x: number; y: number; r: number; sp: number };
  const gl: G[] = [];
  const s = skala;
  gl.push({ x: cx, y: podl - 13 * s, r: 18 * s, sp: 0.72 });
  gl.push({ x: cx - 16 * s, y: podl - 8 * s, r: 11 * s, sp: 0.7 });
  gl.push({ x: cx + 16 * s, y: podl - 7 * s, r: 12 * s, sp: 0.68 });
  gl.push({ x: cx - 25 * s, y: podl - 1 * s, r: 6.5 * s, sp: 0.65 });
  gl.push({ x: cx + 25 * s, y: podl, r: 7 * s, sp: 0.62 });
  gl.push({ x: cx - 8 * s, y: podl - 23 * s, r: 8 * s, sp: 0.7 });
  gl.push({ x: cx + 9 * s, y: podl - 22 * s, r: 7 * s, sp: 0.7 });
  gl.push({ x: cx - 13 * s, y: podl + 1 * s, r: 4.5 * s, sp: 0.6 });
  gl.push({ x: cx + 14 * s, y: podl + 2 * s, r: 4 * s, sp: 0.6 });
  // Rumowisko wysypujące się z otworu na boki (nie zasłania otworu).
  for (let i = 0; i < 12; i++) {
    const str = i % 2 ? 1 : -1;
    gl.push({ x: cx + str * (8 + r() * 18) * s, y: podl + (2 + r() * 6) * s, r: (1.4 + r() * 2.2) * s, sp: 0.6 });
  }
  for (const g of gl) { g.x += (r() - 0.5) * 2 * s; g.r *= 0.92 + r() * 0.16; }
  gl.sort((a, b) => a.y - b.y);
  // Otwór: łuk (półelipsa) nad prostokątem, w przedniej ścianie tylnej masy.
  const OW = 11 * s, OH = 14 * s;
  const wOtworze = (x: number, y: number, k: number) => {
    const dx = (x - cx) / (OW * k), top = podl - OH * k;
    if (y > podl || Math.abs(dx) > 1) return false;
    const ry = OW * k * 0.8;
    return y >= top + ry - ry * Math.sqrt(Math.max(0, 1 - dx * dx)) || (y >= top + ry);
  };
  const L = (() => { const v = [-0.55, -0.65, 0.55]; const d = Math.hypot(...v); return v.map((q) => q / d); })();
  const kolor = new Int32Array(W * H).fill(-1); // indeks: 0..4 skała, 10..11 mech, 20..23 głąb
  const kto = new Int16Array(W * H).fill(-1);
  gl.forEach((g, gi) => {
    for (let y = Math.floor(g.y - g.r * 2); y <= g.y + 1; y++) for (let x = Math.floor(g.x - g.r - 1); x <= g.x + g.r + 1; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      // Kula „stojąca” na podstawie: środek g.r·sp nad ziemią, spłaszczona pionowo.
      const dx0 = (x + 0.5 - g.x) / g.r, dy0 = (y + 0.5 - (g.y - g.r * g.sp)) / (g.r * g.sp);
      // Nieregularny, ciosany obrys: promień zależy od kąta (kilka ścian), światło liczone na ściankach.
      const ang = Math.atan2(dy0, dx0), sciana = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 7 + gi * 0.37);
      const zab = 1 + 0.12 * Math.sin(ang * 3 + gi * 1.7) + 0.06 * Math.sin(ang * 7 + gi);
      const dx = dx0 / zab, dy = dy0 / zab;
      const q = dx * dx + dy * dy;
      if (q > 1 || y + 0.5 > g.y + 0.5) continue;
      const nz = Math.sqrt(1 - q);
      // Normalna przyciągnięta do środka ścianki (płaskie fasety zamiast gładkiej kuli).
      const fa = ((sciana + 0.5) / 7) * Math.PI * 2 - Math.PI, rq = Math.sqrt(q);
      const nx = rq > 0.45 ? Math.cos(fa) * rq : dx, ny = rq > 0.45 ? Math.sin(fa) * rq : dy;
      const hz = Math.imul(x * 374761393 + y * 668265263 + seed, 1274126177) >>> 0, sz = hz % 7 === 0 ? 0.35 : 0;
      const sw = nx * L[0] + ny * L[1] + nz * L[2];
      const t = Math.max(0, Math.min(4, Math.round(1.2 + sw * 2.9 - sz)));
      let c = t;
      // Mech tylko w zagłębieniach na wierzchu dużych głazów, w nieregularnych łatach.
      if (g.r > 6 * s && ny < -0.5 && nz > 0.3 && Math.sin(x * 0.45 + seed) * Math.cos(y * 0.6 + gi) > 0.55) c = 10 + (sw > 0.35 ? 1 : 0);
      kolor[y * W + x] = c;
      kto[y * W + x] = gi;
    }
  });
  // Otwór w głąb: pierścienie coraz mniejsze i ciemniejsze, zbiegające się nieco w górę (sklepienie ucieka w mrok).
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!wOtworze(x + 0.5, y + 0.5, 1)) continue;
    let poz = 0;
    for (const [k, p] of [[0.82, 1], [0.64, 2], [0.46, 3]] as const) {
      const yy = y + 0.5 + (1 - k) * 3 * s; // wnętrze trochę wyżej
      if (wOtworze(x + 0.5, yy, k)) poz = p;
    }
    // Bayer między pasmami: miękkie przejście w pikselach.
    const nast = Math.min(3, poz + 1);
    const yy = y + 0.5 + 0.18 * 3 * s;
    if (poz < 3 && wOtworze(x + 0.5, yy + 1.2 * s, [0.82, 0.64, 0.46][poz] ?? 0.46) && BAYER[(y & 3) * 4 + (x & 3)] < 7) poz = nast;
    // Lewa krawędź łuku łapie odrobinę światła.
    if (poz === 0 && x < cx - OW * 0.7) { kolor[y * W + x] = 1; kto[y * W + x] = -2; continue; }
    kolor[y * W + x] = 20 + poz;
    kto[y * W + x] = -2;
  }
  // Żwir i drobne odłamki u progu i na boki (na ziemi, bez obrysu).
  const zwir: [number, number, number][] = [];
  for (let i = 0; i < 26 * s * s; i++) {
    const x = Math.round(cx + (r() - 0.5) * 50 * s), y = Math.round(podl + 1 + r() * 7 * s);
    if (x >= 0 && x < W && y < H && kolor[y * W + x] < 0) zwir.push([x, y, r() < 0.5 ? 2 : 3]);
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const put = (i: number, c: number[], a = 255) => { img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = a; };
  // Cień na południowy wschód.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = (y - 2) * W + (x - 3);
    if (x >= 3 && y >= 2 && kolor[j] >= 0 && kolor[j] < 20 && kolor[y * W + x] < 0) put(y * W + x, [0x14, 0x12, 0x1a], 80);
  }
  for (const [x, y, t] of zwir) { put(y * W + x, SKALA[t]); if (x + 1 < W) put(y * W + x + 1, SKALA[t - 1]); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, c = kolor[i];
    if (c < 0) {
      let obok = 0; // 1 = drobny kamień obok (ciemna skała zamiast tuszu), 2 = głaz
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + a, yy = y + b;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H || kolor[yy * W + xx] < 0) continue;
        const k = kto[yy * W + xx];
        obok = Math.max(obok, k >= 0 && gl[k].r < 3.5 * s ? 1 : 2);
      }
      if (obok === 2) put(i, INK);
      else if (obok === 1) put(i, SKALA[0]);
      continue;
    }
    // Tusz na brzegu głazu, który leży za sąsiednim (krawędź zasłaniania) i na brzegu otworu.
    const krawedz = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => {
      const xx = x + a, yy = y + b;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) return true;
      const j = yy * W + xx;
      if (kolor[j] < 0) return true;
      if (kto[i] === -2 || kto[j] === -2) return (kto[i] === -2) !== (kto[j] === -2) && kto[i] !== -2;
      return kto[j] > kto[i] && gl[kto[j]].y - gl[kto[i]].y > 1.5 * s && gl[kto[j]].r > 3.5 * s;
    });
    if (krawedz) { put(i, INK); continue; }
    put(i, c >= 20 ? GLAB[c - 20] : c >= 10 ? MECH[c - 10] : SKALA[c]);
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, w: W, h: H, ox: cx, oy: podl };
}
