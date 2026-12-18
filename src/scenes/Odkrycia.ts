import type { MapRenderer } from '../map/MapRenderer';
import { grunt, stopa } from '../map/oznaczenia';
import type Phaser from 'phaser';
import type { CityMap, Odkrycie, RodzajOdkrycia } from '../map/CityMap';
import { tx } from '../i18n';

export function nazwaOdkrycia(typ: RodzajOdkrycia) {
  switch (typ) {
    case 'poczta':
      return tx('Sortuj przesyłki', 'Sort the mail');
    case 'zawor':
      return tx('Uruchom pompę', 'Start the pump');
    case 'depesza':
      return tx('Nadaj sygnał', 'Send the signal');
    case 'zapasy':
      return tx('Wybierz zapasy', 'Choose supplies');
  }
}

export function zadanie(p: Odkrycie) {
  const n = p.seed;
  const i = (n >>> 5) % 3;
  const tasuj = (a: string, b: string, c: string) =>
    [
      [a, b, c],
      [c, a, b],
      [b, c, a],
    ][i];
  const miejsce = p.ulica ? p.ulica + '\n' : '';
  switch (p.typ) {
    case 'zapasy':
      return {
        text:
          miejsce +
          tx(
            'W skrytce wędrowców zostały dwa pakunki. Weź jeden, drugi zostaw dla następnej osoby.',
            'Two packs remain in the travellers’ cache. Take one and leave the other for the next traveller.',
          ),
        buttons: [tx('Jabłko', 'Apple'), tx('Drewno', 'Wood')],
        correct: null,
      };
    case 'zawor': {
      const a = 2 + (n % 6),
        b = 2 + ((n >>> 8) % 7);
      return {
        text:
          miejsce +
          tx(
            `Woda nie dociera do poideł. Manometr pokazuje ${a}. O ile podnieść ciśnienie, żeby wskazówka stanęła na ${a + b}?`,
            `The troughs are dry. The gauge reads ${a}. How much pressure will bring it to ${a + b}?`,
          ),
        buttons: tasuj('+' + b, '+' + (b + 1), '+' + (b - 1)),
        correct: i,
      };
    }
    case 'depesza': {
      const kod = ((n % 8) + 1).toString(2).padStart(4, '0').replaceAll('0', '·').replaceAll('1', '—');
      const flip = (s: string) => (s === '·' ? '—' : '·');
      const last = flip(kod[3]);
      const znaki = (s: string) => [...s].join(' ');
      return {
        text:
          miejsce +
          tx(
            `Latarnik nadał  ${znaki(kod)} . Odeślij sygnał, zamieniając każdą kropkę na kreskę, a każdą kreskę na kropkę.`,
            `The lamplighter sent  ${znaki(kod)} . Reply by swapping every dot for a dash and every dash for a dot.`,
          ),
        buttons: tasuj([...kod].map(flip).join(''), kod, kod.slice(0, 3) + last).map(znaki),
        correct: i,
      };
    }
    case 'poczta': {
      const numer = 10 + (n % 80),
        j = 1 + ((n >>> 8) % 8);
      const kod = numer * 10 + j;
      return {
        text:
          miejsce +
          tx(
            `Poczta pneumatyczna pomieszała listy. Którą paczkę wysłać do skrytki ${numer}? Dwie pierwsze cyfry to numer skrytki.`,
            `The pneumatic post mixed up the mail. Which parcel goes to box ${numer}? The first two digits are the box number.`,
          ),
        buttons: tasuj(String(kod), String(kod - 10), String(kod + 10)),
        correct: i,
      };
    }
  }
}

// Small brass kiosk with a distinct pictogram and a gold quest pennant. Render once per type.
function szyld(scene: Phaser.Scene, typ: RodzajOdkrycia, g: ReturnType<typeof grunt>, slope: number) {
  const key = 'odkrycie-' + typ + '-' + g + '-' + slope;
  const side = Math.sign(slope);
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, 32, 36)!;
  const c = tex.getContext();
  // Tilt just the case, never the socket or the map-space interaction point.
  c.translate(5, 2);
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const dark = '#281b28',
    brass = '#e69b46',
    gold = '#ffeb8c';
  rect(8, 19, 6, 10, dark);
  rect(9, 20, 2, 8, brass);
  stopa(c, 11, 30, g);
  c.translate(11, 0);
  c.transform(1, slope/18, 0, 1, 0, 0);
  c.translate(-11, 0);
  // Overhanging lid, shaded side wall and enamel inset. The pictogram stays upright.
  for (let d = 3; d >= 0; d--) {
    rect(1 + side * d, 8 - d, 20, 16, d === 3 || !d ? dark : '#784339');
    if (d && d < 3) rect(1 + side * d, 8 - d, 20, 1, g === 'snieg' ? '#e5f1ff' : '#f6c073');
  }
  rect(2, 9, 18, 14, brass);
  rect(3, 9, 16, 1, gold);
  rect(3, 10, 16, 12, '#5e372c');
  rect(4, 11, 14, 10, typ === 'zapasy' ? '#247856' : typ === 'zawor' ? '#275586' : typ === 'poczta' ? '#9d4246' : '#614690');
  rect(6, 0, 10, 8, dark);
  rect(8, 1, 6, 9, dark);
  rect(10, 1, 2, 4, gold);
  rect(10, 6, 2, 1, gold);
  const icon = {
    zapasy: ['...#..##', '....##..', '.######.', '########', '########', '.######.', '..##.##.'],
    zawor: ['..####..', '.#.##.#.', '#..##..#', '########', '#..##..#', '.#.##.#.', '..####..'],
    depesza: ['....###.', '...###..', '..###...', '.######.', '...###..', '..###...', '.##.....'],
    poczta: ['........', '########', '#......#', '##....##', '#.####.#', '#......#', '########'],
  }[typ];
  icon.forEach((row, y) =>
    [...row].forEach((v, x) => {
      if (v === '#') rect(x + 7, y + 12, 1, 1, '#fff6c1');
    }),
  );
  tex.refresh();
  return key;
}

export class Odkrycia {
  private znaki = new Map<Odkrycie, Phaser.GameObjects.Image>();
  private quarter = -1;
  private next = 0;
  private x = Infinity;
  private y = Infinity;
  constructor(
    private scene: Phaser.Scene,
    private city: CityMap,
    private flagi: Record<string, number>,
  ) {}

  update(x: number, y: number, view: MapRenderer, q: number) {
    const now = this.scene.time.now;
    if (q === this.quarter && now < this.next && Math.abs(this.x - x) < 96 && Math.abs(this.y - y) < 96) return;
    this.next = now + 1500;
    this.quarter = q;
    this.x = x;
    this.y = y;
    const r = 480;
    const blisko = this.city.odkrycia.query({ x0: x - r, y0: y - r, x1: x + r, y1: y + r });
    for (const p of this.znaki.keys()) if (!blisko.has(p)) this.usun(p);
    for (const p of blisko) {
      if (this.flagi[p.id]) continue;
      const line = this.city.kierunekDrogi(p.x,p.y,48);
      const a = line ? Math.atan2(line.dy,line.dx) : 0;
      const bearing = a + q*Math.PI/2 + ((p.seed % 13)-6)*.025;
      const slope = (Math.cos(2*bearing) < 0 ? -1 : 1) * (Math.abs(Math.sin(2*bearing)) > .5 ? 2 : 1);
      const key = szyld(this.scene, p.typ, grunt(this.city, view, p.x, p.y), slope);
      const old = this.znaki.get(p);
      if (old) {
        if (old.texture.key !== key) old.setTexture(key);
        continue;
      }
      const img = this.scene.add
        .image(p.x, p.y, key)
        .setOrigin(0.5, 32 / 36)
        .setScale(0.67 * .9)
        .setDepth(p.y);
      this.znaki.set(p, img);
    }
  }

  usun(p: Odkrycie) {
    this.znaki.get(p)?.destroy();
    this.znaki.delete(p);
  }
}
