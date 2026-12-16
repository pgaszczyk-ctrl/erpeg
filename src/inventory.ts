import { LAMPA_TALIZMANU } from './content/talizmany';
import { bonusZestawu } from './content/katalog';
import { mnoznikProfesji } from './content/profesje';
import { obrazeniaBroni } from './content/bron';
import { WALKA, WALKA_SPECJALNE, zTabeli } from './content/walka';
import {
  PRZEDMIOTY, PLECAK, UMIEJETNOSCI, kosztPoziomu, MAKS_POZIOM,
  PODKOWA, TALIZMANY, SZYBKOSC_TALIZMANU, ZYCIE_PRZEDMIOTU, CELNOSC_PRZEDMIOTU, type Miejsce, type Przedmiot, type Umiejetnosc,
} from './content/przedmioty';
import { OWOCE, GRUPY, MIKSTURY_MAKS, KAMIENIE_MAKS, type Grupa, type Owoc } from './content/sklepy';
import { esencja } from './content/esencje';
import type { Zywiol } from './content/zywioly';
import type { IdUmiejetnosci } from './content/umiejetnosci';
import { ZUZYCIE, STRZALY, AMUNICJA, type Amunicja } from './content/zuzycie';

// The character's things: equipped items, a 5-slot backpack, skill practice
// and whether they learned magic. Fruit, vegetables, mushrooms and wood lie in
// the backpack by group (one slot each, up to PLECAK.owocowNaMiejsce); how
// many of each kind is kept only for selling (the prices differ).

export type Goods = { goods: Grupa; counts: Partial<Record<Owoc, number>> };
/** An essence flask (content/esencje.ts): dragged onto a weapon it imbues it for a while. */
export type Flask = { esencja: string };
export type Slot = { item: string } | Goods | Flask;

/** How many things of one group fit in one backpack/chest slot (potions: MIKSTURY_MAKS, the rest PLECAK.owocowNaMiejsce). */
export function stosGrupy(g: Grupa) {
  return g === 'mikstury' ? MIKSTURY_MAKS : g === 'kamienie' ? KAMIENIE_MAKS : PLECAK.owocowNaMiejsce;
}

/** How many things are in a goods slot. */
export function goodsN(s: Goods) {
  return Object.values(s.counts).reduce((a, b) => a + (b ?? 0), 0);
}

/** A slot from an old save ({ fruit, n }) or a new one. */
export function normalizeSlot(s: unknown): Slot | null {
  const o = s as { item?: string; fruit?: Owoc; n?: number; goods?: Grupa; counts?: Goods['counts']; esencja?: string } | null;
  if (!o) return null;
  if (o.esencja) return esencja(o.esencja) ? { esencja: o.esencja } : null;
  if (typeof o.item === 'string') return (item(o.item) || /^nowy_[a-z0-9_]{1,27}$/.test(o.item)) ? { item: o.item } : null;
  if (o.goods && GRUPY[o.goods]) return { goods: o.goods, counts: { ...o.counts } };
  if (o.fruit && OWOCE[o.fruit] && o.n) return { goods: OWOCE[o.fruit].grupa, counts: { [o.fruit]: o.n } };
  return null;
}

/** Icon and description of a slot (backpack, chest). */
export function goodsLabel(s: Goods) {
  const parts = (Object.entries(s.counts) as [Owoc, number][]).filter(([, n]) => n > 0).map(([f, n]) => `${OWOCE[f].mnoga} ${n}`);
  return `${GRUPY[s.goods].nazwa} ×${goodsN(s)}${parts.length > 1 ? ` (${parts.join(', ')})` : ''}`;
}

/** Moves as much as fits from goods slot `a` onto `b` (same group). */
export function mergeGoods(a: Goods, b: Goods) {
  let room = stosGrupy(b.goods) - goodsN(b);
  for (const f of Object.keys(a.counts) as Owoc[]) {
    const take = Math.min(room, a.counts[f] ?? 0);
    if (!take) continue;
    b.counts[f] = (b.counts[f] ?? 0) + take;
    a.counts[f]! -= take;
    room -= take;
  }
}

export interface Gear {
  equip: Record<Miejsce, string | null>;
  bag: Slot[];
  skills: Record<Umiejetnosc, number>;
  magic: boolean;
  /** Imbued weapons: item id → essence and until when (Date.now ms). */
  imbue: Record<string, { e: string; until: number }>;
  /** Wear: item id → blows/shots used up (content/zuzycie.ts). */
  wear: Record<string, number>;
  /** Ammunition per kind (STRZALY.kolczan of each at most): arrows, bolts, bullets. */
  ammo: Record<Amunicja, number>;
}

export const gear: Gear = freshGear();

export function freshGear(): Gear {
  return {
    equip: { bron: 'kijek', dystans: null, zbroja: null, helm: null, buty: null, amulet: null, talizman: null, talizman2: null, talizman3: null },
    bag: [],
    skills: { miecz: 0, luk: 0, magia: 0 },
    magic: false,
    imbue: {},
    wear: {},
    ammo: { strzaly: 0, belty: 0, naboje: 0 },
  };
}

export function item(id: string | null | undefined): Przedmiot | undefined {
  return id ? PRZEDMIOTY.find((p) => p.id === id) : undefined;
}

/** Loads gear from a save, converting saves from before the backpack. */
export function loadGear(save: {
  equip?: Gear['equip']; bag?: Slot[]; skills?: Gear['skills']; magic?: boolean; nasycenia?: Gear['imbue'];
  zuzycie?: Gear['wear']; strzaly?: number; belty?: number; naboje?: number;
  sword?: string; swordSkill?: number; fruits?: Partial<Record<Owoc, number>>;
}) {
  const g = freshGear();
  if (save.equip) Object.assign(g.equip, save.equip);
  else if (save.sword && item(save.sword)) g.equip.bron = save.sword; // old "sword" field
  // Old saves kept one slot per fruit kind: now they merge by group.
  const old: Goods[] = [];
  for (const raw of save.bag ?? []) {
    const s = normalizeSlot(raw);
    if (!s) continue;
    if ('goods' in s) old.push(s);
    else g.bag.push(s);
  }
  g.bag = g.bag.slice(0, PLECAK.miejsc);
  if (save.skills) Object.assign(g.skills, save.skills);
  else if (save.swordSkill) g.skills.miecz = pointsForLevel(1 + save.swordSkill * 2); // old school levels
  g.magic = !!save.magic;
  for (const [id, v] of Object.entries(save.nasycenia ?? {})) if (v && esencja(v.e) && v.until > Date.now()) g.imbue[id] = { e: v.e, until: v.until };
  for (const [id, n] of Object.entries(save.zuzycie ?? {})) {
    const p = item(id);
    if (p?.wytrzymalosc && n > 0) g.wear[id] = Math.min(n, p.wytrzymalosc);
    else if (!p && /^nowy_[a-z0-9_]{1,27}$/.test(id) && Number.isFinite(n) && n > 0) g.wear[id] = n;
  }
  // Characters from before arrows get a full quiver, so their bow keeps working.
  const fill = (n: number | undefined, start: number) => Math.max(0, Math.min(STRZALY.kolczan, Math.round(n ?? start)));
  g.ammo = { strzaly: fill(save.strzaly, STRZALY.naStart), belty: fill(save.belty, 0), naboje: fill(save.naboje, 0) };
  // Bows and wands used to go in the second hand; now they are held in the main hand.
  const off = item(g.equip.dystans);
  if (off && off.miejsce === 'bron' && !jednoreczna(off) && g.bag.length < PLECAK.miejsc) {
    g.bag.push({ item: off.id });
    g.equip.dystans = null;
  }
  Object.assign(gear, g);
  for (const s of old) for (const [f, n] of Object.entries(s.counts) as [Owoc, number][]) for (let i = 0; i < n; i++) addFruit(f);
  for (const [f, n] of Object.entries(save.fruits ?? {}) as [Owoc, number][]) for (let i = 0; i < n; i++) addFruit(f);
}

export function saveGear() {
  return { equip: gear.equip, bag: gear.bag, skills: gear.skills, magic: gear.magic, nasycenia: gear.imbue, zuzycie: gear.wear, strzaly: gear.ammo.strzaly, belty: gear.ammo.belty, naboje: gear.ammo.naboje };
}

// ---------------------------------------------------------------- skills

/** Total practice needed to reach `level` (level 1 needs 0). */
export function pointsForLevel(level: number) {
  let total = 0;
  for (let l = 2; l <= level; l++) total += kosztPoziomu(l);
  return total;
}

export function skillLevel(skill: Umiejetnosc) {
  const p = gear.skills[skill];
  let l = 1;
  while (l < MAKS_POZIOM && p >= pointsForLevel(l + 1)) l++;
  return l;
}

/** The character's level for item requirements (set by GameScene; 1 until then). */
let poziomPostaciFn = () => 1;
export function ustawPoziomPostaci(fn: () => number) { poziomPostaciFn = fn; }
export const poziomTeraz = () => poziomPostaciFn();

/**
 * An item's requirements, shared by click, drag, loot and combat: the character's level (`wymaganyPoziom`, any item)
 * and, for weapons, the weapon skill (owner, 25 Nov 2026: „niektóre przedmioty nie mogą być użyte, jeśli brakuje
 * krzepy”). Null = it can be used.
 */
export function weaponRequirement(id: string | null | undefined): string | null {
  const p = item(id);
  if (!p) return null;
  if (p.wymaganyPoziom && poziomPostaciFn() < p.wymaganyPoziom) return `Wymaga poziomu postaci: ${p.wymaganyPoziom}`;
  if (p.miejsce !== 'bron') return null;
  const skill: Umiejetnosc = p.rodzaj === 'magia' ? 'magia' : p.rodzaj === 'luk' ? 'luk' : 'miecz';
  const required = p.wymaganySkill ?? 1;
  return skillLevel(skill) < required ? `Wymaga ${UMIEJETNOSCI[skill].dopelniacz}: ${required}` : null;
}

/** Progress inside the current level, for the character sheet. */
export function skillProgress(skill: Umiejetnosc) {
  const level = skillLevel(skill);
  if (level >= MAKS_POZIOM) return { level, into: 1, need: 1 };
  const base = pointsForLevel(level);
  return { level, into: gear.skills[skill] - base, need: pointsForLevel(level + 1) - base };
}

/** Adds practice; returns the new level if it went up. */
export function practice(skill: Umiejetnosc, points = 1): number | null {
  const before = skillLevel(skill);
  gear.skills[skill] += points * mnoznikProfesji(skill);
  const after = skillLevel(skill);
  return after > before ? after : null;
}

/** Time between attacks of that kind, in ms. */
export function cooldown(skill: Umiejetnosc) {
  const ms = Math.round(baseCooldown(skill) / WALKA.tempoGracza);
  const chwyt = skill === 'miecz' && item(gear.equip.bron)?.oburacz;
  if (!chwyt) return ms;
  const S = WALKA_SPECJALNE.seria;
  if (chwyt === 'lina') return Math.max(S.zamachMs + S.lotMs + S.powrotMs, ms + 200);
  return ms + { miecz: 95, topor: 135, mlot: 175 }[chwyt];
}

function baseCooldown(skill: Umiejetnosc) {
  const lvl = skillLevel(skill);
  if (skill === 'miecz') return zTabeli(WALKA.miecz.przerwa, lvl);
  if (skill === 'luk') return Math.round(Math.max(WALKA.luk.najkrotszaPrzerwa, zTabeli(WALKA.luk.przerwa, lvl)));
  const u = UMIEJETNOSCI[skill];
  return Math.max(300, u.przerwa - (lvl - 1) * u.szybciejNaPoziom);
}

/** Chance (0–1) that an attack lands: the skill's table plus the difficulty's bonus. */
export function hitChance(skill: Umiejetnosc, strong: boolean, bonus = 0) {
  const lvl = skillLevel(skill);
  let pct = 100;
  if (skill === 'miecz') pct = strong ? 100 : zTabeli(WALKA.miecz.trafienie, lvl);
  else if (skill === 'luk') pct = zTabeli(strong ? WALKA.luk.mocnyTrafienie : WALKA.luk.trafienie, lvl);
  return Math.min(100, pct + bonus) / 100;
}

/** How many times harder a strong attack of that kind hits. */
export function strongFactor(skill: Umiejetnosc) {
  if (item(gear.equip.bron)?.obrazenia) return 1.5;
  if (skill === 'miecz') return zTabeli(WALKA.miecz.mocnyMnoznik, skillLevel('miecz'));
  if (skill === 'luk') return WALKA.luk.mocnyMnoznik;
  return WALKA.mnoznikCzaru;
}

/** Chance (0–1) that an arrow kills an ordinary monster at once. */
export function instaKillChance() {
  return zTabeli(WALKA.luk.natychmiast, skillLevel('luk')) / 100;
}

/** Skills the character can use (shown on the character sheet). */
export function availableSkills(): Umiejetnosc[] {
  const out: Umiejetnosc[] = ['miecz'];
  const hasBow = item(gear.equip.bron)?.rodzaj === 'luk';
  const bagBow = gear.bag.some((s) => 'item' in s && item(s.item)?.rodzaj === 'luk');
  if (hasBow || bagBow || gear.skills.luk > 0) out.push('luk');
  if (gear.magic) out.push('magia');
  return out;
}

// ---------------------------------------------------------------- equipment

let luckCarry = 0;
/** Coins from monsters and gangs: 10% more while the Podkowa Szczęścia is worn (fractions add up). */
export function luckyCoins(n: number) {
  if (!TALIZMANY.some((m) => item(gear.equip[m])?.efekt === 'szczescie')) return n;
  const v = n * PODKOWA + luckCarry;
  const whole = Math.floor(v);
  luckCarry = v - whole;
  return whole;
}

/** Lamp reach bonus from worn 'lampa' talismans (atlas stage 2b: Latarenka z błon). */
export function lampaBonus() {
  const bonus = TALIZMANY.reduce((sum, m) => {
    const t = item(gear.equip[m]);
    return sum + (t?.efekt === 'lampa' ? t.premiaSwiatla ?? LAMPA_TALIZMANU : 0);
  }, 0);
  return Math.min(1.5, bonus);
}

/** Walking bonus from worn speed talismans (+SZYBKOSC_TALIZMANU each). */
export function gearSpeedBonus() {
  return TALIZMANY.filter((m) => item(gear.equip[m])?.efekt === 'szybkosc').length * SZYBKOSC_TALIZMANU
    + Object.values(gear.equip).reduce((n, id) => n + (item(id)?.bieg ?? 0), 0) + bonusZestawu('bieg', gear.equip) / 100;
}

/** Extra hit chance (percentage points) from worn items with the 'celnosc' effect. */
export function gearAimBonus() {
  return Object.values(gear.equip).filter((id) => item(id)?.efekt === 'celnosc').length * CELNOSC_PRZEDMIOTU + bonusZestawu('celnosc', gear.equip);
}

/** Extra life (half-hearts) from worn items with the 'zycie' effect. */
export function gearLifeBonus() {
  return Object.values(gear.equip).filter((id) => item(id)?.efekt === 'zycie').length * ZYCIE_PRZEDMIOTU + bonusZestawu('zycie', gear.equip);
}

/**
 * Dual wielding (owner, 25 Nov 2026: „zezwalaj na offhand drugiej broni jednoręcznej – 2 miecze, 2 pistolety, pistolet
 * i tarcza; nie pokazujemy co robi, tylko dodajemy bonusy za to co druga broń robi w całości + 50% obrażeń broni z drugiej
 * ręki”). One-handed = a melee weapon (not a tool, not the stick), a steam pistol or a wand; bows and crossbows need
 * both hands. The second weapon works only while the main hand is one-handed too.
 */
export const DRUGA_REKA_UDZIAL = 0.5;
export function jednoreczna(p: Przedmiot | undefined): boolean {
  if (!p || p.miejsce !== 'bron' || p.narzedzie || p.oburacz || p.pojazd || p.id === 'kijek') return false;
  return !p.rodzaj || p.rodzaj === 'magia' || p.amunicja === 'naboje';
}

/** The weapon in the second hand when it fights along (main hand one-handed or the stick, requirements met). */
export function bronDrugiejReki(): Przedmiot | undefined {
  const off = item(gear.equip.dystans);
  if (!off || off.miejsce !== 'bron' || !jednoreczna(off) || weaponRequirement(off.id)) return undefined;
  const main = item(gear.equip.bron);
  if (main && main.id !== 'kijek' && !jednoreczna(main)) return undefined;
  return off;
}

/** The weapon(s) whose powers work now: the main hand, then a second-hand weapon. */
function bronieWRekach(): string[] {
  const off = bronDrugiejReki();
  return [gear.equip.bron, off?.id].filter((x): x is string => !!x);
}

/** Special power of the weapon in hand (mythic items); a second-hand weapon's when the main one has none. */
export function weaponEffect() {
  for (const id of bronieWRekach()) {
    if (weaponRequirement(id) || powerRequirement(id)) continue;
    const e = item(id)?.efekt;
    if (e) return e;
  }
  return undefined;
}

/** Does either weapon in hand have this power working now (glow from one sword, lightning from the other)? */
export function efektBroni(e: NonNullable<Przedmiot['efekt']>) {
  return bronieWRekach().some((id) => !weaponRequirement(id) && !powerRequirement(id) && item(id)?.efekt === e);
}

/** The skill an item's power depends on: its weapon kind; shields and other second-hand gear follow the melee skill. */
export function powerSkill(id: string | null | undefined): Umiejetnosc {
  const p = item(id);
  return p?.rodzaj === 'magia' ? 'magia' : p?.rodzaj === 'luk' ? 'luk' : 'miecz';
}

/** Why an item's own power (efekt) is still asleep: its skill below `mocWymaga`. Null = it works. */
export function powerRequirement(id: string | null | undefined): string | null {
  const p = item(id);
  if (!p?.mocWymaga || !(p.efekt || p.zywiol || p.specjalny)) return null;
  const skill = powerSkill(id);
  return skillLevel(skill) < p.mocWymaga ? `Moc przedmiotu – wymaga ${UMIEJETNOSCI[skill].dopelniacz}: ${p.mocWymaga}` : null;
}

/** Physical family of the equipped melee weapon, including quality variants. */
export function rodzajCiosu(): 'tepe' | 'ostrze' {
  const p = item(gear.equip.bron);
  const rodzina = p?.baza ?? p?.id;
  return !rodzina || rodzina === 'kijek' || p?.oburacz === 'mlot' || rodzina === 'kamien_na_sznurku' || /mlot|maczug/.test(rodzina) ? 'tepe' : 'ostrze';
}

/** The element of the weapon in hand: an essence rubbed in wins, then the weapon's own (only while its power works). */
export function zywiolBroni(id?: string | null): Zywiol | undefined {
  if (id === undefined) return zywiolJednej(gear.equip.bron) ?? zywiolJednej(bronDrugiejReki()?.id);
  return zywiolJednej(id);
}
function zywiolJednej(id: string | null | undefined): Zywiol | undefined {
  const e = imbueOf(id)?.e;
  if (e?.zywiol) return e.zywiol;
  const p = item(id);
  if (!p?.zywiol || weaponRequirement(id) || mocUspiona(id)) return undefined;
  return p.zywiol;
}

/** The weapon's own special attack (Excalibur's Blask), only while its power works. */
export function specjalnyBroni(id?: string | null): IdUmiejetnosci | undefined {
  if (id === undefined) return specjalnyJednej(gear.equip.bron) ?? specjalnyJednej(bronDrugiejReki()?.id);
  return specjalnyJednej(id);
}
function specjalnyJednej(id: string | null | undefined): IdUmiejetnosci | undefined {
  const p = item(id);
  if (!p || weaponRequirement(id) || mocUspiona(id)) return undefined;
  if (p.oburacz && !p.specjalny) return p.oburacz === 'lina' ? 'seria' : 'wir';
  return p.specjalny;
}

/** Chain lightning (Gromowładny): its numbers when the hero's magic is high enough, else undefined. */
export function lancuchBroni(id?: string | null): Przedmiot['lancuch'] {
  if (id === undefined) return lancuchJednej(gear.equip.bron) ?? lancuchJednej(bronDrugiejReki()?.id);
  return lancuchJednej(id);
}
function lancuchJednej(id: string | null | undefined): Przedmiot['lancuch'] {
  const p = item(id);
  if (!p?.lancuch || weaponRequirement(id) || mocUspiona(id)) return undefined;
  return skillLevel('magia') >= p.lancuch.magia ? p.lancuch : undefined;
}

/** Why chain lightning sleeps (magic too low). */
export function lancuchWymaga(id: string | null | undefined): string | null {
  const p = item(id);
  if (!p?.lancuch) return null;
  return skillLevel('magia') < p.lancuch.magia ? `Łańcuch piorunów – wymaga ${UMIEJETNOSCI.magia.dopelniacz}: ${p.lancuch.magia}` : null;
}

/** The item's power sleeps: its skill is below `mocWymaga` (an item without `efekt` may still have one). */
function mocUspiona(id: string | null | undefined) {
  const p = item(id);
  return !!p?.mocWymaga && skillLevel(powerSkill(id)) < p.mocWymaga;
}

/** A blow of the weapon in hand: skill level + WALKA.zaMoc × its power (content/walka.ts). */
let poziomBroni = () => 1;
export function ustawPoziomBroni(provider: () => number) { poziomBroni = provider; }

/** Without a random source return the stable mean for HUD, enemy scaling and previews. */
export function meleeDamage(los?: () => number) {
  if (weaponRequirement(gear.equip.bron)) return 0;
  return ciosJednej(item(gear.equip.bron), los) + drugaRekaDodaje(los);
}

/** Half of what the second-hand weapon would deal on its own (its own skill), added to every blow and shot. */
function drugaRekaDodaje(los?: () => number) {
  const off = bronDrugiejReki();
  if (!off) return 0;
  return DRUGA_REKA_UDZIAL * (off.rodzaj ? strzalJednej(off, los) : ciosJednej(off, los));
}

function ciosJednej(p: Przedmiot | undefined, los?: () => number) {
  // A bow or wand used as a club, or a broken sword, is no better than a stick.
  if (p && !p.rodzaj && !isBroken(p.id)) {
    const damage = obrazeniaBroni(p, poziomBroni(), skillLevel('miecz') - 1, los);
    if (damage !== null) return damage;
  }
  const moc = p && !p.rodzaj && !isBroken(p.id) ? p.moc : 1;
  return skillLevel('miecz') + WALKA.zaMoc * moc;
}

/** A shot of the bow / a spell of the wand in hand (a magic item in the other hand adds its power to spells). */
export function shotDamage(weapon: Przedmiot, los?: () => number) {
  if (weaponRequirement(weapon.id)) return 0;
  return strzalJednej(weapon, los) + (weapon.id === gear.equip.dystans ? 0 : drugaRekaDodaje(los));
}

function strzalJednej(weapon: Przedmiot, los?: () => number) {
  const skill: Umiejetnosc = weapon.rodzaj === 'magia' ? 'magia' : 'luk';
  if (!isBroken(weapon.id)) {
    const damage = obrazeniaBroni(weapon, poziomBroni(), skillLevel(skill) - 1, los);
    if (damage !== null) return damage * (skill === 'luk' ? WALKA.luk.obrazeniaMnoznik : 1);
  }
  const off = item(gear.equip.dystans);
  // A magic item adds to spells, a quiver (second hand, rodzaj 'luk') to bow shots.
  const extra = off?.miejsce === 'dystans' && off.rodzaj === skill ? off.moc : 0;
  return (skillLevel(skill) + WALKA.zaMoc * ((isBroken(weapon.id) ? 1 : weapon.moc) + extra)) * (skill === 'luk' ? WALKA.luk.obrazeniaMnoznik : 1);
}

// ---------------------------------------------------------------- wear and arrows

/** What is left of an item that wears out (null = it doesn't). */
export function condition(id: string | null | undefined): { left: number; max: number } | null {
  const max = item(id)?.wytrzymalosc;
  if (!id || !max) return null;
  return { left: Math.max(0, max - (gear.wear[id] ?? 0)), max };
}

export function isBroken(id: string | null | undefined) {
  const c = condition(id);
  return !!c && c.left <= 0;
}

/**
 * One blow or shot of an item: wears it out when `wearOn` (the difficulty) –
 * glass always. 'warn' = it just got blunt, 'broken' = it just broke,
 * 'shattered' = glass gone (back to the stick).
 */
export function useWeapon(id: string | null | undefined, wearOn: boolean): 'ok' | 'warn' | 'broken' | 'shattered' {
  const p = item(id);
  const c = condition(id);
  if (!p || !c || c.left <= 0 || !(wearOn || p.szklany)) return 'ok';
  gear.wear[p.id] = (gear.wear[p.id] ?? 0) + 1;
  const left = c.left - 1;
  if (left <= 0) {
    if (!p.szklany) return 'broken';
    // Glass shatters: the sword is gone.
    delete gear.wear[p.id];
    for (const m of Object.keys(gear.equip) as Miejsce[]) if (gear.equip[m] === p.id) gear.equip[m] = m === 'bron' ? 'kijek' : null;
    const at = gear.bag.findIndex((s) => 'item' in s && s.item === p.id);
    if (at >= 0) gear.bag.splice(at, 1);
    return 'shattered';
  }
  const warnAt = Math.max(1, Math.round((c.max * ZUZYCIE.ostrzezenieProcent) / 100));
  return left === warnAt ? 'warn' : 'ok';
}

/** Coins to repair an item fully (0 = nothing to repair, glass can't be). */
export function repairCost(id: string) {
  const p = item(id);
  const c = condition(id);
  if (!p || !c || p.szklany || c.left >= c.max) return 0;
  return Math.max(1, Math.ceil((p.cena * ZUZYCIE.naprawaCzescCeny * (c.max - c.left)) / c.max));
}

export function repair(id: string) {
  delete gear.wear[id];
}

/** Owned items (worn first, then the backpack) that a shop could repair. */
export function repairable(): string[] {
  const ids = [...Object.values(gear.equip), ...gear.bag.map((s) => ('item' in s ? s.item : null))];
  return [...new Set(ids.filter((id): id is string => !!id && repairCost(id) > 0))];
}

/** An owned axe that still cuts (worn or in the backpack), or null. */
export function axe(): string | null {
  const ids = [gear.equip.bron, ...gear.bag.map((s) => ('item' in s ? s.item : null))];
  return ids.find((id) => item(id)?.narzedzie === 'siekiera' && !isBroken(id)) ?? null;
}

/** Any axe owned, even a blunt one (the shop then doesn't offer another). */
export function ownsAxe() {
  return [gear.equip.bron, ...gear.bag.map((s) => ('item' in s ? s.item : null))].some((id) => item(id)?.narzedzie === 'siekiera');
}

/** What a ranged weapon shoots (null for swords and magic). */
export function ammoOf(p: Przedmiot | undefined): Amunicja | null {
  return p?.rodzaj === 'luk' ? (p.amunicja ?? 'strzaly') : null;
}

/** Takes one piece of ammunition; false when there is none. */
export function takeAmmo(k: Amunicja) {
  if (gear.ammo[k] <= 0) return false;
  gear.ammo[k]--;
  return true;
}

/** Room left for that kind. */
export function ammoRoom(k: Amunicja) {
  return Math.max(0, STRZALY.kolczan - gear.ammo[k]);
}

export function addAmmo(k: Amunicja, n: number) {
  gear.ammo[k] = Math.min(STRZALY.kolczan, gear.ammo[k] + Math.max(0, n));
}

/** Kinds of ammunition the owned ranged weapons (worn or in the backpack) shoot: the shop sells those. */
export function ownedAmmo(): Amunicja[] {
  const ids = [gear.equip.bron, ...gear.bag.map((s) => ('item' in s ? s.item : null))];
  const kinds = new Set(ids.map((id) => ammoOf(item(id))).filter((k): k is Amunicja => !!k));
  return (Object.keys(AMUNICJA) as Amunicja[]).filter((k) => kinds.has(k));
}

/** The equipped ranged weapon, if it can be used (magic needs the skill). */
export function rangedWeapon(): Przedmiot | null {
  const r = item(gear.equip.bron);
  if (!r?.rodzaj || r.miejsce !== 'bron' || weaponRequirement(r.id)) return null;
  if (r.rodzaj === 'magia' && !gear.magic) return null;
  return r;
}

export function defense() {
  // A shield in the second hand (no `rodzaj`: not a magic item) counts like armour.
  const off = item(gear.equip.dystans);
  const shield = off && off.miejsce === 'dystans' && !off.rodzaj ? off.moc : 0;
  // Talismans with the 'obrona' effect count too (Filtr aetherowy).
  const charms = TALIZMANY.reduce((sum, m) => sum + (item(gear.equip[m])?.efekt === 'obrona' ? item(gear.equip[m])!.moc : 0), 0);
  return (['zbroja', 'helm', 'buty'] as Miejsce[]).reduce((sum, m) => sum + (item(gear.equip[m])?.moc ?? 0), shield + charms + bonusZestawu('pancerz', gear.equip));
}

/** Legacy arena snapshots keep their field; armour now mitigates damage instead. */
export function blockChance() { return 0; }

export function owns(id: string) {
  return Object.values(gear.equip).includes(id) || gear.bag.some((s) => 'item' in s && s.item === id);
}

/** Puts a new item on (if that slot is free) or into the backpack. */
export function addItem(id: string): 'equipped' | 'bag' | false {
  const p = item(id);
  if (!p) return false;
  if (p.pojazd || p.leczenie) {
    if (gear.bag.length >= PLECAK.miejsc) return false;
    gear.bag.push({ item: id });
    return 'bag';
  }
  // Talismans always go into the backpack first: they work once dragged onto a talisman place.
  if (TALIZMANY.includes(p.miejsce) && gear.bag.length < PLECAK.miejsc) {
    gear.bag.push({ item: id });
    return 'bag';
  }
  const m = slotFor(p.miejsce);
  if (!konfliktRak(id, m) && !weaponRequirement(id) && (!gear.equip[m] || gear.equip[m] === 'kijek')) {
    // A stick is not worth keeping when a real sword comes along (with a bow or wand it goes to the backpack).
    if (gear.equip[m] === 'kijek' && (p.rodzaj || p.narzedzie) && gear.bag.length < PLECAK.miejsc) gear.bag.push({ item: 'kijek' });
    gear.equip[m] = id;
    return 'equipped';
  }
  if (gear.bag.length >= PLECAK.miejsc) return false;
  gear.bag.push({ item: id });
  return 'bag';
}

/** Where an item of that kind goes: a talisman takes the first free of the three talisman places. */
function slotFor(m: Miejsce): Miejsce {
  if (!TALIZMANY.includes(m)) return m;
  return TALIZMANY.find((t) => !gear.equip[t]) ?? 'talizman';
}

/** Swaps a backpack item with what is worn in its place. */
export function equipFromBag(index: number) {
  const s = gear.bag[index];
  if (!s || !('item' in s)) return;
  const p = item(s.item)!;
  if (p.pojazd || p.leczenie || weaponRequirement(p.id)) return;
  const m = slotFor(p.miejsce);
  if (konfliktRak(s.item, m)) return;
  const worn = gear.equip[m];
  gear.equip[m] = s.item;
  if (worn && worn !== 'kijek') gear.bag[index] = { item: worn };
  else gear.bag.splice(index, 1);
  return m;
}

export function unequip(m: Miejsce): boolean {
  const worn = gear.equip[m];
  if (!worn || worn === 'kijek') return false;
  if (gear.bag.length >= PLECAK.miejsc) return false;
  gear.bag.push({ item: worn });
  gear.equip[m] = m === 'bron' ? 'kijek' : null;
  return true;
}

/** Lent guard kit (src/scenes/NaborStrazy.ts): not to be sold or dropped while the training lasts. */
const zablokowane = new Set<string>();
export function zablokujPrzedmioty(ids: readonly string[]) {
  zablokowane.clear();
  for (const id of ids) zablokowane.add(id);
}
export const zablokowany = (id: string) => zablokowane.has(id);

// Check the selected instance again at confirmation. A same-name duplicate can occupy another slot.
export function wyjmijDoUpuszczenia(at: Place, expected: Slot): Slot | undefined {
  if ('item' in expected && zablokowany(expected.item)) return;
  if (at.zone === 'eq') {
    if (!('item' in expected) || expected.item === 'kijek' || gear.equip[at.m] !== expected.item) return;
    gear.equip[at.m] = at.m === 'bron' ? 'kijek' : null;
    return expected;
  }
  if (at.zone === 'bag' && gear.bag[at.i] === expected) return gear.bag.splice(at.i, 1)[0];
}

/** Takes one item away (a story item handed over in a mission): from the backpack first, else off the body. */
export function takeItem(id: string): boolean {
  const i = gear.bag.findIndex((s) => 'item' in s && s.item === id);
  if (i >= 0) {
    gear.bag.splice(i, 1);
    return true;
  }
  const m = (Object.keys(gear.equip) as Miejsce[]).find((k) => gear.equip[k] === id);
  if (!m) return false;
  gear.equip[m] = m === 'bron' ? 'kijek' : null;
  return true;
}

/** Prepared food stays an ordinary saved item, also usable by item-based quests. */
export function foodCount(id: string) {
  return gear.bag.filter(s => 'item' in s && s.item === id).length
    + Object.values(gear.equip).filter(v => v === id).length;
}

export function nextFood() {
  return [...gear.bag.map(s => 'item' in s ? s.item : null), ...Object.values(gear.equip)]
    .map(id => item(id)).find(p => (p?.leczenie ?? 0) > 0);
}

// ---------------------------------------------------------------- fruit

const goodsSlots = () => gear.bag.filter((s): s is Goods => 'goods' in s);
const dropEmpty = () => (gear.bag = gear.bag.filter((s) => !('goods' in s) || goodsN(s) > 0));

export function addFruit(f: Owoc): boolean {
  const g = OWOCE[f].grupa;
  const slot = goodsSlots().find((s) => s.goods === g && goodsN(s) < stosGrupy(g));
  if (slot) {
    slot.counts[f] = (slot.counts[f] ?? 0) + 1;
    return true;
  }
  if (gear.bag.length >= PLECAK.miejsc) return false;
  gear.bag.push({ goods: g, counts: { [f]: 1 } });
  return true;
}

/** Would one more of `f` fit in the backpack? */
export function fruitFits(f: Owoc) {
  const g = OWOCE[f].grupa;
  return goodsSlots().some((s) => s.goods === g && goodsN(s) < stosGrupy(g)) || gear.bag.length < PLECAK.miejsc;
}

export function fruitCount(f: Owoc) {
  return goodsSlots().reduce((n, s) => n + (s.counts[f] ?? 0), 0);
}

/** Every goods kind in the backpack with its count (the HUD notices what was picked up). */
export function goodsByKind() {
  const out: Partial<Record<Owoc, number>> = {};
  for (const s of goodsSlots()) for (const [f, n] of Object.entries(s.counts) as [Owoc, number][]) out[f] = (out[f] ?? 0) + n;
  return out;
}

/** How many things of one group (all fruit, all vegetables…). */
export function groupCount(g: Grupa) {
  return goodsSlots().reduce((n, s) => n + (s.goods === g ? goodsN(s) : 0), 0);
}

export function fruitValue() {
  return goodsSlots().reduce((v, s) => v + (Object.entries(s.counts) as [Owoc, number][]).reduce((a, [f, n]) => a + n * OWOCE[f].cena, 0), 0);
}

/** Removes all goods from the backpack; returns their value in coins. */
export function sellAllFruit() {
  // Potions are kept: „Sprzedaj wszystko” is for harvests, a supply of potions is sold only on purpose.
  // Unknown stones too: they wait to be analysed.
  const keep = (g: Grupa) => g === 'mikstury' || g === 'kamienie';
  const v = goodsSlots().reduce((a, s) => a + (keep(s.goods) ? 0 : groupSlotValue(s)), 0);
  gear.bag = gear.bag.filter((s) => !('goods' in s) || keep(s.goods));
  return v;
}
const groupSlotValue = (s: Goods) => (Object.entries(s.counts) as [Owoc, number][]).reduce((a, [f, n]) => a + n * OWOCE[f].cena, 0);

// ---------------------------------------------------------------- healing potions (goods of the group 'mikstury')

/** Healing potions in the backpack. */
export function potionCount() {
  return fruitCount('mikstura');
}
/** One more potion into the backpack; false when no stack has room and the backpack is full. */
export function addPotion() {
  return addFruit('mikstura');
}
/** Would one more potion fit (a stack with room or a free slot)? */
export function potionFits() {
  return goodsSlots().some((s) => s.goods === 'mikstury' && goodsN(s) < MIKSTURY_MAKS) || gear.bag.length < PLECAK.miejsc;
}
/** Takes one potion out of the backpack; false if there is none. */
export function takePotion() {
  return takeFruit('mikstura', 1);
}

/** Things one can eat (fruit, vegetables, mushrooms – not wood). */
export function totalFruit() {
  return goodsSlots().reduce((n, s) => n + (Object.entries(s.counts) as [Owoc, number][]).reduce((a, [f, c]) => a + (OWOCE[f].jadalne ? c : 0), 0), 0);
}

/** Takes `n` of one kind out of the backpack; false if there are not enough. */
export function takeFruit(f: Owoc, n: number): boolean {
  if (fruitCount(f) < n) return false;
  for (const s of goodsSlots()) {
    const take = Math.min(n, s.counts[f] ?? 0);
    if (take) s.counts[f]! -= take;
    n -= take;
    if (!n) break;
  }
  dropEmpty();
  return true;
}

/** Eats `n` edible things, cheapest first; false if there are not enough. */
export function eatFruit(n: number): boolean {
  if (totalFruit() < n) return false;
  const kinds = (Object.keys(OWOCE) as Owoc[]).filter((f) => OWOCE[f].jadalne).sort((a, b) => OWOCE[a].cena - OWOCE[b].cena);
  for (const f of kinds) {
    const take = Math.min(n, fruitCount(f));
    if (take) takeFruit(f, take);
    n -= take;
    if (!n) break;
  }
  return true;
}

/** Takes up to `n` things of one group (cheapest kinds first); returns how many were taken. */
export function takeGroup(g: Grupa, n: number): number {
  let taken = 0;
  const kinds = (Object.keys(OWOCE) as Owoc[]).filter((f) => OWOCE[f].grupa === g).sort((a, b) => OWOCE[a].cena - OWOCE[b].cena);
  for (const f of kinds) {
    const take = Math.min(n - taken, fruitCount(f));
    if (take) takeFruit(f, take);
    taken += take;
    if (taken >= n) break;
  }
  return taken;
}

/** What all the things of one group in the backpack are worth. */
export function groupValue(g: Grupa) {
  return goodsSlots().reduce((v, s) => v + (s.goods === g ? (Object.entries(s.counts) as [Owoc, number][]).reduce((a, [f, c]) => a + c * OWOCE[f].cena, 0) : 0), 0);
}

/** Sells every thing of one group from the backpack; returns the coins. */
export function sellGroup(g: Grupa) {
  const v = groupValue(g);
  gear.bag = gear.bag.filter((s) => !('goods' in s) || s.goods !== g);
  return v;
}

// ---------------------------------------------------------------- essences and moving things around

/** Puts an essence flask into the backpack; false if it is full. */
export function addEssence(id: string): boolean {
  if (gear.bag.length >= PLECAK.miejsc) return false;
  gear.bag.push({ esencja: id });
  return true;
}

/** The essence working on that weapon now, with minutes left. */
export function imbueOf(id: string | null | undefined) {
  const v = id ? gear.imbue[id] : undefined;
  if (!v) return null;
  const left = v.until - Date.now();
  if (left <= 0) {
    delete gear.imbue[id!];
    return null;
  }
  const e = esencja(v.e);
  return e ? { e, minutes: Math.ceil(left / 60_000) } : null;
}

/** Can things of this kind be imbued (weapons in hand or the second hand)? */
export function canImbue(id: string | null | undefined) {
  const p = item(id);
  return !!p && (p.miejsce === 'bron' || (p.miejsce === 'dystans' && p.rodzaj === 'magia'));
}

/** Can this item be worn in that place? */
export function konfliktRak(id: string, m = item(id)?.miejsce) {
  if (m === 'bron' && item(id)?.oburacz && gear.equip.dystans) return 'Zwolnij drugą rękę, żeby założyć tę broń.';
  if (m === 'dystans' && item(gear.equip.bron)?.oburacz) return 'Obie ręce są zajęte. Najpierw zmień broń.';
  return '';
}

export function fits(id: string, m: Miejsce) {
  const p = item(id);
  if (!p || p.pojazd || p.leczenie) return false;
  if (m === 'dystans' && jednoreczna(p)) return true;
  return TALIZMANY.includes(p.miejsce) ? TALIZMANY.includes(m) : p.miejsce === m;
}

/** A place in the equipment, the backpack or the chest (grids in the character sheet and the chest). */
export type Place = { zone: 'eq'; m: Miejsce } | { zone: 'bag' | 'chest'; i: number };

/**
 * Drags the thing at `from` onto `to`: puts it on (if it fits), takes it off,
 * swaps, merges goods, or rubs an essence into a weapon. `chest` is the chest's
 * slots when it is open. Returns a message for the player ('' = done quietly).
 */
export function moveThing(from: Place, to: Place, chest?: (Slot | null)[]): string {
  const bag: (Slot | null)[] = Array.from({ length: PLECAK.miejsc }, (_, i) => gear.bag[i] ?? null);
  const list = (z: 'bag' | 'chest') => (z === 'bag' ? bag : chest!);
  const get = (p: Place): Slot | null => {
    if (p.zone === 'eq') {
      const id = gear.equip[p.m];
      return id && id !== 'kijek' ? { item: id } : null;
    }
    return list(p.zone)[p.i] ?? null;
  };
  const put = (p: Place, s: Slot | null) => {
    if (p.zone === 'eq') gear.equip[p.m] = s && 'item' in s ? s.item : p.m === 'bron' ? 'kijek' : null;
    else list(p.zone)[p.i] = s;
  };
  const done = (msg = '') => {
    gear.bag = bag.filter((s): s is Slot => !!s);
    return msg;
  };
  const a = get(from);
  if (!a || (from.zone === to.zone && (from.zone === 'eq' ? from.m === (to as { m: Miejsce }).m : from.i === (to as { i: number }).i))) return '';
  // An essence onto a weapon: the weapon is imbued, the flask is used up.
  const targetId = to.zone === 'eq' ? gear.equip[to.m] : ((b) => (b && 'item' in b ? b.item : null))(get(to));
  if ('esencja' in a && (to.zone === 'eq' || (targetId && canImbue(targetId)))) {
    if (!targetId || !canImbue(targetId)) return 'Esencję przeciągnij na broń.';
    const e = esencja(a.esencja)!;
    gear.imbue[targetId] = { e: e.id, until: Date.now() + e.minut * 60_000 };
    put(from, null);
    return done(`${e.ikona} ${item(targetId)!.nazwa}: ${e.nazwa} działa przez ${e.minut} minut.`);
  }
  const b = get(to);
  if (to.zone === 'eq') {
    if ('item' in a) { const why = weaponRequirement(a.item); if (why) return why; }
    if (!('item' in a) || !fits(a.item, to.m)) return 'To tu nie pasuje.';
    if (from.zone === 'eq') {
      if (b && (!('item' in b) || !fits(b.item, from.m))) return 'To tu nie pasuje.';
      put(to, a);
      put(from, b);
      return done();
    }
    const konflikt = konfliktRak(a.item, to.m);
    if (konflikt) return konflikt;
    put(to, a);
    put(from, b);
    return done();
  }
  if (from.zone === 'eq') {
    // Taking something off: onto an empty cell, or swapping with a thing that fits there.
    if (b && 'item' in b) { const why = weaponRequirement(b.item); if (why) return why; }
    if (b && 'item' in b && konfliktRak(b.item, from.m)) return konfliktRak(b.item, from.m);
    if (b && !('item' in b && fits(b.item, from.m))) return 'Połóż to na wolnym miejscu.';
    put(to, a);
    put(from, b);
    return done();
  }
  if (b && 'goods' in a && 'goods' in b && a.goods === b.goods) {
    mergeGoods(a, b);
    if (!goodsN(a)) put(from, null);
    return done();
  }
  put(to, a);
  put(from, b);
  return done();
}

/** A usable pickaxe works from the backpack as well as the weapon slot. */
export function pickaxe(): string | null {
  return [gear.equip.bron, ...gear.bag.map(s => 'item' in s ? s.item : null)]
    .find(id => item(id)?.narzedzie === 'kilof' && !isBroken(id)) ?? null;
}
