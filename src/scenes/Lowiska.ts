import { floraW, maFlore } from '../map/flora';
import { czas as czasSwiata, stan, oznacz, zaplacono } from '../balans/pamiec';
import { klucz } from '../balans/rozliczenie';
// ============================================================================
//  ŁOWISKA — epicentryczne siedliska w otwartym terenie (właściciel, 26.10.2026;
//  brief „walka i łowiska” 5A). Cztery poziomy z briefu:
//    łowisko (stała kotwica + promień, trzy warstwy) → miejsce grupy (`Pakiet`,
//    stabilne id) → generacja (skład losowany na nowo po odnowieniu) → aktywne
//    modele (spawn/despawn zależnie od odległości od bohatera).
//
//  Kotwica: komórka LOWISKA_EPI.komorkaKm, ziarno = id mapy + komórka (bez
//  loginowego nonce'u – to samo łowisko dla każdej postaci i po każdym wejściu).
//  Warunki: otwarty teren (las/pole/łąka/zarośla/mokradła wg OSM, nie park
//  miejski), w promieniu `osadaM` najwyżej `maksDomow` budynków (1–2 samotne domy
//  są dopuszczalne, wieś wyklucza), z dala od drzwi/domu i od bardzo głównych dróg
//  (linie 'major': autostrady, ekspresówki, krajowe).
//
//  Warstwy: obrzeże – wilki; głębia – wargi; rdzeń – boss (zastępczy QA: Mosiężny
//  Kozioł, nie bazyliszek) z obstawą. Każde miejsce grupy sprawdzane osobno
//  (wolne, otwarty teren, z dala od budynków; głębia i rdzeń z dala od głównej
//  drogi). Zwykłe grupy odnawiają się po LOWISKA.odnowieniePoS sekundach
//  AKTYWNEJ gry, gdy bohater jest daleko; boss po bossOdnowienieS.
//
//  Czerwona mgiełka (ta sama co przy gangach, Ambient.ts mgielkaTekstury):
//  wnętrze każdej warstwy coraz gęstsze ku środkowi, kłęby dymu na granicy
//  łowiska i (rzadsze) na granicy głębi. Mgiełka nie zadaje obrażeń.
//
//  Stan generacji żyje w pamięci sesji (nie w zapisie) – znana różnica wobec
//  briefu: po nowym logowaniu grupy są pełne.
// ============================================================================

import { OBSADA, POGODA_TEKSTY, mieszkancyDzungli, skladWgPogody } from '../content/bestiariusz';
import { weather } from '../weather';
import { daylight } from '../map/Fog';
import { profilMiejsca } from '../miejsca/profil';
import Phaser from 'phaser';
import { przyDuzymCudzie } from '../content/cudaWTerenie';
import { punktPamieci } from '../content/miejscaPamieci';
import { PX_PER_M, ROAD_KINDS, distToPolyline, type CityMap, type Line } from '../map/CityMap';
import { OBOZ, TEREN_SIEDLISK, WERSJA_SIEDLISK, ODNOWIENIE_SIEDLISK, TYPY_SIEDLISK, TYPY_W_LESIE, typyWDzungli, type TypSiedliska } from '../content/siedliska';
import { planujOboz } from '../siedliska/plan';
import { planujRumowisko, planujBagno, planujGniazdoChupacabr, planujObozDriad, planujWioskeMalpoludow } from '../siedliska/planTypy';
import { dodajSiedlisko } from '../siedliska/rejestr';
import { wWielokacie } from '../siedliska/kolizje';
import type { Siedlisko, TerenSiedliska } from '../siedliska/typy';
import { session } from '../quests';
import { tx } from '../i18n';
import { stylRegionu } from '../content/styleRegionow';
import { GROUND_DEPTH } from '../map/MapRenderer';
import { rng } from '../rng';
import { calyUWlasciciela, kluczKratki, kratki, kto, mapaZKlucza, type Kratka } from '../map/sektory';
import type { RodzajWroga } from '../content/fabula';
import { LOWISKA, LOWISKA_EPI } from '../content/lowiska';
import { GANG_MGLA } from '../content/gangi';
import { mgielkaTekstury } from './Ambient';
import { wodospadyPrzy } from './WielkieWodospady';

const M = PX_PER_M;

export interface LowiskoSpawn {
  x: number;
  y: number;
  kind: RodzajWroga;
  /** Siedliska: szaleniec (czerwona aura) i mnożnik siły (Slime.power). */
  berserk?: boolean;
  moc?: number;
  /** Etap 3a: mnożnik nagrody (EXP, trochę złota) – rośnie z odległością od zabudowy. */
  nagroda?: number;
}

export type Warstwa = 'obrzeze' | 'glebia' | 'rdzen';

export interface Pakiet {
  id: string;
  x: number;
  y: number;
  /** Teren grupy (px) – za nim wilk przestaje gonić. */
  r: number;
  warstwa: Warstwa;
  /** Numer generacji – rośnie przy każdym odnowieniu. */
  gen: number;
  spots: LowiskoSpawn[] | null;
  alive: Set<number>;
  members: Map<number, unknown>;
  /** Wartość `czasAktywny()` w chwili rozbicia; null = grupa wciąż aktywna. */
  clearedAtS: number | null;
  /** Siedlisko (src/siedliska): stały skład i stałe punkty z planu (każda generacja taka sama). */
  stale?: LowiskoSpawn[];
  /** Grupa szefa siedliska: klucz w session.daily, pod którym zapisany jest czas pokonania szefa (przeżywa logowanie). */
  szef?: string;
  /** Własny czas odnowienia (s aktywnej gry). */
  odnowienieS?: number;
  /** Etap 3a: dekoracje grupy (gawra). */
  deko?: Phaser.GameObjects.Image[];
  /** Forty (etap 6): grupa wyłączona (fort wyzwolony albo ta warta już pokonana w tym logowaniu) – nie wraca. */
  wylaczony?: () => boolean;
}

export interface Lowisko {
  id: string;
  x: number;
  y: number;
  /** Promień całości (px). */
  r: number;
  pakiety: Pakiet[];
  /** Małe łowisko w parku: sama warstwa zewnętrzna. */
  park?: boolean;
  mgla?: Phaser.GameObjects.Image[];
  kleby?: Phaser.GameObjects.Image[];
}

function hashSeed(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export class Lowiska {
  /** Wszystkie miejsca grup (płaska lista – też dla testów). */
  pakiety: Pakiet[] = [];
  lowiska: Lowisko[] = [];
  private planned = new Set<string>();
  private komorka = LOWISKA_EPI.komorkaKm * 1000 * M;
  private ostatniaWarstwa: Warstwa | null = null;

  constructor(
    private scene: Phaser.Scene,
    private city: CityMap,
    /** Miejsca, których należy unikać (drzwi, dom) – tak jak przy gangach. */
    private avoid: { x: number; y: number }[],
    private spawn: (s: LowiskoSpawn, p: Pakiet) => unknown,
    private despawn: (u: unknown) => boolean,
    private czasAktywny: () => number,
    /** Komunikat przy wejściu w mocniejszą warstwę. */
    private powiedz: (t: string) => void = () => {},
    private przyNpc: (x: number, y: number) => boolean = () => false,
  ) {}

  private nearAvoid(x: number, y: number, m: number) {
    const d = m * M;
    return this.przyNpc(x, y) || this.avoid.some((pt) => Math.abs(pt.x - x) < d && Math.abs(pt.y - y) < d && Math.hypot(pt.x - x, pt.y - y) < d);
  }

  private otwarte(x: number, y: number) {
    const k = this.city.areaKindsAt(x, y);
    if (k.includes('water') || k.includes('park') || k.includes('cemetery') || k.includes('allotments')) return false;
    return k.some((q) => LOWISKA_EPI.teren.includes(q));
  }

  private domyW(x: number, y: number, r: number) {
    let n = 0;
    for (const b of this.city.query({ x0: x - r, y0: y - r, x1: x + r, y1: y + r }).buildings) {
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      if (Math.hypot(cx - x, cy - y) < r) n++;
    }
    return n;
  }

  private glownaBlisko(x: number, y: number, r: number) {
    return this.city.query({ x0: x - r, y0: y - r, x1: x + r, y1: y + r }).lines.some((l) => l.kind === 'major');
  }

  /** Łowisko jednej komórki – stabilne ziarno (bez loginowego nonce'u). */
  private planCell(q: Kratka) {
    const { cx, cy } = q, key = kluczKratki(this.city, q), numer = `${q.kx},${q.ky}`;
    if (this.planned.has(key)) return;
    this.planned.add(key);
    // Miejsca pamięci (Majdanek, Auschwitz…): żadnych łowisk ani obozów potworów.
    if (punktPamieci(this.city, (cx + 0.5) * this.komorka, (cy + 0.5) * this.komorka) || przyDuzymCudzie(this.city, (cx + 0.5) * this.komorka, (cy + 0.5) * this.komorka, 330)) return;
    // Najpierw fort okolicy (etap 6) – inaczej obóz albo łowisko mogłoby stanąć w jego obwodzie.
    if (this.forty && !this.forty.gotowe((cx + 0.5) * this.komorka, (cy + 0.5) * this.komorka)) { this.planned.delete(key); return; }
    const E = LOWISKA_EPI;
    // Siedlisko (obóz z palisadą) ma pierwszeństwo: komórka z obozem nie dostaje łowiska. Obóz leży w środkowej
    // części komórki, więc nigdy nie zachodzi na łowiska sąsiednich komórek (ich zasięg ≤ 0,15 komórki + promień).
    if (this.obozy && this.planujObozW(q)) return;
    const r = rng(hashSeed(`${q.id}:lowisko-epi:${numer}`));
    if (r() > E.szansa) return;
    const R = E.promienM * M;
    for (let t = 0; t < 24; t++) {
      const x = (cx + 0.15 + r() * 0.7) * this.komorka, y = (cy + 0.15 + r() * 0.7) * this.komorka;
      if (!calyUWlasciciela(this.city, this.komorka, cx, cy, x, y, R)) continue;
      if (!this.otwarte(x, y) || this.city.isBlocked(x, y) || this.nearAvoid(x, y, E.odMiejscM)) continue;
      if (this.forty?.blisko(x, y, E.promienM + 60)) continue;
      if (this.lowiska.some((l) => Math.hypot(l.x - x, l.y - y) < l.r + R)) continue;
      if (this.domyW(x, y, E.osadaM * M) > E.maksDomow) continue;
      if (this.glownaBlisko(x, y, E.odGlownejM * M)) continue;
      // Enough open land around (a thin strip of field in a village is no hunting ground).
      let ok = 0;
      const prob = 24;
      for (let i = 0; i < prob; i++) {
        const a = (i / prob) * Math.PI * 2, d = R * (0.35 + 0.6 * ((i * 7) % 5) / 4);
        if (this.otwarte(x + Math.cos(a) * d, y + Math.sin(a) * d)) ok++;
      }
      if (ok / prob < E.minOtwartego) continue;
      this.lowiska.push(this.zbuduj(`${q.id}:lowisko:${numer}`, x, y, R, r));
      return;
    }
    this.planPark(q, r);
  }

  /** Drogowskazy (src/drogowskazy): cell size, whether a cell may hold a settlement at all (only the first roll of its
   * fixed seed, no terrain needed), planning a far cell on demand once its tiles are in, and the cell's settlement. */
  get komorkaPx() { return this.komorka; }
  mozeSiedlisko(q: Kratka) {
    return this.obozy && rng(hashSeed(`${q.id}:siedlisko:v${WERSJA_SIEDLISK}:${q.kx},${q.ky}`))() <= OBOZ.szansa;
  }
  zaplanowana(q: Kratka) { return this.planned.has(kluczKratki(this.city, q)); }
  zaplanuj(cx: number, cy: number) {
    const K = this.komorka, q = kto(this.city, K, cx, cy);
    if (!this.city.ready({ x0: cx * K, y0: cy * K, x1: (cx + 1) * K, y1: (cy + 1) * K })) return false;
    this.planCell(q);
    return true;
  }
  siedliskoKomorki(q: Kratka) {
    const k = `:${q.kx},${q.ky}`;
    return this.siedliska.find((s) => s.id.startsWith(`${q.id}:`) && s.id.endsWith(k)) ?? null;
  }

  /** Siedliska włączone (src/siedliska/wlacznik.ts) – ustawia GameScene. */
  obozy = false;
  /**
   * Forty osadnicze (src/scenes/Forty.ts, etap 6): komórka łowisk czeka, aż rozstrzygnie się fort jej okolicy
   * (`gotowe`), a obozy i łowiska nie stają przy forcie (`blisko`). Ustawia GameScene.
   */
  forty: { gotowe(x: number, y: number): boolean; blisko(x: number, y: number, m: number): boolean } | null = null;
  /** Forty: grupa z zewnątrz (warta fortu) – spawn, despawn i odnowienie jak każda grupa. */
  dodajPakiet(p: Pakiet) { this.pakiety.push(p); }
  /** Siedliska tej sceny (też dla testów). */
  siedliska: Siedlisko[] = [];
  private ostatnieSiedlisko: string | null = null;

  /** Pytania planera o teren – odpowiada prawdziwa mapa (te same co przy łowiskach, ale na całym obrysie). */
  private teren(): TerenSiedliska {
    const c = this.city;
    const linie = (x: number, y: number, r: number) => c.query({ x0: x - r - 30, y0: y - r - 30, x1: x + r + 30, y1: y + r + 30 }).lines;
    return {
      rodzaje: (x, y) => c.areaKindsAt(x, y),
      zablokowane: (x, y) => c.isBlocked(x, y),
      budynek: (x, y, r) => c.buildingWithin(x, y, r),
      linia: (x, y, r) => linie(x, y, r).some((l) => distToPolyline(l.pts, x, y) < r + l.width / 2),
      liniaTwarda: (x, y, r) => linie(x, y, r).some((l) => !OBOZ.przechodnie.includes(l.kind) && distToPolyline(l.pts, x, y) < r + l.width / 2),
      budynki: (x0, y0, x1, y1) => c.query({ x0, y0, x1, y1 }).buildings.filter((b) => !b.open).map((b) => ({ x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 })),
      przeciecia: (obrys) => {
        let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
        for (let i = 0; i < obrys.length; i += 2) { bx0 = Math.min(bx0, obrys[i]); by0 = Math.min(by0, obrys[i + 1]); bx1 = Math.max(bx1, obrys[i]); by1 = Math.max(by1, obrys[i + 1]); }
        const out: { x: number; y: number; szer: number }[] = [];
        const n = obrys.length / 2;
        for (const l of c.query({ x0: bx0, y0: by0, x1: bx1, y1: by1 }).lines) {
          if (!OBOZ.przechodnie.includes(l.kind)) continue;
          for (let k = 0; k + 3 < l.pts.length; k += 2) {
            const ax = l.pts[k], ay = l.pts[k + 1], bx = l.pts[k + 2], by = l.pts[k + 3];
            for (let i = 0; i < n; i++) {
              const cx = obrys[i * 2], cy = obrys[i * 2 + 1], dx = obrys[((i + 1) % n) * 2], dy = obrys[((i + 1) % n) * 2 + 1];
              const den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
              if (Math.abs(den) < 1e-9) continue;
              const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den;
              if (u >= 0 && u <= 1 && v >= 0 && v <= 1) out.push({ x: ax + (bx - ax) * u, y: ay + (by - ay) * u, szer: l.width });
            }
          }
        }
        // Stała kolejność (niezależna od kolejności kafli): po kącie wokół środka obrysu.
        const sx = (bx0 + bx1) / 2, sy = (by0 + by1) / 2;
        return out.sort((a, b) => Math.atan2(a.y - sy, a.x - sx) - Math.atan2(b.y - sy, b.x - sx));
      },
      glowna: (x, y, r) => this.glownaBlisko(x, y, r),
      droga: (x, y, r) => {
        let best: { x: number; y: number } | null = null, bd = r;
        for (const l of linie(x, y, r)) {
          if (!ROAD_KINDS.has(l.kind) || l.kind === 'major' || l.bridge) continue;
          const q = najblizszyNaLinii(l, x, y);
          const d = Math.hypot(q.x - x, q.y - y) - l.width / 2;
          if (d < bd) { bd = d; best = q; }
        }
        return best;
      },
    };
  }

  /** Wilgotne tropiki, w których żyje ktoś z dżungli (małpoludy albo chupacabry). */
  private wDzungli(ll: { lat: number; lon: number } | null) {
    if (!ll || !Number.isFinite(ll.lat)) return false;
    // Region przyrodniczy wie lepiej niż szerokość geograficzna (sawanna i suchy las to nie dżungla).
    const f = maFlore(this.city) ? floraW(ll.lat, ll.lon) : null;
    if (f ? !f.profil.dzungla : Math.abs(ll.lat) >= OBSADA.lowiska.tropikiDo || stylRegionu(ll.lat, ll.lon).id === 'suchy') return false;
    const kto = mieszkancyDzungli(ll.lon);
    return kto.malpoludy || kto.chupacabry;
  }

  /** Obóz w komórce (stałe ziarno: mapa + komórka + wersja generatora); true = jest. */
  private planujObozW(q: Kratka) {
    const { cx, cy } = q, key = `${q.kx},${q.ky}`;
    const r = rng(hashSeed(`${q.id}:siedlisko:v${WERSJA_SIEDLISK}:${key}`));
    if (r() > OBOZ.szansa) return false;
    const T = TEREN_SIEDLISK, teren = this.teren();
    for (let t = 0; t < 18; t++) {
      const x = (cx + 0.3 + r() * 0.4) * this.komorka, y = (cy + 0.3 + r() * 0.4) * this.komorka;
      if (this.nearAvoid(x, y, T.odMiejscM)) continue;
      if (this.forty?.blisko(x, y, 160)) continue;
      // U stóp wielkiego wodospadu nikt nie obozuje: widok zostaje wolny.
      if (wodospadyPrzy(this.city, x, y, 170 * M).length || przyDuzymCudzie(this.city, x, y)) continue;
      // Typ wg terenu: przy mokradłach i wodzie najczęściej bagno, gdzie indziej obóz albo rumowisko (stałe ziarno komórki).
      const mokro = this.city.areaKindsAt(x, y).includes('wetland') || [60, 120].some((d) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => {
        const a = (k / 8) * Math.PI * 2, q = this.city.areaKindsAt(x + Math.cos(a) * d * M, y + Math.sin(a) * d * M);
        return q.includes('water') || q.includes('wetland');
      }));
      // Atlas, etap 3a: w lesie najczęściej obóz driad (pilnują młodych drzew).
      const las = !mokro && [0, 40, 80].some((d) => [0, 2, 4, 6].some((k) => {
        const a = (k / 8) * Math.PI * 2;
        return this.city.areaKindsAt(x + Math.cos(a) * d * M, y + Math.sin(a) * d * M).includes('forest');
      }));
      // Dżungla (24.12.2026): wioski małpoludów i gniazda chupacabr zamiast driad i jurt; losowania w innych krajach bez zmian.
      const gdzie = this.city.toLatLon(x, y);
      const dzungla = this.wDzungli(gdzie) && (las || [0, 40, 80].some((d) => [0, 2, 4, 6].some((k) => {
        const a = (k / 8) * Math.PI * 2;
        return this.city.areaKindsAt(x + Math.cos(a) * d * M, y + Math.sin(a) * d * M).includes('forest');
      })));
      const wagi: [TypSiedliska, number][] = dzungla ? typyWDzungli(mieszkancyDzungli(gdzie.lon), mokro) : mokro ? [['bagno', 0.6], ['oboz', 0.25], ['rumowisko', 0.15]] : las ? TYPY_W_LESIE : TYPY_SIEDLISK.filter(([k]) => k !== 'bagno');
      let u = r() * wagi.reduce((a, [, w]) => a + w, 0), typ: TypSiedliska = wagi[0][0];
      for (const [k, w] of wagi) if ((u -= w) < 0) { typ = k; break; }
      const id = `${q.id}:${typ === 'oboz' ? 'oboz' : typ}:${key}`;
      const ll = this.city.toLatLon(x, y);
      const region = Number.isFinite(ll.lat) ? stylRegionu(ll.lat, ll.lon).id : 'umiarkowany';
      const s = typ === 'bagno' ? planujBagno(id, x, y, teren, M) : typ === 'rumowisko' ? planujRumowisko(id, x, y, teren, M) : typ === 'driady' ? planujObozDriad(id, x, y, teren, M, region) : typ === 'malpoludy' ? planujWioskeMalpoludow(id, x, y, teren, M) : typ === 'chupacabry' ? planujGniazdoChupacabr(id, x, y, teren, M) : planujOboz(id, x, y, teren, M, region);
      if (!s) continue;
      // Cały u jednego właściciela: obozy dwóch sektorów nigdy nie zajdą na siebie na szwie.
      if (!calyUWlasciciela(this.city, this.komorka, cx, cy, s.x, s.y, Math.max(...s.obrys.map((v, i) => Math.abs(v - (i % 2 ? s.y : s.x)))) + 6 * M)) continue;
      this.dodajOboz(s);
      return true;
    }
    return false;
  }

  /** Obóz na mapie (rejestr → podłoże i kolizje) i jego dwie grupy: mieszkańcy i szef z obstawą. */
  private dodajOboz(s: Siedlisko) {
    dodajSiedlisko(this.city, s);
    this.siedliska.push(s);
    const R = Math.max(...s.obrys.map((v, i) => (i % 2 ? Math.abs(v - s.y) : Math.abs(v - s.x))));
    const wolne = s.spawny.filter((q) => q.rola === 'czlonek');
    const moc = s.stwory.moc;
    const czl: LowiskoSpawn[] = s.stwory.czlonkowie.map((kind, i) => ({ ...wolne[i % Math.max(1, wolne.length)], kind }))
      .map((q, i) => ({ x: q.x + (i >= wolne.length ? 2 * M : 0), y: q.y, kind: q.kind, berserk: s.stwory.berserk[i], moc }));
    const szef = s.spawny.find((q) => q.rola === 'szef')!;
    const obst = s.spawny.filter((q) => q.rola === 'obstawa');
    const grupaSzefa: LowiskoSpawn[] = [{ x: szef.x, y: szef.y, kind: s.stwory.szef }];
    for (let i = 0; i < s.stwory.ileObstawy; i++) {
      const o = obst[i] ?? { x: szef.x + (i ? 3 : -3) * M, y: szef.y + 2 * M };
      grupaSzefa.push({ x: o.x, y: o.y, kind: s.stwory.obstawa, moc });
    }
    grupaSzefa[0].moc = moc;
    const baza = { r: R * 1.7, warstwa: 'obrzeze' as Warstwa, gen: 0, spots: null, alive: new Set<number>(), members: new Map<number, unknown>(), clearedAtS: null };
    // Wielkie obozy: mieszkańcy w czterech ćwiartkach – budzą się ci, do których bohater podchodzi, nie cały obóz naraz.
    const cwiartki = R > 60 * M ? 4 : 1;
    for (let q = 0; q < cwiartki && wolne.length; q++) {
      const czesc = cwiartki === 1 ? czl : czl.filter((p) => Math.floor(((Math.atan2(p.y - s.y, p.x - s.x) + Math.PI) / (Math.PI * 2)) * 4) % 4 === q);
      if (!czesc.length) continue;
      const cx = czesc.reduce((a, p) => a + p.x, 0) / czesc.length, cy = czesc.reduce((a, p) => a + p.y, 0) / czesc.length;
      this.pakiety.push({ ...baza, alive: new Set(), members: new Map(), r: cwiartki === 1 ? baza.r : R * 1.1, id: `${s.id}:mieszkancy${cwiartki === 1 ? '' : q}`, x: cx, y: cy, stale: czesc, odnowienieS: ODNOWIENIE_SIEDLISK.zwykliS });
    }
    this.pakiety.push({ ...baza, alive: new Set(), members: new Map(), id: `${s.id}:szef`, x: s.x, y: s.y, stale: grupaSzefa, szef: `siedlisko:${s.id}`, odnowienieS: ODNOWIENIE_SIEDLISK.zwykliS });
  }

  /** Szef siedliska pokonany niedawno (czas rzeczywisty, z zapisu). */
  private szefOdpoczywa(klucz: string) {
    const d = session.daily[klucz];
    return !!d && czasSwiata() / 60000 - d.n < ODNOWIENIE_SIEDLISK.szefMin;
  }

  /** Siedlisko, w którego obrysie stoi punkt. */
  siedliskoW(x: number, y: number) {
    return this.siedliska.find((s) => x > s.ramka.x0 && x < s.ramka.x1 && y > s.ramka.y0 && y < s.ramka.y1 && wWielokacie(s.obrys, x, y)) ?? null;
  }

  /** Miejski park (owner: „nawet w miejskich parkach mogą czasem być”): małe łowisko z samym obrzeżem. */
  private planPark(q: Kratka, r: () => number) {
    const { cx, cy } = q;
    const P = LOWISKA_EPI.park;
    if (r() > P.szansa) return;
    const R = P.promienM * M;
    for (let t = 0; t < 30; t++) {
      const x = (cx + 0.1 + r() * 0.8) * this.komorka, y = (cy + 0.1 + r() * 0.8) * this.komorka;
      if (!this.city.areaKindsAt(x, y).includes('park') || this.city.isBlocked(x, y) || this.nearAvoid(x, y, P.odMiejscM)) continue;
      if (this.forty?.blisko(x, y, P.promienM + 40)) continue;
      if (this.lowiska.some((l) => Math.hypot(l.x - x, l.y - y) < l.r + R)) continue;
      let ok = 0;
      const prob = 16;
      for (let i = 0; i < prob; i++) {
        const a = (i / prob) * Math.PI * 2, d = R * (0.3 + 0.6 * ((i * 7) % 5) / 4);
        if (this.city.areaKindsAt(x + Math.cos(a) * d, y + Math.sin(a) * d).includes('park')) ok++;
      }
      if (ok / prob < P.minParku) continue;
      const id = `${q.id}:park:${q.kx},${q.ky}`;
      const l: Lowisko = { id, x, y, r: R, pakiety: [], park: true };
      const start = r() * Math.PI * 2;
      for (let i = 0; i < P.miejsc; i++) {
        for (let k = 0; k < 10; k++) {
          const a = start + (i / P.miejsc) * Math.PI * 2 + (r() - 0.5) * 0.8, d = R * (0.25 + r() * 0.45);
          const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
          if (!this.city.isFree(px, py, 6, 6) || !this.city.areaKindsAt(px, py).includes('park')) continue;
          l.pakiety.push({ id: `${id}:${i}`, x: px, y: py, r: R * 0.5, warstwa: 'obrzeze', gen: 0, spots: null, alive: new Set(), members: new Map(), clearedAtS: null });
          break;
        }
      }
      if (!l.pakiety.length) return;
      this.lowiska.push(l);
      this.pakiety.push(...l.pakiety);
      return;
    }
  }

  /** Miejsca grup w trzech warstwach (każde sprawdzone osobno). */
  private zbuduj(id: string, x: number, y: number, R: number, r: () => number): Lowisko {
    const E = LOWISKA_EPI;
    const l: Lowisko = { id, x, y, r: R, pakiety: [] };
    const miejsce = (w: Warstwa, dMin: number, dMax: number, a0: number) => {
      for (let t = 0; t < 14; t++) {
        const a = a0 + (r() - 0.5) * 0.9, d = dMin + r() * (dMax - dMin);
        const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
        if (!this.city.isFree(px, py, 6, 6) || !this.otwarte(px, py)) continue;
        if (this.domyW(px, py, E.grupaOdDomuM * M) > 0) continue;
        if (this.glownaBlisko(px, py, (w === 'obrzeze' ? E.grupaOdGlownejM : E.odGlownejM * 0.6) * M)) continue;
        if (l.pakiety.some((p) => Math.hypot(p.x - px, p.y - py) < E.grupaM * M * 0.9)) continue;
        return { x: px, y: py };
      }
      return null;
    };
    const dodaj = (w: Warstwa, n: number, dMin: number, dMax: number) => {
      const start = r() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        const at = miejsce(w, dMin, dMax, start + (i / n) * Math.PI * 2);
        if (!at) continue;
        l.pakiety.push({ id: `${id}:${w}:${i}`, x: at.x, y: at.y, r: E.grupaM * M, warstwa: w, gen: 0, spots: null, alive: new Set(), members: new Map(), clearedAtS: null });
      }
    };
    dodaj('obrzeze', E.obrzeze.miejsc, R * (E.glebiaOd + 0.05), R * 0.95);
    dodaj('glebia', E.glebia.miejsc, R * (E.rdzenOd + 0.05), R * (E.glebiaOd - 0.05));
    dodaj('rdzen', 1, 0, R * E.rdzenOd * 0.6);
    this.pakiety.push(...l.pakiety);
    return l;
  }

  /** Skład nowej generacji grupy. */
  private makeSpots(p: Pakiet) {
    if (p.stale) {
      p.spots = p.stale.map((q) => ({ ...q }));
      p.alive = new Set(p.spots.map((_, i) => i));
      // Szef pokonany niedawno (zapis): grupa bez niego – sama obstawa.
      if (p.szef && this.szefOdpoczywa(p.szef)) p.alive.delete(0);
      p.members = new Map();
      return;
    }
    const E = LOWISKA_EPI, B = OBSADA.lowiska;
    const r = rng(hashSeed(`${p.id}:${p.gen}`));
    const spots: LowiskoSpawn[] = [];
    const kinds: RodzajWroga[] = [];
    const ile = ([lo, hi]: [number, number]) => lo + Math.floor(r() * (hi - lo + 1));
    // Atlas, etap 3a: biom grupy – region świata i teren wokół (miejsca/profil.ts).
    const biom = this.biom(p);
    let gawra = false;
    let slad: 'skora' | 'szczypce' | null = null;
    const park = p.id.includes(':park:');
    if (biom.dzungla && !park && !(p.warstwa !== 'rdzen' && biom.morze)) {
      // Dżungla (24.12.2026): małpoludy (obie Ameryki, Azja, Oceania), chupacabry (Ameryki), a poza nimi węże pnączowe.
      const D = biom.dzungla, u = r(), malpy = D.malpoludy && u < B.malpoludyWDzungli, chupa = !malpy && D.chupacabry && u < B.malpoludyWDzungli + B.chupacabryWDzungli;
      if (p.warstwa === 'rdzen') {
        const m = D.malpoludy && (!D.chupacabry || u < 0.5);
        kinds.push(m ? 'stary_malpolud' : 'stara_chupacabra');
        for (let i = 0; i < E.rdzen.obstawa; i++) kinds.push(m ? 'malpolud' : 'chupacabra');
      } else if (malpy) {
        for (let i = ile(B.malpoludow); i > 0; i--) kinds.push('malpolud');
        if (p.warstwa === 'glebia') for (let i = ile(B.miotaczyWGlebi); i > 0; i--) kinds.push('malpolud_miotacz');
      } else if (chupa) {
        for (let i = ile(B.chupacabr); i > 0; i--) kinds.push('chupacabra');
      } else {
        for (let i = ile(B.wezy); i > 0; i--) kinds.push('waz_pnaczowy');
        slad = 'skora';
      }
    } else if (p.warstwa === 'rdzen' && biom.suche) {
      kinds.push('duzy_szczypiec', 'piaskowy_szczypiec', 'piaskowy_szczypiec');
    } else if (p.warstwa === 'rdzen' && biom.las && biom.niedzwiedz && r() < B.gawra) {
      // Gawra: samotny niedźwiedź (rzadko stary) – czytelny przeciwnik, wolny bok zostaje.
      kinds.push(r() < B.staryNiedzwiedz ? 'stary_niedzwiedz' : 'niedzwiedz');
      gawra = true;
    } else if (p.warstwa === 'rdzen') {
      kinds.push(E.rdzen.boss as RodzajWroga);
      for (let i = 0; i < E.rdzen.obstawa; i++) kinds.push('warg');
    } else if (biom.morze && !park && r() < B.krabyNaBrzegu) {
      // Fala C (etap 3c): morskie wybrzeże – kraby (w głębi czasem sęp nad nimi); śródlądowa woda ich nie ma.
      for (let i = ile(B.krabow); i > 0; i--) kinds.push('krab_brzegowy');
      if (p.warstwa === 'glebia' && r() < B.sepNadKrabami) kinds.push('sep');
      slad = 'szczypce';
    } else if (biom.cieple && biom.woda && !park && r() < B.lowcyPrzyWodzie) {
      // Ciepłe mokradła i brzegi: trzcinowy łowca w wodzie, wokół bloby.
      kinds.push('trzcinowy_lowca');
      for (let i = ile(B.blobowZLowca); i > 0; i--) kinds.push('blob');
    } else if (biom.cieple && biom.las && !park && r() < B.wezeWLesie) {
      // Wilgotny ciepły las: węże pnączowe; zrzucona skóra zdradza miejsce.
      for (let i = ile(B.wezy); i > 0; i--) kinds.push('waz_pnaczowy');
      slad = 'skora';
    } else if (biom.suche && !park) {
      // Fala B (etap 3b): na suchym obrzeżu gekony zza kamieni, w głębi szpony stepowe z sępami albo jeżozwierze.
      const los = r();
      if (p.warstwa === 'obrzeze' && los < B.gekonyNaSuchym) {
        for (let i = ile(B.gekonow); i > 0; i--) kinds.push('gekon_cierniowy');
      } else if (p.warstwa === 'glebia' && los < B.szponyNaSuchym) {
        for (let i = ile(B.szponow); i > 0; i--) kinds.push('szpon_stepowy');
        for (let i = ile(B.sepow); i > 0; i--) kinds.push('sep');
      } else if (p.warstwa === 'glebia' && los < B.szponyNaSuchym + B.jezozwierzeNaSuchym) {
        for (let i = ile(B.jezozwierzy); i > 0; i--) kinds.push('jezozwierz');
      } else {
        for (let i = ile(B.szczypcow); i > 0; i--) kinds.push('piaskowy_szczypiec');
        if (p.warstwa === 'glebia' && r() < B.duzySzczypiecWGlebi) kinds[0] = 'duzy_szczypiec';
      }
    } else if (biom.gory && !p.id.includes(':park:') && p.warstwa === 'obrzeze' && r() < B.gory.kozyNaObrzezu) {
      // Góry (etap 3b): kozice na zboczach.
      for (let i = ile(B.gory.kozic); i > 0; i--) kinds.push('kozica');
    } else if (biom.gory && p.warstwa === 'glebia' && r() < B.gory.kamiennikWGlebi) {
      kinds.push('kamiennik');
      for (let i = ile(B.gory.kozic); i > 1; i--) kinds.push('kozica');
    } else if (p.id.includes(':park:')) {
      // Atlas bestiariusza (etap 2a): czasem gniazdo szczurów, czasem z Królem.
      const ll = this.city.toLatLon(p.x, p.y);
      if (ll && daylight(ll.lat, ll.lon) <= 0 && r() < B.dachowceNoca) {
        for (let i = ile(E.park.czlonkow); i > 0; i--) kinds.push('dachowiec');
      } else if (r() < B.szczuryWParku) {
        for (let i = ile(E.park.czlonkow); i > 0; i--) kinds.push('szczur');
        if (r() < B.krolWParku) kinds[0] = 'szczurzy_krol';
      } else {
        const imps = r() < E.park.chochliki;
        for (let i = ile(E.park.czlonkow); i > 0; i--) kinds.push(imps ? 'glut' : 'wilk');
      }
    } else if (p.warstwa === 'obrzeze') {
      // Przy polach część grup to kopacze (teren z miejsca grupy – miejsca/profil.ts).
      if (r() < B.kopaczeNaPolu && biom.pole) {
        for (let i = ile(B.kopaczy); i > 0; i--) kinds.push('kopacz');
        if (r() < B.staryKopacz) kinds[0] = 'stary_kopacz';
      } else if (biom.pole && r() < B.dzikiNaPolu) {
        for (let i = ile(B.dzikow); i > 0; i--) kinds.push('dzik');
      } else if (biom.las && r() < B.pniakiWLesie) {
        for (let i = ile(B.pniakow); i > 0; i--) kinds.push('pniak');
      } else for (let i = ile(E.obrzeze.czlonkow); i > 0; i--) kinds.push('wilk');
    } else {
      // Głębia: wargi wręcz i chochliki leśne rzucające żołędziami z dystansu (bestiariusz: acorn);
      // w lesie zamiast chochlików pająki z zasadzki, czasem duża tkaczka.
      const pajaki = r() < B.pajakiWLesie && biom.las;
      const driady = !pajaki && biom.las && r() < B.driadyWLesie;
      if (driady) {
        // Driady z dębowcem (las umiarkowany, atlas s. 13).
        kinds.push('debowiec');
        for (let i = ile(E.glebia.czlonkow); i > 0; i--) kinds.push(i % 2 ? 'driada' : 'pniak');
      } else {
        for (let i = ile(E.glebia.czlonkow); i > 0; i--) kinds.push(r() < 0.8 ? 'warg' : 'wilk');
        for (let i = ile(E.glebia.chochlikow); i > 0; i--) kinds.push(pajaki ? 'pajak' : 'glut');
        if (pajaki && r() < B.tkaczka) kinds[0] = 'tkaczka';
      }
    }
    // Pora dnia i pogoda (etap 3b): ta sama liczba, inny skład – liczony raz, przy powstaniu grupy.
    if (!gawra) {
      const ll = this.city.toLatLon(p.x, p.y);
      const nowe = skladWgPogody(kinds, {
        noc: !!ll && Number.isFinite(ll.lat) && daylight(ll.lat, ll.lon) <= 0,
        deszcz: weather.kind === 'deszcz' || weather.kind === 'ulewa' || weather.kind === 'burza',
        sniegCm: weather.snowCm, region: biom.region, woda: biom.woda, rdzen: p.warstwa === 'rdzen',
      }, r) as RodzajWroga[];
      kinds.splice(0, kinds.length, ...nowe);
    }
    // Rozproszeni po całym terenie grupy, z odstępami (nie w jednym kłębku).
    const odstep = E.odstepM * M;
    const [r0, r1] = E.rozrzut;
    for (let i = 0, t = 0; i < kinds.length && t < kinds.length * 60; t++) {
      const boss = i === 0 && p.warstwa === 'rdzen';
      const a = r() * Math.PI * 2, d = boss ? 0 : p.r * (r0 + Math.sqrt(r()) * (r1 - r0)) * (kinds[i] === 'glut' ? 1 : 0.9);
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      if (!this.city.isFree(x, y, 4, 4)) continue;
      if (!boss && spots.some((q) => Math.hypot(q.x - x, q.y - y) < odstep) && t < kinds.length * 40) continue;
      spots.push({ x, y, kind: kinds[i] });
      i++;
    }
    const nagroda = this.nagroda(p);
    if (nagroda > 1) for (const q of spots) q.nagroda = nagroda;
    p.spots = spots;
    p.alive = new Set(spots.map((_, i) => i));
    p.members = new Map();
    if (gawra) this.gawra(p);
    if (slad) this.slad(p, slad);
  }

  /** Fala C: ślad przy grupie – zrzucona wężowa skóra w krzakach albo dwa ślady szczypiec na piasku (rysowane kodem). */
  private slad(p: Pakiet, co: 'skora' | 'szczypce') {
    if (p.deko?.length) return;
    const sc = this.scene;
    if (!sc.textures.exists('waz-skora')) {
      const c = document.createElement('canvas'); c.width = 22; c.height = 8;
      const g = c.getContext('2d')!;
      for (let x = 0; x < 22; x++) {
        const y = Math.round(3 + Math.sin(x / 2.6) * 2);
        g.fillStyle = '#1e1a24'; g.fillRect(x, y - 1, 1, 3);
        g.fillStyle = x % 3 ? '#d8cfa0' : '#b8ae80'; g.fillRect(x, y, 1, 1);
      }
      sc.textures.addCanvas('waz-skora', c)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
      const d = document.createElement('canvas'); d.width = 7; d.height = 5;
      const h = d.getContext('2d')!; h.fillStyle = '#6a5a3a';
      h.fillRect(0, 0, 1, 3); h.fillRect(1, 3, 2, 1); h.fillRect(3, 2, 1, 2); h.fillRect(4, 0, 1, 2); h.fillRect(6, 0, 1, 3); h.fillRect(5, 3, 1, 1);
      sc.textures.addCanvas('krab-slad', d)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    const deko: Phaser.GameObjects.Image[] = [];
    const a = (hashSeed(p.id) % 628) / 100, x = p.x + Math.cos(a) * p.r * 0.8, y = p.y + Math.sin(a) * p.r * 0.8;
    if (co === 'skora') deko.push(sc.add.image(x, y, 'waz-skora').setScale(0.5).setAlpha(0.9).setDepth(GROUND_DEPTH + 2));
    else for (let i = 0; i < 5; i++) {
      const sx = x + i * 2.2 * M, sy = y + Math.sin(i) * M;
      deko.push(sc.add.image(sx, sy - 0.8 * M, 'krab-slad').setScale(0.5).setAlpha(0.75).setDepth(GROUND_DEPTH + 2));
      deko.push(sc.add.image(sx + 0.4 * M, sy + 0.8 * M, 'krab-slad').setScale(0.5).setAlpha(0.75).setDepth(GROUND_DEPTH + 2));
    }
    p.deko = deko;
  }

  /** Biom grupy (atlas s. 13): las/pole wokół, suchy teren, czy region zna niedźwiedzie. */
  biom(p: { x: number; y: number }) {
    const B = OBSADA.lowiska;
    const pr = profilMiejsca(this.city, p.x, p.y);
    const ll = this.city.toLatLon(p.x, p.y);
    const region = ll && Number.isFinite(ll.lat) ? stylRegionu(ll.lat, ll.lon).id : 'umiarkowany';
    return {
      las: pr.blisko.las, pole: pr.blisko.pole,
      suche: B.sucheRegiony.includes(region) || pr.grunt === 'piasek',
      niedzwiedz: B.niedzwiedzRegiony.includes(region) && !(ll && Number.isFinite(ll.lat) && Math.abs(ll.lat) < B.tropikiDo),
      gory: this.gorzyste(p.x, p.y),
      woda: pr.blisko.woda,
      region,
      // Fala C (etap 3c): ciepły wilgotny region i morskie wybrzeże (tylko mapy świata znają „ocean”).
      cieple: B.cieplRegiony.includes(region) || (!!ll && Number.isFinite(ll.lat) && Math.abs(ll.lat) < B.tropikiDo && region !== 'suchy'),
      dzungla: pr.blisko.las && this.wDzungli(ll) ? mieszkancyDzungli(ll!.lon) : null,
      morze: this.city.seaNear(p.x, p.y, B.morzeM * M),
    };
  }

  /** Trop okazowy (etap 3b): jaki stwór jest „największą sztuką” tego łowiska – wg biomu, jak zwykłe grupy. */
  okazDla(l: { x: number; y: number }): RodzajWroga {
    const b = this.biom(l);
    return b.morze ? 'krab_brzegowy' : b.dzungla ? (b.dzungla.chupacabry ? 'chupacabra' : 'malpolud') : b.cieple && b.woda ? 'trzcinowy_lowca' : b.suche ? 'szpon_stepowy' : b.gory ? 'kozica' : b.las && b.niedzwiedz ? 'niedzwiedz' : b.pole ? 'dzik' : 'warg';
  }

  /** Góry (etap 3b): rozrzut wysokości terenu wokół punktu ≥ OBSADA.lowiska.gory.rozrzutM. Bez danych terenu – nie. */
  private gorzyste(x: number, y: number) {
    const t = this.city.terrain, G = OBSADA.lowiska.gory;
    if (!t) return false;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI * 2, d = i === 8 ? 0 : G.promienM * M;
      const h = t.heightAt(x + Math.cos(a) * d, y + Math.sin(a) * d);
      if (!Number.isFinite(h)) continue;
      lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    return hi - lo >= G.rozrzutM;
  }

  /** Nagroda rośnie z odległością od zabudowy (atlas: „nagroda rośnie z odległością od domów”). */
  private nagroda(p: Pakiet) {
    const N = OBSADA.lowiska.nagroda;
    const domy = this.domyW(p.x, p.y, N.promienM * M);
    return domy === 0 ? N.bezDomow : domy <= N.maloDomow ? N.malo : 1;
  }

  /** Gawra (atlas s. 10): ciemne legowisko pod korzeniami, podrapane drzewo obok i odciski łap od strony wejścia – rysowane kodem. */
  private gawra(p: Pakiet) {
    if (p.deko?.length) return;
    const sc = this.scene;
    if (!sc.textures.exists('gawra-legowisko')) {
      const c = document.createElement('canvas'); c.width = 40; c.height = 24;
      const g = c.getContext('2d')!;
      const px = (x: number, y: number, w: number, h: number, k: string) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
      // kopiec ziemi z korzeniami, czarny otwór od południa
      for (let y = 0; y < 24; y++) for (let x = 0; x < 40; x++) {
        const e = ((x - 20) / 19) ** 2 + ((y - 14) / 10) ** 2;
        if (e > 1) continue;
        const otw = ((x - 20) / 8) ** 2 + ((y - 17) / 5) ** 2 < 1;
        px(x, y, 1, 1, otw ? '#16121a' : e > 0.82 ? '#1e1a24' : y < 10 ? '#7a5e3e' : (x + y) % 5 ? '#5e4630' : '#4a3624');
      }
      for (const [x0, y0, x1] of [[6, 9, 14], [26, 8, 34], [12, 5, 22]]) for (let x = x0; x <= x1; x++) px(x, y0 + Math.round(Math.sin(x) * 0.6), 1, 1, '#3a2a1a');
      sc.textures.addCanvas('gawra-legowisko', c)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
      const d = document.createElement('canvas'); d.width = 12; d.height = 30;
      const h = d.getContext('2d')!;
      const q = (x: number, y: number, w: number, hh: number, k: string) => { h.fillStyle = k; h.fillRect(x, y, w, hh); };
      q(3, 0, 6, 30, '#1e1a24'); q(4, 0, 4, 30, '#6e4e30'); q(4, 0, 1, 30, '#86603c');
      for (const y of [8, 11, 14]) { q(4, y, 4, 1, '#e8d8b8'); q(5, y + 1, 3, 1, '#c8b08a'); }
      q(0, 27, 12, 3, '#1e1a24'); q(1, 27, 10, 2, '#4a3220');
      sc.textures.addCanvas('gawra-drzewo', d)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
      const l = document.createElement('canvas'); l.width = 5; l.height = 5;
      const lg = l.getContext('2d')!; lg.fillStyle = '#3a2a1c';
      lg.fillRect(1, 2, 3, 3); lg.fillRect(0, 0, 1, 1); lg.fillRect(2, 0, 1, 1); lg.fillRect(4, 0, 1, 1);
      sc.textures.addCanvas('gawra-lapa', l)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    const deko: Phaser.GameObjects.Image[] = [];
    const lx = p.x, ly = p.y - 6 * M;
    deko.push(sc.add.image(lx, ly, 'gawra-legowisko').setOrigin(0.5, 0.9).setScale(0.5).setDepth(ly));
    deko.push(sc.add.image(lx + 9 * M, ly + 1 * M, 'gawra-drzewo').setOrigin(0.5, 1).setScale(0.5).setDepth(ly + M));
    for (let i = 0; i < 6; i++) deko.push(sc.add.image(lx + (i % 2 ? 1.2 : -1.2) * M, ly + (4 + i * 2.6) * M, 'gawra-lapa').setScale(0.5).setAlpha(0.7).setDepth(GROUND_DEPTH + 2));
    p.deko = deko;
  }

  killed(e: unknown) {
    for (const p of this.pakiety) {
      for (const [i, m] of p.members) {
        if (m !== e) continue;
        p.members.delete(i);
        p.alive.delete(i);
        if (p.szef && i === 0) session.daily[p.szef] = { d: 'szef', n: Math.floor(czasSwiata() / 60000), a: 0 };
        if (!p.alive.size) p.clearedAtS = this.czasAktywny();
        return;
      }
    }
  }

  private punkt(p:Pakiet) {
    return klucz(p.szef || p.warstwa==='rdzen' ? 'szef':'lowisko',mapaZKlucza(this.city,p.id),p.id);
  }
  private spawnAll(p: Pakiet) {
    if (!p.spots) {
      if (!this.city.ready({ x0: p.x - p.r, y0: p.y - p.r, x1: p.x + p.r, y1: p.y + p.r })) return;
      p.gen++;
      this.makeSpots(p);
      const k=this.punkt(p), s=stan(k);
      if(s) {
        for(const i of p.alive) if(i>=s.liczby[1] || zaplacono({k,i,ile:s.liczby[1]})) p.alive.delete(i);
        if(!p.alive.size) p.clearedAtS=this.czasAktywny();
      }
    }
    for (const i of p.alive) {
      if (p.members.has(i)) continue;
      const spot = p.spots![i];
      if (!this.przyNpc(spot.x, spot.y)) {
        const e=this.spawn(spot,p), k=this.punkt(p);
        oznacz(e,{k,i,ile:stan(k)?.liczby[1]??p.spots!.length});
        p.members.set(i,e);
      }
    }
  }

  private despawnAll(p: Pakiet) {
    for (const [i, m] of [...p.members]) {
      if (this.despawn(m)) p.members.delete(i);
    }
  }

  /** W której warstwie łowiska stoi punkt (null = poza łowiskami). */
  warstwaW(x: number, y: number): Warstwa | null {
    const E = LOWISKA_EPI;
    for (const l of this.lowiska) {
      const d = Math.hypot(l.x - x, l.y - y);
      if (d >= l.r) continue;
      if (l.park) return 'obrzeze';
      return d < l.r * E.rdzenOd ? 'rdzen' : d < l.r * E.glebiaOd ? 'glebia' : 'obrzeze';
    }
    return null;
  }

  /** W czerwonej mgiełce łowiska. */
  wMgle(x: number, y: number) {
    return this.warstwaW(x, y) !== null;
  }

  private mgla(l: Lowisko) {
    mgielkaTekstury(this.scene);
    const E = LOWISKA_EPI;
    const d = GROUND_DEPTH + 1;
    const kolo = (rr: number, a: number) => this.scene.add.image(l.x, l.y, 'gang-wnetrze').setDisplaySize(rr * 2, rr * 2).setTint(GANG_MGLA.kolor).setAlpha(a).setDepth(d);
    l.mgla = l.park ? [kolo(l.r, E.mgla.obrzeze)] : [kolo(l.r, E.mgla.obrzeze), kolo(l.r * E.glebiaOd, E.mgla.glebia), kolo(l.r * E.rdzenOd, E.mgla.rdzen)];
    const r = rng(hashSeed(`${l.id}:mgla`));
    const kleby: Phaser.GameObjects.Image[] = [];
    for (const [rr, gest, alfa] of (l.park ? [[l.r, 1, 1]] : [[l.r, 1, 1], [l.r * E.glebiaOd, 0.45, 0.6]]) as [number, number, number][]) {
      const n = Math.max(16, Math.round(((Math.PI * 2 * rr) / E.mgla.klebyCoPx) * gest));
      for (let i = 0; i < n; i++) {
        const a = ((i + r() * 0.8) / n) * Math.PI * 2;
        const q = rr + (r() * 2 - 1) * GANG_MGLA.klebyRozrzut;
        const size = GANG_MGLA.klebyPx[0] + r() * (GANG_MGLA.klebyPx[1] - GANG_MGLA.klebyPx[0]);
        const al = (GANG_MGLA.klebyAlfa[0] + r() * (GANG_MGLA.klebyAlfa[1] - GANG_MGLA.klebyAlfa[0])) * alfa;
        const p = this.scene.add.image(l.x + Math.cos(a) * q, l.y + Math.sin(a) * q, 'gang-klab')
          .setDisplaySize(size, size * (0.75 + r() * 0.3)).setTint(r() < 0.35 ? 0xff7a7a : GANG_MGLA.kolor).setAlpha(al).setDepth(d + 0.5);
        p.setData('a', al).setData('f', r() * Math.PI * 2).setData('t', 3 + r() * 3);
        kleby.push(p);
      }
    }
    l.kleby = kleby;
  }

  private bezMgly(l: Lowisko) {
    for (const o of l.mgla ?? []) o.destroy();
    for (const o of l.kleby ?? []) o.destroy();
    l.mgla = l.kleby = undefined;
  }

  /** Kłęby na granicy powoli oddychają; poza ekranem ukryte. */
  private oddychaj(now: number) {
    const v = this.scene.cameras.main.worldView;
    const t = now / 1000;
    for (const l of this.lowiska) {
      if (!l.kleby) continue;
      const near = l.x + l.r + 40 > v.x && l.x - l.r - 40 < v.right && l.y + l.r + 40 > v.y && l.y - l.r - 40 < v.bottom;
      for (const m of l.mgla!) m.setVisible(near);
      for (const p of l.kleby) {
        const on = near && p.x > v.x - 30 && p.x < v.right + 30 && p.y > v.y - 30 && p.y < v.bottom + 30;
        p.setVisible(on);
        if (on) p.setAlpha((p.getData('a') as number) * (0.8 + 0.2 * Math.sin((t * Math.PI * 2) / (p.getData('t') as number) + (p.getData('f') as number))));
      }
    }
  }

  update(px: number, py: number, now = this.scene.time.now) {
    const K = this.komorka;
    for (const q of kratki(this.city, K, px - K, py - K, px + K, py + K)) {
      const { cx: ccx, cy: ccy } = q;
      // Only once that cell's tiles are loaded – else nothing is open land yet and the cell would stay empty for good.
      if (this.city.ready({ x0: ccx * K, y0: ccy * K, x1: (ccx + 1) * K, y1: (ccy + 1) * K })) this.planCell(q);
    }
    this.oddychaj(now);

    const czas = this.czasAktywny();
    const aktywacjaPx = LOWISKA.aktywacjaM * M;
    const widocznePx = LOWISKA.bezOdnowieniaWidoczneM * M;
    for (const l of this.lowiska) {
      const d = Math.hypot(l.x - px, l.y - py);
      if (d < l.r + 1500 * M) {
        if (!l.mgla) this.mgla(l);
      } else if (l.mgla) this.bezMgly(l);
    }
    for (const p of this.pakiety) {
      if (p.wylaczony?.()) { this.despawnAll(p); continue; }
      if (p.clearedAtS !== null) {
        const widoczna = Math.hypot(p.x - px, p.y - py) < widocznePx;
        if (widoczna || stan(this.punkt(p)) || (p.odnowienieS && czas-p.clearedAtS<p.odnowienieS)) continue;
        p.spots = null; // nowa generacja przy następnym spawnAll
        p.clearedAtS = null;
      }
      const blisko = Math.hypot(p.x - px, p.y - py) < aktywacjaPx;
      if (blisko) this.spawnAll(p);
      else this.despawnAll(p);
    }

    // Wejście do obozu: krótkie ostrzeżenie (raz na wejście).
    const sd = this.siedliska.length ? this.siedliskoW(px, py) : null;
    if ((sd?.id ?? null) !== this.ostatnieSiedlisko) {
      if (sd) this.powiedz(sd.typ === 'bagno' ? tx('🌫 Bagno – błoto spowalnia, a w głębokiej wodzie nie przejdziesz. W sercu mieszka wodnik.', '🌫 A swamp – mud slows you down and deep water blocks the way. A water spirit lives at its heart.')
        : sd.typ === 'driady' ? tx('🌿 Obóz driad – żywy płot z gałęzi. W mateczniku starsza driada; dębowce bronią przejść. Ogień je pali.', '🌿 A dryad camp – a living fence of branches. An elder dryad guards the heart; oakguards hold the paths. Fire burns them.')
        : sd.typ === 'malpoludy' ? tx('🌴 Wioska małpoludów – totemy i chaty z liści. W środku srebrnogrzbiety wódz; uważaj na lecące kokosy.', '🌴 An apefolk village – totems and leaf huts. A silverback chief lives in the middle; mind the flying coconuts.')
        : sd.typ === 'chupacabry' ? tx('🦴 Gniazdo chupacabr – ogryzione kości i legowiska. Patrz na czerwone oczy w zaroślach: skaczą z boku.', '🦴 A chupacabra den – gnawed bones and nests. Watch for red eyes in the brush: they leap from the side.')
        : sd.typ === 'rumowisko' ? tx('🪨 Rumowisko – między skałami czają się wargi, w środku coś stuka kopytami.', '🪨 A rubble field – wargs lurk between the rocks, and something clatters its hooves in the middle.')
        : tx('⛺ Obóz bandytów – herszt ma tu swój namiot. Uważaj!', '⛺ A bandit camp – the chieftain has his tent here. Careful!'));
      this.ostatnieSiedlisko = sd?.id ?? null;
    }
    // Wejście w mocniejszą warstwę: krótkie ostrzeżenie.
    const w = this.warstwaW(px, py);
    if (w !== this.ostatniaWarstwa) {
      const glebiej = (w === 'glebia' && this.ostatniaWarstwa !== 'rdzen') || w === 'rdzen' || (w === 'obrzeze' && this.ostatniaWarstwa === null);
      const park = this.lowiska.some((l) => l.park && Math.hypot(l.x - px, l.y - py) < l.r);
      if (glebiej && w) this.powiedz(park ? tx('🌳 W parku coś się czai – uważaj na czerwoną mgiełkę.', '🌳 Something lurks in the park – mind the red haze.') : w === 'obrzeze' ? tx('🐾 Łowisko: stwory w okolicy. Głębiej będzie groźniej – i lepsza nagroda.', '🐾 Hunting ground: creatures about. Deeper it gets tougher – and pays better.') : w === 'glebia' ? tx('⚠ Głębia łowiska: silniejsze stwory.', '⚠ Deep hunting ground: stronger creatures.') : this.rdzenGawra(px, py) ? tx('🐻 Ślady łap i podrapane drzewo – to gawra! Niedźwiedź bije szeroko; po jego ciosie masz chwilę na kontrę.', '🐻 Paw prints and a clawed tree – a bear den! The bear swings wide; strike right after its blow.') : tx('☠ Rdzeń łowiska: tu mieszka coś naprawdę groźnego!', '☠ Core of the hunting ground: something truly dangerous lives here!'));
      // Przy forcie (pełnym wrogów) nie obiecujemy odpoczynku.
      if (!w && this.ostatniaWarstwa && !this.forty?.blisko(px, py, 40)) this.powiedz(tx('Wyszedłeś z łowiska – tu odpoczniesz.', 'You left the hunting ground – rest here.'));
      // Pora i pogoda (etap 3b): jedno zdanie przy wejściu na obrzeże, zaraz po ostrzeżeniu.
      if (w === 'obrzeze' && this.ostatniaWarstwa === null && !park) {
        const ll = this.city.toLatLon(px, py);
        const t = weather.kind === 'mgla' ? POGODA_TEKSTY.mgla
          : weather.snowCm >= 1 ? POGODA_TEKSTY.snieg
          : (weather.kind === 'deszcz' || weather.kind === 'ulewa' || weather.kind === 'burza') ? POGODA_TEKSTY.deszcz
          : ll && Number.isFinite(ll.lat) && daylight(ll.lat, ll.lon) <= 0 ? POGODA_TEKSTY.noc : null;
        if (t) this.scene.time.delayedCall(2600, () => this.powiedz(t));
      }
      this.ostatniaWarstwa = w;
    }
  }

  private rdzenGawra(x: number, y: number) {
    return this.pakiety.some((p) => p.warstwa === 'rdzen' && p.deko?.length && Math.hypot(p.x - x, p.y - y) < p.r * 2);
  }

  destroy() {
    for (const l of this.lowiska) this.bezMgly(l);
    for (const p of this.pakiety) for (const o of p.deko ?? []) o.destroy();
  }
}

/** Najbliższy punkt linii łamanej. */
function najblizszyNaLinii(l: Line, x: number, y: number) {
  let best = { x: l.pts[0], y: l.pts[1] }, bd = Infinity;
  for (let i = 0; i + 3 < l.pts.length; i += 2) {
    const ax = l.pts[i], ay = l.pts[i + 1], dx = l.pts[i + 2] - ax, dy = l.pts[i + 3] - ay, L = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
    const qx = ax + dx * t, qy = ay + dy * t, d = Math.hypot(qx - x, qy - y);
    if (d < bd) { bd = d; best = { x: qx, y: qy }; }
  }
  return best;
}
