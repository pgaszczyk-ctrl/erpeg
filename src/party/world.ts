import type Phaser from 'phaser';
import type { Player } from '../objects/Player';
import { type CityMap, PX_PER_M } from '../map/CityMap';
import { rotate } from '../map/obrot';
import { SKALA_POSTACI } from '../skala';
import { FRYZURY, SKORY_51, WLOSY_51, STROJ_CHIBI } from '../content/wygladPostaci';
import { CHIBI, pracowniaChibi, type Klatka } from '../chibi/LudzikChibi';
import type { Hero } from './protocol';

// Cosmetic data only. Coordinates come from the character on the game map.
// Angle is measured from south towards east, independently of camera rotation.
export type Pose = { lat: number; lon: number; angle: number; walking: boolean; level: number; lift: number };
type Report = { seat: number; pose: Pose; ageMs: number };
type Data = Record<string, unknown>;
const record = (v: unknown): Data => v && typeof v === 'object' && !Array.isArray(v) ? v as Data : {};
const colour = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
const between = (v: unknown, min: number, max: number) => typeof v === 'number' && v >= min && v <= max;
const shapes = new Set(('czaszka kopula skorzany kaszkiet spiczasta kapelusz korona cylinder kowbojski ' +
  'buzdygan wielki_miecz mlot topor lina miecz szabla galaz rozdzka kostur siekiera kilof luk kusza pistolet karabin ' +
  'tarcza_okragla tarcza_herbowa kula ksiega kolczan zebra skora kolczuga szata plaszcz').split(' '));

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
    typeof p.walking === 'boolean' && [-1,0,1].includes(p.level) && between(p.lift,-128,128);
}

type Host = Phaser.Scene & { city: CityMap; player: Player };
type Street = {
  host: Host; south: number;
  ready: () => boolean; visible: (x: number, y: number) => boolean;
};
let street: Street | undefined;
const peers = new Map<number, Peer>();
const TTL = 6000;
const RANGE = 180 * PX_PER_M;
const turn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Bind only to the 2.5D surface. Player, Slime, contacts and saves never see these actors. */
export function bindPartyWorld(host: Host, ready: Street['ready'], visible: Street['visible']) {
  clearPeers();
  // The legacy world projection can itself be rotated. The normal terrain
  // camera is a second, view-only rotation, accounted for while drawing.
  const ll = host.city.toLatLon(0,0);
  const south = host.city.fromLatLon(ll.lat - .0001,ll.lon);
  const map = street = { host, ready, visible, south: Math.atan2(south.x,south.y) };
  host.events.once('shutdown', () => {
    if (street !== map) return;
    clearPeers();
    street = undefined;
  });
}

export function localPose(): Pose | null {
  if (!street?.ready() || document.hidden) return null;
  const { host, south } = street, p = host.player;
  const {lat,lon} = host.city.toLatLon(p.x,p.y);
  const pose = { lat:+lat.toFixed(7), lon:+lon.toFixed(7), level:p.level, lift:+p.lift.toFixed(2),
    angle:+turn(Math.atan2(p.facing.x,p.facing.y) - south).toFixed(4),
    walking: !host.scene.isPaused() && p.vel.lengthSq() > 1 };
  return valid(pose) ? pose : null;
}

function clearPeers() {
  street?.host.events.off('postupdate', draw);
  for (const actor of peers.values()) actor.destroy();
  peers.clear();
}

export function receivePoses(poses: Report[], members: Hero[]) {
  if (!poses.length || !street?.ready() || !members.some(m => m.self === true)) {
    if (peers.size) clearPeers();
    return;
  }
  const map = street, { city, player } = map.host;
  const active = new Set<number>(), now = performance.now();
  for (const { seat, pose, ageMs } of poses.slice(0,4)) {
    if (!Number.isSafeInteger(seat) || active.has(seat) || !valid(pose) || !between(ageMs,0,TTL)) continue;
    const hero = members.find(m => m.seat === seat && m.self === false);
    if (!hero || ((pose.level === -1) !== (player.level === -1))) continue;
    const {x,y} = city.fromLatLon(pose.lat,pose.lon);
    if (!(Math.hypot(x-player.x, y-player.y) <= RANGE)) continue;
    active.add(seat);
    let actor = peers.get(seat);
    if (!actor) {
      if (!peers.size) map.host.events.on('postupdate',draw);
      peers.set(seat,actor = new Peer(map,hero.name,x,y,pose));
    }
    actor.receive(x,y,pose,hero,now,ageMs);
  }
  for (const [seat,actor] of peers) if (!active.has(seat)) {
    actor.destroy();
    peers.delete(seat);
  }
  if (!peers.size) clearPeers();
}

function draw() {
  if (!street?.ready()) return clearPeers();
  const now = performance.now();
  for (const [seat,actor] of peers) {
    if (actor.expires <= now) {
      actor.destroy();
      peers.delete(seat);
    } else actor.draw(now);
  }
  if (!peers.size) clearPeers();
}

class Peer {
  private image?: Phaser.GameObjects.Image;
  private label?: Phaser.GameObjects.Text;
  private shadow?: Phaser.GameObjects.Graphics;
  private frame?: Klatka;
  private from: {x:number;y:number;lift:number;angle:number};
  private to: typeof this.from;
  private duration = 0;
  private started = 0;
  private step = 0;
  private poses: Data[] = [];
  private key = '';
  expires = 0;
  constructor(private map: Street, private name: string, private x: number, private y: number, private pose: Pose) {
    this.from = this.to = { x,y,lift:pose.lift,angle:pose.angle };
  }

  private at(now: number) {
    const t = this.duration ? Math.min(1,(now-this.started)/this.duration) : 1;
    const a=this.from, b=this.to;
    return { x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t, lift:a.lift+(b.lift-a.lift)*t,
      angle:a.angle+turn(b.angle-a.angle)*Math.min(1,t*2) };
  }

  receive(x:number,y:number,pose:Pose,hero:Hero,now:number,ageMs:number) {
    this.expires = now + TTL - ageMs;
    const outfit = safeOutfit(hero.outfit);
    const key = JSON.stringify(outfit);
    if (this.key !== key) {
      this.key = key;
      const base = { ...outfit, detalBohatera:true, cyklModelu:40/(CHIBI.wysokosc*CHIBI.cyklNaPx) };
      this.poses = [{...base,oddech:1}, {...base,chod:1}, {...base,bieg:1,pochyl:.22}];
    }
    this.pose = pose;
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
  }

  draw(now:number) {
    const {host, visible, south} = this.map;
    const {x,y,lift,angle} = this.at(now);
    const distance = Math.hypot(this.x-x,this.y-y);
    this.x = x; this.y = y;
    const p = host.player;
    const range = Math.hypot(x-p.x,y-p.y);
    if (range > RANGE || (this.pose.level === -1) !== (p.level === -1) || !visible(x,y)) {
      this.image?.setVisible(false);
      this.label?.setVisible(false);
      this.shadow?.setVisible(false);
      return;
    }
    this.step = (this.step + distance*CHIBI.cyklNaPx) % 1;
    const moving = distance > .005;
    const gait = moving ? (this.pose.walking ? 2 : 1) : 0;
    const phase = moving ? Math.floor(this.step*8)/8 : Math.floor(now/700)%4/4;
    const q = (host.cameras.main as Phaser.Cameras.Scene2D.Camera & {quarter?:number}).quarter ?? 0;
    const dir = (Math.round((angle+south-q*Math.PI/2)*8/Math.PI) + 32) % 16;
    const pool = pracowniaChibi(host.textures);
    const frame = pool.klatka(this.poses[gait],dir*CHIBI.katy/16,phase,12,CHIBI.detal,'D03');
    const scale = .5*CHIBI.wysokosc/CHIBI.detal, foot = 8*SKALA_POSTACI;
    if (frame && this.frame !== frame) {
      pool.trzymaj(frame);
      if (this.frame) pool.zwolnij(this.frame);
      this.frame = frame;
      const image = this.image ??= host.add.image(x,y,frame.klucz).setName('party-hero:'+this.name)
        .setData('chibiObraz',true).setData('chibiStopa',foot/scale);
      image.setTexture(frame.klucz).setOrigin(frame.ox/frame.w,(frame.oy-foot/scale)/frame.h).setScale(scale);
    }
    if (!this.image) return;
    const off = rotate(lift*.27,-lift,-q);
    const depth = (this.pose.level ? 970000 : y) - .04;
    const alpha = Math.min(1,(this.expires-now)/650) * (range < 4 ? .58 : 1);
    this.image.setPosition(x+off.x,y+off.y).setDepth(depth).setVisible(true).setAlpha(alpha);
    const shadow = this.shadow ??= host.add.graphics().fillStyle(0x180f26,.55).fillEllipse(0,foot+.38,8.65,2.6);
    shadow.setPosition(x+off.x,y+off.y).setRotation(-q*Math.PI/2).setDepth(depth-.03).setVisible(true).setAlpha(alpha);
    const label = this.label ??= host.add.text(x,y,this.name.slice(0,24),{
      fontFamily:'ComicNeue, sans-serif',fontSize:'15px',fontStyle:'bold',
      color:'#adfff0',stroke:'#11172a',strokeThickness:4,
    }).setOrigin(.5,1).setScale(.25);
    // Map projection halves the model height. A label sits just above the
    // head and follows the same layer as a visible creature's health bar.
    const top = rotate(0,-(.5*CHIBI.wysokosc-foot+1.6),-q);
    label.setPosition(x+off.x+top.x,y+off.y+top.y).setDepth(1_000_100).setVisible(true).setAlpha(Math.min(1,(this.expires-now)/650));
  }

  destroy() {
    this.image?.destroy();
    this.label?.destroy();
    this.shadow?.destroy();
    if (this.frame) pracowniaChibi(this.map.host.textures).zwolnij(this.frame);
  }
}
