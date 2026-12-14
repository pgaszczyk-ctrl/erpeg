// Zdjęcie fortu z góry (tło poziomu muru, src/forty/mur.ts): zwykła kamera gry obejrzana w kilku kadrach nad
// chodnikiem obronnym, bez mgły, bez bohatera i bez HUD-u – jak panorama lądowania armaty (src/artillery/panorama.ts).
import type Phaser from 'phaser';
import { gameShot } from '../ui/snapshot';

export async function zdjecieFortu(
  scene: Phaser.Scene,
  ramka: { x0: number; y0: number; x1: number; y1: number },
  ensure: (x: number, y: number, r: number) => Promise<unknown>,
  ready: () => boolean,
  follow: () => void,
  mgla: (widoczna: boolean) => void,
): Promise<{ tlo: HTMLCanvasElement; tloX: number; tloY: number; tloSkala: number }> {
  const cam = scene.cameras.main;
  // Zdjęcie w tej samej gęstości co poziom muru (2 px płótna na px mapy, src/scenes/Lochy.ts D) – przy bliskim
  // przybliżeniu kadrów wyszłoby za dużo, a mapa w poziomie miałaby czarne brzegi.
  const zoom0 = cam.zoom;
  cam.setZoom(Math.min(zoom0, 2));
  cam.preRender();
  const vw = cam.worldView.width, vh = cam.worldView.height;
  const kol = Math.min(4, Math.max(1, Math.ceil((ramka.x1 - ramka.x0) / vw)));
  const wier = Math.min(4, Math.max(1, Math.ceil((ramka.y1 - ramka.y0) / vh)));
  const cx = (ramka.x0 + ramka.x1) / 2, cy = (ramka.y0 + ramka.y1) / 2;
  const left = cx - (kol * vw) / 2, top = cy - (wier * vh) / 2;
  const ratio = Math.min(1, 2048 / Math.max(kol * scene.game.canvas.width, wier * scene.game.canvas.height));
  const tw = Math.max(1, Math.floor(scene.game.canvas.width * ratio)), th = Math.max(1, Math.floor(scene.game.canvas.height * ratio));
  const tlo = document.createElement('canvas');
  tlo.width = tw * kol; tlo.height = th * wier;
  const ctx = tlo.getContext('2d')!;
  const klatka = () => new Promise<void>((r) => scene.game.events.once('postrender', r));
  const czekaj = async () => {
    await klatka();
    const koniec = performance.now() + 20000;
    while (!ready() && performance.now() < koniec) await new Promise((r) => setTimeout(r, 50));
    await klatka();
  };
  const orig = { x: cam.scrollX, y: cam.scrollY, bounds: cam.useBounds };
  mgla(false);
  cam.stopFollow();
  cam.useBounds = false;
  try {
    await ensure(cx, cy, Math.hypot(kol * vw, wier * vh) / 2 + 64);
    for (let r = 0; r < wier; r++) for (let c = 0; c < kol; c++) {
      cam.centerOn(left + (c + 0.5) * vw, top + (r + 0.5) * vh);
      cam.preRender();
      await czekaj();
      const shot = await gameShot(scene.game, { withHud: false, maxW: tw });
      if (shot) ctx.drawImage(shot, c * tw, r * th, tw, th);
    }
  } finally {
    cam.setZoom(zoom0);
    cam.useBounds = orig.bounds;
    cam.setScroll(orig.x, orig.y);
    follow();
    cam.preRender();
    mgla(true);
  }
  return { tlo, tloX: left, tloY: top, tloSkala: tw / vw };
}
