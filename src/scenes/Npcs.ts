import { zMgla } from '../ulica/mgielka';
import { formatCzasKrotki } from '../czasPodrozy';
import { SKALA_POSTACI } from '../skala';
import { bezPajakow } from '../ustawieniaGracza';
import Phaser from 'phaser';
import { TEX } from '../art';
import { hdOn, fitHd, hdFolkLooks, personOf, ensureHd } from '../sprites';
import type { CityMap, Place } from '../map/CityMap';
import { PX_PER_M } from '../map/CityMap';
import { rng } from '../rng';
import { srodekMapy } from '../map/sektory';
import {
  POZIOMY, MADRALE, SZANSA_NA_RACHUNEK, SZANSA_NA_LOGICZNA, MADRALA_CO_ILE_MIEJSC, MADRALA_ODLEGLOSC_M, type Zagadka,
} from '../content/zagadki';
import { PROSBY, NIE_POWTARZAJ_DNI, NAGRODA_PROSBY, DNI, DNI_BIERNIK, BLISKIE_MIASTA, DROGA_RAZY, ZAKUPY } from '../content/prosby';
import { DUZE_MIASTA } from '../content/pociagi';
import { levelForAge, najnizszyPoziom, poziomZagadki, rachunek } from '../poziomZagadek';

// Riddle-givers ("mądrale"): people standing on streets about 500 m from
// schools and churches. Where they stand and what they ask changes every day;
// each one has one riddle a day, matched to the player's age.

export interface Npc {
  id: string;
  x: number;
  y: number;
  name: string;
  greeting: string;
  /** -1 easy, 0 normal, +1 hard (relative to the player's age). */
  difficulty: number;
  /** A woman (her requests say „miałam”, not „miałem”). */
  female?: boolean;
  sprite?: Phaser.GameObjects.Sprite;
  bubble?: Phaser.GameObjects.Image;
}

export interface Riddle {
  question: string;
  answers: string[];
  correct: number;
  reward: number;
  level: string;
  /** What was asked – not asked again within NIE_POWTARZAJ_DNI days (session.seen). */
  key: string;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Today in local time, e.g. "2026-09-25". */
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export { levelForAge, najnizszyPoziom, poziomZagadki, rachunek };

/** Days since 1970 of a "YYYY-MM-DD" day (for "not again within 60 days"). */
export function dayNumber(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export interface Request {
  level: number;
  /** What was asked (the same key is not asked again within NIE_POWTARZAJ_DNI days). */
  key: string;
  question: string;
  answers: string[];
  correct: number;
  exp: number;
  coins: number;
  apples: number;
}

function shuffle<T>(a: T[], r: () => number) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const k = Math.PI / 180;
  const x = (b.lon - a.lon) * k * Math.cos(((a.lat + b.lat) / 2) * k);
  const y = (b.lat - a.lat) * k;
  return Math.hypot(x, y) * 6371;
};

/**
 * Today's request of one riddle-giver (content/prosby.ts): the first one in
 * this person's order for today that the player hasn't heard in the last
 * NIE_POWTARZAJ_DNI days. Days, times, distances and shopping are made up
 * from today's date, the clock and where the person stands.
 */
export function requestFor(npc: Npc, day: string, age: number, seen: Record<string, number>, where: { lat: number; lon: number } | null, now = new Date()): Request {
  const roll = rng(hash(`stars:${npc.id}:${day}`))();
  // Normal and Hardcore (12+): only the grown-up requests (owner, 19 Dec 2026); an old „Młody” character keeps 1–3.
  const level = age <= 7 ? Phaser.Math.Clamp(levelForAge(age) + npc.difficulty, 0, POZIOMY.length - 1)
    : najnizszyPoziom(age) >= 2 ? (roll < 0.55 ? 2 : 3) : roll < 0.4 ? 1 : roll < 0.8 ? 2 : 3;
  const r = rng(hash(`prosba:${npc.id}:${day}`));
  const g = (f: string, m: string) => (npc.female ? f : m);
  const n = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const today = dayNumber(day);
  const fresh = (key: string) => !(key in seen) || today - seen[key] >= NIE_POWTARZAJ_DNI;
  const dow = now.getDay();
  const otherDays = (right: number) => [DNI[right], ...shuffle(DNI.filter((_, i) => i !== right), r).slice(0, 3)];
  type Q = { key: string; q: string; a: string[] } | null;
  const makers: (() => Q)[] = [];
  for (const p of PROSBY) if (age <= 7 ? p.od <= level : p.od === level) makers.push(() => ({ key: p.id, q: p.tekst(g), a: p.odp }));
  const gen: [number, () => Q][] = [
    [0, () => ({ key: 'dzis', q: `Przepraszam, ${g('miałam', 'miałem')} trudną noc… Jaki dzisiaj mamy dzień tygodnia?`, a: otherDays(dow) })],
    [0, () => ({ key: 'jutro', q: 'Jutro idę do dentysty i już się denerwuję. Jaki jutro będzie dzień tygodnia?', a: otherDays((dow + 1) % 7) })],
    [1, () => {
      const k = n(2, 10);
      return { key: `za:${k}`, q: `Za ${k} dni mam urodziny! Jaki to będzie dzień tygodnia?`, a: otherDays((dow + k) % 7) };
    }],
    [1, () => {
      const d = n(0, 6);
      if (d === dow) return null;
      const left = (d - dow + 7) % 7;
      const opts = new Set([left]);
      while (opts.size < 4) opts.add(n(1, 8));
      return { key: `do:${d}`, q: `Liczę dni do wycieczki! Ile dni zostało do ${DNI_BIERNIK[d]}? (dziś nie liczymy)`, a: [...opts].map(String) };
    }],
    [1, () => {
      // An appointment 1–4 hours from now, on a full or half hour.
      const mins = now.getHours() * 60 + now.getMinutes();
      const at = Math.ceil((mins + n(60, 240)) / 30) * 30;
      if (at >= 21 * 60) return null;
      const left = Math.round((at - mins) / 5) * 5;
      const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} godz.${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
      const opts = new Set([left]);
      for (const d of shuffle([-60, 60, -30, 30, 90, 120], r)) if (opts.size < 4 && left + d > 0) opts.add(left + d);
      const hh = `${Math.floor(at / 60)}:${String(at % 60).padStart(2, '0')}`;
      return { key: `godz:${hh}`, q: `Przepraszam, jestem ${g('umówiona', 'umówiony')} do lekarza na ${hh}. Ile mam jeszcze czasu?`, a: [...opts].map(fmt) };
    }],
    [1, () => {
      if (!where) return null;
      const all = [...BLISKIE_MIASTA, ...DUZE_MIASTA].filter((c) => km(where, c) > 4);
      if (!all.length) return null;
      const c = all[n(0, all.length - 1)];
      const line = km(where, c);
      const road = line * (line > 100 ? DROGA_RAZY.daleko : DROGA_RAZY.blisko);
      const r20 = (v: number) => Math.max(20, Math.round(v / 20) * 20);
      const near = 'Tak, blisko – jakieś 5 minut drogi';
      const mid = 'No tak średnio, jakieś 20 minut drogi';
      const far = (v: number) => `Oj, kawał drogi – jakieś ${formatCzasKrotki(v * 1000)}`;
      const x = r20(road);
      let y = r20(road * (r() < 0.5 ? 1.8 : 0.5));
      if (y === x || y <= 20) y = x + 100;
      const right = road < 10 ? near : road < 30 ? mid : far(x);
      const rest = [near, mid, far(road < 30 ? r20(road + 80) : y)].filter((t) => t !== right);
      if (road >= 30) rest.push(far(x + (y > x ? 200 : 100)));
      return { key: `dystans:${c.nazwa}`, q: `Mam jechać na urodziny kuzynki. ${c.nazwa} – to gdzieś blisko?`, a: [right, ...rest.slice(0, 3)] };
    }],
    [0, () => {
      const [a, b] = shuffle([...ZAKUPY], r);
      if (level >= 2) {
        // 12+: a budget, not a plain sum (owner, 19 Dec 2026).
        const x = n(2, 6), kasa = x * a.cena + n(3, 12) * b.cena + n(0, b.cena - 1) + (level >= 3 ? n(1, 3) * 10 : 0);
        const ile = Math.floor((kasa - x * a.cena) / b.cena);
        const opts = new Set([ile]);
        while (opts.size < 4) opts.add(Math.max(0, ile + n(-3, 3)));
        return { key: `budzet:${a.co}${x}:${b.co}${kasa}`, q: `Mam w portfelu ${kasa} zł. Biorę ${x} szt. – ${a.co} po ${a.cena} zł. Ile najwięcej sztuk – ${b.co} po ${b.cena} zł – kupię za resztę?`, a: [...opts].map(String) };
      }
      const x = n(2, level >= 2 ? 9 : 5);
      const y = n(1, level >= 2 ? 6 : 3);
      const sum = x * a.cena + y * b.cena;
      const opts = new Set([sum]);
      while (opts.size < 4) opts.add(Math.max(1, sum + n(-4, 4)));
      return { key: `zakupy:${a.co}${x}:${b.co}${y}`, q: `Mam na liście: ${a.co} – ${x} szt. po ${a.cena} zł i ${b.co} – ${y} szt. po ${b.cena} zł. Ile razem zapłacę?`, a: [...opts].map((v) => `${v} zł`) };
    }],
  ];
  // The made-up kinds come up about as often as a third of the list (each tried a few times).
  for (const [od, make] of gen) if (age <= 7 ? od <= level : od === level) for (let i = 0; i < 3; i++) makers.push(make);
  let pick: { key: string; q: string; a: string[] } | null = null;
  for (const make of shuffle(makers, r)) {
    const q = make();
    if (q && fresh(q.key)) {
      pick = q;
      break;
    }
  }
  // Everything heard lately (hardly possible): shopping sums are endless.
  for (let i = 0; !pick && i < 50; i++) {
    const q = gen[gen.length - 1][1]();
    if (q && fresh(q.key)) pick = q;
  }
  pick ??= gen[gen.length - 1][1]()!;
  const order = shuffle(pick.a.map((_, i) => i), r);
  const apples = hash(pick.key + day) % 2 === 0;
  return {
    level, key: pick.key,
    question: age <= 7 ? pick.q : '★'.repeat(level) + ' ' + pick.q,
    answers: order.map((i) => pick!.a[i]),
    correct: order.indexOf(0),
    exp: NAGRODA_PROSBY.expNaPoziom[level],
    coins: apples ? 0 : NAGRODA_PROSBY.monety,
    apples: apples ? NAGRODA_PROSBY.jablka : 0,
  };
}

/** Today's riddle of one riddle-giver for a player of this age. */
export function riddleFor(npc: Npc, day: string, age: number, seen: Record<string, number> = {}): Riddle {
  const level = poziomZagadki(age, npc.difficulty);
  const r = rng(hash(`${npc.id}:${day}:${level}`));
  // „Bez pająków”: zagadka o pająku nie jest losowana (ustawieniaGracza.ts).
  const all = POZIOMY[level].zagadki;
  const pool = bezPajakow() ? all.filter((q) => !/pająk|spider/i.test(q.pytanie)) : all;
  // Made-up ones: bare sums for the little ones, stories and logic puzzles from level 2 (rachunek).
  const szansa = level >= 2 ? SZANSA_NA_LOGICZNA : SZANSA_NA_RACHUNEK;
  const today = dayNumber(day);
  const fresh = (k: string) => !(k in seen) || today - seen[k] >= NIE_POWTARZAJ_DNI;
  let z: Zagadka = rachunek(level, r);
  let key = '';
  // A few tries for one the player hasn't heard lately (made-up ones are practically always new).
  for (let t = 0; t < 12; t++) {
    z = r() < szansa || !pool.length ? rachunek(level, r) : pool[Math.floor(r() * pool.length)];
    key = `zag:${hash(z.pytanie).toString(36)}`;
    if (fresh(key)) break;
  }
  // Shuffle, remembering where the right answer went.
  const order = z.odpowiedzi.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    question: z.pytanie,
    answers: order.map((i) => z.odpowiedzi[i]),
    correct: order.indexOf(0),
    reward: POZIOMY[level].nagroda,
    level: POZIOMY[level].nazwa,
    key,
  };
}

export class Npcs {
  readonly list: Npc[] = [];

  /** World maps: schools and churches come with their tiles; each one decides by itself, once the ground round it is in. */
  private czekaja: Place[] = [];
  private nast = 0;

  constructor(private scene: Phaser.Scene, private city: CityMap, private day: string) {
    if (srodekMapy(city.id)) {
      this.czekaja = city.places.filter((p) => p.kind === 'school' || p.kind === 'church');
      const koniec = city.onPlaces((l) => this.czekaja.push(...l.filter((p) => p.kind === 'school' || p.kind === 'church')));
      scene.events.once('shutdown', () => koniec());
      return;
    }
    const r = rng(hash(`npcs:${city.id === 'lublin' ? '' : city.id}${day}`));
    const spots = city.places.filter((p) => p.kind === 'school' || p.kind === 'church');
    const dist = MADRALA_ODLEGLOSC_M * PX_PER_M;
    spots.forEach((p, i) => {
      if (Math.floor(r() * MADRALA_CO_ILE_MIEJSC) !== 0) return;
      // A walkable street point about 500 m away, in a random direction.
      for (let t = 0; t < 40; t++) {
        const a = r() * Math.PI * 2;
        const d = dist * (0.9 + r() * 0.2);
        const x = p.door.x + Math.cos(a) * d;
        const y = p.door.y + Math.sin(a) * d;
        if (!city.roadAt(x, y) || city.isBlocked(x, y) || city.isBlocked(x, y + 5)) continue;
        const who = MADRALE[Math.floor(r() * MADRALE.length)];
        this.list.push({ id: `${city.id === 'lublin' ? '' : `${city.id}/`}npc-${i}`, x, y, name: who.imie, greeting: who.powitanie, female: who.k, difficulty: Math.floor(r() * 3) - 1 });
        break;
      }
    });
  }

  /** The riddle-giver of one school or church of a world map, or null (the same for everyone, whichever map it is seen from). */
  private przy(p: Place): Npc | null {
    const { city } = this;
    const r = rng(hash(`npcs:${p.id}${this.day}`));
    if (Math.floor(r() * MADRALA_CO_ILE_MIEJSC) !== 0) return null;
    for (let t = 0; t < 40; t++) {
      const a = r() * Math.PI * 2, d = MADRALA_ODLEGLOSC_M * PX_PER_M * (0.9 + r() * 0.2);
      const x = p.door.x + Math.cos(a) * d, y = p.door.y + Math.sin(a) * d;
      if (!city.roadAt(x, y) || city.isBlocked(x, y) || city.isBlocked(x, y + 5)) continue;
      const who = MADRALE[Math.floor(r() * MADRALE.length)];
      return { id: `npc-${p.id}`, x, y, name: who.imie, greeting: who.powitanie, female: who.k, difficulty: Math.floor(r() * 3) - 1 };
    }
    return null;
  }
  private dojrzale(px: number, py: number) {
    const now = this.scene.time.now, R = MADRALA_ODLEGLOSC_M * 1.15 * PX_PER_M;
    if (!this.czekaja.length || now < this.nast) return;
    this.nast = now + 1000;
    const i = this.czekaja.findIndex(({ door: d }) => Math.abs(d.x - px) < R + 500 && Math.abs(d.y - py) < R + 500 &&
      this.city.ready({ x0: d.x - R, y0: d.y - R, x1: d.x + R, y1: d.y + R }));
    if (i < 0) return;
    const [p] = this.czekaja.splice(i, 1);
    const n = this.przy(p);
    if (n) this.list.push(n);
    this.nast = 0;
  }

  /** Shows the ones near the hero (sprites are made on the way), hides the rest. */
  update(px: number, py: number, isVisible: (x: number, y: number) => boolean, answered: (n: Npc) => boolean) {
    this.dojrzale(px, py);
    for (const n of this.list) {
      const near = Math.abs(n.x - px) < 400 && Math.abs(n.y - py) < 400;
      if (near && !n.sprite) {
        // One of the artist's townsfolk looks (owner, 6 Oct 2026: the small old purple figures out), the same one
        // every time for this riddle-giver, and a woman's look for a woman's name.
        // Grandmas and grandpas get an old look, everyone else a grown-up one (never a child).
        const wiek = /^(Babcia|Dziadek)/.test(n.name) ? 'starszy' : 'dorosly';
        const looks = hdOn ? hdFolkLooks().filter((t) => (personOf(t)?.plec === 'k') === n.female && personOf(t)?.wiek === wiek) : [];
        const tex = looks.length ? ensureHd(this.scene, looks[hash(`madrala:${n.id}`) % looks.length]) : null;
        if (tex && this.scene.textures.exists(tex)) {
          n.sprite = fitHd(this.scene.add.sprite(n.x, n.y, tex, 'down-0').setDepth(n.y));
        } else {
          n.sprite = this.scene.add.sprite(n.x, n.y, TEX.hero, 'down-0').setTint(0xc9a0ff).setDepth(n.y).setScale(SKALA_POSTACI);
        }
        zMgla(n.sprite);
        n.bubble = this.scene.add.image(n.x, n.y - (tex ? 16 : 13) * SKALA_POSTACI, TEX.bubble).setDepth(n.y + 1);
        this.scene.tweens.add({ targets: n.bubble, y: n.bubble.y - 2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        // It blinks, so a riddle waiting here catches the eye.
        this.scene.tweens.add({ targets: n.bubble, alpha: 0.25, duration: 360, yoyo: true, repeat: -1 });
      }
      if (!n.sprite) continue;
      const v = near && isVisible(n.x, n.y);
      n.sprite.setVisible(v);
      n.bubble!.setVisible(v && !answered(n));
    }
  }

  /** The riddle-giver standing next to (x, y), if any. */
  at(x: number, y: number, radius: number) {
    return this.list.find((n) => Math.abs(n.x - x) < radius && Math.abs(n.y - y) < radius && Math.hypot(n.x - x, n.y - y) < radius);
  }
}
