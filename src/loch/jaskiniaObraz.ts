// Wejście do jaskini rysowane kodem w pikselach świata (właściciel, 7 Dec 2026: „wejście do jaskini wygląda koszmarnie;
// ma mieć rumowisko i wejście w głąb, cieniowane”; potem: „te screeny są płaskie – weź pod uwagę kąt, pod którym
// widzimy świat”). Skały to bryły jak budynki generatora: nieregularna podstawa na ziemi, ściany stoją i rzutują się
// w górę o (−0,35, −1) piksela na piksel wysokości, zwężają się ku górze. Czoło środkowej skały (od południa, ku nam)
// ma łukowy otwór schodzący w głąb coraz ciemniejszymi pierścieniami; wierzchy jaśniejsze z mchem, ściany zachodnie
// jaśniejsze, wschodnie ciemne. Przed otworem rumowisko i żwir. Obrys #1e1a24, cień na południowy wschód.
// Piksel płótna = piksel świata = pół piksela mapy (pokazywane w skali 1/2, NEAREST).

type RGB = [number, number, number];
const INK: RGB = [0x1e, 0x1a, 0x24];
const SKALA: RGB[] = [[0x3a, 0x32, 0x2b], [0x55, 0x4a, 0x3d], [0x72, 0x63, 0x50], [0x92, 0x80, 0x66], [0xb0, 0x9d, 0x80]];
const MECH: RGB[] = [[0x4a, 0x63, 0x34], [0x66, 0x83, 0x46]];
const GLAB: RGB[] = [[0x2a, 0x23, 0x1e], [0x1b, 0x17, 0x14], [0x10, 0x0d, 0x0b], [0x07, 0x06, 0x05]];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SKOS = 0.35;

function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export interface ObrazJaskini { canvas: HTMLCanvasElement; w: number; h: number; /** Środek progu otworu (zaczepienie). */ ox: number; oy: number }

/** Skała: podstawa (środek, półosie), wysokość, zwężenie ku górze, kształt obrysu. */
interface Skala { x: number; y: number; rx: number; ry: number; h: number; zw: number; f: number; otwor?: boolean }

export function obrazJaskini(seed: number, skala = 1): ObrazJaskini {
  const r = rng(seed), s = skala;
  const W = Math.round(80 * s), H = Math.round(70 * s);
  const cx = Math.round(W / 2 + 4 * s), podl = H - Math.round(9 * s); // próg otworu
  const sk: Skala[] = [];
  const dodaj = (x: number, y: number, rx: number, ry: number, h: number, otwor = false) =>
    sk.push({ x: cx + x * s, y: podl + y * s, rx: rx * s * (0.92 + r() * 0.16), ry: ry * s * (0.92 + r() * 0.16), h: h * s * (0.9 + r() * 0.2), zw: 0.55 + r() * 0.2, f: r() * 6, otwor });
  dodaj(0, -7, 15, 8, 20, true);   // główna skała z otworem w czole
  dodaj(-6, -14, 10, 5, 26);       // wyższa tylna turnia
  dodaj(-17, -4, 9, 6, 13);
  dodaj(16, -4, 10, 6, 12);
  dodaj(-25, 1, 5, 4, 6);
  dodaj(25, 2, 6, 4, 6);
  // Rumowisko po bokach progu i trochę przed nim (nie zasłania otworu).
  for (let i = 0; i < 9; i++) {
    const str = i % 2 ? 1 : -1;
    dodaj(str * (9 + r() * 15), 2 + r() * 6, 1.6 + r() * 2, 1.2 + r() * 1.2, 1.5 + r() * 2.5);
  }
  // Rysowane od tyłu do przodu (po podstawie), jak budynki.
  sk.sort((a, b) => a.y - b.y);
  /** Promień obrysu w kierunku kąta (nieregularny). */
  const obrys = (k: Skala, ang: number) => 1 + 0.14 * Math.sin(ang * 3 + k.f) + 0.07 * Math.sin(ang * 5 + k.f * 2);
  /** Czy punkt na ziemi (gx, gy) jest w przekroju skały na wysokości z; zwraca kąt i odległość od środka (0..1). */
  const wPrzekroju = (k: Skala, gx: number, gy: number, z: number) => {
    const t = z / k.h, sc = 1 - (1 - k.zw) * t * t;
    const dx = (gx - k.x) / (k.rx * sc), dy = (gy - k.y) / (k.ry * sc);
    const ang = Math.atan2(dy, dx), q = Math.hypot(dx, dy) / obrys(k, ang);
    return q <= 1 ? { ang, q } : null;
  };
  const OW = 8 * s, OH = 12 * s; // otwór w czole głównej skały (półszerokość, wysokość)
  const wOtworze = (x: number, y: number, k = 1) => {
    const dx = (x - cx) / (OW * k), top = podl - OH * k, ry = OW * k * 0.9;
    if (y > podl || Math.abs(dx) > 1) return false;
    return y >= top + ry * (1 - Math.sqrt(1 - dx * dx));
  };
  const kol: (RGB | null)[] = new Array(W * H).fill(null);
  const kto = new Int16Array(W * H).fill(-1);
  sk.forEach((k, ki) => {
    const x0 = Math.floor(k.x - k.rx * 1.25 - SKOS * k.h - 1), x1 = Math.ceil(k.x + k.rx * 1.25 + 1);
    const y0 = Math.floor(k.y - k.ry * 1.25 - k.h - 1), y1 = Math.ceil(k.y + k.ry * 1.25 + 1);
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
      // Od góry w dół: pierwszy przekrój, który zawiera punkt ziemi „pod” tym pikselem na danej wysokości.
      let hit = -1, info: { ang: number; q: number } | null = null;
      for (let z = k.h; z >= 0; z -= 0.5) {
        const g = wPrzekroju(k, x + 0.5 + SKOS * z, y + 0.5 + z, z);
        if (g) { hit = z; info = g; break; }
      }
      if (hit < 0 || !info) continue;
      let c: RGB;
      const szum = (Math.imul(x * 374761393 + y * 668265263 + seed + ki * 97, 1274126177) >>> 0) % 9;
      if (hit >= k.h - 0.6) {
        // Wierzch: jasny, łaty mchu, ciemniejszy przy krawędzi.
        const t = info.q > 0.8 ? 3 : 4;
        c = SKALA[Math.max(2, t - (szum === 0 ? 1 : 0))];
        if (k.rx > 5 * s && info.q < 0.75 && Math.sin(x * 0.5 + seed) * Math.cos(y * 0.7 + ki) > 0.45) c = MECH[szum < 4 ? 1 : 0];
      } else {
        // Ściana: ton z kierunku normalnej (zachód jaśniej, wschód ciemno, południe średnio), poziome warstwy skały.
        const nx = Math.cos(info.ang), ny = Math.sin(info.ang);
        const sw = -0.75 * nx + 0.25 * ny;
        let t = Math.round(1.6 + sw * 1.6);
        if (Math.floor((hit + (x % 7 === 0 ? 1 : 0)) / (3 * s)) % 2 === 1 && szum < 3) t -= 1;
        if (hit < 1.2) t -= 1; // przy ziemi ciemniej
        c = SKALA[Math.max(0, Math.min(3, t))];
        // Mech spływa po ścianach od góry.
        if (ny < -0.2 && hit > k.h * 0.75 && szum < 2 && k.rx > 5 * s) c = MECH[0];
      }
      kol[y * W + x] = c;
      kto[y * W + x] = ki;
    }
  });
  // Otwór w czole głównej skały: tylko tam, gdzie widać jej ścianę; pierścienie w głąb i szachownica między nimi.
  const glowna = sk.findIndex((k) => k.otwor);
  const KR = [0.78, 0.58, 0.4];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (kto[i] !== glowna || !wOtworze(x + 0.5, y + 0.5)) continue;
    let poz = 0;
    KR.forEach((k, p) => { if (wOtworze(x + 0.5, y + 0.5 + (1 - k) * 4 * s, k)) poz = p + 1; });
    if (poz < 3 && wOtworze(x + 0.5, y + 0.5 + 1.4 * s + (1 - KR[poz]) * 4 * s, KR[poz]) && BAYER[(y & 3) * 4 + (x & 3)] < 7) poz++;
    kol[i] = GLAB[poz];
    kto[i] = -2;
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const put = (i: number, c: RGB, a = 255) => { img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = a; };
  // Cień na ziemi: podstawy skał przesunięte na południowy wschód proporcjonalnie do wysokości.
  for (const k of sk) {
    const dl = k.h * 0.35;
    for (let y = Math.floor(k.y - k.ry * 1.3); y <= k.y + k.ry * 1.3 + dl; y++) for (let x = Math.floor(k.x - k.rx * 1.3); x <= k.x + k.rx * 1.3 + dl * 1.4; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H || kol[y * W + x]) continue;
      for (let d = 0; d <= dl; d += 1) if (wPrzekroju(k, x - d * 1.4, y - d * 0.7, 0)) { put(y * W + x, [0x14, 0x12, 0x1a], 80); break; }
    }
  }
  // Żwir przed progiem i na boki (na ziemi, bez obrysu).
  for (let n = 0; n < 34 * s * s; n++) {
    const x = Math.round(cx + (r() - 0.5) * 52 * s), y = Math.round(podl + 1 + r() * 7 * s);
    if (x >= 0 && x + 1 < W && y < H && !kol[y * W + x]) { const t = r() < 0.5 ? 2 : 3; put(y * W + x, SKALA[t]); put(y * W + x + 1, SKALA[t - 1]); }
  }
  const sasiad = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? -9 : y * W + x);
  const male = (k: number) => k >= 0 && sk[k].h < 4.5 * s;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, c = kol[i];
    if (!c) {
      let obok = 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = sasiad(x + a, y + b);
        if (j < 0 || !kol[j]) continue;
        obok = Math.max(obok, male(kto[j]) ? 1 : 2);
      }
      if (obok === 2) put(i, INK);
      else if (obok === 1) put(i, SKALA[0]);
      continue;
    }
    // Tusz: krawędź skały stojącej za bliższą (wyższy indeks = bliżej) i brzeg otworu.
    const krawedz = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => {
      const j = sasiad(x + a, y + b);
      if (j < 0 || !kol[j]) return false;
      if (kto[i] === -2 || kto[j] === -2) return kto[i] !== -2 && kto[j] === -2;
      return kto[j] > kto[i] && !male(kto[j]);
    });
    put(i, krawedz ? INK : c);
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, w: W, h: H, ox: cx, oy: podl };
}
