import type Phaser from 'phaser';
import type { Slime } from '../../objects/Slime';
import { PX_PER_M } from '../../map/CityMap';
import type { StanFal, ZdarzenieFali } from '../fale/index';
import type { Miejsce, Plan, Udzial } from '../posilki';
import { HudFal } from './hud';
import { trop, ustawSylwetke, uzbrojenie } from './sylwetka';
import { zagraj } from './dzwiek';

type Grafika = Phaser.GameObjects.Graphics;
type Zapowiedz = { miejsce: Miejsce; plan: Plan; znak: Grafika; stop?: () => void };
type Aktor = { udzial: Udzial; znak: Grafika };
const identyfikator = (m: Miejsce) => JSON.stringify([m.mapa,m.zrodlo,m.id]);
// Przy ponownym tworzeniu sceny B03 zgłasza aktywne zapowiedzi jeszcze raz.
// Pamięć dotyczy tylko odliczań, nigdy samych obiektów mapy ani gry.
let sesja: number | undefined;
const slyszane = new Map<string, number>();

export class OprawaFal {
  private zapowiedzi = new Map<string, Zapowiedz>();
  private aktorzy = new Map<Slime, Aktor>();
  private hud = new HudFal();
  private celPaska?: Slime;
  private cisza = false;
  private koniec = false;
  private odswiezPo = 0;
  private poprzedniKat = -1;
  private readonly bezDzwieku = new URLSearchParams(location.search).get('dzwieki') === '0';
  constructor(
    private scena: Phaser.Scene,
    private stan: (m: Miejsce) => Readonly<StanFal> | undefined,
    private obrot: () => number,
    nonce: number,
  ) {
    if (sesja !== nonce) { sesja = nonce; slyszane.clear(); }
    scena.events.on('postupdate', this.krok);
    scena.events.on('pause', this.pauza);
    scena.events.on('sleep', this.pauza);
    scena.events.once('shutdown', this.destroy);
    scena.sound.on('mute', this.zmianaGlosu);
    document.addEventListener('visibilitychange', this.widocznosc);
  }

  sygnal = (miejsce: Miejsce, plan: Plan, zd: ZdarzenieFali) => {
    if (this.koniec || zd.typ === 'zgon') return;
    const id = identyfikator(miejsce);
    const stara = this.zapowiedzi.get(id);
    if (stara && zd.typ === 'zapowiedz' && stara.plan.fala === zd.fala) return;
    this.odswiezPo = 0;
    stara?.stop?.();
    stara?.znak.destroy();
    this.zapowiedzi.delete(id);
    if (zd.typ !== 'zapowiedz') {
      slyszane.delete(id);
      if (stara) this.hud.ukryj();
      return;
    }
    const a = plan.kierunekRad, d = 10 * PX_PER_M;
    const znak = trop(this.scena, miejsce.x + d * Math.cos(a), miejsce.y + d * Math.sin(a), a);
    const zapowiedz: Zapowiedz = { miejsce, plan, znak };
    this.zapowiedzi.set(id, zapowiedz);
    if (slyszane.get(id) !== zd.fala && !this.bezDzwieku && !this.cisza && !document.hidden &&
        !this.scena.sound.mute && this.scena.scene.isActive()) {
      zapowiedz.stop = zagraj(plan.gatunek);
      if (zapowiedz.stop) this.scena.events.emit('fala-dzwiek', plan.gatunek);
    }
    slyszane.set(id, zd.fala);
  };

  aktor(e: Slime, udzial: Udzial) {
    if (this.koniec) return;
    this.aktorzy.get(e)?.znak.destroy();
    this.aktorzy.set(e, { udzial, znak: uzbrojenie(e, udzial.czlonek) });
    this.odswiezPo = 0;
  }

  cel(e?: Slime) {
    if (e !== this.celPaska) { this.celPaska = e; this.odswiezPo = 0; }
  }

  /** Odliczanie wyłącznie z B03. Stan jest migawką, odczyt najwyżej 10 razy/s. */
  private krok = () => {
    if (document.hidden || this.koniec) return;
    const q = this.obrot();
    for (const [e, a] of this.aktorzy) {
      if (!e.active || e.isDead || !e.scene) {
        this.aktorzy.delete(e);
        a.znak.destroy();
        this.odswiezPo = 0;
      } else ustawSylwetke(a.znak, e, q);
    }
    const teraz = this.scena.time.now;
    if (teraz < this.odswiezPo && q === this.poprzedniKat) return;
    this.odswiezPo = teraz + 100;
    this.poprzedniKat = q;
    const kamera = this.scena.cameras.main;
    let pierwsza: Zapowiedz | undefined;
    let ms = Infinity;
    for (const z of this.zapowiedzi.values()) {
      const pozostalo = this.stan(z.miejsce)?.pozostaloMs;
      if (pozostalo !== undefined && pozostalo < ms) { ms = pozostalo; pierwsza = z; }
    }
    if (pierwsza) {
      const kat = pierwsza.plan.kierunekRad + q * Math.PI / 2;
      this.hud.pokaz(pierwsza.plan, undefined, ms, Math.atan2(Math.sin(kat) * kamera.zoomY, Math.cos(kat) * kamera.zoomX));
      return;
    }
    const cel = this.celPaska && this.aktorzy.get(this.celPaska);
    if (cel?.znak.visible) {
      this.hud.pokaz(cel.udzial.plan, cel.udzial.czlonek);
      return;
    }
    // Po powrocie można rozpoznać najbliższego widocznego przeciwnika z oporem
    // jeszcze przed trafieniem. Polegli i kopacze pod ziemią nie zdradzają pozycji.
    let najblizszy: Udzial | undefined, min = Infinity;
    if (!this.celPaska) for (const [e,a] of this.aktorzy) {
      if (!a.znak.visible || !a.udzial.czlonek.profilOdpornosci) continue;
      const d = (e.x - kamera.worldView.centerX) ** 2 + (e.y - kamera.worldView.centerY) ** 2;
      if (d < min) { min = d; najblizszy = a.udzial; }
    }
    if (najblizszy) this.hud.pokaz(najblizszy.plan, najblizszy.czlonek);
    else this.hud.ukryj();
  };

  wycisz(wylacz: boolean) {
    this.cisza = wylacz;
    if (wylacz) this.zatrzymaj();
  }

  private zmianaGlosu = () => { if (this.scena.sound.mute) this.zatrzymaj(); };
  private widocznosc = () => { if (document.hidden) this.pauza(); };
  private zatrzymaj() {
    for (const z of this.zapowiedzi.values()) { z.stop?.(); z.stop = undefined; }
  }
  private pauza = () => {
    this.zatrzymaj();
    this.hud.ukryj();
    this.odswiezPo = 0;
  };
  destroy = () => {
    if (this.koniec) return;
    this.koniec = true;
    this.pauza();
    this.scena.events.off('postupdate', this.krok);
    this.scena.events.off('pause', this.pauza);
    this.scena.events.off('sleep', this.pauza);
    this.scena.events.off('shutdown', this.destroy);
    this.scena.sound.off('mute', this.zmianaGlosu);
    document.removeEventListener('visibilitychange', this.widocznosc);
    for (const z of this.zapowiedzi.values()) z.znak.destroy();
    for (const a of this.aktorzy.values()) a.znak.destroy();
    this.aktorzy.clear();
    this.zapowiedzi.clear();
  };
}
