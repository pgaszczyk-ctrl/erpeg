// Odłamek komety rysowany kodem (content/odlamki.ts): kanciasty kryształ 12×16 pikseli świata, ściany
// oświetlone z północnego zachodu (jasna lewa/górna, ciemna prawa), jasny refleks, kontur #1e1a24.
// Jeden obraz na kolor; ta sama funkcja daje obrazek do Gabloty w Kufrze (HTML) i teksturę w grze.
import Phaser from 'phaser';

const W = 12, H = 16, KONTUR = [0x1e, 0x1a, 0x24];

/** Kryształ: wierzchołki obrysu (bryła z trzech ścian) w pikselach. */
function wnetrze(x: number, y: number) {
  // romb wydłużony: szczyt (6,0), boki do (1,6)/(11,6), dół zwężony do (4,15)…(8,15)
  const cx = 6;
  if (y < 6) return Math.abs(x + 0.5 - cx) <= ((y + 0.5) / 6) * 5;
  return Math.abs(x + 0.5 - cx) <= 5 - ((y - 6) / 9) * 3;
}

function mieszaj(c: number, k: number) {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return [f(r), f(g), f(b)];
}

/** Canvas 12×16 z kryształem danego koloru. */
export function obrazOdlamka(kolor: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const set = (x: number, y: number, rgb: number[]) => { const i = (y * W + x) * 4; img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!wnetrze(x, y)) continue;
    // ściany: lewa (jasna), środkowa (kolor), prawa (cień); górna czapka jaśniejsza
    const lewa = x < 5 - (y > 6 ? (y - 6) * 0.2 : 0);
    const prawa = x > 7 + (y > 6 ? -(y - 6) * 0.2 : 0);
    let k = lewa ? 0.35 : prawa ? -0.35 : 0;
    if (y < 5) k += 0.2;
    if (y > 12) k -= 0.15;
    set(x, y, mieszaj(kolor, k));
  }
  // refleks
  set(4, 4, mieszaj(kolor, 0.85)); set(4, 5, mieszaj(kolor, 0.7)); set(5, 3, mieszaj(kolor, 0.9));
  // kontur: puste piksele przy krysztale
  const brzeg: [number, number][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!wnetrze(x, y)) continue;
    if (!wnetrze(x - 1, y) || !wnetrze(x + 1, y) || !wnetrze(x, y - 1) || !wnetrze(x, y + 1) || y === H - 1 || x === 0 || x === W - 1) brzeg.push([x, y]);
  }
  for (const [x, y] of brzeg) set(x, y, KONTUR);
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Tekstura kryształu w grze (rysowana ×2, NEAREST) + miękki blask 'odlamek-blask'. Zwraca klucz kryształu. */
export function teksturaOdlamka(scene: Phaser.Scene, kolor: number) {
  const key = `odlamek-${kolor.toString(16)}`;
  const tex = scene.textures;
  if (!tex.exists(key)) {
    const src = obrazOdlamka(kolor);
    const big = tex.createCanvas(key, W * 2, H * 2)!;
    const ctx = big.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, W * 2, H * 2);
    big.refresh();
    big.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  if (!tex.exists('odlamek-blask')) {
    const n = 64, t = tex.createCanvas('odlamek-blask', n, n)!;
    const ctx = t.getContext();
    const g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, n, n);
    t.refresh();
  }
  return key;
}
