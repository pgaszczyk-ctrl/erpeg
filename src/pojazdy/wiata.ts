// Wygląd wypożyczalni (właściciel, 25.12.2026: „nie mogą to być dwa urządzenia stojące luzem. Ma być namiocik/wiata…
// po kilka dla każdego klimatu… w zimowych rejonach miedziany kominek, w innych biały daszek, w innych blaszany.
// Obok słup z zegarem i czerwono-niebieskim znakiem z kołem od roweru”).
// 12 wiat, po trzy na klimat, rysowanych kodem w rzucie budynków (src/gen/bryly.ts); piksel = piksel świata
// (pół piksela mapy). Wiata ma dwie warstwy: `tyl` (podłoga, tylna ściana, tylne słupy) i `przod` (dach, przednie
// słupy), a między nimi gra stawia rower, hulajnogę i obsługę. Bez Phasera i DOM-u: działa też w Node.
import { Bryly, rasteruj, wpisz, hex, norm, cross, dot, sub, mul, INK, type V, type Wzor } from '../gen/bryly';
import { stylRegionu } from '../content/styleRegionow';
import { krajWPunkcie } from '../kraj';
import { hash } from '../gen/wspolne';

export type Klimat = 'mrozny' | 'umiarkowany' | 'sloneczny' | 'tropikalny';
type Dach = 'dwuspadowy' | 'jednospadowy' | 'luk' | 'czterospadowy' | 'daszek';
type Pokrycie = 'gont' | 'filc' | 'lupek' | 'falista' | 'nity' | 'patyna' | 'plotno' | 'pasy' | 'listwy' | 'strzecha' | 'rdza' | 'turkus';
type Sciana = 'bale' | 'filc' | 'deski' | 'cegla' | 'blacha' | 'plot' | 'plotno' | 'tynk' | 'krata' | 'bambus' | 'mata' | 'listewki';
type Slup = 'drewno' | 'zelazo' | 'biale' | 'bambus' | 'tynk';
/** Napęd znaku na słupie: goły trzpień, zębatki z obciążnikami albo kociołek z tłokiem. */
type Naped = 'prosty' | 'zebatki' | 'para';
type Dodatek = 'kominek' | 'kola' | 'beczka' | 'amfora' | 'skrzynki';

export interface Wariant {
  id: string; klimat: Klimat; dach: Dach; pokrycie: Pokrycie; sciana: Sciana; slup: Slup; dodatek: Dodatek; naped: Naped;
  /** Wysokość okapu i kalenicy, wysokość tylnej ściany (px świata; bohater ma 24). */
  okap: number; szczyt: number; mur: number;
}

/** Po trzy na klimat. Mróz = zawsze miedziany kominek, słońce = biały daszek, umiarkowany = blacha, tropiki = strzecha i blacha. */
export const WARIANTY: Wariant[] = [
  { id: 'chata', klimat: 'mrozny', dach: 'dwuspadowy', pokrycie: 'gont', sciana: 'bale', slup: 'drewno', dodatek: 'kominek', naped: 'zebatki', okap: 37, szczyt: 53, mur: 33 },
  { id: 'namiot', klimat: 'mrozny', dach: 'dwuspadowy', pokrycie: 'filc', sciana: 'filc', slup: 'drewno', dodatek: 'kominek', naped: 'prosty', okap: 38, szczyt: 58, mur: 33 },
  { id: 'szopa', klimat: 'mrozny', dach: 'jednospadowy', pokrycie: 'lupek', sciana: 'deski', slup: 'drewno', dodatek: 'kominek', naped: 'para', okap: 40, szczyt: 49, mur: 36 },

  { id: 'falista', klimat: 'umiarkowany', dach: 'jednospadowy', pokrycie: 'falista', sciana: 'cegla', slup: 'zelazo', dodatek: 'kola', naped: 'zebatki', okap: 39, szczyt: 47, mur: 14 },
  { id: 'luk', klimat: 'umiarkowany', dach: 'luk', pokrycie: 'nity', sciana: 'blacha', slup: 'zelazo', dodatek: 'beczka', naped: 'para', okap: 37, szczyt: 50, mur: 33 },
  { id: 'patyna', klimat: 'umiarkowany', dach: 'dwuspadowy', pokrycie: 'patyna', sciana: 'plot', slup: 'zelazo', dodatek: 'kola', naped: 'prosty', okap: 38, szczyt: 50, mur: 20 },

  { id: 'pawilon', klimat: 'sloneczny', dach: 'czterospadowy', pokrycie: 'plotno', sciana: 'plotno', slup: 'biale', dodatek: 'amfora', naped: 'prosty', okap: 37, szczyt: 57, mur: 33 },
  { id: 'markiza', klimat: 'sloneczny', dach: 'jednospadowy', pokrycie: 'pasy', sciana: 'tynk', slup: 'tynk', dodatek: 'amfora', naped: 'zebatki', okap: 38, szczyt: 46, mur: 26 },
  { id: 'pergola', klimat: 'sloneczny', dach: 'daszek', pokrycie: 'listwy', sciana: 'krata', slup: 'biale', dodatek: 'skrzynki', naped: 'para', okap: 40, szczyt: 40, mur: 22 },

  { id: 'strzecha', klimat: 'tropikalny', dach: 'czterospadowy', pokrycie: 'strzecha', sciana: 'bambus', slup: 'bambus', dodatek: 'skrzynki', naped: 'zebatki', okap: 36, szczyt: 56, mur: 16 },
  { id: 'rdza', klimat: 'tropikalny', dach: 'dwuspadowy', pokrycie: 'rdza', sciana: 'mata', slup: 'bambus', dodatek: 'beczka', naped: 'para', okap: 38, szczyt: 48, mur: 30 },
  { id: 'turkus', klimat: 'tropikalny', dach: 'jednospadowy', pokrycie: 'turkus', sciana: 'listewki', slup: 'drewno', dodatek: 'skrzynki', naped: 'prosty', okap: 40, szczyt: 49, mur: 24 },
];

/** Klimat z miejsca na Ziemi: te same regiony co styl budynków, dalej szerokość geograficzna. */
export function klimatWypozyczalni(lat: number, lon: number): Klimat {
  const styl = stylRegionu(lat, lon).id, a = Math.abs(lat);
  if (styl === 'polnoc' || a >= 58) return 'mrozny';
  if (styl === 'suchy') return 'sloneczny';
  if (a < 23.5) return 'tropikalny';
  if (styl === 'srodziemnomorski' || styl === 'balkany') return 'sloneczny';
  // Zimy ze śniegiem: Polska i kontynent na wschód od niej, Kanada i północ Stanów, północ Azji.
  const kraj = krajWPunkcie(lat, lon);
  if (lat > 0 && (kraj === 'PL' || (a >= 46 && lon > 15) || (a >= 43 && lon < -60) || (a >= 42 && lon > 85))) return 'mrozny';
  return a < 38 && styl !== 'azja' ? 'sloneczny' : 'umiarkowany';
}
/** Ziarno = zaokrąglone miejsce u właściciela kratki, więc na każdej mapie wychodzi ta sama wiata. */
export function wariantWypozyczalni(lat: number, lon: number, zx: number, zy: number) {
  const lista = WARIANTY.filter((w) => w.klimat === klimatWypozyczalni(lat, lon));
  return lista[Math.floor(hash(zx, zy, 2512) * lista.length)];
}

// ---------------------------------------------------------------- wymiary (px świata, układ wiaty: u wzdłuż, v do frontu)
/** Pół długości i pół głębokości wiaty. */
export const PA = 47, PB = 15;
/** Gdzie co stoi pod dachem i gdzie słup z zegarem (strona ±1 dobierana przy stawianiu). */
export const MIEJSCA_WIATY = {
  rower: [-33, 5], hulajnoga: [-10, 5], obsluga: [15, 3], lada: [15, 12], dodatek: [36, 5], slup: [PA + 13, 14],
} as const;
export const PLOTNO = { w: 184, h: 176, ox: 100, oy: 118 };

// ---------------------------------------------------------------- materiały
const pal = (...c: string[]) => c.map(hex);
const DREWNO = pal('#3a271b', '#563724', '#6f4a2d', '#8a613f', '#a57a52');
const JASNE = pal('#5a4029', '#7c5a38', '#9a744a', '#b48d5e', '#c9a577');
const GONT = pal('#33241c', '#4a3428', '#5f4534', '#775843', '#8c6b52');
const FILC = pal('#4a2226', '#6b2f30', '#86403a', '#a05246', '#b56a56');
const LUPEK = pal('#262b36', '#353c4a', '#475060', '#5c6678', '#737e90');
const BLACHA = pal('#4b5058', '#6b727b', '#8b929a', '#aab0b5', '#c6cacb');
const PATYNA = pal('#24473f', '#34655a', '#478273', '#61a08d', '#82b9a5');
const BIEL = pal('#8f8c96', '#b9b5b8', '#d9d4cf', '#ece8e0', '#faf7f0');
const PIASEK = pal('#8f7a5e', '#b39a78', '#cdb692', '#e0cdac', '#ede0c6');
const CEGLA = pal('#4c2a25', '#74392e', '#944c3b', '#ab6049', '#be765b');
const SPOINA = pal('#5b4a44', '#7f6c62', '#9c8a7d', '#b3a294', '#c5b7a8');
const STRZECHA = pal('#59431f', '#7d6230', '#a08243', '#bd9f59', '#d2b872');
const RDZA = pal('#4a2a1e', '#73402a', '#955639', '#ad6d47', '#bf875c');
const TURKUS = pal('#1f4d55', '#2f6d75', '#428c92', '#5fa8ab', '#86c1bf');
const BAMBUS = pal('#5d5426', '#837637', '#a7974a', '#c3b463', '#d8cb84');
const ZELAZO = pal('#1e1b20', '#2f2f35', '#46464c', '#5f5f66', '#7f7f86');
const MOSIADZ = pal('#4a3216', '#9a6420', '#c8963e', '#e9c56a', '#f2d888');
const MIEDZ = pal('#4a221a', '#7c3c2b', '#b3563a', '#d17a50', '#e7a274');
const KAMIEN = pal('#46444b', '#68666c', '#87838a', '#a39f9f', '#b9b5b2');
const GLINA = pal('#5c3021', '#85472f', '#a85f40', '#c07b56', '#d3966f');
const SNIEG = pal('#8d9bb0', '#b4c0d0', '#d3dce6', '#e9eef3', '#f8fafb');
const ZAR = [hex('#f0843c'), hex('#f8c04a'), hex('#d9502c')];
const LISC = pal('#2c4423', '#3f5f2f', '#557a3c', '#6f954c', '#8bae60');

const k5 = (k: number) => (k < 0 ? 0 : k > 4 ? 4 : k);
const szum = (a: number, b: number, z = 0) => hash(Math.floor(a), Math.floor(b), z);
const gladki = (p: number[]): Wzor => (_s, _t, k) => p[k];

/** Dach: s wzdłuż kalenicy, t od kalenicy w dół połaci (L = jej długość). */
function wzorDachu(co: Pokrycie, L: number, snieg: number): Wzor {
  const goly: Wzor = (s, t, k) => {
    switch (co) {
      case 'gont': { const r = Math.floor(t / 4), n = Math.floor((s + (r % 2) * 3) / 6); return GONT[k5(k + (t % 4 < 1 ? -1 : 0) + ((s + (r % 2) * 3) % 6 < 1 ? -1 : szum(n, r, 3) < 0.25 ? 1 : 0))]; }
      case 'lupek': { const r = Math.floor(t / 4), n = Math.floor((s + (r % 2) * 4) / 8); return LUPEK[k5(k + (t % 4 < 1 ? -1 : 0) + (szum(n, r, 5) < 0.3 ? 1 : 0))]; }
      // Wojłokowy namiot: ciemna czerwień, jasny pas z zygzakiem nad okapem, szwy płótna.
      case 'filc': { const d = L - t; if (d > 4 && d < 10) return BIEL[k5(Math.abs(((s + d) % 8) - 4) < 1.6 ? k : k - 1)] ; return FILC[k5(k + (s % 21 < 1 ? -1 : s % 21 < 2 ? 1 : 0))]; }
      case 'falista': return BLACHA[k5(k + (s % 4 < 1 ? -1 : s % 4 < 2.2 ? 1 : 0) + (t % 15 < 1 ? -1 : 0))];
      case 'rdza': { const r = szum(s / 7, t / 6, 11); const p = r < 0.28 ? BLACHA : RDZA; return p[k5(k + (s % 4 < 1 ? -1 : s % 4 < 2.2 ? 1 : 0) + (t % 13 < 1 ? -1 : 0) - (r > 0.86 ? 1 : 0))]; }
      case 'turkus': return szum(s / 3, t / 3, 13) < 0.06 ? RDZA[k5(k)] : TURKUS[k5(k + (s % 4 < 1 ? -1 : s % 4 < 2.2 ? 1 : 0) + (t % 15 < 1 ? -1 : 0))];
      // Blacha w arkuszach: mosiężne żebra z nitami.
      case 'nity': { const q = s % 17; if (q < 2) return MOSIADZ[k5(k - (t % 4 < 1 ? 1 : 0))]; return BLACHA[k5(k - 1 + ((q < 3.2 || q > 15.8) && t % 4 < 1 ? 2 : 0))]; }
      case 'patyna': return PATYNA[k5(k + (s % 9 < 1 ? -1 : s % 9 < 2 ? 1 : 0) + (szum(s / 6, t / 5, 17) < 0.12 ? 1 : 0))];
      case 'plotno': return BIEL[k5(k + 1 - (s % 14 < 1 ? 1 : 0) - (L - t < 1.5 ? 1 : 0))];
      // Markiza: biały daszek z wąskimi piaskowymi pasami.
      case 'pasy': return s % 12 < 3 ? PIASEK[k5(k)] : BIEL[k5(k + 1)];
      case 'listwy': return s % 4 < 1.2 ? BIEL[k5(k - 2)] : BIEL[k5(k + 1)];
      case 'strzecha': { const f = szum(s / 1.6, t / 7, 19); return STRZECHA[k5(k + (t % 7 < 1 ? -1 : 0) + (f < 0.22 ? -1 : f > 0.8 ? 1 : 0))]; }
    }
  };
  // Postrzępiony brzeg strzechy i zwisająca lamówka płótna.
  const brzeg = (s: number, t: number) => co === 'strzecha' && L - t < 3 * szum(s / 2, 1, 23);
  if (snieg <= 0) return (s, t, k, p) => (brzeg(s, t) ? null : goly(s, t, k, p));
  const zakres = L * (0.55 + 0.5 * Math.min(1, snieg));
  return (s, t, k, p) => (brzeg(s, t) ? null : t < zakres - 3 * szum(s / 3, 2, 29) ? SNIEG[k5(k + (szum(s / 6, t / 5, 31) < 0.2 ? 0 : 1))] : goly(s, t, k, p));
}

/** Ściana: s wzdłuż, t w górę. */
function wzorSciany(co: Sciana): Wzor {
  return (s, t, k) => {
    switch (co) {
      case 'bale': return DREWNO[k5(k + 1 + (t % 6 < 1.2 ? -2 : t % 6 > 4.4 ? 1 : 0))];
      case 'filc': return FILC[k5(k - (s % 12 < 1 ? 1 : 0))];
      case 'deski': return DREWNO[k5(k + (s % 5 < 1 ? -1 : szum(s / 5, 1, 37) < 0.4 ? 1 : 0))];
      case 'cegla': { const r = Math.floor(t / 4), q = (s + (r % 2) * 4) % 8; return t % 4 < 1 || q < 1 ? SPOINA[k5(k - 1)] : CEGLA[k5(k + (szum((s + (r % 2) * 4) / 8, r, 41) < 0.3 ? 1 : 0))]; }
      case 'blacha': return BLACHA[k5(k - 1 + (s % 4 < 1 ? -1 : s % 4 < 2.2 ? 1 : 0))];
      case 'plot': return s % 6 < 1.4 && t > 2 ? null : JASNE[k5(k + (t > 13 && t < 15.5 ? -1 : 0))];
      case 'plotno': return BIEL[k5(k - (s % 11 < 1 ? 1 : 0))];
      case 'tynk': return PIASEK[k5(k + (t < 5 ? -1 : szum(s / 7, t / 5, 43) < 0.15 ? 1 : 0))];
      // Biała kratownica z pnączem.
      case 'krata': return szum(s / 4, t / 4, 47) < 0.34 - t * 0.006 ? LISC[k5(k + (szum(s / 2, t / 2, 53) < 0.5 ? 1 : 0))] : (s + t) % 7 < 1.6 || (s - t + 700) % 7 < 1.6 || t > 20 ? BIEL[k5(k)] : null;
      case 'bambus': return BAMBUS[k5(k + (s % 4 < 1 ? -2 : s % 4 > 2.6 ? 1 : 0) + ((t + Math.floor(s / 4) * 5) % 11 < 1 ? -1 : 0))];
      case 'mata': { const a = Math.floor(s / 4) + Math.floor(t / 4); return STRZECHA[k5(k + (a % 2 ? 1 : -1) + ((a % 2 ? s : t) % 2 < 1 ? 0 : 1) - 1)]; }
      case 'listewki': return t % 6 < 2 ? null : JASNE[k5(k + (t % 6 < 3 ? -1 : 0))];
    }
  };
}
const SLUPY: Record<Slup, number[]> = { drewno: DREWNO, zelazo: ZELAZO, biale: BIEL, bambus: BAMBUS, tynk: PIASEK };

/** Układ wiaty: `kat` to obrót osi u na ekranie (radiany); front (+v) patrzy wtedy na południe ekranu. */
class Uklad {
  readonly b = new Bryly();
  private c: number; private s: number;
  constructor(kat: number) { this.c = Math.cos(kat); this.s = Math.sin(kat); }
  p(u: number, v: number, z: number): V { return [u * this.c - v * this.s, u * this.s + v * this.c, z]; }
  box(u0: number, v0: number, z0: number, u1: number, v1: number, z1: number, wz: (bok: string) => Wzor) {
    this.b.box(this.p(u0, v0, z0), this.p(u1 - u0, 0, 0), this.p(0, v1 - v0, 0), [0, 0, z1 - z0], wz);
  }
  walec(u: number, v: number, z0: number, z1: number, r0: number, r1: number, bok: Wzor, gora: Wzor | null, boki = 10) {
    this.b.walec(this.p(u, v, z0), [0, 0, z1 - z0], r0, r1, boki, bok, null, gora);
  }
  /** Płaszczyzna z rogu a przez b (s) i c (t); normalna zawsze w górę albo – dla pionowych – od środka. Widoczna z obu stron. */
  plat(a: V, b: V, c: V, wz: Wzor, tri = false) {
    const e1 = sub(b, a), e2 = sub(c, a);
    let n = norm(cross(e1, e2));
    if (n[2] < -0.01 || (Math.abs(n[2]) <= 0.01 && dot(n, a) < 0)) n = mul(n, -1);
    if (tri) this.b.tri(a, e1, e2, n, wz, { oba: true }); else this.b.quad(a, e1, e2, n, wz, { oba: true });
  }
}

/** Przednia i tylna warstwa: część za środkiem (na ekranie) idzie do tyłu, dach zawsze na wierzch. */
export function brylaWiaty(w: Wariant, kat: number, snieg = 0) {
  const tyl = new Uklad(kat), przod = new Uklad(kat);
  const strona = (u: number, v: number) => (tyl.p(u, v, 0)[1] > 0.5 ? przod : tyl);
  const slupy = SLUPY[w.slup];

  // Podest: niskie deski albo kamienne płyty, żeby grunt i trawa nie wychodziły spod pojazdów.
  const podloga: Wzor = w.klimat === 'sloneczny' ? (s, t, k) => PIASEK[k5(k - 1 - ((s % 11 < 1 || t % 10 < 1) ? 1 : 0))]
    : w.klimat === 'umiarkowany' ? (s, t, k) => KAMIEN[k5(k - 1 - ((s % 11 < 1 || t % 10 < 1) ? 1 : 0))]
      : (s, t, k) => (w.klimat === 'tropikalny' ? JASNE : DREWNO)[k5(k - (t % 4 < 1 ? 1 : 0) - (szum(s / 14, t / 4, 61) < 0.3 ? 1 : 0))];
  tyl.box(-PA, -PB, 0, PA, PB, 1.5, () => podloga);

  // Tylna ściana i (w mróz) boki, żeby ciepło nie uciekało.
  const wz = wzorSciany(w.sciana), ws = strona(0, -PB);
  ws.box(-PA, -PB, 1, PA, -PB + 2, w.mur, (bok) => (bok === 'z1' ? (_s, _t, k) => slupy[k5(k)] : wz));
  if (w.klimat === 'mrozny') for (const u of [-PA, PA - 2]) {
    const boczna = strona(u + 1, -PB / 2);
    boczna.box(u, -PB, 1, u + 2, 2, w.mur, (bok) => (bok === 'z1' ? (_s, _t, k) => slupy[k5(k)] : wz));
  }
  // Na wyższej ścianie wiszą zapasowe koła (poza płótnem i niskim murkiem).
  if (w.mur >= 26 && w.sciana !== 'plotno') for (const u of [-18, 2]) kolo(ws, u, -PB + 2.6, w.mur - 9, 6);

  // Słupy w narożnikach (przy filcu i płótnie cieńsze).
  const r = w.slup === 'tynk' ? 2.6 : w.slup === 'zelazo' ? 1.5 : 1.8;
  for (const u of [-PA + 1.5, PA - 1.5]) for (const v of [-PB + 1.5, PB - 1.5]) {
    const st = strona(u, v), h = (w.dach === 'jednospadowy' && v > 0 ? w.szczyt : w.okap) - 2;
    st.walec(u, v, 0, h, r, r, (_s, t, k) => (w.slup === 'bambus' && t % 8 < 1 ? slupy[k5(k - 1)] : w.slup === 'zelazo' && t < 4 ? MOSIADZ[k5(k)] : slupy[k5(k)]), null, 8);
  }

  dachWiaty(przod, w, snieg);

  // Lada przed obsługą: skrzynia z mosiężnym dzwonkiem i księgą wypożyczeń.
  const [lu, lv] = MIEJSCA_WIATY.lada, la = strona(lu, lv);
  const lad = w.klimat === 'sloneczny' ? BIEL : w.klimat === 'tropikalny' ? BAMBUS : DREWNO;
  la.box(lu - 8, lv - 2.5, 1, lu + 8, lv + 2.5, 9, (bok) => (bok === 'z1' ? (_s, _t, k) => JASNE[k5(k)] : (s, t, k) => (t > 6.6 ? MOSIADZ[k5(k)] : lad[k5(k - (s % 5 < 1 ? 1 : 0))])));
  la.box(lu - 6, lv - 1.5, 9, lu - 1, lv + 1.5, 10, () => gladki(BIEL));
  la.walec(lu + 4, lv, 9, 11, 1.8, 0.8, gladki(MOSIADZ), gladki(MOSIADZ), 8);

  dodatek(strona, przod, w, snieg);
  return { tyl: tyl.b, przod: przod.b };
}

function kolo(st: Uklad, u: number, v: number, z: number, r: number) {
  st.plat(st.p(u - r, v, z - r), st.p(u + r, v, z - r), st.p(u - r, v, z + r), (s, t, k) => {
    const x = s - r, y = t - r, d = Math.hypot(x, y);
    if (d > r) return null;
    if (d > r - 1.5) return ZELAZO[k5(k - 1)];
    if (d < 1.4) return MOSIADZ[3];
    const a = ((Math.atan2(y, x) / Math.PI) * 4 + 8) % 1;
    return a < 1.1 / d || a > 1 - 1.1 / d ? BLACHA[k5(k + 1)] : null;
  });
}

function dachWiaty(d: Uklad, w: Wariant, snieg: number) {
  const A = PA + 4, B = PB + 3, lz = w.okap, hz = w.szczyt;
  const pol = (L: number) => wzorDachu(w.pokrycie, L, snieg);
  const deska = w.pokrycie === 'filc' ? FILC : w.klimat === 'sloneczny' ? BIEL : w.klimat === 'umiarkowany' ? MOSIADZ : w.slup === 'bambus' ? BAMBUS : DREWNO;
  const szczytowa = wzorSciany(w.sciana === 'krata' || w.sciana === 'plot' || w.sciana === 'listewki' ? 'deski' : w.sciana);
  /** Czoło okapu: listwa, a przy płótnie ząbkowana lambrekina. */
  const czolo = (a: V, b: V) => {
    const plotno = w.pokrycie === 'plotno' || w.pokrycie === 'pasy' || w.pokrycie === 'filc', h = plotno ? 5 : w.pokrycie === 'strzecha' ? 0 : 2.4;
    if (!h) return;
    d.plat(a, b, [a[0], a[1], a[2] - h], (s, t, k) => {
      if (plotno && t > h - 2.4 && Math.abs((s % 6) - 3) > 3.4 - (t - h + 2.4)) return null;
      if (snieg > 0 && t < 1.2) return SNIEG[k5(k + 1)];
      return plotno && w.pokrycie !== 'filc' ? BIEL[k5(k + (s % 6 < 1 ? 0 : 1))] : deska[k5(k)];
    });
  };
  if (w.dach === 'dwuspadowy') {
    const L = Math.hypot(B, hz - lz);
    for (const z of [-1, 1]) {
      d.plat(d.p(-A, 0, hz), d.p(A, 0, hz), d.p(-A, z * B, lz), pol(L));
      czolo(d.p(-A, z * B, lz), d.p(A, z * B, lz));
    }
    for (const u of [-A + 3, A - 3]) {
      const k = (B - 2) / B, z0 = lz + (hz - lz) * (1 - k);
      d.plat(d.p(u, -B + 2, z0), d.p(u, B - 2, z0), d.p(u, 0, hz - 0.4), (s, t, kk, p) => szczytowa(s, t, kk, p) ?? DREWNO[k5(kk)], true);
    }
    // Kalenica: belka albo mosiężna listwa z kulami na końcach.
    d.b.walec(d.p(-A, 0, hz), d.p(2 * A, 0, 0), 1.3, 1.3, 6, snieg > 0 ? gladki(SNIEG) : gladki(w.pokrycie === 'patyna' ? MOSIADZ : deska), gladki(deska), gladki(deska));
    if (w.pokrycie === 'patyna') for (const u of [-A + 1, A - 1]) { d.walec(u, 0, hz, hz + 6, 1.4, 0.4, gladki(MOSIADZ), gladki(MOSIADZ), 6); }
  } else if (w.dach === 'jednospadowy') {
    // Wyższy z przodu: widać, co stoi pod spodem.
    const L = Math.hypot(2 * B, hz - lz), W0 = pol(L);
    d.plat(d.p(-A, B, hz), d.p(A, B, hz), d.p(-A, -B, lz), W0);
    czolo(d.p(-A, B, hz), d.p(A, B, hz));
    for (const u of [-A, A]) d.plat(d.p(u, B, hz), d.p(u, -B, lz), d.p(u, B, hz - 2.4), (_s, _t, k) => deska[k5(k)]);
  } else if (w.dach === 'luk') {
    const N = 10;
    let s0 = 0;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI, b = ((i + 1) / N) * Math.PI;
      const pa = d.p(-A, B * Math.cos(a), lz + (hz - lz) * Math.sin(a)), pb = d.p(-A, B * Math.cos(b), lz + (hz - lz) * Math.sin(b));
      const e = d.p(2 * A, 0, 0), t0 = s0, L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]);
      const wzb = wzorDachu(w.pokrycie, 1e4, 0), gora = Math.sin((a + b) / 2);
      d.plat(pa, [pa[0] + e[0], pa[1] + e[1], pa[2]], pb, (s, t, k, p) => (snieg > 0 && gora > 0.62 - 0.3 * Math.min(1, snieg) ? SNIEG[k5(k + 1)] : wzb(s, t0 + t, k, p)));
      s0 += L;
    }
    // Czoła łuku: blacha z promienistymi szprychami, jak koło roweru.
    for (const u of [-A + 1, A - 1]) {
      const R = B - 1;
      d.plat(d.p(u, -R, lz), d.p(u, R, lz), d.p(u, -R, hz), (s, t, k) => {
        const x = (s - R) / R, y = t / (hz - lz), q = Math.hypot(x, y);
        if (q > 1) return null;
        const a = ((Math.atan2(y, x) / Math.PI) * 6) % 1;
        return q > 0.84 || q < 0.2 || a < 0.12 || a > 0.88 ? MOSIADZ[k5(k)] : BLACHA[k5(k - 1)];
      });
    }
    czolo(d.p(-A, B, lz), d.p(A, B, lz));
  } else if (w.dach === 'czterospadowy') {
    // Krótka kalenica i cztery połacie; trapez = prostokąt w środku + dwa trójkąty.
    const G = A - B, L = Math.hypot(B, hz - lz), LK = Math.hypot(A - G, hz - lz);
    for (const z of [-1, 1]) {
      const wzr = pol(L);
      d.plat(d.p(-G, 0, hz), d.p(G, 0, hz), d.p(-G, z * B, lz), wzr);
      for (const u of [-1, 1]) {
        // Trójkąt przy narożniku: wierzchołek w kalenicy, t liczone od kalenicy z wysokości.
        d.plat(d.p(u * G, 0, hz), d.p(u * G, z * B, lz), d.p(u * A, z * B, lz), (_s, _t, k, p) => wzr(60 + Math.hypot(p[0], p[1]), ((hz - p[2]) / (hz - lz)) * L, k, p), true);
      }
      czolo(d.p(-A, z * B, lz), d.p(A, z * B, lz));
    }
    for (const u of [-1, 1]) {
      const wzr = pol(LK);
      const osv = d.p(0, 1, 0);
      d.plat(d.p(u * G, 0, hz), d.p(u * A, -B, lz), d.p(u * A, B, lz), (_s, _t, k, p) => wzr(60 + dot(p, osv), ((hz - p[2]) / (hz - lz)) * LK, k, p), true);
      czolo(d.p(u * A, -B, lz), d.p(u * A, B, lz));
    }
    if (w.pokrycie === 'plotno') for (const u of [-G, G]) {
      d.walec(u, 0, hz, hz + 8, 0.9, 0.7, gladki(MOSIADZ), null, 6);
      // Proporczyki: czerwony i niebieski, jak znak wypożyczalni.
      const c = u < 0 ? hex('#c8392f') : hex('#2f5fae');
      d.plat([d.p(u, 0, 0)[0], d.p(u, 0, 0)[1], hz + 8], [d.p(u, 0, 0)[0] + 8, d.p(u, 0, 0)[1], hz + 6], [d.p(u, 0, 0)[0], d.p(u, 0, 0)[1], hz + 4], () => c, true);
    }
  } else {
    // Pergola: białe belki w poprzek, na nich naciągnięte białe płótno z prześwitami.
    const wzr = pol(2 * B);
    for (const v of [-B + 2, B - 4]) d.box(-A, v, lz - 3, A, v + 2, lz, () => gladki(BIEL));
    for (let u = -A + 2; u < A - 2; u += 9) d.box(u, -B - 1, lz, u + 2, B + 1, lz + 2.4, () => (_s, _t, k) => BIEL[k5(k)]);
    d.plat(d.p(-A + 4, B - 1, lz + 2.6), d.p(A - 4, B - 1, lz + 2.6), d.p(-A + 4, -B + 1, lz + 2.6), (s, t, k, p) => (snieg > 0 ? SNIEG[k5(k + 1)] : wzr(s, t, k, p)));
    // Pnącze na rogu.
    d.plat(d.p(-A + 1, B + 1.2, lz + 3), d.p(-A + 26, B + 1.2, lz + 3), d.p(-A + 1, B + 1.2, lz - 6), (s, t, k) => (szum(s / 2, t / 2, 67) < 0.75 - t * 0.07 - s * 0.012 ? (szum(s / 2, t / 2, 71) < 0.12 ? FILC[4] : LISC[k5(k + (szum(s, t, 73) < 0.4 ? 1 : 0))]) : null));
  }
}

function dodatek(strona: (u: number, v: number) => Uklad, dach: Uklad, w: Wariant, snieg: number) {
  const [u, v] = MIEJSCA_WIATY.dodatek, st = strona(u, v), zelazo = gladki(ZELAZO);
  if (w.dodatek === 'kominek') {
    // Miedziany kominek: pękaty piecyk na żeliwnych nóżkach, drzwiczki z żarem, rura przez dach, obok polana.
    const miedz = (p = 0): Wzor => (_s, _t, k) => MIEDZ[k5(k + 1 + p)];
    for (const a of [-4, 4]) st.box(u + a - 1, v + 2, 1, u + a + 1, v + 4, 4, () => zelazo);
    st.walec(u, v, 3, 6, 6.5, 8, miedz(-1), null, 16);
    st.walec(u, v, 6, 16, 8, 7.4, (_s, t, k) => (t < 1.4 || t > 8.6 ? MOSIADZ[k5(k + 1)] : MIEDZ[k5(k + 1)]), null, 16);
    st.walec(u, v, 16, 22, 7.4, 2.6, miedz(-1), null, 16);
    st.plat(st.p(u - 4, v + 8.2, 7), st.p(u + 4, v + 8.2, 7), st.p(u - 4, v + 8.2, 14), (s, t) => (s < 1 || s > 7 || t < 1 || t > 6 ? ZELAZO[1] : ZAR[Math.floor(szum(s, t, 79) * 3)]));
    st.walec(u, v, 21, w.okap, 2.4, 2.4, (_s, t, k) => (t % 9 < 1.4 ? MOSIADZ[k5(k + 1)] : MIEDZ[k5(k + 1)]), null, 10);
    const wy = w.szczyt + 14, od = w.okap + 2;
    dach.walec(u, v, od, wy, 2.8, 2.8, (_s, t, k) => (t > wy - od - 5 && t < wy - od - 2.4 ? MOSIADZ[k5(k + 1)] : MIEDZ[k5(k + 1)]), (_s, _t, k) => ZELAZO[k5(k - 1)], 12);
    dach.walec(u, v, wy, wy + 3, 1, 1, zelazo, null, 5);
    dach.walec(u, v, wy + 3, wy + 6, 5.4, 1, snieg > 0 ? gladki(SNIEG) : miedz(-2), null, 12);
    for (let i = 0; i < 3; i++) st.b.walec(st.p(u - 5 + (i === 2 ? 2 : i * 4), v - 16, i === 2 ? 6 : 3), st.p(0, 7, 0), 2, 2, 8, gladki(DREWNO), gladki(JASNE), gladki(JASNE));
  } else if (w.dodatek === 'kola') {
    // Stojak z zapasowymi kołami i pompka.
    st.box(u - 7, v - 1, 1, u + 7, v + 1, 3, () => zelazo);
    for (const a of [-2, 0, 2]) kolo(st, u + a, v + a, 9, 7);
    st.walec(u + 9, v + 4, 1, 12, 1.4, 1.4, gladki(CEGLA), gladki(MOSIADZ), 8);
    st.box(u + 6, v + 3.5, 12, u + 12, v + 4.5, 13, () => gladki(MOSIADZ));
  } else if (w.dodatek === 'beczka') {
    st.walec(u, v, 1, 14, 5.5, 5.5, (s, t, k) => (t % 6 < 1.4 ? MOSIADZ[k5(k)] : DREWNO[k5(k - (s % 5 < 1 ? 1 : 0) + 1)]), gladki(JASNE), 14);
    kolo(st, u + 1, v + 6, 8, 6.5);
  } else if (w.dodatek === 'amfora') {
    st.walec(u, v, 1, 9, 3, 6, gladki(GLINA), null, 14);
    st.walec(u, v, 9, 15, 6, 2.6, (_s, t, k) => (t < 1.2 ? BIEL[k5(k)] : GLINA[k5(k)]), null, 14);
    st.walec(u, v, 15, 17, 3.2, 3.2, gladki(GLINA), (_s, _t, k) => GLINA[k5(k - 2)], 12);
    st.walec(u - 9, v + 5, 1, 6, 2, 3, gladki(GLINA), null, 10);
    st.walec(u - 9, v + 5, 6, 12, 3.4, 1, (s, t, k) => LISC[k5(k + (szum(s, t, 83) < 0.4 ? 1 : 0))], null, 10);
  } else {
    // Skrzynki: narzędzia, linka, owoce na drogę.
    const skrz: Wzor = (_s, t, k) => JASNE[k5(k - (t % 4 < 1 ? 1 : 0))];
    st.box(u - 7, v - 5, 1, u + 6, v + 4, 9, () => skrz);
    st.box(u - 5, v - 4, 9, u + 4, v + 2, 16, (bok) => (bok === 'z1' ? (s, t, k) => (szum(s / 2, t / 2, 89) < 0.5 ? CEGLA[k5(k + 1)] : STRZECHA[4]) : skrz));
  }
}

export interface WarstwaObrazu { img: ImageData; ox: number; oy: number }
/** Gotowe obrazy: `kat` = obrót osi wiaty na ekranie, `snieg` 0..1. */
export function obrazyWiaty(w: Wariant, kat: number, snieg = 0): { tyl: WarstwaObrazu; przod: WarstwaObrazu } {
  const b = brylaWiaty(w, kat, snieg), P = PLOTNO;
  const jeden = (x: Bryly) => {
    const img = new ImageData(P.w, P.h);
    wpisz(img, 0, P.w, P.h, rasteruj(x.sciany, P.w, P.h, P.ox, P.oy));
    return { img, ox: P.ox, oy: P.oy };
  };
  return { tyl: jeden(b.tyl), przod: jeden(b.przod) };
}
/** Wylot rury kominka nad miejscem dodatku (px świata nad ziemią); 0 = bez kominka. */
export const wysokoscKomina = (w: Wariant) => (w.dodatek === 'kominek' ? w.szczyt + 21 : 0);
/** Cień na ziemi na południowy wschód, jak u budynków: podłoga połączona z tą samą podłogą przesuniętą o wysokość dachu. */
export function cienWiaty(w: Wariant, kat: number): WarstwaObrazu {
  const P = PLOTNO, img = new ImageData(P.w, P.h), c = Math.cos(kat), s = Math.sin(kat), h = (w.okap + w.szczyt) / 2, N = 14;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) for (let i = 0; i <= N; i++) {
    const X = x + 0.5 - P.ox - (0.42 * h * i) / N, Y = y + 0.5 - P.oy - (0.24 * h * i) / N;
    if (Math.abs(X * c + Y * s) > PA + 2 || Math.abs(Y * c - X * s) > PB + 1) continue;
    const o = (y * P.w + x) * 4; img.data[o] = 0x14; img.data[o + 1] = 0x12; img.data[o + 2] = 0x1a; img.data[o + 3] = 255;
    break;
  }
  return { img, ox: P.ox, oy: P.oy };
}

/** Podjazd z płyt od podłogi wiaty do krawędzi jezdni: `v` (px świata) krawędzi drogi na środku i jej spadek wzdłuż u. */
export function obrazPodjazdu(w: Wariant, kat: number, [v0, spadek]: readonly [number, number], snieg = 0): WarstwaObrazu {
  const P = PLOTNO, img = new ImageData(P.w, P.h), c = Math.cos(kat), s = Math.sin(kat), p = w.klimat === 'sloneczny' ? PIASEK : KAMIEN;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    const X = x + 0.5 - P.ox, Y = y + 0.5 - P.oy, u = X * c + Y * s, v = Y * c - X * s;
    if (v < PB - 2 || v > v0 + spadek * u + 1) continue;
    // Boki wykruszone: brakujące płyty przy krawędzi.
    const r = Math.floor((v - PB) / 7), q = u + (r % 2 ? 5 : 0), n = Math.floor(q / 11), plyta = szum(n, r, 97);
    if (Math.abs(u) > PA - 3 || (Math.abs(u) > PA - 14 && plyta < 0.45)) continue;
    const fuga = ((v - PB) % 7 + 7) % 7 < 1 || ((q % 11) + 11) % 11 < 1;
    let kol = p[k5(fuga ? 1 : plyta < 0.3 ? 2 : 3) - (w.klimat === 'sloneczny' ? 0 : fuga ? 0 : 1)];
    // Śnieg odgarnięty na boki, między płytami i w plamach zostaje.
    if (snieg > 0 && (fuga || szum(x / 3, y / 2, 101) < 0.3 + 0.35 * snieg + Math.abs(u) / PA / 3)) kol = SNIEG[szum(x / 4, y / 3, 103) < 0.4 ? 2 : 3];
    const o = (y * P.w + x) * 4; img.data[o] = kol >> 16; img.data[o + 1] = (kol >> 8) & 255; img.data[o + 2] = kol & 255; img.data[o + 3] = 255;
  }
  return { img, ox: P.ox, oy: P.oy };
}

// ---------------------------------------------------------------- słup z zegarem i obracającym się znakiem
// (właściciel, 25.12.2026: „ustaw słup pod kątem jak budynek… zębatki albo napęd parowy i obracaj tym znakiem
// z kołem wokół własnej osi”). Bryła w rzucie wiaty; zegar ma cztery tarcze, więc widać go przy każdym obrocie kamery.
export const SLUP = { w: 73, h: 114, ox: 50, oy: 100 };
/** Klatek na pół obrotu znaku (obie strony tarczy są takie same) i czas tego półobrotu. */
export const KLATEK_SLUPA = 18, POL_OBROTU_MS = 3000;
/** Wylot komina kociołka przy słupie: u (na zewnątrz wiaty), v, wysokość (px świata). */
export const KOMIN_SLUPA = [10, -1, 31] as const;
const CZERWIEN = pal('#7d211c', '#a32c25', '#c8392f', '#dd5140', '#ea7058'), BLEKIT = pal('#1a3566', '#24498a', '#2f5fae', '#4a7cc6', '#6f9bd8');

/** Koło zębate w płaszczyźnie frontu: `obrot` w zębach. */
function zebatka(st: Uklad, u: number, v: number, z: number, r: number, zebow: number, obrot: number, p: number[]) {
  for (const [dv, ton] of [[-0.9, -2], [0.9, 0]] as const) st.plat(st.p(u - r, v + dv, z - r), st.p(u + r, v + dv, z - r), st.p(u - r, v + dv, z + r), (s, t, k) => {
    const x = s - r, y = t - r, d = Math.hypot(x, y), a = (((Math.atan2(y, x) / (2 * Math.PI)) * zebow + obrot) % 1 + 1) % 1;
    if (d > (a < 0.5 ? r : r - 2)) return null;
    if (d < 1.3) return ZELAZO[1];
    if (r > 6 && d < r - 3.6 && d > 2.2) {
      // Cztery ramiona obracające się razem z zębami.
      const q = Math.atan2(y, x) + (obrot / zebow) * 2 * Math.PI, m = Math.min(Math.abs(Math.sin(q)), Math.abs(Math.cos(q))) * d;
      return m > 1.3 ? p[0] : p[k5(k + ton)];
    }
    return p[k5(k + ton + (d > r - 3.2 ? 1 : 0))];
  });
}
/** Cienki drążek między dwoma punktami. */
const drazek = (st: Uklad, a: V, b: V, r: number, p: number[]) => st.b.walec(a, sub(b, a), r, r, 6, gladki(p), null, null);

function brylaSlupa(w: Wariant, kat: number, faza: number, godz: number, min: number, strona: number, snieg: number) {
  const st = new Uklad(kat), trzon = SLUPY[w.slup === 'tynk' ? 'biale' : w.slup], obr = faza * Math.PI;
  // Stopa z kamienia i mosiądzu, trzon jak słupy wiaty, z mosiężnymi obręczami.
  st.box(-6, -5, 0, 6, 5, 2.5, () => gladki(KAMIEN));
  st.walec(0, 0, 2.5, 7, 4.2, 3, gladki(MOSIADZ), gladki(MOSIADZ), 12);
  st.walec(0, 0, 7, 43, 2.2, 2.2, (_s, t, k) => (t % 14 < 1.6 ? MOSIADZ[k5(k + 1)] : w.slup === 'bambus' && t % 7 < 1 ? trzon[k5(k - 1)] : trzon[k5(k)]), null, 10);
  // Zegar: mosiężna kostka z czterema białymi tarczami i daszkiem.
  const Z = 9, z0 = 43;
  st.walec(0, 0, z0 - 3, z0, 2.4, 6, gladki(MOSIADZ), null, 12);
  const mm = (min / 60) * Math.PI * 2, hh = (((godz % 12) + min / 60) / 12) * Math.PI * 2;
  st.box(-Z, -Z, z0, Z, Z, z0 + 2 * Z, (bok) => {
    if (bok === 'z1' || bok === 'z0') return gladki(MOSIADZ);
    const lustro = bok === 'y0' || bok === 'x1';
    return (s, t, k) => {
      const x = (lustro ? 2 * Z - s : s) - Z, y = t - Z, d = Math.hypot(x, y);
      if (d > 8.2) return MOSIADZ[k5(k + (Math.max(Math.abs(x), Math.abs(y)) > Z - 1.1 ? 1 : 0))];
      if (d > 7.2) return INK;
      const reka = (a: number, dl: number, gr: number) => { const q = x * Math.sin(a) + y * Math.cos(a), b = Math.abs(x * Math.cos(a) - y * Math.sin(a)); return q > -1 && q < dl && b < gr; };
      if (reka(hh, 3.8, 0.8)) return CZERWIEN[2];
      if (reka(mm, 6, 0.62)) return INK;
      if (d > 5.6 && Math.min(Math.abs(x), Math.abs(y)) < 0.6) return INK;
      return BIEL[k5(k + 1)];
    };
  });
  const z1 = z0 + 2 * Z, R = Z + 1.5, polacW = wzorDachu(w.pokrycie, Math.hypot(R, 5), snieg);
  // Daszek zegara kryty tym samym co wiata, z mosiężnym brzegiem.
  const polac: Wzor = (_s, _t, k, p) => { const [pu, pv] = [p[0] * Math.cos(kat) + p[1] * Math.sin(kat), p[1] * Math.cos(kat) - p[0] * Math.sin(kat)], m = Math.max(Math.abs(pu), Math.abs(pv)); return m > R - 1.6 && snieg <= 0 ? MOSIADZ[k5(k)] : polacW((Math.abs(pu) > Math.abs(pv) ? pv : pu) + 60, m, k, p) ?? DREWNO[k5(k)]; };
  for (const [a, b] of [[[-R, R], [R, R]], [[R, -R], [-R, -R]], [[R, R], [R, -R]], [[-R, -R], [-R, R]]]) st.plat(st.p(0, 0, z1 + 5), st.p(a[0], a[1], z1), st.p(b[0], b[1], z1), polac, true);

  // Znak na trzpieniu: tarcza o średnicy 25 obraca się wokół pionowej osi słupa.
  const RZ = 12.5, zz = z1 + 7 + RZ, zn = new Uklad(kat + obr);
  st.walec(0, 0, z1 + 3, z1 + 8, 1.7, 1.4, gladki(MOSIADZ), null, 8);
  for (const z of [1, -1]) zn.plat(zn.p(-z * RZ, z, zz - RZ), zn.p(z * RZ, z, zz - RZ), zn.p(-z * RZ, z, zz + RZ), (s, t, k) => {
    const x = s - RZ, y = t - RZ, d = Math.hypot(x, y);
    if (d > RZ) return null;
    if (d > RZ - 1.5) return BIEL[k5(k + 1)];
    if (d < 1.9) return MOSIADZ[k5(k + 1)];
    if (d > 7.2 && d < 9.4) return BIEL[k5(k + 1)];
    if (d < 7 && Math.min(Math.abs(x), Math.abs(y)) < 0.8) return BIEL[k5(k + 1)];
    return (y > -x * 0.35 ? CZERWIEN : BLEKIT)[k5(k)];
  });
  zn.b.walec(zn.p(0, -1, zz), zn.p(0, 2, 0), RZ, RZ, 24, gladki(MOSIADZ), null, null);
  zn.walec(0, 0, zz + RZ - 0.5, zz + RZ + 2.5, 1.6, 0.8, gladki(MOSIADZ), gladki(MOSIADZ), 6);

  if (w.naped !== 'prosty') {
    // Koronka pod znakiem i wał wzdłuż słupa: widać, skąd idzie ruch.
    const zebow = 12;
    st.walec(0, 0, z1 + 4.6, z1 + 6.6, 6, 6, (s, _t, k) => ((s / (2 * Math.PI * 6)) * zebow + faza * zebow / 2 + zebow) % 1 < 0.5 ? MOSIADZ[k5(k + 1)] : MOSIADZ[0], (_s, _t, k, p) => (Math.hypot(p[0], p[1]) > 4.4 ? MOSIADZ[k5(k)] : MOSIADZ[k5(k - 1)]), 18);
    const wu = -strona * (Z + 2.2);
    drazek(st, st.p(wu, 0, 29), st.p(wu, 0, z1 + 5), 1, ZELAZO);
    drazek(st, st.p(wu, 0, 29), st.p(0, 0, 29), 1, ZELAZO);
    zebatka(st, wu, 0, z1 + 5, 3.4, 6, -faza * 6, MIEDZ);
    st.walec(wu, 0, 27.5, 30.5, 2, 2, gladki(MOSIADZ), gladki(MOSIADZ), 8);
  }
  if (w.naped === 'zebatki') {
    for (const v of [4, -4]) {
      zebatka(st, 0, v, 29, 9, 10, faza * 2, MOSIADZ);
      zebatka(st, strona * 9, v + Math.sign(v) * 0.4, 18, 5, 6, -faza * 2 + 0.3, MIEDZ);
    }
    // Obciążniki na łańcuchu, jak w starym zegarze: jeden w górę, drugi w dół.
    for (const [u, f] of [[-4.5, faza], [4.5, 1 - faza]] as const) {
      const z = 9 + 5 * (0.5 - 0.5 * Math.cos(f * 2 * Math.PI + (u > 0 ? Math.PI : 0)));
      drazek(st, st.p(u, 2.5, z), st.p(u, 2.5, 29), 0.5, ZELAZO);
      st.walec(u, 2.5, z - 4, z, 1.7, 1.7, gladki(MIEDZ), gladki(MIEDZ), 8);
    }
  } else if (w.naped === 'para') {
    // Miedziany kociołek z kominkiem, tłok i koło zamachowe na wale.
    const [ku, kv, kh] = KOMIN_SLUPA, bu = strona * ku;
    st.walec(bu, kv, 1, 4, 4.6, 5.4, gladki(ZELAZO), null, 14);
    st.walec(bu, kv, 4, 15, 5.4, 5.4, (_s, t, k) => (t < 1.4 || t > 9.4 ? MOSIADZ[k5(k + 1)] : MIEDZ[k5(k + 1)]), null, 14);
    st.walec(bu, kv, 15, 19, 5.4, 1.8, gladki(MIEDZ), null, 14);
    st.walec(bu, kv, 18, kh, 1.7, 1.7, (_s, t, k) => (t > 9 ? MOSIADZ[k5(k + 1)] : MIEDZ[k5(k)]), (_s, _t, k) => ZELAZO[k5(k - 2)], 8);
    st.plat(st.p(bu - 2.5, kv + 5.6, 5), st.p(bu + 2.5, kv + 5.6, 5), st.p(bu - 2.5, kv + 5.6, 9), (s, t) => (s < 0.8 || s > 4.2 ? ZELAZO[1] : ZAR[Math.floor(szum(s + faza * 18, t, 79) * 3)]));
    drazek(st, st.p(bu, kv, 12), st.p(0, 3, 12), 1.1, MIEDZ);
    const a = faza * 2 * Math.PI, KZ = 31, pu = -strona * 3.4 * Math.cos(a), pz = KZ + 3.4 * Math.sin(a), tz = pz - 14;
    for (const v of [4, -4]) {
      const s = Math.sign(v);
      st.plat(st.p(-8, v, KZ - 8), st.p(8, v, KZ - 8), st.p(-8, v, KZ + 8), (x0, y0, k) => {
        const x = x0 - 8, y = y0 - 8, d = Math.hypot(x, y);
        if (d > 8) return null;
        if (d > 5.8) return CZERWIEN[k5(k + (d > 7 ? 1 : 0))];
        if (d < 1.8) return MOSIADZ[k5(k + 1)];
        const q = (((Math.atan2(y, x) + a) / Math.PI) * 2.5 + 10) % 1, g = 0.9 / d;
        return q < g || q > 1 - g ? CZERWIEN[k5(k)] : null;
      });
      st.walec(0, v, 8, 14, 2.4, 2.4, (_s, t, k) => (t < 1 || t > 5 ? MOSIADZ[k5(k + 1)] : ZELAZO[k5(k + 1)]), gladki(MOSIADZ), 10);
      drazek(st, st.p(0, v + s * 0.6, 12), st.p(0, v + s * 0.6, tz), 0.8, BLACHA);
      drazek(st, st.p(0, v + s * 0.8, tz), st.p(pu, v + s * 0.8, pz), 0.9, BLACHA);
    }
  }
  return [...st.b.sciany, ...zn.b.sciany];
}
/** Słup w rzucie wiaty: `faza` 0..1 = pół obrotu znaku, `strona` ±1 = po której stronie wiaty stoi (kociołek na zewnątrz). */
export function obrazSlupa(w: Wariant, kat: number, faza: number, godz: number, min: number, strona: 1 | -1 = 1, snieg = 0): WarstwaObrazu {
  const img = new ImageData(SLUP.w, SLUP.h);
  wpisz(img, 0, SLUP.w, SLUP.h, rasteruj(brylaSlupa(w, kat, faza, godz, min, strona, snieg), SLUP.w, SLUP.h, SLUP.ox, SLUP.oy));
  return { img, ox: SLUP.ox, oy: SLUP.oy };
}
