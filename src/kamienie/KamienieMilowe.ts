// Kamienie milowe przy traktach (właściciel, 29.11.2026: „kamień milowy z akcją, pokazuje miasta, jakie łączy”).
// Nic nie jest zapisane w danych mapy: na każdy kilometr kwadratowy poza zabudową gra wybiera punkt najważniejszej
// drogi najbliższy środkowi komórki (zawsze ten sam), stawia obok niski kamień z mosiężną tabliczką, a po podejściu
// czyta miejscowości z kafli świata i wybiera w obie strony drogi najbliższą miejscowość leżącą w tym kierunku.
// Kamienie powstają tylko w okolicy bohatera i znikają, gdy się oddali – „bilion kamieni” nic nie kosztuje.
import { formatCzasKrotki, formatCzasPodrozy } from '../czasPodrozy';
import Phaser from 'phaser';
import { PX_PER_M, distToPolyline, type CityMap, type Line } from '../map/CityMap';
import { miejscowosciWokol, type Miejscowosc } from '../map/world';
import { osemka } from '../drogowskazy/Drogowskazy';
import { hash } from '../gen/wspolne';
import { lang, tx } from '../i18n';
import { stylRegionu } from '../content/styleRegionow';
import { rysujKamien, typKamienia, obrazKamieniaNaMapie, type TypKamienia, type RysunekKamienia } from './rysunek';

export const KAMIENIE = {
  /** Jeden kamień na tyle metrów (komórka kwadratowa). */
  komorkaM: 1000,
  /** Drogi, przy których stoją, od najważniejszej. */
  drogi: ['major', 'medium', 'minor'] as const,
  /** Tylko poza zabudową (CityMap.zabudowa poniżej tego). */
  zabudowaMaks: 0.3,
  /** Plan wokół bohatera (m), zdejmowanie dalej niż 1,3 × tyle. */
  widacM: 900,
  /** Napis nad najbliższym widocznym (m). */
  napisM: 60,
  /** Miejscowości: w kierunku drogi ± tyle stopni, od–do km w linii prostej. */
  katStopnie: 45,
  odKm: 1.2,
  doKm: 32,
  /** Droga jest dłuższa niż prosta – na tabliczce km × tyle. */
  drogaRazy: 1.25,
  /** Część kamieni z mosiądzem i zębatką; reszta to goła skała z wykutym napisem. */
  zdobione: 0.6,
  /** Część kamieni z jedną miejscowością (tą, która jest bliżej). */
  jednaNazwa: 0.3,
};

const WAGA: Record<Miejscowosc['size'], number> = { city: 3, town: 2, village: 1 };
const KIERUNKI = [
  ['na wschód', 'east'], ['na południowy wschód', 'south-east'], ['na południe', 'south'], ['na południowy zachód', 'south-west'],
  ['na zachód', 'west'], ['na północny zachód', 'north-west'], ['na północ', 'north'], ['na północny wschód', 'north-east'],
] as const;

export interface CelKamienia { nazwa: string; km: number; kier: number; lat: number; lon: number }
export interface KamienMilowy {
  id: string;
  x: number; y: number;
  /** Kierunek drogi przy kamieniu (jednostkowy). */
  dx: number; dy: number;
  cele?: CelKamienia[];
  typ: TypKamienia;
  zdobiony: boolean;
  klimat?: string;
  czyta?: boolean;
  img?: Phaser.GameObjects.Image;
  cien?: Phaser.GameObjects.Image;
  napis?: Phaser.GameObjects.Text;
}

/** Najbliższa miejscowość w kierunku (dx, dy) od punktu, wg odległości (miasta liczą się jako bliższe). */
export function celWKierunku(lista: { nazwa: string; lat: number; lon: number; size: Miejscowosc['size'] }[], lat: number, lon: number, dx: number, dy: number) {
  const cosL = Math.cos((lat * Math.PI) / 180);
  const cosMax = Math.cos((KAMIENIE.katStopnie * Math.PI) / 180);
  let best: (typeof lista)[number] & { km: number; wynik: number; ex: number; ey: number } | null = null;
  for (const m of lista) {
    const ex = (m.lon - lon) * 111.32 * cosL, ey = -(m.lat - lat) * 111.32; // km, oś y w dół jak na mapie
    const km = Math.hypot(ex, ey);
    if (km < KAMIENIE.odKm || km > KAMIENIE.doKm) continue;
    const cos = (ex * dx + ey * dy) / km;
    if (cos < cosMax) continue;
    const wynik = (km / WAGA[m.size]) * (1 + (1 - cos) * 2);
    if (!best || wynik < best.wynik || (wynik === best.wynik && m.nazwa < best.nazwa)) best = { ...m, km, wynik, ex, ey };
  }
  return best;
}

export class KamienieMilowe {
  kamienie = new Map<string, KamienMilowy>();
  private puste = new Set<string>();
  private ostatnio = 0;
  private K = KAMIENIE.komorkaM * PX_PER_M;

  constructor(private scene: Phaser.Scene, private city: CityMap, private host: { widac: (x: number, y: number) => boolean }) {
    (window as unknown as { __kamienie?: KamienieMilowe }).__kamienie = this;
  }

  update(hx: number, hy: number, now: number) {
    if (now - this.ostatnio < 600) return this.napisy(hx, hy);
    this.ostatnio = now;
    const K = this.K, R = KAMIENIE.widacM * PX_PER_M;
    for (let cx = Math.floor((hx - R) / K); cx <= Math.floor((hx + R) / K); cx++)
      for (let cy = Math.floor((hy - R) / K); cy <= Math.floor((hy + R) / K); cy++) this.planuj(cx, cy);
    for (const k of this.kamienie.values()) {
      const d = Math.hypot(k.x - hx, k.y - hy);
      if (d < R * 1.3 && !k.img) this.postaw(k);
      else if (d >= R * 1.3 && k.img) this.zdejmij(k);
      if (k.img && !k.cele && !k.czyta && d < KAMIENIE.napisM * 3 * PX_PER_M) void this.czytaj(k);
    }
    this.napisy(hx, hy);
  }

  private planuj(cx: number, cy: number) {
    const key = `${cx},${cy}`;
    if (this.kamienie.has(key) || this.puste.has(key)) return;
    const K = this.K, box = { x0: cx * K, y0: cy * K, x1: (cx + 1) * K, y1: (cy + 1) * K };
    if (!this.city.ready(box)) return;
    const q = this.city.query(box);
    const mx = (cx + 0.5) * K, my = (cy + 0.5) * K;
    let best: { x: number; y: number; dx: number; dy: number; w: number; d: number; ranga: number } | null = null;
    for (const l of q.lines) {
      const ranga = (KAMIENIE.drogi as readonly string[]).indexOf(l.kind);
      if (ranga < 0 || l.bridge) continue;
      for (let i = 0; i + 3 < l.pts.length; i += 2) {
        const ax = l.pts[i], ay = l.pts[i + 1], bx = l.pts[i + 2], by = l.pts[i + 3];
        const L = Math.hypot(bx - ax, by - ay);
        if (L < 1) continue;
        for (let t = 0; t <= L; t += 12) {
          const x = ax + ((bx - ax) * t) / L, y = ay + ((by - ay) * t) / L;
          if (x < box.x0 || x >= box.x1 || y < box.y0 || y >= box.y1) continue;
          const d = Math.hypot(x - mx, y - my);
          if (best && (ranga > best.ranga || (ranga === best.ranga && d >= best.d))) continue;
          if (this.city.zabudowa(x, y) >= KAMIENIE.zabudowaMaks) continue;
          best = { x, y, dx: (bx - ax) / L, dy: (by - ay) / L, w: l.width, d, ranga };
        }
      }
    }
    if (!best) { this.puste.add(key); return; }
    // Obok drogi, po stronie z hasha komórki; druga strona, gdy pierwsza zajęta.
    const strona = hash(cx, cy, 991) < 0.5 ? 1 : -1;
    for (const s of [strona, -strona]) for (const odM of [1.6, 2.6, 3.8]) {
      const off = best.w / 2 + odM * PX_PER_M;
      const x = Math.round(best.x - best.dy * off * s), y = Math.round(best.y + best.dx * off * s);
      if (!this.city.isFree(x, y, 3, 2) || this.city.roadAt(x, y)) continue;
      const ll = this.city.toLatLon(x, y);
      const klimat = Number.isFinite(ll.lat) ? stylRegionu(ll.lat, ll.lon).id : undefined;
      this.kamienie.set(key, { id: `${this.city.id}:kamien:${key}`, x, y, dx: best.dx, dy: best.dy, typ: typKamienia(x, y), zdobiony: hash(cx, cy, 993) < KAMIENIE.zdobione, klimat });
      return;
    }
    this.puste.add(key);
  }

  /** Miejscowości w obie strony drogi (kafle świata; na mapie Lublina też jej własne miejscowości). */
  private async czytaj(k: KamienMilowy) {
    k.czyta = true;
    const ll = this.city.toLatLon(k.x, k.y);
    if (!Number.isFinite(ll.lat)) { k.cele = []; return; }
    let lista: { nazwa: string; lat: number; lon: number; size: Miejscowosc['size'] }[] = [];
    try { lista = (await miejscowosciWokol(ll.lat, ll.lon, lang)).map((m) => ({ nazwa: m.name, lat: m.lat, lon: m.lon, size: m.size })); } catch { /* bez kafli świata */ }
    for (const t of this.city.townList()) {
      const p = this.city.toLatLon(t.x, t.y);
      if (Number.isFinite(p.lat) && !lista.some((m) => m.nazwa === t.name)) lista.push({ nazwa: t.name, lat: p.lat, lon: p.lon, size: t.name === 'Lublin' ? 'city' : 'village' });
    }
    const cele: CelKamienia[] = [];
    for (const s of [1, -1]) {
      const m = celWKierunku(lista, ll.lat, ll.lon, k.dx * s, k.dy * s);
      if (m && !cele.some((c) => c.nazwa === m.nazwa)) cele.push({ nazwa: m.nazwa, km: Math.max(1, Math.round(m.km * KAMIENIE.drogaRazy)), kier: osemka(m.ex, m.ey), lat: m.lat, lon: m.lon });
    }
    // Czasem tylko jedna nazwa (bliższa).
    if (cele.length > 1 && hash(Math.round(k.x), Math.round(k.y), 995) < KAMIENIE.jednaNazwa) cele.splice(cele[0].km <= cele[1].km ? 1 : 0, 1);
    k.cele = cele;
    k.napis?.destroy(); k.napis = undefined;
  }

  private postaw(k: KamienMilowy) {
    const w = Math.floor(hash(Math.round(k.x), Math.round(k.y), 77) * 4);
    const klucz = `kamien-milowy-${k.typ}-${k.klimat ?? ''}-${w}`;
    if (!this.scene.textures.exists(klucz)) this.scene.textures.addCanvas(klucz, obrazKamieniaNaMapie(k.typ, k.klimat, w))?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    if (!this.scene.textures.exists('kamien-cien')) {
      const cc = document.createElement('canvas'); cc.width = 12; cc.height = 4;
      const g = cc.getContext('2d')!; g.fillStyle = 'rgba(30,26,36,0.35)';
      g.fillRect(2, 0, 8, 1); g.fillRect(1, 1, 10, 2); g.fillRect(2, 3, 8, 1);
      this.scene.textures.addCanvas('kamien-cien', cc)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    k.cien = this.scene.add.image(k.x + 1.5, k.y - 0.5, 'kamien-cien').setScale(0.5).setDepth(-1e7 + 2);
    k.img = this.scene.add.image(k.x, k.y + 0.5, klucz).setOrigin(0.5, 1).setScale(0.5).setDepth(k.y);
  }

  private zdejmij(k: KamienMilowy) {
    k.img?.destroy(); k.cien?.destroy(); k.napis?.destroy();
    k.img = k.cien = k.napis = undefined;
  }

  /** Zbliżenie kamienia: kształt, skała klimatu, ozdoby albo goła skała, nazwy z km i strzałkami. */
  zblizenie(k: KamienMilowy): RysunekKamienia {
    const wiersze = (k.cele ?? []).map((c) => ({ tekst: `${c.nazwa} ${formatCzasKrotki(c.km * 1000)}`, kier: c.kier }));
    return rysujKamien(k.typ, k.klimat, (Math.round(k.x) * 7919 + Math.round(k.y) * 104729) | 0, wiersze, k.zdobiony);
  }

  /** Wiersze tabliczki: „Garbów – ok. 4 min (na północny zachód)” – czas pieszo, nie km. */
  wiersze(k: KamienMilowy) {
    return (k.cele ?? []).map((c) => tx(`${c.nazwa} – ${formatCzasPodrozy(c.km * 1000)} (${KIERUNKI[c.kier][0]})`, `${c.nazwa} – ${formatCzasPodrozy(c.km * 1000)} (${KIERUNKI[c.kier][1]})`));
  }

  private napisy(hx: number, hy: number) {
    const R = KAMIENIE.napisM * PX_PER_M;
    let naj: KamienMilowy | null = null, nd = R;
    for (const k of this.kamienie.values()) {
      if (!k.img) continue;
      k.img.setVisible(this.host.widac(k.x, k.y - 3));
      k.cien!.setVisible(k.img.visible);
      const d = Math.hypot(k.x - hx, k.y - hy);
      if (d < nd && k.img.visible && k.cele?.length) { nd = d; naj = k; }
    }
    for (const k of this.kamienie.values()) if (k !== naj && k.napis) { k.napis.destroy(); k.napis = undefined; }
    if (naj && !naj.napis) {
      const k = naj;
      const tekst = (k.cele ?? []).map((c) => `${c.nazwa} ${formatCzasKrotki(c.km * 1000)}`).join('  ·  ');
      k.napis = this.scene.add.text(k.x, k.y - 24, tekst, { fontFamily: 'Alegreya Sans, sans-serif', fontSize: '22px', color: '#ffe9c7', stroke: '#1e1a24', strokeThickness: 5, align: 'center' })
        .setOrigin(0.5, 1).setScale(0.25).setResolution(2).setDepth(1_040_000);
    }
  }

  /** Kamienie do interakcji (GameScene.interactionCandidates). */
  widoczne() { return [...this.kamienie.values()].filter((k) => k.img?.visible); }

  destroy() {
    for (const k of this.kamienie.values()) this.zdejmij(k);
    this.kamienie.clear();
  }
}

/** Czy linia jest przy kamieniu (dla testów). */
export const przyDrodze = (l: Line, x: number, y: number) => distToPolyline(l.pts, x, y) < l.width / 2 + 5 * PX_PER_M;
