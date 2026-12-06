import Phaser from 'phaser';

/**
 * Far static objects off the display list (owner, 6 Dec 2026: „optymalizuj, unikaj rysowania niepotrzebnych rzeczy”).
 * The game scene held ~7800 objects – signs, posts, lamps, light cones and shadows of every place on the whole map –
 * of which ~300 were on screen; hiding them with setVisible still left Phaser's depth sort, its render check and our
 * own culling loop walking all of them every frame. Here they sit in a grid of KRATKA px cells; only the cells around
 * the view are looked at, and an object away from the screen is taken off the display list altogether (it keeps
 * existing, its position and data stay, and it comes back the moment the view nears it).
 *
 * Two kinds of objects:
 *  - `widoczne` (default): on screen = in the list and visible; off = out of the list and invisible (callers that test
 *    `.visible` keep working, as with the old cullFar).
 *  - `tylkoLista`: only the list membership is changed – their visibility belongs to someone else (night lamps,
 *    light cones of the sign posts are shown by updatePosts).
 */
const KRATKA = 256;

interface Wpis { o: Phaser.GameObjects.GameObject & { x: number; y: number; visible: boolean; setVisible(v: boolean): unknown }; tylkoLista: boolean; on: boolean }

export class Odlegle {
  private kratki = new Map<number, Wpis[]>();
  private wszystkie: Wpis[] = [];
  /** Entries currently on (in the list). */
  private wlaczone = new Set<Wpis>();
  private zakres = '';
  /** Newly added objects still on the display list: removed in one pass (removing one by one is a scan each). */
  private doZdjecia = new Set<Phaser.GameObjects.GameObject>();
  private margines: number;
  /** Called for every object that came on screen / went off (e.g. the sign posts' lamps). */
  zmiana?: (o: Phaser.GameObjects.GameObject, on: boolean) => void;

  constructor(private scene: Phaser.Scene, margines = 48) {
    this.margines = margines;
    scene.events.once('shutdown', () => this.zniszcz());
  }

  private klucz(cx: number, cy: number) { return (cx + 32768) * 65536 + (cy + 32768); }

  /** Adds objects (static world position). They start off the list until the next update puts the near ones back. */
  dodaj(objs: Iterable<Phaser.GameObjects.GameObject | null | undefined>, tylkoLista = false) {
    for (const g of objs) {
      if (!g) continue;
      const o = g as Wpis['o'];
      // Parked at once (taken off the list in one pass by the next update); the near ones come back there.
      const w: Wpis = { o, tylkoLista, on: false };
      if (!tylkoLista) o.setVisible(false);
      this.doZdjecia.add(o);
      const k = this.klucz(Math.floor(o.x / KRATKA), Math.floor(o.y / KRATKA));
      let l = this.kratki.get(k);
      if (!l) this.kratki.set(k, (l = []));
      l.push(w);
      this.wszystkie.push(w);
      this.zakres = ''; // re-check on the next update
    }
  }

  /** Every registered object (also the parked ones). */
  *[Symbol.iterator]() {
    for (const w of this.wszystkie) if (w.o.active) yield w.o;
  }

  private ustaw(w: Wpis, on: boolean) {
    if (w.on === on) return;
    w.on = on;
    const o = w.o;
    if (on) {
      this.wlaczone.add(w);
      if (!o.displayList) o.addToDisplayList();
      if (!w.tylkoLista) o.setVisible(true);
    } else {
      this.wlaczone.delete(w);
      if (!w.tylkoLista) o.setVisible(false);
      if (o.displayList) o.removeFromDisplayList();
    }
    this.zmiana?.(o, on);
  }

  private naEkranie(o: Wpis['o'], v: Phaser.Geom.Rectangle) {
    const m = this.margines;
    return o.x > v.x - m && o.x < v.right + m && o.y > v.y - m && o.y < v.bottom + m * 2;
  }

  /**
   * Once per frame. Only the cells around the view are visited, and only when the view crosses a cell border or
   * something was added; between those, only the objects already on are re-tested (they're few).
   */
  update(v: Phaser.Geom.Rectangle) {
    if (this.doZdjecia.size) {
      const dl = this.scene.sys.displayList;
      const z = this.doZdjecia;
      dl.list = dl.list.filter((o) => !z.has(o));
      for (const o of z) if (o.displayList === dl) (o as unknown as { displayList: null }).displayList = null;
      z.clear();
      dl.queueDepthSort();
    }
    const m = this.margines * 2;
    const cx0 = Math.floor((v.x - m) / KRATKA), cx1 = Math.floor((v.right + m) / KRATKA);
    const cy0 = Math.floor((v.y - m) / KRATKA), cy1 = Math.floor((v.bottom + m) / KRATKA);
    const zakres = `${cx0},${cy0},${cx1},${cy1}`;
    for (const w of [...this.wlaczone]) {
      if (!w.o.active) { this.wlaczone.delete(w); continue; }
      if (!this.naEkranie(w.o, v)) this.ustaw(w, false);
    }
    if (zakres === this.zakres) return;
    this.zakres = zakres;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const l = this.kratki.get(this.klucz(cx, cy));
      if (!l) continue;
      for (const w of l) if (w.o.active && !w.on && this.naEkranie(w.o, v)) this.ustaw(w, true);
    }
  }

  /** Objects currently on screen (in the list). */
  *widoczne() {
    for (const w of this.wlaczone) if (w.o.active) yield w.o;
  }

  /** Parked objects are no longer on the display list, so the scene's shutdown would not destroy them. */
  private zniszcz() {
    for (const w of this.wszystkie) if (w.o.active && !w.o.displayList) w.o.destroy();
    this.wszystkie = [];
    this.kratki.clear();
    this.wlaczone.clear();
  }
}

/** Takes a group of objects off the scene's display list in one pass (they keep existing; see Odlegle). */
export function zdejmijZListy(scene: Phaser.Scene, objs: Phaser.GameObjects.GameObject[]) {
  const dl = scene.sys.displayList;
  const z = new Set(objs.filter((o) => o.displayList === dl));
  if (!z.size) return;
  dl.list = dl.list.filter((o) => !z.has(o));
  for (const o of z) (o as unknown as { displayList: null }).displayList = null;
  dl.queueDepthSort();
}

/** Puts them back (no-op for those already on it). */
export function przywrocNaListe(objs: Phaser.GameObjects.GameObject[]) {
  for (const o of objs) if (o.active && !o.displayList) o.addToDisplayList();
}
