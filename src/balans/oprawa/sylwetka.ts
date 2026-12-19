import type Phaser from 'phaser';
import type { Slime } from '../../objects/Slime';
import type { RolaFali } from '../posilki';
import { rotate } from '../../map/obrot';
import { ZYWIOLY } from '../../content/zywioly';

const tusz = 0x1e1a24, mosiadz = 0xecad58, stal = 0x94bdd5, blask = 0xffe6a3;

/** Profil lewego naramiennika. Jeden nieruchomy zestaw poleceń na aktora.
 * Nie ruszamy modelu, punktu stóp, obrysu kolizji ani animacji ciosów. */
export function uzbrojenie(e: Slime, c: RolaFali) {
  const g = e.scene.add.graphics().setVisible(false);
  const barwa = [0, 0x938777, 0x78a9ad, 0xb37650, 0xb74e34, 0xf0af45][c.ranga];
  const wielokat = (kolor: number, ...xy: number[]) => {
    g.beginPath().moveTo(xy[0], xy[1]);
    for (let i=2; i<xy.length; i+=2) g.lineTo(xy[i], xy[i+1]);
    g.closePath().lineStyle(1.7,tusz).strokePath().fillStyle(kolor).fillPath();
  };
  const pas = (x: number,y: number,w: number,h: number,kolor: number) => g.fillStyle(kolor).fillRect(x,y,w,h);
  switch (c.rola) {
    case 'tarczownik': case 'psotnik':
      wielokat(barwa, -9,-4, -5,-5, -2,-4, -2,0, -5,3, -9,0);
      pas(-8,-3,5,1,blask); pas(-6,-2,1,3,mosiadz);
      break;
    case 'dobosz':
      wielokat(0x9b3c2a, -9,-2,-2,-2,-2,2,-9,2);
      pas(-9,-2,7,1,blask); pas(-9,1,7,1,mosiadz);
      pas(-8,-1,1,2,mosiadz); pas(-5,-1,1,2,mosiadz);
      break;
    case 'kusznik': case 'miotacz':
      wielokat(mosiadz, -10,-4,-9,-5,-3,0,-4,1);
      wielokat(stal, -10,0,-8,-4,-4,-6,-6,-3);
      break;
    case 'nozownik': case 'flanka':
      wielokat(stal, -11,-4,-5,-2,-3,1,-7,0);
      pas(-6,-2,1,3,mosiadz);
      break;
    case 'osilek': case 'skalny':
      wielokat(stal,-11,-4,-9,-7,-5,-6,-3,-3,-6,0,-10,-1);
      pas(-9,-5,4,1,blask);
      break;
    case 'szarza': case 'skok':
      wielokat(mosiadz,-11,-6,-6,-4,-4,-1,-9,-2);
      wielokat(stal,-9,-1,-5,0,-4,2,-7,2);
      break;
    case 'dowodca':
      wielokat(barwa,-10,-5,-7,-3,-6,-7,-4,-4,-2,-5,-3,-1,-9,-1);
      pas(-9,-2,6,1,blask);
      break;
    default:
      wielokat(barwa,-8,-4,-5,-5,-2,-3,-3,0,-8,-1);
  }
  // Zapinka i pióra o różnych długościach. Kolor nie jest jedynym wyróżnikiem.
  if (c.ranga >= 3) wielokat(barwa,-7,-4,-10,-8,-7,-7,-5,-4);
  if (c.stopien === 'elita' || c.stopien === 'czempion')
    wielokat(mosiadz,-7,-5,-8,-11,-5,-9,-5,-5);
  if (c.stopien === 'czempion') wielokat(blask,-6,-6,-5,-12,-3,-10,-4,-5);
  if (c.profilOdpornosci) {
    wielokat(ZYWIOLY[c.profilOdpornosci].kolor,-8,-2,-6,-4,-4,-2,-6,0);
    pas(-7,-3,1,1,0xffffff);
  }
  return g;
}

export function ustawSylwetke(g: Phaser.GameObjects.Graphics, e: Slime, q: number) {
  const w = e.scene.cameras.main.worldView;
  const widac = e.visible && !e.podZiemia && !e.inAir && !e.mimikra && !e.isCropped &&
    e.alpha > .3 && w.contains(e.x,e.y);
  if (g.visible !== widac) g.setVisible(widac);
  if (!widac) return;
  const skala = Math.max(.4, Math.min(1.1, (e.wysokoscChibi || e.displayHeight) / 41));
  const d = rotate(0, 2.5, -q);
  g.setPosition(e.x + d.x, e.y + d.y).setScale(skala, skala * e.scene.cameras.main.zoomX / e.scene.cameras.main.zoomY).setRotation(-q * Math.PI / 2)
    .setDepth(e.depth + .02).setAlpha(e.alpha);
}

/** Strzałki na ziemi pokazują tor ruchu od strony posiłków do środka. */
export function trop(scene: Phaser.Scene, x: number, y: number, kat: number) {
  const g = scene.add.graphics().setPosition(x,y).setDepth(1_000_050).setRotation(kat);
  for (const dx of [0, 6, 12]) {
    g.beginPath().moveTo(dx+3,-4).lineTo(dx,0).lineTo(dx+3,4);
    g.lineStyle(4,tusz,.94).strokePath().lineStyle(2,dx ? mosiadz : blask).strokePath();
  }
  return g;
}
