// Smok-sąsiad przy Złożu Pierwotnym (content/odlamki.ts, biblia „Arkion Worldwide” v2): smok wygrzewa się na ciepłych
// skałach i drży z zimna. Kilkanaście kroków dalej stoi stary zawór odpływu ciepła (rysowany kodem). Dobra droga:
// odkręcić zawór (para płynie do smoka) albo zanucić melodię smoków (tytuł „Brat smoków”) – smok przenosi się na bok,
// odsłania szarą bryłę, gracz odłamuje próbkę. Zła droga: walka – smok odlatuje ranny, chochliki rozkradają ciepłe skały,
// gracz zostaje z okruchem (zapisane jako droga 3, Gablota to pamięta). Całość ukryta wyłącznikiem ZLOZA_WLACZONE.
import Phaser from 'phaser';
import { PX_PER_M, type CityMap } from '../map/CityMap';
import { session } from '../quests';
import { tr } from '../i18n';
import { ODLAMKI, ODLAMKI_SMOK, ODLAMKI_TEKSTY as T, zlozaWlaczone } from '../content/odlamki';
import { falaNadBryla, teksturaBryly } from '../odlamekObraz';
import type { InteractionTarget } from '../interaction';
import type { DialogRequest } from './GameScene';
import type { SmokiNaMapie, SasiadZloza } from './SmokiNaMapie';
import type { Slime } from '../objects/Slime';

export interface ZlozaHost {
  scene: Phaser.Scene;
  city: CityMap;
  smoki: () => SmokiNaMapie | undefined;
  player: () => { x: number; y: number };
  dialog: (req: DialogRequest) => void;
  save: () => void;
  /** Chochliki wysypujące się na ciepłe skały po walce. */
  chochliki: (x: number, y: number, ile: number) => void;
  /** Gra melodię smoków (pauzuje scenę); true = zagrana. */
  melodia: () => Promise<boolean>;
  /** Czy bohater zna melodię smoków (tytuł „Brat smoków”). */
  znaMelodie: () => boolean;
}

interface Stan {
  zawor?: Phaser.GameObjects.Image;
  zaworXY?: { x: number; y: number };
  bryla?: Phaser.GameObjects.Image;
  brylaXY?: { x: number; y: number };
  sprzatnijFale?: () => void;
  spokojny?: boolean;
  /** Pozycja, wokół której smok drży. */
  smokXY?: { x: number; y: number };
}

const bezRuchu = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ZASIEG = 360 * PX_PER_M;

export class ZlozaPierwotne {
  private stany = new Map<string, Stan>();

  constructor(private host: ZlozaHost) {}

  private zebrany(id: string) { return !!session.flagi[ODLAMKI_SMOK.klucz(id)]; }

  private stan(id: string) {
    let s = this.stany.get(id);
    if (!s) { s = {}; this.stany.set(id, s); }
    return s;
  }

  private zywySmok(m: SasiadZloza): (Slime & { peaceful?: boolean }) | null {
    const s = m.s as (Slime & { peaceful?: boolean }) | undefined;
    return s && s.active && !s.isDead ? s : null;
  }

  /** Co klatkę: zawory i bryły w pobliżu, drżenie zmarzniętego smoka. */
  update() {
    if (!zlozaWlaczone()) return;
    const sm = this.host.smoki();
    if (!sm) return;
    const p = this.host.player();
    for (const m of sm.sasiedzi()) {
      const st = this.stan(m.odlamek);
      const blisko = Math.hypot(m.x - p.x, m.y - p.y) < ZASIEG;
      if (!blisko) { this.schowaj(st); continue; }
      const smok = this.zywySmok(m);
      if (!st.zawor && !this.zebrany(m.odlamek)) this.postawZawor(m, st);
      if (st.bryla === undefined && st.brylaXY && !this.zebrany(m.odlamek)) this.pokazBryle(m.odlamek, st);
      // Zmarznięty smok drży (co kilka klatek pół piksela mapy w bok).
      if (smok && smok.peaceful && !st.spokojny && !bezRuchu()) {
        st.smokXY ??= { x: smok.x, y: smok.y };
        smok.x = st.smokXY.x + (Math.random() < 0.3 ? (Math.random() < 0.5 ? -0.5 : 0.5) : 0);
      }
    }
  }

  private schowaj(st: Stan) {
    st.zawor?.destroy(); st.zawor = undefined;
    st.sprzatnijFale?.(); st.sprzatnijFale = undefined;
    st.bryla?.destroy(); st.bryla = undefined;
  }

  private teksturaZaworu() {
    const tex = this.host.scene.textures;
    if (tex.exists('zloze-zawor')) return;
    // 12×14 pikseli świata: rura z ziemi, kołnierz, czerwone koło zaworu, rdza; kontur #1e1a24 (×2, NEAREST).
    const W = 12, H = 14;
    const c = tex.createCanvas('zloze-zawor', W * 2, H * 2)!;
    const ctx = c.getContext();
    const px = (x: number, y: number, k: string) => { ctx.fillStyle = k; ctx.fillRect(x * 2, y * 2, 2, 2); };
    const ink = '#1e1a24';
    for (let y = 6; y < 13; y++) for (let x = 4; x < 8; x++) px(x, y, x === 4 ? '#c9a45a' : x === 7 ? '#6e5326' : '#9c7a3a');
    for (let x = 3; x < 9; x++) px(x, 6, x < 6 ? '#d8b86a' : '#8a6a30');
    for (let x = 2; x < 10; x++) px(x, 13, '#4b4338');
    // koło zaworu
    for (let a = 0; a < 16; a++) { const t = (a / 16) * Math.PI * 2; px(Math.round(6 + Math.cos(t) * 3.4) - 0.5 | 0, Math.round(3 + Math.sin(t) * 2.2), a < 8 ? '#a8332c' : '#d04a3c'); }
    px(5, 3, '#6e5326'); px(6, 3, '#6e5326'); px(5, 2, '#8a2a24'); px(6, 4, '#8a2a24');
    px(5, 9, '#8a5a3e'); px(6, 11, '#8a5a3e'); // rdza
    // kontur
    const img = ctx.getImageData(0, 0, W * 2, H * 2);
    const zajety = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && img.data[(y * 2 * W * 2 + x * 2) * 4 + 3] > 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (zajety(x, y)) continue;
      if (zajety(x - 1, y) || zajety(x + 1, y) || zajety(x, y - 1) || zajety(x, y + 1)) px(x, y, ink);
    }
    c.refresh();
    c.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  private postawZawor(m: SasiadZloza, st: Stan) {
    if (!st.zaworXY) {
      const M = PX_PER_M, d = ODLAMKI_SMOK.odplywM * M;
      st.zaworXY = this.host.city.freeNear(m.x - d * 0.8, m.y + d * 0.6);
    }
    this.teksturaZaworu();
    st.zawor = this.host.scene.add.image(st.zaworXY.x, st.zaworXY.y, 'zloze-zawor').setOrigin(0.5, 1).setScale(0.5).setDepth(st.zaworXY.y);
  }

  private pokazBryle(id: string, st: Stan) {
    const o = ODLAMKI.find((q) => q.id === id);
    if (!o || !st.brylaXY) return;
    const key = teksturaBryly(this.host.scene, o.odcien);
    st.bryla = this.host.scene.add.image(st.brylaXY.x, st.brylaXY.y, key).setOrigin(0.5, 1).setScale(0.5).setDepth(st.brylaXY.y);
    st.sprzatnijFale = falaNadBryla(this.host.scene, st.bryla, bezRuchu());
  }

  /** Cele E/AKCJA: smok (rozmowa), zawór, bryła. */
  interactionTargets(): InteractionTarget[] {
    if (!zlozaWlaczone()) return [];
    const sm = this.host.smoki();
    if (!sm) return [];
    const out: InteractionTarget[] = [];
    for (const m of sm.sasiedzi()) {
      if (this.zebrany(m.odlamek)) continue;
      const st = this.stan(m.odlamek), smok = this.zywySmok(m);
      if (smok?.peaceful && !st.spokojny) {
        out.push({ id: `sasiad:${m.odlamek}`, x: smok.x, y: smok.y, kind: 'talk', label: tr(T.smokPrzyZlozu), run: () => this.rozmowa(m), range: 46 });
        if (st.zawor) out.push({ id: `odplyw:${m.odlamek}`, x: st.zawor.x, y: st.zawor.y, kind: 'use', label: tr(T.odplyw), run: () => this.zawor(m), range: 30 });
      }
      if (st.bryla) out.push({ id: `bryla:${m.odlamek}`, x: st.bryla.x, y: st.bryla.y, kind: 'use', label: tr(T.bryla), run: () => this.bryla(m), range: 28 });
    }
    return out;
  }

  private rozmowa(m: SasiadZloza) {
    const przyciski = [tr(T.zaczekaj)];
    const melodia = this.host.znaMelodie();
    if (melodia) przyciski.push(tr(T.melodia));
    przyciski.push(tr(T.atak));
    this.host.dialog({
      title: `🐉 ${tr(T.smokPrzyZlozu)}`, text: tr(T.smok), buttons: przyciski, zamknij: 0, grozny: przyciski.length - 1,
      onChoose: (i) => {
        const b = przyciski[i];
        if (b === tr(T.melodia)) void this.host.melodia().then((ok) => { if (ok) this.uspokoj(m, 2); });
        else if (b === tr(T.atak)) this.potwierdzWalke(m);
      },
    });
  }

  private potwierdzWalke(m: SasiadZloza) {
    this.host.dialog({
      title: '⚔', text: tr(T.atakPewny), buttons: [tr(T.atakNie), tr(T.atakTak)], zamknij: 0, grozny: 1,
      onChoose: (i) => {
        const smok = this.zywySmok(m);
        if (i !== 1 || !smok) return;
        smok.peaceful = false; // od teraz zwykła walka (SmokAI w GameScene)
        smok.chasing = true;
      },
    });
  }

  private zawor(m: SasiadZloza) {
    this.host.dialog({
      title: `🔧 ${tr(T.odplyw)}`, text: tr(T.odplywTekst), buttons: [tr(T.zostaw), tr(T.odkrec)], zamknij: 0,
      onChoose: (i) => { if (i === 1) this.uspokoj(m, 1); },
    });
  }

  /** Para z zaworu płynie do smoka; smok przestaje drżeć i przenosi się na bok, odsłaniając bryłę. */
  private uspokoj(m: SasiadZloza, droga: 1 | 2) {
    const st = this.stan(m.odlamek), smok = this.zywySmok(m), sc = this.host.scene;
    if (!smok || st.spokojny) return;
    st.spokojny = true;
    session.flagi[ODLAMKI_SMOK.droga(m.odlamek)] = droga;
    if (droga === 1 && st.zawor) this.para(st.zawor.x, st.zawor.y - 6, smok.x, smok.y);
    const zXY = st.smokXY ?? { x: smok.x, y: smok.y };
    smok.x = zXY.x;
    st.brylaXY = { x: zXY.x, y: zXY.y };
    const d = ODLAMKI_SMOK.odsunM * PX_PER_M;
    const cel = this.host.city.freeNear(zXY.x + d, zXY.y - d * 0.3);
    m.x = cel.x; m.y = cel.y; // SmokiNaMapie pilnuje smoka przy nowym miejscu
    sc.time.delayedCall(droga === 1 ? 1400 : 300, () => {
      if (smok.active) sc.tweens.add({ targets: smok, x: cel.x, y: cel.y, duration: bezRuchu() ? 1 : 1600, ease: 'Sine.InOut' });
      sc.time.delayedCall(bezRuchu() ? 10 : 1700, () => {
        this.pokazBryle(m.odlamek, st);
        this.host.dialog({ title: `🐉 ${tr(T.smokPrzyZlozu)}`, text: tr(droga === 1 ? T.odkrecony : T.poMelodii), buttons: ['OK'], onChoose: () => {} });
      });
    });
  }

  private teksturaPary() {
    const tex = this.host.scene.textures;
    if (tex.exists('zloze-para')) return;
    const n = 16, c = tex.createCanvas('zloze-para', n, n)!;
    const ctx = c.getContext();
    const img = ctx.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2), i = (y * n + x) * 4;
      img.data[i] = 240; img.data[i + 1] = 238; img.data[i + 2] = 232;
      img.data[i + 3] = r >= 1 ? 0 : (r < 0.55 ? 150 : 80); // dwa twarde tony, bez gradientu
    }
    ctx.putImageData(img, 0, 0);
    c.refresh();
    c.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  /** Obłoczki pary od zaworu do smoka. */
  private para(x0: number, y0: number, x1: number, y1: number) {
    if (bezRuchu()) return;
    this.teksturaPary();
    const sc = this.host.scene;
    for (let i = 0; i < 9; i++) {
      const p = sc.add.image(x0, y0, 'zloze-para').setScale(0.35).setAlpha(0).setDepth(Math.max(y0, y1) + 2);
      sc.tweens.add({
        targets: p, x: x1 + (Math.random() - 0.5) * 10, y: y1 - 6 + (Math.random() - 0.5) * 6, scale: 0.9, alpha: { from: 0.8, to: 0 },
        duration: 1300, delay: i * 120, ease: 'Sine.Out', onComplete: () => p.destroy(),
      });
    }
  }

  private bryla(m: SasiadZloza) {
    this.host.dialog({
      title: `${T.ikona} ${tr(T.bryla)}`, text: tr(T.brylaTekst), buttons: [tr(T.zostaw), tr(T.wezProbke)], zamknij: 0,
      onChoose: (i) => {
        if (i !== 1 || this.zebrany(m.odlamek)) return;
        session.flagi[ODLAMKI_SMOK.klucz(m.odlamek)] = Math.floor(Date.now() / 86_400_000);
        session.flagi[ODLAMKI_SMOK.droga(m.odlamek)] ??= 1;
        this.host.dialog({ title: `${T.ikona} ${tr(T.bryla)}`, text: tr(T.probka), buttons: ['OK'], onChoose: () => {} });
        this.host.save();
      },
    });
  }

  /** Zła droga: smok pokonany. Chochliki rozkradają ciepłe skały, gracz zostaje z okruchem. */
  poWalce(id: string, x: number, y: number) {
    if (!ODLAMKI.some((o) => o.id === id) || this.zebrany(id)) return;
    session.flagi[ODLAMKI_SMOK.klucz(id)] = Math.floor(Date.now() / 86_400_000);
    session.flagi[ODLAMKI_SMOK.droga(id)] = 3;
    const st = this.stan(id);
    this.schowaj(st);
    this.host.chochliki(x, y, 4);
    this.host.dialog({ title: `${T.ikona} ${tr(T.bryla)}`, text: tr(T.poWalce), buttons: ['OK'], onChoose: () => {} });
    this.host.save();
  }

  destroy() {
    for (const st of this.stany.values()) this.schowaj(st);
    this.stany.clear();
  }
}
