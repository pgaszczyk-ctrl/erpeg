import type Phaser from 'phaser';

// Kolor całego wypełnienia zależy od aktualnego udziału życia, także po leczeniu.
function mieszaj(a: number, b: number, t: number) {
  const r = Math.round((a >> 16) * (1 - t) + (b >> 16) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const blue = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return (r << 16) | (g << 8) | blue;
}

export const cssHp = (kolor: number) => '#' + kolor.toString(16).padStart(6, '0');
export const mniejRuchu = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)');

export function kolorWroga(f: number, hp: number) {
  if (f >= 1) return 0x8034d6;
  if (f <= .15 || hp <= 1) return 0xff242a;
  return f < .5 ? mieszaj(0xff242a, 0xd32788, (f - .15) / .35)
    : mieszaj(0xd32788, 0x8034d6, (f - .5) * 2);
}

export const pulsHp = 1600;
export const maloHp = (f: number) => f > 0 && f <= .25;
export const zoltyHp = 0xffda28;
export const jasnyHp = 0xfff580;
export function kolorGracza(f: number, czas?: number) {
  if (f >= 1) return 0x50d863;
  if (f > .25) return mieszaj(zoltyHp, 0x50d863, (f - .25) / .75);
  if (!maloHp(f) || czas === undefined || (mniejRuchu && mniejRuchu.matches)) return zoltyHp;
  return mieszaj(zoltyHp, jasnyHp, .5 - .5 * Math.cos(czas * 2 * Math.PI / pulsHp));
}

// Schodkowe narożniki i jasna krawędź pozostają widoczne na śniegu i po odbarwieniu.
// Alfa należy do obiektu. Nie nakładamy ciemnego tła na kolorową część paska.
export function rysujPasekHp(g: Phaser.GameObjects.Graphics, cx: number, y: number, w: number,
  f: number, kolor: number, extra = 0, trening = false, jednaWarstwa = false, cienki = false) {
  if (cienki) {
    // Pasek przeciwnika (właściciel, 25.12.2026: „cieńszy niż obecnie”): kreska z ciemnym tłem, bez ramki i refleksu.
    if (f <= 0) return;
    const x = cx - w / 2;
    g.fillStyle(0x100d1c, .85).fillRect(x - .5, y - .5, w + 1, 2.25);
    g.fillStyle(kolor).fillRect(x, y, Math.max(1.5, w * Math.min(1, f)), 1.25);
    return;
  }
  if (f <= 0 && extra <= 0) return;
  const x = cx - w / 2, h = 2.5;
  const fill = f > 0 ? Math.min(w, Math.max(1.5, w * f)) : 0;
  const end = Math.min(w, fill + w * extra);
  g.fillStyle(0x100d1c).fillRect(x, y - 1, w, 1).fillRect(x, y + h, w, 1)
    .fillRect(x - 1, y, 1, h).fillRect(x + end, y, w - end + 1, h);
  if (!jednaWarstwa && g.alpha < 1 && end < w) {
    // Mocniejszy cień pustej części pomaga odczytać długość bez koloru na śniegu.
    g.fillRect(x + end, y, w - end, h);
  }
  if (fill) {
    g.fillStyle(kolor).fillRect(x, y, fill, h);
    // Kolorowy rdzeń pod cienkim refleksem ogranicza prześwity trawy i śniegu przy alfa 0,5.
    if (!jednaWarstwa && g.alpha < 1) g.fillRect(x, y + .65, fill, h - .65);
    g.fillStyle(0xfff5e1, .48).fillRect(x, y, fill, .65);
    if (g.alpha < 1 && fill < w && !trening) {
      g.fillStyle(0xfff5e1, .9).fillRect(x + fill - .6, y, .6, h);
    }
  }
  if (end > fill) g.fillStyle(0x4aa3ff).fillRect(x + fill, y, end - fill, h);
  if (trening) g.fillStyle(0x100d1c).fillRect(cx - .6, y, 1.2, h);
}
