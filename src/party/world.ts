import { Gesture, setOwnGesture } from '../near/gesture';
import { CrowdBudget } from '../near/crowd';
import type Phaser from 'phaser';
import type { Player } from '../objects/Player';
import { type CityMap, PX_PER_M } from '../map/CityMap';
import { rotate } from '../map/obrot';
import { SKALA_POSTACI } from '../skala';
import { FRYZURY, SKORY_51, WLOSY_51, STROJ_CHIBI } from '../content/wygladPostaci';
import { CHIBI, pracowniaChibi, type Klatka } from '../chibi/LudzikChibi';
import type { Hero } from './protocol';
import { ostatniAtak, historiaAtakow, validHistoria, AttackCursor, enqueueAttacks, nextAttack, kierunekAtaku, RODZAJE_ATAKU, type RodzajAtaku, type HistoriaAtakow, type OdebranyAtak } from './atak';

// Cosmetic data only. Coordinates come from the character on the game map.
// Angle is measured from south towards east, independently of camera rotation.
export type Pose = { lat: number; lon: number; angle: number; walking: boolean; level: number; /** Wspólne podziemie: klucz grupy. */ cave?: string; lift: number;
  /** The last attack (counter 1…999999, kind, facing measured like `angle`), sent for 1.5 s after it starts. */
  attack?: number; attackKind?: RodzajAtaku; attackAngle?: number; attacks?: HistoriaAtakow };
export type Report = { seat: number; pose: Pose; ageMs: number };
type Data = Record<string, unknown>;
const record = (v: unknown): Data => v && typeof v === 'object' && !Array.isArray(v) ? v as Data : {};
const colour = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
const between = (v: unknown, min: number, max: number) => typeof v === 'number' && v >= min && v <= max;
const shapes = new Set(('czaszka kopula skorzany kaszkiet spiczasta kapelusz korona cylinder kowbojski ' +
  'buzdygan wielki_miecz mlot topor lina miecz szabla galaz rozdzka kostur siekiera kilof luk kusza pistolet karabin ' +
  'tarcza_okragla tarcza_herbowa kula ksiega kolczan zebra skora kolczuga szata plaszcz plyta').split(' '));

/** Rebuild the subset used by portraits and walking frames. Never pass arbitrary
 * drawing options, poses, assets or dimensions from another client to the renderer. */
export function safeOutfit(outfit: Data): Data {
  const o = record(outfit), colours = record(o.kolory), worn = record(o.eq);
  const sex = o.plec === 'k' ? 'k' : 'm';
  const hair = FRYZURY[sex].find(f => f.id === o.fryzId) ?? FRYZURY[sex][0];
  const eq: Record<string, Data> = {};
  for (const slot of ['helm','bron','druga','zbroja','buty']) {
    const item = record(worn[slot]);
    if (!colour(item.kolor)) continue;
    const clean: Data = { typ: slot === 'druga' && item.typ === 'bron' ? 'bron' : slot, kolor:item.kolor };
    if (typeof item.ksztalt === 'string' && shapes.has(item.ksztalt)) clean.ksztalt = item.ksztalt;
    for (const field of ['kolor2','zdobienie','rogi','pioro','krysztal','poswiata','strzaly','skrzydelka'])
      if (colour(item[field])) clean[field] = item[field];
    for (const field of ['nosal','kamien','naramiennik','cholewa']) if (item[field] === true) clean[field] = true;
    for (const field of ['dl','szer']) if (between(item[field], .2, 3)) clean[field] = item[field];
    eq[slot] = clean;
  }
  const clean: Data = {
    styl:'A', rekrut:o.rekrut === true, fryz:hair.chibi, fryzId:hair.id, eq,
    kolory: { skora:colour(colours.skora) ?? SKORY_51[1].hex, wlosy:colour(colours.wlosy) ?? WLOSY_51[2].hex,
      mundur:STROJ_CHIBI.koszula, spodnie:STROJ_CHIBI.spodnie, szal:'#c64430' },
    bron: typeof o.bron === 'string' && ['luk','kostur','galaz','szabla','miecz'].includes(o.bron) ? o.bron : 'galaz',
  };
  if (sex === 'k') clean.plec = sex;
  if (typeof o.oburacz === 'string' && ['miecz','topor','mlot','lina'].includes(o.oburacz)) clean.oburacz = o.oburacz;
  if (o.peleryna === 'niebieska') clean.peleryna = o.peleryna;
  if (o.helmTyp === 'kopula' || o.helmTyp === 'kaszkiet') clean.helmTyp = o.helmTyp;
  for (const key of ['helm','naramiennik','tarcza','pas','mankiet','podwiniete']) if (o[key] === 1) clean[key] = 1;
  if ((clean.oburacz || clean.bron === 'luk') && eq.druga?.ksztalt !== 'kolczan') delete eq.druga;
  return clean;
}

function valid(p: Pose) {
  return p && between(p.lat,-90,90) && between(p.lon,-180,180) && between(p.angle,-3.15,3.15) &&
    typeof p.walking === 'boolean' && [-1,0,1,-3,-4,-5].includes(p.level) && (p.level < -1) === (typeof p.cave === 'string') && between(p.lift,-128,128) &&
    (p.attacks === undefined || validHistoria(p.attacks)) &&
    (p.attack === undefined ? p.attackKind === undefined && p.attackAngle === undefined
      : Number.isSafeInteger(p.attack) && between(p.attack,1,999999) &&
        RODZAJE_ATAKU.includes(p.attackKind as RodzajAtaku) && between(p.attackAngle,-3.15,3.15));
}

type Host = Phaser.Scene & { city: CityMap; player: Player };
type Street = {
  host: Host; south: number;
  ready: () => boolean; visible: (x: number, y: number) => boolean;
  /** Wspólne podziemie: klucz grupy i poziom (3–5). W pozycji level = -poziom. */
  cave?: { klucz: string; poziom: number };
};
/** Wyprawa (-1), wspólne podziemie (-3…-5) albo ulica z mostami (0, 1). Widać tylko osoby z tego samego miejsca. */
const placeOf = (p: { level: number; cave?: string }) => p.level < -1 ? p.cave + '|' + p.level : p.level === -1 ? 'rift' : '';
const here = (map: Street) => map.cave ? map.cave.klucz + '|' + -map.cave.poziom : placeOf(map.host.player);
let street: Street | undefined;
const peers = new Map<number, Peer>();
export const hasNearbyPlayers = () => peers.size>0;
// Visible D02 actors for this frame, before drawing the public street.
const visibleParty = new Map<number, Peer>();
function visiblePeer(seat:number) {
  const actor = peers.get(seat);
  return actor && seat < 0 ? visibleParty.get(actor.partySeat) ?? actor : actor;
}
export function healPoint(link:string) {
  const seat=Number(link);
  if (Number.isSafeInteger(seat)) return visiblePeer(seat)?.healPoint();
  for (const [key,actor] of peers) if (key<0 && actor.handle===link) return visiblePeer(key)?.healPoint();
}
let budget = new CrowdBudget();
let mobile = false;
export function gestureNear(seat:number|undefined,index:number) {
  if (seat === undefined || !street?.ready()) return;
  const g = new Gesture(index);
  if (g.done) return;
  if (seat === 0) setOwnGesture(g);
  else visiblePeer(seat)?.startGesture(g);
}
const attackCursors = new Map<number, AttackCursor>();
export function resetPartyAttackCursors() {
  for (const seat of attackCursors.keys()) if (seat > 0) attackCursors.delete(seat);
}
const TTL = 6000;
const RANGE = 180 * PX_PER_M;
export function nearLabel(seat:number){return visiblePeer(seat)?.anchor()}
const turn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const wrapLongitude = (lon:number) => lon > 180 ? lon - 360 : lon < -180 ? lon + 360 : lon;

/** Bind only to the 2.5D surface. Player, Slime, contacts and saves never see these actors. */
export function bindPartyWorld(host: Host, ready: Street['ready'], visible: Street['visible'], cave?: Street['cave']) {
  clearPeers();
  attackCursors.clear();
  setOwnGesture();
  budget = new CrowdBudget();
  mobile = window.matchMedia('(pointer:coarse)').matches || window.innerWidth < 900;
  // The legacy world projection can itself be rotated. The normal terrain
  // camera is a second, view-only rotation, accounted for while drawing.
  const ll = host.city.toLatLon(0,0);
  const south = host.city.fromLatLon(ll.lat - .0001,ll.lon);
  const map = street = { host, ready, visible, cave, south: Math.atan2(south.x,south.y) };
  host.events.once('shutdown', () => {
    if (street !== map) return;
    clearPeers();
    attackCursors.clear();
    setOwnGesture();
    street = undefined;
  });
}

export function localPose(): Pose | null {
  if (!street?.ready() || document.hidden) return null;
  const { host, south } = street, p = host.player;
  const {lat,lon} = host.city.toLatLon(p.x,p.y);
  const pose: Pose = { lat:+lat.toFixed(7), lon:+wrapLongitude(lon).toFixed(7), level:street.cave ? -street.cave.poziom : p.level, lift:+p.lift.toFixed(2),
    angle:+turn(Math.atan2(p.facing.x,p.facing.y) - south).toFixed(4),
    walking: !host.scene.isPaused() && p.vel.lengthSq() > 1 };
  if (street.cave) pose.cave = street.cave.klucz;
  const now = performance.now();
  const atak = ostatniAtak(now);
  const history = historiaAtakow(now, k => +turn(k - south).toFixed(4));
  if (history) pose.attacks = history;
  if (atak) {
    pose.attack = atak.numer;
    pose.attackKind = atak.rodzaj;
    pose.attackAngle = +turn(atak.kat - south).toFixed(4);
  }
  return valid(pose) ? pose : null;
}

function clearPeers() {
  street?.host.events.off('postupdate', draw);
  for (const actor of peers.values()) actor.destroy();
  peers.clear();
  visibleParty.clear();
}

export function receivePoses(poses: Report[], members: (Hero & {partySeat?:number|null;id?:string})[], rtt = 0, nearby=false) {
  updatePeers(poses, members, rtt, nearby ? 'pilot' : 'party');
}

/** Independent snapshots. Local negative seats never collide with D02 or the QR pilot. */
export function receiveStreet(poses: Report[], members: (Hero & {partySeat?:number|null;id?:string})[], rtt = 0) {
  updatePeers(poses, members, rtt, 'street');
}

function updatePeers(poses: Report[], members: (Hero & {partySeat?:number|null;id?:string})[], rtt: number, source: 'pilot' | 'party' | 'street') {
  const publicStreet = source === 'street', nearby = source !== 'party';
  const own = (seat:number) => publicStreet ? seat < 0 : seat > 0;
  const seats = new Map(members.filter(m => m.self === false && own(m.seat)).map(m => [m.seat,m]));
  for (const seat of attackCursors.keys()) if (own(seat) && !seats.has(seat)) attackCursors.delete(seat);
  const map = street;
  if (!map?.ready()) return clearPeers();
  const { city, player } = map.host;
  if (!publicStreet && !members.some(m => m.self === true)) poses = [];
  const active = new Set<number>(), now = performance.now();
  // Use the nearest longitude on a flat map spanning the antimeridian.
  const origin = city.toLatLon(player.x,player.y).lon;
  for (const { seat, pose, ageMs } of poses.slice(0,nearby?100:8)) {
    if (!Number.isSafeInteger(seat) || active.has(seat) || !valid(pose) || !between(ageMs,0,TTL)) continue;
    const hero = seats.get(seat);
    if (!hero || typeof hero.name !== 'string' || placeOf(pose) !== here(map)) continue;
    const lon = Math.abs(pose.lon-origin)>180 ? origin + wrapLongitude(pose.lon-origin) : pose.lon;
    const {x,y} = city.fromLatLon(pose.lat,lon);
    if (!(Math.hypot(x-player.x, y-player.y) <= (nearby?500*PX_PER_M:RANGE))) continue;
    active.add(seat);
    let cursor = attackCursors.get(seat);
    if (!cursor) attackCursors.set(seat, cursor = new AttackCursor());
    let actor = peers.get(seat);
    const freshOnly = !actor;
    if (!actor) {
      if (!peers.size) map.host.events.on('postupdate',draw);
      peers.set(seat,actor = new Peer(map,hero.name,x,y,pose,nearby));
    }
    if (publicStreet) {actor.partySeat=hero.partySeat??0;actor.handle=hero.id;}
    if (nearby) actor.rank = active.size - 1; // client sends nearest first
    actor.receive(x,y,pose,hero,now,ageMs,cursor.receive(pose,now,ageMs + Math.max(0,rtt),freshOnly));
  }
  for (const [seat,actor] of peers) if (own(seat) && !active.has(seat)) {
    if (seat > 0) visibleParty.delete(seat);
    actor.destroy();
    peers.delete(seat);
  }
  if (!peers.size) clearPeers();
}

function draw() {
  if (!street?.ready()) return clearPeers();
  const now = performance.now();
  visibleParty.clear();
  budget.tick(now, peers.size, mobile);
  for (const [seat,actor] of peers) {
    if (actor.expires <= now) {
      actor.destroy();
      peers.delete(seat);
    } else if (seat > 0) {
      actor.draw(now);
      if (actor.anchor()) visibleParty.set(seat, actor);
    }
  }
  // Both streams can describe the same person. Keep the street position ready
  // outside the shorter party range or when a party packet is late.
  for (const [seat, actor] of peers) if (seat < 0) {
    if (visibleParty.has(actor.partySeat)) actor.hide();
    else actor.draw(now);
  }
  if (!peers.size) clearPeers();
}

// Frames of party members are computed by the shared chibi workers. Above townsfolk (≤ 26) and creatures,
// below the player's own hero (30–50), so the remote legs move without slowing the local hero.
const PR = { teraz: 29, krok: 28, stoi: 27, atak: 29.5, zapas: 21 };
/** Four step phases, like the hero and the townsfolk (eight doubled the frames to compute). */
const FAZY = [0, .25, .5, .75];
const KIERUNKI = 16;
const CZAS_ATAKU: Record<RodzajAtaku, number> = { cios: 340, mocny: 460, luk: 420, czar: 450 };
/** A received attack waits at most this long for its first frame, then plays with what is ready. */
const CZEKAJ_NA_ATAK = 350;
type Poza = { o: Data; j: string };
const poza = (o: Data): Poza => ({ o, j: JSON.stringify(o) });
type Atak = OdebranyAtak & { lista: Poza[]; od?: number; zgloszony: number; duration: number };

class Peer {
  private image?: Phaser.GameObjects.Image;
  private label?: Phaser.GameObjects.Text;
  private friend=false;
  private talking=false;
  private outfit?: Data;
  private gesture?: Gesture;
  private anchorPos?: {x:number;y:number};
  private refresh=0;
  rank=0;
  startGesture(g:Gesture) { this.gesture = g; }
  private shadow?: Phaser.GameObjects.Graphics;
  private frame?: Klatka;
  private from: {x:number;y:number;lift:number;angle:number};
  private to: typeof this.from;
  private duration = 0;
  private started = 0;
  private step = 0;
  private poses: Poza[] = [];
  private ataki: Record<string, Poza[]> = {};
  private wRuchu = new Map<string, Poza>();
  private key = '';
  private bieg = false;
  private kolejka: OdebranyAtak[] = [];
  private atak?: Atak;
  private wariantB = false;
  private zamowione = '';
  private zamowioneDo = 0;
  private klatki = 0;
  partySeat = 0;
  expires = 0;
  constructor(private map: Street, private name: string, private x: number, private y: number, private pose: Pose, private nearby=false) {
    this.from = this.to = { x,y,lift:pose.lift,angle:pose.angle };
  }

  private at(now: number) {
    const t = this.duration ? Math.min(1,(now-this.started)/this.duration) : 1;
    const a=this.from, b=this.to;
    return { x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t, lift:a.lift+(b.lift-a.lift)*t,
      angle:a.angle+turn(b.angle-a.angle)*Math.min(1,t*2) };
  }

  receive(x:number,y:number,pose:Pose,hero:Hero,now:number,ageMs:number, attacks: OdebranyAtak[]) {
    this.expires = now + TTL - ageMs;
    if(this.nearby){
      this.friend=(hero as Hero & {party?:boolean}).party===true;
      this.name=hero.name;
      this.talking=(hero as Hero & {voice?:boolean}).voice===true;
    }
    if (!this.nearby || this.outfit !== hero.outfit || !this.poses.length) this.changeOutfit(hero.outfit);
    this.pose = pose;
    enqueueAttacks(this.kolejka, attacks, now);
    // Duplicate reports do not restart a stride. Never run through intervening
    // streets after fast travel, scene changes or a long network interruption.
    if (x === this.to.x && y === this.to.y && pose.angle === this.to.angle && pose.lift === this.to.lift) return;
    const from = this.at(now);
    this.to = {x,y,lift:pose.lift,angle:pose.angle};
    const snap = Math.hypot(from.x-x,from.y-y) > 35*PX_PER_M;
    this.from = snap ? this.to : from;
    this.duration = snap ? 0 : this.started ? Math.min(650,Math.max(260,now-this.started)) : 410;
    this.started = now;
    if (snap) { this.x = x; this.y = y; }
    // Walk or run like the local hero does (CHIBI.biegOd of the walking speed), from the real speed.
    if (!snap) {
      const v = Math.hypot(x-from.x,y-from.y) / this.duration * 1000;
      this.bieg = v >= this.map.host.player.speed * (CHIBI.biegOd + (this.bieg ? -.07 : .05));
    }
  }

  private changeOutfit(raw:Data) {
    this.outfit = raw;
    const outfit = safeOutfit(raw);
    const key = JSON.stringify(outfit);
    if (this.key !== key) {
      this.key = key;
      const base = { ...outfit, detalBohatera:true, cyklModelu:40/(CHIBI.wysokosc*CHIBI.cyklNaPx) };
      this.poses = [poza({...base,oddech:1}), poza({...base,chod:1}), poza({...base,bieg:1,pochyl:.22})];
      // The same coarse arm poses the hero uses for a blow while walking (LudzikChibi PZ_KROK).
      const z = (p: Data) => poza({ ...base, poza: p });
      const zamach = [-.9,.6,2.1,3.3].map(a => z({typ:'zamach',a}));
      this.ataki = {
        cios: zamach, cios2: [...zamach].reverse(),
        mocny: [-.9,.6,2.1,2.1].map(a => z({typ:'cios',a})),
        luk: [z({typ:'luk',a:1}), z({typ:'luk',a:0,puszczona:1}), z({typ:'luk',a:0,puszczona:1}), z({typ:'luk',a:0})],
        czar: [z({typ:'czar',a:0}), z({typ:'czar',a:1}), z({typ:'czar',a:1})],
      };
      this.wRuchu.clear();
      this.zamowione = '';
    }
  }

  private pool() { return pracowniaChibi(this.map.host.textures); }
  private k(dir: number) { return (((dir % KIERUNKI) + KIERUNKI) % KIERUNKI) * CHIBI.katy / KIERUNKI; }
  private zamow(p: Poza, dir: number, faza: number, pr: number) {
    return this.pool().klatka(p.o, this.k(dir), faza, pr, CHIBI.detal, 'D03');
  }
  private gotowa(p: Poza, dir: number, faza: number) {
    return this.pool().maJson(p.j, this.k(dir), faza, CHIBI.detal, 'D03');
  }
  /** The nearest frame already drawn: same pose, nearest angle first, then any step phase. */
  private najblizsza(p: Poza, dir: number, faza: number) {
    for (let d = 0; d <= KIERUNKI / 2; d++) for (const kk of d ? [dir + d, dir - d] : [dir]) {
      const r = this.gotowa(p, kk, faza);
      if (r) return r;
    }
    for (const f of FAZY) if (f !== faza) for (let d = 0; d <= 2; d++) for (const kk of d ? [dir + d, dir - d] : [dir]) {
      const r = this.gotowa(p, kk, f);
      if (r) return r;
    }
    return undefined;
  }
  /** Any computed step of either gait, nearest direction first. */
  private krokGdziekolwiek(dir: number) {
    for (const g of [1, 2]) for (const f of FAZY) for (let d = 0; d <= KIERUNKI / 2; d++) for (const kk of d ? [dir + d, dir - d] : [dir]) {
      const r = this.gotowa(this.poses[g], kk, f);
      if (r) return r;
    }
    return undefined;
  }
  private ruchem(p: Poza, bieg: boolean) {
    const key = p.j + (bieg ? 'b' : 'c');
    let r = this.wRuchu.get(key);
    if (!r) this.wRuchu.set(key, r = poza({ ...p.o, ...(bieg ? { bieg: 1 } : { chod: 1 }) }));
    return r;
  }
  private atakiBroni() {
    const b = (this.poses[0]?.o as Data | undefined)?.bron;
    return this.ataki[b === 'luk' ? 'luk' : b === 'kostur' ? 'czar' : 'cios'] ?? [];
  }
  /** Ahead of time: this direction's whole step cycle, standing, and the weapon's blow. */
  private zamowNaZapas(gait: number, dir: number, now: number) {
    const key = gait + '|' + dir;
    if (key === this.zamowione && now < this.zamowioneDo) return;
    this.zamowione = key;
    this.zamowioneDo = now + 700;
    if (gait) for (const f of FAZY) this.zamow(this.poses[gait], dir, f, PR.krok);
    this.zamow(this.poses[0], dir, 0, PR.stoi);
    for (const p of this.atakiBroni()) this.zamow(p, dir, 0, PR.zapas);
  }

  /** The attack being shown now (with its progress), starting the next queued one when ready. */
  private biezacyAtak(now: number, dir: (angle: number) => number) {
    for (;;) {
      if (!this.atak) {
        const next = nextAttack(this.kolejka, now);
        if (!next) return undefined;
        let lista = this.ataki[next.kind] ?? [];
        if (next.kind === 'cios') { lista = this.wariantB ? this.ataki.cios2 : this.ataki.cios; this.wariantB = !this.wariantB; }
        if (!lista.length) continue;
        // Render a late burst before the queued attacks expire. Normal swings
        // keep their original duration. This affects only remote visuals.
        const duration = this.kolejka.length ? Math.max(140, Math.min(250,
          (next.expires - now) / (this.kolejka.length + 1) - 100)) : CZAS_ATAKU[next.kind];
        this.atak = { ...next, lista, zgloszony: now, duration };
        for (const pending of this.kolejka.slice(0, 3)) {
          const first = this.ataki[pending.kind]?.[0];
          if (first) this.zamow(first, dir(pending.angle), 0, PR.zapas);
        }
        const d = dir(next.angle);
        for (const p of lista) this.zamow(p, d, 0, PR.atak);
      }
      const a = this.atak;
      if (a.od === undefined) {
        if (a.expires <= now) { this.atak = undefined; continue; }
        if (!this.gotowa(a.lista[0], dir(a.angle), 0) && now - a.zgloszony < (this.kolejka.length ? 95 : CZEKAJ_NA_ATAK)) return undefined;
        a.od = now;
      }
      const t = (now - a.od) / a.duration;
      if (t < 1) return { a, t };
      this.atak = undefined;
    }
  }

  handle?: string;
  healPoint() {
    return this.image?.visible ? {x:this.x,y:this.y} : undefined;
  }
  anchor() {
    return this.image?.visible ? this.anchorPos ?? null : null;
  }
  hide() {
    this.image?.setVisible(false);
    this.label?.setVisible(false);
    this.shadow?.setVisible(false);
  }
  draw(now:number) {
    const {host, visible, south} = this.map;
    const {x,y,lift,angle} = this.at(now);
    const distance = Math.hypot(this.x-x,this.y-y);
    this.x = x; this.y = y;
    const p = host.player;
    const range = Math.hypot(x-p.x,y-p.y);
    if (range > (this.nearby?500*PX_PER_M:RANGE) || placeOf(this.pose) !== here(this.map) || !visible(x,y)) {
      this.hide();
      return;
    }
    this.step = (this.step + distance*CHIBI.cyklNaPx) % 1;
    const moving = distance > .005;
    const gait = moving ? (this.bieg ? 2 : 1) : 0;
    const phase = moving ? Math.floor(this.step*4)/4 : Math.floor(now/700)%4/4;
    const q = (host.cameras.main as Phaser.Cameras.Scene2D.Camera & {quarter?:number}).quarter ?? 0;
    const kierunek = (kat: number) => kierunekAtaku(kat,south,q);
    const dir = kierunek(angle);
    let frame: Klatka | undefined;
    const atak = this.biezacyAtak(now, kierunek);
    const ordinary = this.nearby && !this.friend && !this.talking;
    const background = ordinary && this.rank >= budget.full;
    let gest: number|null = null;
    if (this.gesture) {
      if (atak || this.pose.walking) this.gesture = undefined;
      else if (!moving) {
        frame = this.gesture.sample(this.poses[0].o,
          (o,pr)=>this.pool().klatka(o,this.k(dir),0,pr,CHIBI.detal,'D03'),false,now);
        if (frame) gest = this.gesture.index;
        if (this.gesture.done) this.gesture = undefined;
      }
    }
    if (atak) {
      const {a, t} = atak, d = kierunek(a.angle);
      const i = Math.min(a.lista.length - 1, Math.floor(t * a.lista.length));
      const stoi = a.lista[i];
      // Blow while walking: the arms of the blow, the legs keep stepping (legs-apart phases only).
      if (moving) frame = this.zamow(this.ruchem(stoi, gait === 2), d, this.step < .5 ? .25 : .75, PR.atak);
      frame ??= this.zamow(stoi, d, 0, PR.atak);
      for (let j = i - 1; !frame && j >= 0; j--) frame = this.najblizsza(a.lista[j], d, 0);
      frame ??= this.najblizsza(stoi, d, 0);
    }
    if (!frame && background && !atak) {
      // Keep interpolating positions at game speed. Limit only the far actors'
      // *pose* sampling. Their two contact phases use the existing 8-way atlas
      // until a worker supplies their own outfit. No exhaustive angle search.
      const d = Math.round(dir/2)*2 % KIERUNKI;
      const f = gait ? this.step < .5 ? .25 : .75 : 0;
      const pose = this.poses[gait];
      frame = this.gotowa(pose,d,f);
      if (!frame && now >= this.refresh) {
        this.refresh = now + (budget.trim ? 120 : 75) + this.rank % 17 * 3;
        frame = this.zamow(pose,d,f,27.5);
      }
      if (!frame && gait) frame = this.gotowa(pose,d,1-f)
        ?? this.pool().zastepczyKrok(pose.o.plec === 'k' ? 'k':'m',this.k(d),f);
    } else if (!frame) {
      frame = this.zamow(this.poses[gait], dir, phase, PR.teraz)
        ?? this.najblizsza(this.poses[gait], dir, phase)
        ?? (gait ? this.najblizsza(this.poses[3 - gait], dir, phase) : undefined);
      // Moving never shows a standing frame (owner, 20 Dec 2026): any computed step, then the atlas's stand-in walker.
      if (!frame && gait) frame = this.krokGdziekolwiek(dir)
        ?? this.pool().zastepczyKrok((this.poses[0]?.o as Data | undefined)?.plec === 'k' ? 'k' : 'm', this.k(dir), phase);
      if (!frame && gait && this.frame?.ruch) frame = this.frame;
      frame ??= gait ? undefined : this.najblizsza(this.poses[0], dir, 0);
    }
    if (!background) this.zamowNaZapas(gait, dir, now);
    const pool = this.pool();
    const scale = .5*CHIBI.wysokosc/(frame?.H ?? CHIBI.detal), foot = 8*SKALA_POSTACI;
    if (gait && !atak && frame && !frame.ruch) this.image?.setData('chibiStoiWRuchu', (this.image.getData('chibiStoiWRuchu') ?? 0) + 1);
    if (!frame && gait) { this.image?.setVisible(false); this.label?.setVisible(false); this.shadow?.setVisible(false); return; }
    if (frame && this.frame !== frame) {
      pool.trzymaj(frame);
      if (this.frame) pool.zwolnij(this.frame);
      this.frame = frame;
      const image = this.image ??= host.add.image(x,y,frame.klucz).setName('party-hero:'+this.name)
        .setData('chibiObraz',true).setData('chibiStopa',foot/scale);
      image.setTexture(frame.klucz).setOrigin(frame.ox/frame.w,(frame.oy-foot/scale)/frame.h).setScale(scale);
      image.setData('partyKlatki', ++this.klatki);
    }
    if (!this.image) return;
    if (this.nearby && this.image.getData('nearGesture') !== gest) this.image.setData('nearGesture', gest);
    if (atak || this.image.getData('partyAtak') !== null) {
      this.image.setData('partyAtak', atak ? atak.a.kind : null);
      this.image.setData('partyAtakId', atak?.a.id ?? null);
      this.image.setData('partyAtakKat', atak?.a.angle ?? null);
      this.image.setData('partyAtakDir', atak ? kierunek(atak.a.angle) : null);
    }
    const off = rotate(lift*.27,-lift,-q);
    const depth = (this.pose.level && this.pose.level > -2 ? 970000 : y) - .04;
    const alpha = Math.min(1,(this.expires-now)/650) * (range < 4 ? .58 : 1);
    if(this.nearby)this.image.setData('nearName',this.name);
    this.image.setPosition(x+off.x,y+off.y).setDepth(depth).setVisible(true).setAlpha(alpha);
    if (background && budget.trim) this.shadow?.setVisible(false);
    else {
      const shadow = this.shadow ??= host.add.graphics().fillStyle(0x180f26,.55).fillEllipse(0,foot+.38,8.65,2.6);
      shadow.setPosition(x+off.x,y+off.y).setRotation(-q*Math.PI/2).setDepth(depth-.03).setVisible(true).setAlpha(alpha);
    }
    // Bubbles, meeting controls and panning use the head position even when
    // this person's permanent name was suppressed in a crowd.
    const top = rotate(0,-(.5*CHIBI.wysokosc-foot+1.6),-q);
    this.anchorPos = {x:x+off.x+top.x,y:y+off.y+top.y};
    if (ordinary && this.rank >= budget.labels && gest === null) {
      this.label?.setVisible(false);
      return;
    }
    const label = this.label ??= host.add.text(x,y,this.name.slice(0,24),{
      fontFamily:'Jersey Exp, sans-serif',fontSize:'15px',fontStyle:'bold',
      color:'#adfff0',stroke:'#11172a',strokeThickness:4,
    }).setOrigin(.5,1).setScale(.25);
    if(this.nearby){
      const tag=(this.friend?'★ ':'')+this.name.slice(0,24);
      if(label.text!==tag)label.setText(tag).setColor(this.friend?'#ffe075':'#adfff0');
      const rel = rotate(this.anchorPos.x-p.x,this.anchorPos.y-p.y,q);
      if (!budget.placeName(rel.x,rel.y-foot,label.displayWidth,label.displayHeight,.5*CHIBI.wysokosc,!ordinary || gest!==null)) {
        label.setVisible(false);
        return;
      }
    }
    // Map projection halves the model height. A label sits just above the
    // head and follows the same layer as a visible creature's health bar.
    label.setPosition(this.anchorPos.x,this.anchorPos.y).setDepth(1_000_100).setVisible(true).setAlpha(Math.min(1,(this.expires-now)/650));
  }

  destroy() {
    this.image?.destroy();
    this.label?.destroy();
    this.shadow?.destroy();
    if (this.frame) pracowniaChibi(this.map.host.textures).zwolnij(this.frame);
  }
}
