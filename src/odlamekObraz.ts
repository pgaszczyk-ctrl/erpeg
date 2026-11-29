// Bryła arkionu rysowana kodem (content/odlamki.ts): szary, ciężki kawał metalu podobny do żelaza – nieregularna
// kanciasta bryła 14×10 pikseli świata, ściany oświetlone z północnego zachodu, drobne rdzawe plamki, kontur #1e1a24.
// Żadnego blasku: ciepło widać tylko jako delikatne falowanie powietrza nad bryłą (`falaNadBryla`) i lekkie drganie.
// Ta sama funkcja daje obrazek do Gabloty w Kufrze (HTML) i teksturę w grze.
import Phaser from 'phaser';

const W = 14, H = 10, KONTUR = [0x1e, 0x1a, 0x24];

/** Obrys bryły: wierzchołki wielokąta (kanciasty kamień, płaski spód). */
const OBRYS: [number, number][] = [[1, 6], [2, 3], [4, 1.5], [7, 0.5], [10, 1.5], [12.5, 3], [13.5, 6], [12, 9.5], [2.5, 9.5]];

function wSrodku(x: number, y: number) {
  const px = x + 0.5, py = y + 0.5;
  let w = false;
  for (let i = 0, j = OBRYS.length - 1; i < OBRYS.length; j = i++) {
    const [xi, yi] = OBRYS[i], [xj, yj] = OBRYS[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) w = !w;
  }
  return w;
}

function ton(c: number, k: number) {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return [f((c >> 16) & 255), f((c >> 8) & 255), f(c & 255)];
}

/** Pseudo-szum na pikselu (stały dla danego odcienia). */
const szum = (x: number, y: number, s: number) => {
  const h = Math.sin(x * 12.9898 + y * 78.233 + s * 0.001) * 43758.5453;
  return h - Math.floor(h);
};

/** Canvas 14×10 z bryłą danego odcienia szarości. */
export function obrazBryly(odcien: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const set = (x: number, y: number, rgb: number[]) => { const i = (y * W + x) * 4; img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!wSrodku(x, y)) continue;
    // ściany: wierzch jaśniejszy (światło z NW), lewa ściana średnia, prawa i spód w cieniu
    const gora = y < 4 - Math.abs(x - 6.5) * 0.15;
    let k = gora ? 0.28 : x < 6 ? 0.02 : -0.28;
    if (gora && x < 6) k += 0.1;
    if (y >= 8) k -= 0.12;
    const n = szum(x, y, odcien);
    if (n > 0.86) k -= 0.12; // ciemniejsze dziurki jak w lanym żelazie
    set(x, y, ton(odcien, k));
    if (n < 0.07 && !gora) set(x, y, [0x8a, 0x5a, 0x3e]); // rdzawa plamka
  }
  // matowy refleks metalu (nie blask)
  set(4, 3, ton(odcien, 0.45)); set(5, 2, ton(odcien, 0.4));
  // kontur
  const brzeg: [number, number][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!wSrodku(x, y)) continue;
    if (!wSrodku(x - 1, y) || !wSrodku(x + 1, y) || !wSrodku(x, y - 1) || !wSrodku(x, y + 1) || y === H - 1) brzeg.push([x, y]);
  }
  for (const [x, y] of brzeg) set(x, y, KONTUR);
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Tekstura bryły w grze (rysowana ×2, NEAREST; w świecie skala ½ = 1 piksel świata) + pasek falowania. */
export function teksturaBryly(scene: Phaser.Scene, odcien: number) {
  const key = `bryla-${odcien.toString(16)}`;
  const tex = scene.textures;
  if (!tex.exists(key)) {
    const src = obrazBryly(odcien);
    const big = tex.createCanvas(key, W * 2, H * 2)!;
    const ctx = big.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, W * 2, H * 2);
    big.refresh();
    big.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  if (!tex.exists('bryla-fala')) {
    // Pionowa falista kreska 3×12 pikseli, prawie przezroczysta – drgające ciepłe powietrze.
    const t = tex.createCanvas('bryla-fala', 3, 12)!;
    const ctx = t.getContext();
    for (let y = 0; y < 12; y++) {
      const x = Math.round(1 + Math.sin(y * 0.9));
      ctx.fillStyle = `rgba(255,248,232,${(0.55 * Math.sin((y / 11) * Math.PI)).toFixed(2)})`;
      ctx.fillRect(x, y, 1, 1);
    }
    t.refresh();
    t.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  return key;
}

/**
 * Falowanie powietrza nad bryłą: kilka bladych, falistych kresek unosi się i znika, bryła drga o 1 piksel świata.
 * Zwraca funkcję sprzątającą. Bez blasku i bez trybu ADD.
 */
export function falaNadBryla(scene: Phaser.Scene, bryla: Phaser.GameObjects.Image, ograniczRuch = false) {
  const kreski: Phaser.GameObjects.Image[] = [];
  const tweens: Phaser.Tweens.Tween[] = [];
  const x0 = bryla.x, y0 = bryla.y;
  for (let i = 0; i < 3; i++) {
    const k = scene.add.image(x0 - 3 + i * 3, y0 - 4, 'bryla-fala').setScale(0.5).setAlpha(0).setDepth(bryla.depth + 0.1);
    kreski.push(k);
    if (ograniczRuch) { k.setAlpha(0.25).setY(y0 - 7); continue; }
    tweens.push(scene.tweens.add({
      targets: k, y: y0 - 12, alpha: { from: 0, to: 0.35 }, scaleX: { from: 0.5, to: 0.7 },
      duration: 1600 + i * 300, delay: i * 520, repeat: -1, yoyo: false, ease: 'Sine.InOut',
      onRepeat: () => k.setY(y0 - 4),
    }));
  }
  // drganie: co ~0,6 s przesunięcie o pół piksela mapy (1 piksel świata) i z powrotem
  const drganie = ograniczRuch ? null : scene.time.addEvent({
    delay: 90, loop: true, callback: () => { bryla.x = x0 + (Math.random() < 0.18 ? (Math.random() < 0.5 ? -0.5 : 0.5) : 0); },
  });
  return () => {
    for (const t of tweens) t.remove();
    for (const k of kreski) k.destroy();
    drganie?.remove();
    if (bryla.active) bryla.x = x0;
  };
}
