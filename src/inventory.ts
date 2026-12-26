import { styl } from './balans/style';
import { freeCell, putInFreeCell } from './bag';
import { LAMPA_TALIZMANU } from './content/talizmany';
import { bonusZestawu } from './content/katalog';
import { mnoznikProfesji } from './content/profesje';
import { CIEZAR, STROJE, metalowy } from './content/pancerz';
import { silaStrzalu } from './content/zasoby';
import { bazaBroni, premiaBroni, losujTrafienie, udzialTreningu, wsparcieBroni, type ZakresTrafienia } from './content/bron';
import { WALKA, WALKA_SPECJALNE, zTabeli } from './content/walka';
import {
  PRZEDMIOTY, PLECAK, UMIEJETNOSCI, kosztPoziomu, MAKS_POZIOM,
  PODKOWA, TALIZMANY, SZYBKOSC_TALIZMANU, ZYCIE_PRZEDMIOTU, CELNOSC_PRZEDMIOTU, type Miejsce, type Przedmiot, type Umiejetnosc,
} from './content/przedmioty';
import { OWOCE, GRUPY, STOS_ZASOBU, type Grupa, type Owoc } from './content/sklepy';
import { tx } from './i18n';
import { esencja, OCHRONA, type Esencja } from './content/esencje';
import { KOLEJNOSC_DODATKOW, type Zywiol } from './content/zywioly';
import type { IdUmiejetnosci } from './content/umiejetnosci';
import { ZUZYCIE, STRZALY, AMUNICJA, type Amunicja } from './content/zuzycie';

// A bag index is a permanent zero-based grid coordinate. Only null means empty.
// Everything gathered (OWOCE) is counted by kind outside this grid; windows show it in cells of STOS_ZASOBU.
// `Goods` slots exist only in old saves, in home chests and lying on the ground.

export type Goods = { goods: Grupa; counts: Partial<Record<Owoc, number>> };
/** An essence flask (content/esencje.ts): dragged onto a weapon it imbues it for a while. */
export type Flask = { esencja: string };
export type Slot = { item: string } | Goods | Flask;

/** How many things are in a goods slot. */
export function goodsN(s: Goods) {
  return Object.values(s.counts).reduce((a, b) => a + (b ?? 0), 0);
}

/** Ids of magic items (`stalowy~mroz2#k7f3a2`, docs/przedmioty-magiczne.md): this version can't use them yet, but must never delete them. */
const ID_MAGICZNE = /^[a-z0-9_]{1,40}(?=[~#])(~[a-z0-9.]{1,60})?(#[a-z0-9]{6})?$/;

/** A slot from an old save ({ fruit, n }) or a new one. */
export function normalizeSlot(s: unknown): Slot | null {
  const o = s as { item?: string; fruit?: Owoc; n?: number; goods?: Grupa; counts?: Goods['counts']; esencja?: string } | null;
  if (!o || item(o.item)?.pojazd) return null;
  if (o.esencja) return esencja(o.esencja) ? { esencja: o.esencja } : null;
  if (typeof o.item === 'string') return (item(o.item) || /^nowy_[a-z0-9_]{1,27}$/.test(o.item) || ID_MAGICZNE.test(o.item)) ? { item: o.item } : null;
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
  let room = Math.max(0, STOS_ZASOBU - goodsN(b));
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
  bag: (Slot | null)[];
  /** Gathered goods by kind, outside the backpack's 20 places. */
  resources: { counts: Goods['counts'] };
  /** Only for oversized legacy saves. Reclaim on the next load with free space. */
  overflow: Slot[];
  skills: Record<Umiejetnosc, number>;
  magic: boolean;
  /** Broń, zbroja lub @eliksir → flakon i koniec działania (Date.now ms). */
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
    bag: Array(PLECAK.miejsc).fill(null),
    resources: { counts: {} },
    overflow: [],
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

export const firstFreeBagSlot = () => freeCell(gear.bag, PLECAK.miejsc);
export const bagFull = () => firstFreeBagSlot() < 0;
export const bagUsed = () => gear.bag.reduce((n, slot) => n + (slot ? 1 : 0), 0);

export function isResource(slot: Slot | null): slot is Goods {
  return !!slot && 'goods' in slot;
}

function collectResources(g: Gear, counts: Goods['counts']) {
  for (const [kind, n] of Object.entries(counts) as [Owoc, number][]) {
    if (Number.isSafeInteger(n) && n > 0) g.resources.counts[kind] = (g.resources.counts[kind] ?? 0) + n;
  }
}

/** Put a whole drop or reward in the first free cell without replacing its neighbours. */
export function storeSlot(slot: Slot, g = gear): boolean {
  if ('item' in slot && item(slot.item)?.pojazd) return false;
  if (isResource(slot)) {
    collectResources(g, slot.counts);
    return true;
  }
  return putInFreeCell(g.bag, PLECAK.miejsc, slot);
}

/** Loads gear from a save, converting saves from before the backpack. */
export function loadGear(save: {
  equip?: Gear['equip']; bag?: Gear['bag']; resources?: Goods['counts']; skills?: Gear['skills']; magic?: boolean; nasycenia?: Gear['imbue'];
  zuzycie?: Gear['wear']; strzaly?: number; belty?: number; naboje?: number;
  sword?: string; swordSkill?: number; fruits?: Partial<Record<Owoc, number>>;
}) {
  const g = freshGear();
  if (save.equip) Object.assign(g.equip, save.equip);
  else if (save.sword && item(save.sword)) g.equip.bron = save.sword; // old "sword" field
  for(const m of Object.keys(g.equip) as Miejsce[]) {
    if(item(g.equip[m])?.pojazd) g.equip[m]=m==='bron'?'kijek':null;
  }
  // Reserve every existing position first, even when a resource stack leaves a gap.
  // Never repack two split stacks or use an item id as the identity of a slot.
  collectResources(g, save.resources ?? {});
  for (const [i, raw] of (save.bag ?? []).entries()) {
    const s = normalizeSlot(raw);
    if (!s) continue;
    if (isResource(s)) collectResources(g, s.counts);
    else if (i < PLECAK.miejsc) g.bag[i] = s;
    else if (!storeSlot(s, g)) g.overflow.push(s);
  }
  // Oldest saves have per-kind totals outside the bag, without coordinates.
  for (const [f, n] of Object.entries(save.fruits ?? {}) as [Owoc, number][]) {
    if (!OWOCE[f] || !Number.isSafeInteger(n) || n <= 0) continue;
    collectResources(g, { [f]: n });
  }
  if (save.skills) Object.assign(g.skills, save.skills);
  else if (save.swordSkill) g.skills.miecz = pointsForLevel(1 + save.swordSkill * 2); // old school levels
  g.magic = !!save.magic;
  const teraz = Date.now();
  for (const [id, v] of Object.entries(save.nasycenia ?? {})) {
    const e = esencja(v?.e);
    if (!e || !Number.isSafeInteger(v.until) || v.until <= teraz) continue;
    if (!celNasycenia(e, id)) continue;
    zapiszEfekt(g, id, e, v.until);
  }
  for (const [id, n] of Object.entries(save.zuzycie ?? {})) {
    const p = item(id);
    if (p?.wytrzymalosc && n > 0) g.wear[id] = Math.min(n, p.wytrzymalosc);
    else if (!p && (/^nowy_[a-z0-9_]{1,27}$/.test(id) || ID_MAGICZNE.test(id)) && Number.isFinite(n) && n > 0) g.wear[id] = n;
  }
  // Characters from before arrows get a full quiver, so their bow keeps working.
  const fill = (n: number | undefined, start: number) => Math.max(0, Math.min(STRZALY.kolczan, Math.round(n ?? start)));
  g.ammo = { strzaly: fill(save.strzaly, STRZALY.naStart), belty: fill(save.belty, 0), naboje: fill(save.naboje, 0) };
  // Bows and wands used to go in the second hand; now they are held in the main hand.
  const off = item(g.equip.dystans);
  if (off && (obieRece(item(g.equip.bron)) || (off.miejsce === 'bron' && !jednoreczna(off))) && storeSlot({ item: off.id }, g)) {
    g.equip.dystans = null;
  }
  Object.assign(gear, g);
}

export function saveGear() {
  const teraz = Date.now();
  const nasycenia = Object.fromEntries(Object.entries(gear.imbue).filter(([, v]) => v.until > teraz));
  return { equip: gear.equip, bag: gear.bag.concat(gear.overflow), resources: gear.resources.counts, skills: gear.skills, magic: gear.magic, nasycenia, zuzycie: gear.wear, strzaly: gear.ammo.strzaly, belty: gear.ammo.belty, naboje: gear.ammo.naboje };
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
  if (p.wymaganaKrzepa && skillLevel('miecz') < p.wymaganaKrzepa) return tx(`Wymaga krzepy: ${p.wymaganaKrzepa}`, `Requires Strength: ${p.wymaganaKrzepa}`);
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

const CZESCI: Miejsce[] = ['zbroja', 'helm', 'buty'];
/** A worn piece that is too heavy (from before the rule) protects at most like plain leather. */
function mocCzesci(m: Miejsce) {
  const p = item(gear.equip[m]);
  return !p ? 0 : weaponRequirement(p.id) ? Math.min(p.moc, CIEZAR.skorzane[m]) : p.moc;
}
/** Spells: a robe helps, metal gets in the way. */
export function mnoznikStrojuMagii() {
  return CZESCI.reduce((k, m) => k - (metalowy(item(gear.equip[m])) ? CIEZAR.czary[m] : 0), 1)
    + (stroj() === 'iskry' ? STROJE.iskry.czary : 0);
}
/** The worn robe's trick. */
export const stroj = () => item(gear.equip.zbroja)?.stroj;
/** Heavy pieces cost more stamina. */
export const kosztStroju = () => 1 + CIEZAR.koszt * CZESCI.filter((m) => (item(gear.equip[m])?.wymaganaKrzepa ?? 0) >= CIEZAR.ciezkaOd).length;
/** Shield + metal body armour: the knight keeps walking when out of breath. */
export const rycerskiStroj = () => metalowy(item(gear.equip.zbroja)) && !weaponRequirement(gear.equip.zbroja) && !!gear.equip.dystans?.startsWith('tarcza_');

/** Time between attacks of that kind, in ms. */
export function cooldown(skill: Umiejetnosc) {
  const ms = Math.round(baseCooldown(skill) / WALKA.tempoGracza);
  const chwyt = skill === 'miecz' && item(gear.equip.bron)?.oburacz;
  if (!chwyt) return ms;
  const S = WALKA_SPECJALNE.seria;
  if (chwyt === 'lina') return Math.max(S.zamachMs + S.lotMs + S.powrotMs, ms + 200);
  return Math.round(ms * styl(item(gear.equip.bron)).czas);
}

/** Trening działa w pełni od 10. poziomu postaci (content/bron.ts udzialTreningu): liczy się część przyrostu od poziomu 1. */
const zTreningu = (skill: Umiejetnosc, wartosc: (lvl: number) => number) => {
  const start = wartosc(1);
  return start + (wartosc(skillLevel(skill)) - start) * udzialTreningu(poziomBroni());
};

function baseCooldown(skill: Umiejetnosc) {
  return zTreningu(skill, (lvl) => przerwaNaPoziomie(skill, lvl));
}
function przerwaNaPoziomie(skill: Umiejetnosc, lvl: number) {
  if (skill === 'miecz') return zTabeli(WALKA.miecz.przerwa, lvl);
  if (skill === 'luk') return Math.round(Math.max(WALKA.luk.najkrotszaPrzerwa, zTabeli(WALKA.luk.przerwa, lvl)));
  const u = UMIEJETNOSCI[skill];
  return Math.max(300, u.przerwa - (lvl - 1) * u.szybciejNaPoziom);
}

/** Chance (0–1) that an attack lands: the skill's table plus the difficulty's bonus. */
export function hitChance(skill: Umiejetnosc, strong: boolean, bonus = 0) {
  let pct = 100;
  if (skill === 'miecz') pct = strong ? 100 : zTreningu(skill, (lvl) => zTabeli(WALKA.miecz.trafienie, lvl));
  else if (skill === 'luk') pct = zTreningu(skill, (lvl) => zTabeli(strong ? WALKA.luk.mocnyTrafienie : WALKA.luk.trafienie, lvl));
  return Math.min(100, pct + bonus) / 100;
}

/** How many times harder a strong attack of that kind hits. */
export function strongFactor(skill: Umiejetnosc) {
  if (skill === 'miecz') return WALKA.mocnyMnoznikLive; // jak na serwerze drużyny; dawniej do ×5 dla najdroższych mieczy
  if (skill === 'luk') return WALKA.luk.mocnyMnoznik;
  return WALKA.mnoznikCzaru;
}

/** Chance (0–1) of a critical shot with that bow: the bow, the archer's level and light gear; with any metal on, the worn gear adds nothing. */
export function szansaKrytyku(bron = gear.equip.bron) {
  const k = WALKA.luk.krytyk;
  const lekko = !CZESCI.some((m) => metalowy(item(gear.equip[m])));
  const sprzet = lekko ? [...CZESCI, 'dystans' as Miejsce].reduce((n, m) => n + (item(gear.equip[m])?.krytyk ?? 0), 0) : 0;
  return Math.min(k.maks, k.baza + zTabeli(k.poziomy, skillLevel('luk')) + (item(bron)?.krytyk ?? 0) + sprzet) / 100;
}

/** Two-handed hammer, mace or axe: may land a crushing blow (WALKA.miazdzacy). */
export const miazdzaca = (p: Przedmiot | undefined) => (p?.oburacz === 'mlot' || p?.oburacz === 'topor') && !isBroken(p.id);

/** What the party's server needs from the save to roll this hero's blow (docs/sql/party_jak_solo.sql). A change must be saved at once. */
export function sprzetDoWalki() {
  const { bron, dystans, zbroja, helm, buty } = gear.equip;
  // The server scales training with the hero's level. Save on a level-up, never for every practice point.
  return JSON.stringify([poziomBroni(), skillLevel('miecz'), skillLevel('luk'), skillLevel('magia'),
    bron, dystans, zbroja, helm, buty, ...[bron, dystans].map((id) => [isBroken(id), imbueOf(id)?.until ?? 0, imbueOf(id)?.e.id ?? ''])]);
}

/** Skills the character can use (shown on the character sheet). */
export function availableSkills(): Umiejetnosc[] {
  const out: Umiejetnosc[] = ['miecz'];
  const hasBow = item(gear.equip.bron)?.rodzaj === 'luk';
  const bagBow = gear.bag.some((s) => s && 'item' in s && item(s.item)?.rodzaj === 'luk');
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
export const DRUGIE_OSTRZE = .35;
export function stylWalki() {
  const bron = item(gear.equip.bron);
  return styl(bron && !isBroken(bron.id) ? bron : undefined, !!bronDrugiejReki());
}
// Magic staves require both hands but must not enter the heavy melee swing path.
export const obieRece = (p?: Przedmiot) => !!(p?.oburacz || p?.pomoc?.obieRece);
export function jednoreczna(p: Przedmiot | undefined): boolean {
  if (!p || p.miejsce !== 'bron' || p.narzedzie || obieRece(p) || p.pojazd || p.id === 'kijek') return false;
  return !p.rodzaj || p.rodzaj === 'magia' || p.amunicja === 'naboje';
}

/** The weapon in the second hand when it fights along (main hand one-handed or the stick, requirements met). */
export function bronDrugiejReki(): Przedmiot | undefined {
  return aktywnaDrugaBron(item(gear.equip.bron), item(gear.equip.dystans));
}

function aktywnaDrugaBron(main?: Przedmiot, off?: Przedmiot) {
  if (!off || !jednoreczna(off) || weaponRequirement(off.id)) return undefined;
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
  if (!p?.mocWymaga || !(p.efekt || p.zywiol || p.dodatki || p.specjalny)) return null;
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

/** Elements added to this weapon's hits, in the card's order, awake or not. */
export function dodatkiBroni(p: Przedmiot | undefined) {
  return KOLEJNOSC_DODATKOW.flatMap((zywiol) => {
    const zakres = p?.dodatki?.[zywiol];
    return zakres ? [{ zywiol, zakres }] : [];
  });
}

/** Do the hero's blows carry this element at all (burns a web, clears smoke, melts frost)? */
export function niesieZywiol(z: Zywiol) {
  return zywiolBroni() === z || bronieWRekach().some((id) =>
    !weaponRequirement(id) && !mocUspiona(id) && !isBroken(id) && dodatkiBroni(item(id)).some((d) => d.zywiol === z));
}

/**
 * The elements one hit adds, already rolled; a second weapon gives its usual share. No `los` = the average.
 * The level and skill bonus does not apply, so a card's „+1–2” is exactly what is added.
 */
export function dodatkiCiosu(main: Przedmiot | undefined, strzal: boolean, los?: () => number) {
  const out: { zywiol: Zywiol; sila: number; efekt: number }[] = [];
  const dodaj = (p: Przedmiot | undefined, udzial: number) => {
    if (!p?.dodatki || isBroken(p.id) || mocUspiona(p.id)) return;
    for (const { zywiol, zakres: [min, max] } of dodatkiBroni(p))
      out.push({ zywiol, sila: losujTrafienie([min, max], los) * udzial, efekt: p.silaDodatkow ?? 1 });
  };
  if (strzal || !main?.rodzaj) dodaj(main, 1);
  const druga = aktywnaDrugaBron(main, item(gear.equip.dystans));
  if (druga && !(strzal && main?.id === druga.id && main.id !== gear.equip.bron)) dodaj(druga, udzialDrugiej(main, druga));
  return out;
}
/** The share of its damage a second weapon adds. */
export const udzialDrugiej = (main: Przedmiot | undefined, druga: Przedmiot) =>
  !main?.rodzaj && !druga.rodzaj ? DRUGIE_OSTRZE : DRUGA_REKA_UDZIAL;

/** The weapon's own special attack (Excalibur's Blask), only while its power works. */
export function specjalnyBroni(id?: string | null): IdUmiejetnosci | undefined {
  if (id === undefined) {
    const off = bronDrugiejReki();
    return specjalnyJednej(gear.equip.bron) ?? (off && !off.pomoc ? specjalnyJednej(off.id) : undefined);
  }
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

/** Session state for level scaling and the ordinary live shot preview. */
let poziomBroni = () => 1;
let walkaZKosztem = () => false;
export function ustawPoziomBroni(provider: () => number, zasoby = () => false) {
  poziomBroni = provider;
  walkaZKosztem = zasoby;
}

function parametryBroni(p: Przedmiot | undefined, strzal: boolean, nowa: boolean) {
  const skill: Umiejetnosc = strzal ? (p?.rodzaj === 'magia' ? 'magia' : 'luk') : 'miecz';
  // A locked item's card projects the earliest usable hit. Combat checks the lock before rolling.
  const stopien = Math.max(skillLevel(skill), p?.wymaganySkill ?? 1);
  const poziom = Math.max(poziomBroni(), p?.wymaganyPoziom ?? 1);
  const premia = premiaBroni(poziom, stopien);
  const zepsuta = !nowa && isBroken(p?.id);
  const sprawna = p && (strzal || !p.rodzaj) && !zepsuta;
  // A broken weapon hits like the stick (owner, 25 Dec 2026), with the training of its own kind.
  const baza = bazaBroni(sprawna ? p : zepsuta ? item('kijek') : undefined);
  const mnoznik = premia.mnoznik * (skill === 'luk' ? WALKA.luk.obrazeniaMnoznik : skill === 'magia' ? WALKA.magiaObrazeniaMnoznik * mnoznikStrojuMagii() : 1);
  return { baza, mnoznik, skill, stopien, premia, sprawna } as const;
}

/** Each active weapon rolls independently and uses its own training. Never round a partial hit. */
function trafienie(main: Przedmiot | undefined, strzal: boolean, los?: () => number) {
  if (weaponRequirement(main?.id)) return 0;
  const { pierwsza, druga } = skladnikiCiosu(main, strzal, false);
  return losujTrafienie(pierwsza.baza, los) * pierwsza.mnoznik
    + (druga ? losujTrafienie(druga.baza, los) * druga.mnoznik : 0)
    + dodatkiCiosu(main, strzal, los).reduce((suma, d) => suma + d.sila, 0);
}

/** `off` = what the second hand holds; a card may ask about a quiver or orb that still lies in the backpack. */
export function skladnikiCiosu(main: Przedmiot | undefined, strzal: boolean, nowa: boolean, off = item(gear.equip.dystans)) {
  const pierwsza = parametryBroni(main, strzal, nowa);
  const bron = aktywnaDrugaBron(main, off);
  let druga: { baza: ZakresTrafienia; mnoznik: number } | undefined;
  // The same catalogue id can occupy both hands. Exclude only the
  // off-hand weapon being previewed while the main hand holds something else.
  const sameOffHand = strzal && main?.id === bron?.id && main?.id !== gear.equip.bron;
  if (bron && !sameOffHand) {
    const pomoc = parametryBroni(bron, !!bron.rodzaj, false);
    druga = { baza: pomoc.baza, mnoznik: pomoc.mnoznik * udzialDrugiej(main, bron) };
  } else if (strzal && main && !obieRece(main) && off?.miejsce === 'dystans' && off.rodzaj === main.rodzaj
    && (!main.obrazenia || !!main.pomoc || !pierwsza.sprawna)) {
    // Quivers/orbs add power, never another weapon roll.
    const extra = wsparcieBroni(off.moc) * (main.rodzaj === 'luk' ? WALKA.luk.obrazeniaMnoznik : WALKA.magiaObrazeniaMnoznik * mnoznikStrojuMagii());
    druga = { baza: [extra, extra], mnoznik: 1 };
  }
  return { pierwsza, druga };
}

export function meleeDamage(los?: () => number) {
  return trafienie(item(gear.equip.bron), false, los);
}

export function shotDamage(weapon: Przedmiot, los?: () => number) {
  return trafienie(weapon, true, los);
}

/** Same base roll and multipliers as combat. Round only the final on-screen values. */
export function podgladTrafienia(main: Przedmiot, nowa = false) {
  const strzal = !!main.rodzaj && (main.rodzaj !== 'magia' || gear.magic);
  const sila = strzal && main.rodzaj && walkaZKosztem() ? silaStrzalu(main.rodzaj, poziomBroni()) : 1;
  const { pierwsza, druga } = skladnikiCiosu(main, strzal, nowa);
  const udzial = (i: number) => druga ? druga.baza[i] * druga.mnoznik : 0;
  const wynik = (i: number) => Math.round((pierwsza.baza[i] * pierwsza.mnoznik + udzial(i)) * sila);
  const razem: ZakresTrafienia = [wynik(0), wynik(1)];
  const wsparcie: ZakresTrafienia = [Math.round(udzial(0) * sila), Math.round(udzial(1) * sila)];
  return { ...pierwsza, razem, druga: wsparcie, zablokowana: !!weaponRequirement(main.id) };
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
    // Break only the used copy, never an identical spare in the backpack.
    const worn = (Object.keys(gear.equip) as Miejsce[]).find(m => gear.equip[m] === p.id);
    if (worn) gear.equip[worn] = worn === 'bron' ? 'kijek' : null;
    else takeItem(p.id);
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
  const ids = [...Object.values(gear.equip), ...gear.bag.map((s) => (s && 'item' in s ? s.item : null))];
  return [...new Set(ids.filter((id): id is string => !!id && repairCost(id) > 0))];
}

/** An owned axe that still cuts (worn or in the backpack), or null. */
export function axe(): string | null {
  const ids = [gear.equip.bron, ...gear.bag.map((s) => (s && 'item' in s ? s.item : null))];
  return ids.find((id) => item(id)?.narzedzie === 'siekiera' && !isBroken(id)) ?? null;
}

/** Any axe owned, even a blunt one (the shop then doesn't offer another). */
export function ownsAxe() {
  return [gear.equip.bron, ...gear.bag.map((s) => (s && 'item' in s ? s.item : null))].some((id) => item(id)?.narzedzie === 'siekiera');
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
  const ids = [gear.equip.bron, ...gear.bag.map((s) => (s && 'item' in s ? s.item : null))];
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

export function defense(zWoskiem = true) {
  // A shield in the second hand (no `rodzaj`: not a magic item) counts like armour.
  const off = item(gear.equip.dystans);
  const shield = off && off.miejsce === 'dystans' && !off.rodzaj ? off.moc : 0;
  // Talismans with the 'obrona' effect count too (Filtr aetherowy).
  const charms = TALIZMANY.reduce((sum, m) => sum + (item(gear.equip[m])?.efekt === 'obrona' ? item(gear.equip[m])!.moc : 0), 0);
  const wosk = zWoskiem && imbueOf(gear.equip.zbroja)?.e.cel === 'zbroja' ? OCHRONA.wosk : 0;
  return wosk + CZESCI.reduce((sum, m) => sum + mocCzesci(m), shield + charms + bonusZestawu('pancerz', gear.equip));
}

/** Legacy arena snapshots keep their field; armour now mitigates damage instead. */
export function blockChance() { return 0; }

export function owns(id: string) {
  return Object.values(gear.equip).includes(id) || gear.bag.some((s) => s && 'item' in s && s.item === id);
}

/** Puts a new item on (if that slot is free) or into the backpack. */
export function addItem(id: string): 'equipped' | 'bag' | false {
  const p = item(id);
  if (!p) return false;
  if (p.pojazd) return false;
  if (p.leczenie || p.uzycie) return storeSlot({ item: id }) ? 'bag' : false;
  if (TALIZMANY.includes(p.miejsce) && storeSlot({ item: id })) return 'bag';
  const m = slotFor(p.miejsce);
  if (!konfliktRak(id, m) && !weaponRequirement(id) && (!gear.equip[m] || gear.equip[m] === 'kijek')) {
    // A stick is not worth keeping when a real sword comes along (with a bow or wand it goes to the backpack).
    if (gear.equip[m] === 'kijek' && (p.rodzaj || p.narzedzie)) storeSlot({ item: 'kijek' });
    gear.equip[m] = id;
    return 'equipped';
  }
  return storeSlot({ item: id }) ? 'bag' : false;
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
  const p = item(s.item);
  if (!p || p.pojazd || p.leczenie || p.uzycie || weaponRequirement(p.id)) return;
  const m = slotFor(p.miejsce);
  if (konfliktRak(s.item, m)) return;
  const worn = gear.equip[m];
  gear.equip[m] = s.item;
  if (worn && worn !== 'kijek') gear.bag[index] = { item: worn };
  else gear.bag[index] = null;
  return m;
}

export function unequip(m: Miejsce): boolean {
  const worn = gear.equip[m];
  if (!worn || worn === 'kijek') return false;
  if (!storeSlot({ item: worn })) return false;
  gear.equip[m] = m === 'bron' ? 'kijek' : null;
  return true;
}

/** Lent guard kit (src/scenes/NaborStrazy.ts): not to be sold or dropped while the training lasts. */
const zablokowane = new Set<string>();
export function zablokujPrzedmioty(ids: readonly string[]) {
  zablokowane.clear();
  for (const id of ids) zablokowane.add(id);
}
export const zablokowany = (id: string) => !!item(id)?.pojazd || zablokowane.has(id);

// Check the selected instance again at confirmation. A same-name duplicate can occupy another slot.
export function wyjmijDoUpuszczenia(at: Place, expected: Slot): Slot | undefined {
  if ('item' in expected && zablokowany(expected.item)) return;
  if (at.zone === 'eq') {
    if (!('item' in expected) || expected.item === 'kijek' || gear.equip[at.m] !== expected.item) return;
    gear.equip[at.m] = at.m === 'bron' ? 'kijek' : null;
    return expected;
  }
  if (at.zone === 'bag' && gear.bag[at.i] === expected) {
    gear.bag[at.i] = null;
    return expected;
  }
}

/** One cell of gathered goods, taken out to be dropped on the ground. */
export function wyjmijZasob(kind: Owoc, n: number): Slot | undefined {
  if (n > 0 && takeFruit(kind, n)) return { goods: OWOCE[kind].grupa, counts: { [kind]: n } };
}

/** Takes one item away (a story item handed over in a mission): from the backpack first, else off the body. */
export function takeItem(id: string): boolean {
  if (item(id)?.pojazd) return false;
  const i = gear.bag.findIndex((s) => s && 'item' in s && s.item === id);
  if (i >= 0) {
    gear.bag[i] = null;
    return true;
  }
  const m = (Object.keys(gear.equip) as Miejsce[]).find((k) => gear.equip[k] === id);
  if (!m) return false;
  gear.equip[m] = m === 'bron' ? 'kijek' : null;
  return true;
}

/** Prepared food stays an ordinary saved item, also usable by item-based quests. */
export function foodCount(id: string) {
  return gear.bag.filter(s => s && 'item' in s && s.item === id).length
    + Object.values(gear.equip).filter(v => v === id).length;
}

export function nextFood() {
  return [...gear.bag.map(s => s && 'item' in s ? s.item : null), ...Object.values(gear.equip)]
    .map(id => item(id)).find(p => (p?.leczenie ?? 0) > 0);
}

// ---------------------------------------------------------------- fruit

/** The two tabs beside the backpack: what one gathers, and what creatures and rocks leave. */
export type Zakladka = 'zbiory' | 'trofea';
export const zakladkaZasobu = (f: Owoc): Zakladka => (OWOCE[f].grupa === 'surowce' ? 'trofea' : 'zbiory');

/** Cells of one tab: STOS_ZASOBU of a kind in each, the surplus takes the next cell. */
export function kratkiZasobow(z: Zakladka) {
  const out: { kind: Owoc; n: number }[] = [];
  for (const kind of Object.keys(OWOCE) as Owoc[]) {
    if (zakladkaZasobu(kind) !== z) continue;
    for (let n = fruitCount(kind); n > 0; n -= STOS_ZASOBU) out.push({ kind, n: Math.min(n, STOS_ZASOBU) });
  }
  return out;
}

/** One more of a kind; there is always room (it never takes a place in the backpack). */
export function addFruit(f: Owoc): boolean {
  collectResources(gear, { [f]: 1 });
  return true;
}

export function fruitCount(f: Owoc) {
  return gear.resources.counts[f] ?? 0;
}

/** Every carried goods kind with its count (the HUD notices what was picked up). */
export function goodsByKind() {
  return { ...gear.resources.counts };
}

const suma = (ile: (f: Owoc, n: number) => number) =>
  (Object.entries(gear.resources.counts) as [Owoc, number][]).reduce((a, [f, n]) => a + (OWOCE[f] ? ile(f, n) : 0), 0);

/** How many things of one group (all fruit, all vegetables…). */
export function groupCount(g: Grupa) {
  return suma((f, n) => (OWOCE[f].grupa === g ? n : 0));
}

// ---------------------------------------------------------------- healing potions (goods of the group 'mikstury')

/** Healing potions carried. */
export function potionCount() {
  return fruitCount('mikstura');
}
export function addPotion() {
  return addFruit('mikstura');
}
/** Takes one potion out of the backpack; false if there is none. */
export function takePotion() {
  return takeFruit('mikstura', 1);
}

/** Things one can eat (fruit, vegetables, mushrooms – not wood). */
export function totalFruit() {
  return suma((f, n) => (OWOCE[f].jadalne ? n : 0));
}

/** Takes `n` of one kind away; false if there are not enough. */
export function takeFruit(f: Owoc, n: number): boolean {
  const have = fruitCount(f);
  if (!Number.isSafeInteger(n) || n < 0 || have < n) return false;
  if (n === have) delete gear.resources.counts[f];
  else gear.resources.counts[f] = have - n;
  return true;
}

/** Exact, read-only preview for the alchemist and for healing. */
export function planFruit(n: number) {
  if (!Number.isSafeInteger(n) || n < 0) return null;
  const plan: { kind: Owoc; n: number }[] = [];
  const kinds = (Object.keys(OWOCE) as Owoc[]).filter((f) => OWOCE[f].jadalne).sort((a, b) => OWOCE[a].cena - OWOCE[b].cena);
  for (const kind of kinds) {
    const take = Math.min(n, fruitCount(kind));
    if (take) plan.push({ kind, n: take });
    n -= take;
    if (!n) break;
  }
  return n ? null : plan;
}

/** Eats `n` edible things, cheapest first; false if there are not enough. */
export function eatFruit(n: number): boolean {
  const plan = planFruit(n);
  if (!plan) return false;
  for (const item of plan) takeFruit(item.kind, item.n);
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

/** What all the carried things of one group are worth. */
export function groupValue(g: Grupa) {
  return suma((f, n) => (OWOCE[f].grupa === g ? n * OWOCE[f].cena : 0));
}

/** Only Grandma's fruit dialogue takes the whole harvest. Shops use sellGoodsKind. */
export function sellGroup(g: 'owoce') {
  const v = groupValue(g);
  takeGroup(g, groupCount(g));
  return v;
}

// ---------------------------------------------------------------- essences and moving things around

/** Puts an essence flask into the backpack; false if it is full. */
export function addEssence(id: string): boolean {
  return !!esencja(id) && storeSlot({ esencja: id });
}

const ELIKSIR = '@eliksir';

function celNasycenia(e: Esencja, id: string) {
  if (e.cel === 'postac') return id === ELIKSIR;
  if (e.cel === 'zbroja') return item(id)?.miejsce === 'zbroja';
  return canImbue(id);
}

/** Jeden wosk na postać. Przełożenie zbroi nie przesuwa terminu wygaśnięcia. */
function zapiszEfekt(g: Gear, id: string, e: Esencja, until: number) {
  if (e.cel === 'zbroja') {
    for (const [key, stary] of Object.entries(g.imbue))
      if (esencja(stary.e)?.cel === 'zbroja') delete g.imbue[key];
  }
  g.imbue[id] = { e: e.id, until };
}

export function wypijEliksir(i: number, wybrany: Flask) {
  const e = esencja(wybrany.esencja);
  if (gear.bag[i] !== wybrany || e?.cel !== 'postac') return false;
  gear.bag[i] = null;
  zapiszEfekt(gear, ELIKSIR, e, Date.now() + e.minut * 60_000);
  return true;
}

export const aktywnyEliksir = () => imbueOf(ELIKSIR);
export const ochronaEliksiru = () => aktywnyEliksir() ? OCHRONA.eliksir : 0;

/** Czas rzeczywisty jak w oryginalnych esencjach, również przy zamkniętej grze. */
export function imbueOf(id: string | null | undefined) {
  const v = id ? gear.imbue[id] : undefined;
  if (!v) return null;
  const left = v.until - Date.now();
  if (left <= 0) {
    delete gear.imbue[id!];
    return null;
  }
  const e = esencja(v.e);
  return e ? { e, until: v.until, minutes: Math.ceil(left / 60_000) } : null;
}

/** Can things of this kind be imbued (weapons in hand or the second hand)? */
export function canImbue(id: string | null | undefined) {
  const p = item(id);
  return !!p && (p.miejsce === 'bron' || (p.miejsce === 'dystans' && p.rodzaj === 'magia'));
}

/** Can this item be worn in that place? */
export function konfliktRak(id: string, m = item(id)?.miejsce) {
  if (m === 'bron' && obieRece(item(id)) && gear.equip.dystans) return tx('Zwolnij drugą rękę, żeby założyć tę broń.', 'Free your other hand to equip this weapon.');
  if (m === 'dystans' && obieRece(item(gear.equip.bron))) return tx('Obie ręce są zajęte. Najpierw zmień broń.', 'Both hands are occupied. Change your weapon first.');
  return '';
}

export function fits(id: string, m: Miejsce) {
  const p = item(id);
  if (!p || p.pojazd || p.leczenie || p.uzycie) return false;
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
  const valid = (p: Place) => p.zone === 'eq' || (Number.isInteger(p.i) && p.i >= 0 &&
    p.i < (p.zone === 'bag' ? PLECAK.miejsc : chest?.length ?? 0));
  if (!valid(from) || !valid(to)) return '';
  const list = (z: 'bag' | 'chest') => (z === 'bag' ? gear.bag : chest!);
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
  const a = get(from);
  if ([a,get(to)].some(s=>s && 'item' in s && item(s.item)?.pojazd)) return 'Pojazd z archiwum.';
  if (!a || (from.zone === to.zone && (from.zone === 'eq' ? from.m === (to as { m: Miejsce }).m : from.i === (to as { i: number }).i))) return '';
  // Old home chests can still hold resources. Taking them never displaces a bag item.
  if (to.zone === 'bag' && isResource(a)) {
    storeSlot(a);
    put(from, null);
    return '';
  }
  // An essence onto a weapon: the weapon is imbued, the flask is used up.
  const targetId = to.zone === 'eq' ? gear.equip[to.m] : ((b) => (b && 'item' in b ? b.item : null))(get(to));
  if ('esencja' in a) {
    const e = esencja(a.esencja);
    if (!e) return '';
    if (targetId && e.cel !== 'postac' && celNasycenia(e, targetId)) {
      zapiszEfekt(gear, targetId, e, Date.now() + e.minut * 60_000);
      put(from, null);
      return tx(`${e.ikona} ${e.nazwa} · ${e.minut} min`, `${e.ikona} Applied · ${e.minut} min`);
    }
    if (to.zone === 'eq') {
      if (e.cel === 'postac') return tx('Wybierz eliksir w plecaku i naciśnij „Wypij”.', 'Select the elixir in your bag and choose Drink.');
      if (e.cel === 'zbroja') return tx('Przeciągnij wosk na zbroję.', 'Drag the wax onto body armour.');
      return tx('Esencję przeciągnij na broń.', 'Drag the essence onto a weapon.');
    }
  }
  const b = get(to);
  if (from.zone === 'bag' && isResource(b)) {
    storeSlot(b);
    put(to, a);
    put(from, null);
    return '';
  }
  if (to.zone === 'eq') {
    if ('item' in a) { const why = weaponRequirement(a.item); if (why) return why; }
    if (!('item' in a) || !fits(a.item, to.m)) return 'To tu nie pasuje.';
    if (from.zone === 'eq') {
      if (b && (!('item' in b) || !fits(b.item, from.m))) return 'To tu nie pasuje.';
      put(to, a);
      put(from, b);
      return '';
    }
    const konflikt = konfliktRak(a.item, to.m);
    if (konflikt) return konflikt;
    put(to, a);
    put(from, b);
    return '';
  }
  if (from.zone === 'eq') {
    // Taking something off: onto an empty cell, or swapping with a thing that fits there.
    if (b && 'item' in b) { const why = weaponRequirement(b.item); if (why) return why; }
    if (b && 'item' in b && konfliktRak(b.item, from.m)) return konfliktRak(b.item, from.m);
    if (b && !('item' in b && fits(b.item, from.m))) return 'Połóż to na wolnym miejscu.';
    put(to, a);
    put(from, b);
    return '';
  }
  if (b && 'goods' in a && 'goods' in b && a.goods === b.goods) {
    mergeGoods(a, b);
    if (!goodsN(a)) put(from, null);
    return '';
  }
  put(to, a);
  put(from, b);
  return '';
}

/** A usable pickaxe works from the backpack as well as the weapon slot. */
export function pickaxe(): string | null {
  return [gear.equip.bron, ...gear.bag.map(s => s && 'item' in s ? s.item : null)]
    .find(id => item(id)?.narzedzie === 'kilof' && !isBroken(id)) ?? null;
}
