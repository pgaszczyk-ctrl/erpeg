import { formatCzasKrotki, formatCzasPodrozy } from '../czasPodrozy';
import { tr, tx } from '../i18n';
import type { GameScene } from '../scenes/GameScene';
import { PX_PER_M, type Place } from '../map/CityMap';
import { FOG_CELL } from '../map/Fog';
import { naEkranie } from '../obrot';
import { session } from '../quests';
import { worldInfo, mapName, cachedMap } from '../travel';
import { worldOrigin } from '../map/world';
import { SKALE_MAPY, KRAJ_WIDOK, POZNANE_KRATKA_KM, MAPA_PODROZNIKA, WLASNE_MIEJSCA } from '../content/mapa';
import { przepisane, IKONA_HUBA, type Hub } from '../huby';
import { WARSTWY, wlaczone, przelacz, waznosc, nazwaRodzaju, type Warstwa, type Widoczek } from './mapa/warstwy';
import { ikona, ikonaHtml, IKONA_W, IKONA_H } from './mapa/ikony';
import { Zajete, nazwyUlic } from './mapa/etykiety';
import { PAPIER, NOC, type Paleta } from './mapa/paleta';
import { nocnaMapa } from '../content/slonce';
import { rysujMiasto, uliceWidoku, type Widok } from './mapa/miasto';
import { kadr, naEkran, zEkranu, rysujPodklad, nazwyWidoku, zero, type Kadr } from './mapa/podklad';
import { zakryjWedlugMgly, zakryjWedlugPunktow } from './mapa/nieznane';
import './mapa/mapa.css';

// The map screen (owner, 23 Dec 2026: „do przerobienia całkowicie, każdy poziom jest nieczytelny”). It fills the whole
// window; three levels (content/mapa.ts SKALE_MAPY): the district, the region, the world. Every level shows only what the
// hero knows: places he has been to and what he copied from somebody's map; the rest is a grey sheet with idle sketches (mapa/nieznane.ts). The switches at
// the side turn the kinds of places on and off and are the legend too (each level remembers its own, the world has none).
// Icons standing in one spot merge into one with a number; names never cover icons or each other. Drag to move, pinch /
// wheel / the bar to change the level, tap an icon for its card, tap an empty spot to put your own star there.
// Opened with the map button or M; the world sleeps meanwhile (UIScene.openMap).

type Wlasne = (typeof session.wlasneMiejsca)[number];

/** Something that can be tapped: a place, a hub, the player's own mark, a quest, the parked vehicle. */
interface Znacznik {
  x: number; y: number; // canvas px
  ikona: string; nazwa: string; opis: string; waga: number;
  kolor?: string; // a quest's ring
  hub?: Hub;
  cel?: { nazwa: string; x: number; y: number }; // where „Prowadź” leads (map px)
  wlasne?: Wlasne;
  zadanie?: string; // a taken quest's id: it has its own arrow
}

let open: HTMLDivElement | null = null;
let zoom = 0;
let huby: Hub[] = [];
/** What stands where after the last drawing: groups of markers, and the hubs alone (browser tests). */
let grupy: { x: number; y: number; x0: number; y0: number; m: Znacznik[] }[] = [];
let opisane: string[] = [];
const hubyNaMapie = () => grupy.flatMap((g) => g.m.filter((m) => m.hub).map((m) => ({ x: g.x, y: g.y, h: m.hub! })));
const okno = window as unknown as Record<string, unknown>;
okno.__mm = () => hubyNaMapie().map((i) => ({ x: i.x, y: i.y, nazwa: i.h.nazwa }));
okno.__mmKinds = () => [...new Set(hubyNaMapie().map((i) => i.h.rodzaj))];
okno.__mmStan = () => ({ poziom: SKALE_MAPY[zoom].id, nazwy: opisane, grupy: grupy.map((g) => ({ x: g.x, y: g.y, ikony: g.m.map((m) => m.ikona), nazwy: g.m.map((m) => m.nazwa) })), ms: czasRysowania });
let czasRysowania = 0;

export const isMinimapOpen = () => !!open;

/** Called once when the map screen closes (the world goes on). */
let closed: (() => void) | null = null;
let sprzatanie: (() => void) | null = null;

export function closeMinimap() {
  if (!open) return;
  sprzatanie?.();
  sprzatanie = null;
  open.remove();
  open = null;
  const c = closed;
  closed = null;
  c?.();
}

export function toggleMinimap(game: GameScene, onClose?: () => void, questId?: string) {
  if (open) return closeMinimap();
  closed = onClose ?? null;
  showMinimap(game, questId);
}

/** Paper by day; dark from an hour after sunset where the hero stands until sunrise (owner, 23 Dec 2026). */
const paleta = (lat: number, lon: number): Paleta => (nocnaMapa(lat, lon) ? NOC : PAPIER);

function el<K extends keyof HTMLElementTagNameMap>(tag: K, klasa: string, tekst = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = klasa;
  if (tekst) e.textContent = tekst;
  return e;
}

function guzik(klasa: string, tekst: string, fn: () => void) {
  const b = el('button', klasa, tekst);
  b.type = 'button';
  b.onclick = (e) => { e.stopPropagation(); fn(); };
  return b;
}

function showMinimap(game: GameScene, questId?: string) {
  // Land seen past the sector's edge goes to the neighbours' fog first (session.fogs), so „known” is complete.
  if (!game.city.loch) game.keepFog();
  knownCache.clear();
  const city = game.city, hero = game.player;
  // Underground there is no city, region or world to show.
  const poziomy = city.loch ? SKALE_MAPY.slice(0, 1) : SKALE_MAPY;
  zoom = Math.min(zoom, poziomy.length - 1);
  const tu = city.toLatLon(hero.x, hero.y), p = paleta(tu.lat, tu.lon);
  huby = city.loch ? [] : przepisane(game.mapyPodroznika(), tu);
  /** The level with switches, or null (the world). */
  const widoczek = (): Widoczek | null => (poziomy[zoom].id === 'swiat' ? null : poziomy[zoom].id as Widoczek);
  const dzielnica = () => poziomy[zoom].id === 'dzielnica';

  const root = el('div', p === NOC ? 'mm-noc' : '');
  root.id = 'minimap';
  const pole = el('div', 'mm-pole'), canvas = document.createElement('canvas'), panel = el('div', 'mm-panel');
  pole.append(canvas);
  root.append(pole, panel);
  /** The middle of the view, map px. */
  let c = { x: hero.x, y: hero.y };
  const goal = questId ? game.activeQuests().find((q) => q.id === questId && q.pos) : undefined;
  if (goal?.pos) { zoom = 0; c = { ...goal.pos }; }

  // Where am I: the street and the town.
  const tabliczka = el('div', 'mm-gdzie');
  const ulica = city.loch ? null : city.streetNear(hero.x, hero.y, 60 * PX_PER_M);
  const miasto = mapName(city.id);
  const nieznane = miasto === 'Daleko';
  tabliczka.append(el('b', '', ulica ?? (nieznane ? tx('Nieznana okolica', 'Unknown area') : miasto)));
  if (ulica) tabliczka.append(el('span', '', nieznane ? tx('Jesteś tutaj', 'You are here') : miasto));

  // The levels.
  const bar = el('div', 'mm-bar');
  const minus = guzik('mm-krok', '−', () => ustaw(zoom + 1));
  const plus = guzik('mm-krok', '+', () => ustaw(zoom - 1));
  minus.dataset.mmKrok = 'minus';
  plus.dataset.mmKrok = 'plus';
  minus.setAttribute('aria-label', tx('Oddal mapę', 'Zoom out'));
  plus.setAttribute('aria-label', tx('Przybliż mapę', 'Zoom in'));
  const segmenty = poziomy.map((s, i) => {
    const b = guzik('mm-poziom', tr(s.nazwa), () => ustaw(i));
    b.dataset.mm = String(i);
    return b;
  });
  bar.append(plus, ...segmenty, minus);
  const doMnie = guzik('mm-domnie', tx('◎ Do mnie', '◎ To me'), () => { c = { x: hero.x, y: hero.y }; draw(); });
  pole.append(tabliczka, bar, doMnie);

  // The switches = the legend.
  const zamknij = guzik('mm-zamknij', tx('Zamknij', 'Close'), closeMinimap);
  zamknij.dataset.mmZamknij = '1';
  const lista = el('div', 'mm-warstwy');
  const przelaczniki = WARSTWY.filter((w) => !city.loch || w.id !== 'wlasne').map((w) => {
    const b = guzik('mm-warstwa', '', () => { przelacz(widoczek()!, w.id); odswiezPanel(); draw(); });
    b.dataset.warstwa = w.id;
    b.append(ikonaHtml(w.ikona), el('span', '', w.nazwa()));
    lista.append(b);
    return { w, b };
  });
  const podpowiedz = el('p', 'mm-podpowiedz');
  panel.append(zamknij, lista, podpowiedz);
  const odswiezPanel = () => {
    const v = widoczek();
    lista.hidden = !v;
    root.classList.toggle('mm-bez', !v);
    if (v) for (const { w, b } of przelaczniki) b.setAttribute('aria-pressed', String(wlaczone(v).has(w.id)));
    podpowiedz.textContent = city.loch ? ''
      : v === 'okolica' && !game.mamMapePodroznika() ? tx('Dworce i porty tej okolicy przepiszesz z mapy woźnicy, kapitana portu albo bibliotekarki.', 'Copy this area’s stations and ports from the map of a coachman, a harbour captain or a librarian.')
        : tx('Dotknij mapy, żeby dodać własne miejsce.', 'Tap the map to add your own place.');
  };

  const ustaw = (z: number) => {
    zoom = Math.max(0, Math.min(poziomy.length - 1, z));
    zamknijKarte();
    segmenty.forEach((b, i) => b.setAttribute('aria-pressed', String(i === zoom)));
    plus.disabled = zoom === 0;
    minus.disabled = zoom === poziomy.length - 1;
    odswiezPanel();
    draw();
  };

  // Said once on this device: first why times, not km (owner, 30 Nov 2026), at the next opening the own places.
  try {
    const raz = [
      ['exp-czas-wyjasniony', tx('Odległości pokazujemy jako czas drogi. Bohater porusza się szybko jak samochód – prawdziwy spacer trwałby kilkanaście razy dłużej.',
        'Distances are shown as travel time. The hero moves as fast as a car – a real walk would take over ten times longer.')],
      ...(city.loch ? [] : [['exp-mapa-wlasne-rada', tx('⭐ Dotknij mapy, żeby zaznaczyć na niej własne miejsce.', '⭐ Tap the map to mark a place of your own on it.')]]),
    ].find(([k]) => !localStorage.getItem(k));
    if (raz) {
      localStorage.setItem(raz[0], '1');
      const rada = el('div', 'mm-rada', raz[1]);
      pole.append(rada);
      rada.addEventListener('click', () => rada.remove());
      setTimeout(() => rada.remove(), 8000);
    }
  } catch { /* private mode */ }
  document.body.append(root);
  open = root;

  // ---------------------------------------------------------------- drawing
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let geo: Kadr | null = null; // the wide views' frame (null = the district)
  let skala = 1; // canvas px per map px
  let czeka = 0;
  const palce = new Map<number, { x: number; y: number }>();
  let ruch = 0; // how far the finger went, CSS px
  /** Things arrive (tiles, icons) and fingers move: at most one drawing per frame. */
  let ostatni = 0; // when the last full drawing ended
  let zdjecie: HTMLCanvasElement | null = null, przesun = { x: 0, y: 0 };
  /** While dragging: the last picture moved along with the finger, a full drawing only now and then. */
  const przesuwaj = () => {
    if (czasRysowania < 14 || performance.now() - ostatni > Math.max(150, czasRysowania * 4)) return draw();
    if (!zdjecie) {
      zdjecie = document.createElement('canvas');
      zdjecie.width = canvas.width;
      zdjecie.height = canvas.height;
      zdjecie.getContext('2d')!.drawImage(canvas, 0, 0);
    }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = p.mgla;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(zdjecie, Math.round(przesun.x), Math.round(przesun.y));
  };
  const zaraz = () => {
    if (!czeka) czeka = requestAnimationFrame(() => { czeka = 0; if (open === root) (palce.size === 1 && ruch ? przesuwaj : draw)(); });
  };
  let nowe: Wlasne | null = null;
  const draw = () => {
    const t0 = performance.now();
    zdjecie = null;
    przesun = { x: 0, y: 0 };
    const W = Math.max(1, Math.round(pole.clientWidth * dpr)), H = Math.max(1, Math.round(pole.clientHeight * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const sk = poziomy[zoom];
    const ctx = canvas.getContext('2d')!;
    const zajete = new Zajete();
    // The plates over the map: no name or icon hides under them.
    for (const n of [tabliczka, bar, doMnie]) {
      if (n.offsetParent) zajete.dodaj((n.offsetLeft - 4) * dpr, (n.offsetTop - 4) * dpr, (n.offsetLeft + n.offsetWidth + 4) * dpr, (n.offsetTop + n.offsetHeight + 4) * dpr);
    }
    zajete.dodaj(0, H - 36 * dpr, 96 * dpr, H); // the scale bar
    doMnie.hidden = Math.hypot(c.x - hero.x, c.y - hero.y) < 1;
    let toS: (x: number, y: number) => readonly [number, number];
    opisane = [];
    if (sk.ulice) {
      geo = null;
      skala = Math.min(W, H) / (2 * sk.km * 1000 * PX_PER_M);
      const w: Widok = { W, H, dpr, s: skala, x0: c.x - W / 2 / skala, y0: c.y - H / 2 / skala, x1: c.x + W / 2 / skala, y1: c.y + H / 2 / skala };
      toS = (x, y) => [(x - w.x0) * skala, (y - w.y0) * skala];
      rysujMiasto(ctx, city, w, p);
      const znane = (x: number, y: number) => game.explored.hasCell(Math.floor((w.x0 + x / skala) / FOG_CELL), Math.floor((w.y0 + y / skala) / FOG_CELL));
      zakryjWedlugMgly(ctx, W, H, dpr, p, znane, -w.x0 * skala, -w.y0 * skala);
      const zebrane = zbierz(W, H, toS, zajete);
      const px = 14.5 * dpr;
      // The streets' names first – they say where I am, so icons make room for them.
      opisane = nazwyUlic(ctx, W, H, uliceWidoku(city, w, sk.ulice), zajete, {
        rozmiar: () => px, kroj: () => `${px}px 'Jersey Exp', sans-serif`, kolor: p.napis, obwodka: p.obwodka, coIle: 520 * dpr,
      }, znane);
      znaczniki(ctx, H, zebrane, zajete);
      if (!city.ready(w)) {
        const z = zoom;
        city.ensure(c.x, c.y, Math.hypot(W, H) / 2 / skala).then(() => { if (z === zoom) zaraz(); }, () => {});
      }
    } else {
      const ll = city.toLatLon(c.x, c.y);
      const k = geo = kadr(W, H, ll.lat, ll.lon, sk.id === 'swiat' ? promienSwiata(game) : sk.km);
      skala = (naEkran(k, ll.lat, city.toLatLon(c.x + 1000, c.y).lon)[0] - W / 2) / 1000;
      toS = (x, y) => { const q = city.toLatLon(x, y); return naEkran(k, q.lat, q.lon); };
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = p.teren;
      ctx.fillRect(0, 0, W, H);
      rysujPodklad(ctx, k, dpr, p, zaraz, sk.id !== 'swiat');
      const znam = znaneMiejsca(game, POZNANE_KRATKA_KM[sk.id as 'okolica' | 'swiat']);
      const kmPx = k.skala / (40075 * Math.cos((ll.lat * Math.PI) / 180));
      zakryjWedlugPunktow(ctx, W, H, dpr, p, znam.map((q) => naEkran(k, q.lat, q.lon)), Math.max((sk.odkrywaPx ?? 0) * dpr, (sk.odkrywaKm ?? 0) * kmPx), ...zero(k));
      // The few known towns' names first; the icons step off them.
      const zebrane = zbierz(W, H, toS, zajete);
      nazwyMiejsc(ctx, k, sk.nazwy ?? 0, sk.id, zajete, znam);
      znaczniki(ctx, H, zebrane, zajete);
    }
    if (nowe) szpilka(ctx, toS);
    bohater(ctx, W, H, toS);
    podzialka(ctx, H);
    ostatni = performance.now();
    czasRysowania = Math.round(ostatni - t0);
  };

  /** The spot just tapped, waiting for its name. */
  const szpilka = (ctx: CanvasRenderingContext2D, toS: (x: number, y: number) => readonly [number, number]) => {
    const q = city.fromLatLon(nowe!.lat, nowe!.lon), [x, y] = toS(q.x, q.y);
    for (const [kolor, g] of [['#1e1a24', 7], ['#f7c531', 3.5]] as const) {
      ctx.strokeStyle = kolor;
      ctx.lineWidth = g * dpr;
      ctx.beginPath();
      ctx.arc(x, y, 9 * dpr, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  /** Everything with an icon, the most important first. The hero's spot and the markers at the edge are taken at once. */
  const zbierz = (W: number, H: number, toS: (x: number, y: number) => readonly [number, number], zajete: Zajete) => {
    const [bhx, bhy] = toS(hero.x, hero.y);
    zajete.dodaj(bhx - 16 * dpr, bhy - 16 * dpr, bhx + 16 * dpr, bhy + 16 * dpr);
    const v = widoczek(), widac = (id: Warstwa) => (v ? wlaczone(v).has(id) : id === 'wlasne');
    const odkryte = (x: number, y: number) => game.explored.hasCell(Math.floor(x / FOG_CELL), Math.floor(y / FOG_CELL));
    const wszystkie: Znacznik[] = [];
    const drogaM = (x: number, y: number) => formatCzasPodrozy(Math.hypot(x - hero.x, y - hero.y) / PX_PER_M);
    const wKadrze = (x: number, y: number, m = 0) => x > m && y > m && x < W - m && y < H - m;
    const naBrzegu: { x: number; y: number; a: number; m: Znacznik; tekst: string }[] = [];
    const brzeg = (x: number, y: number, m: Znacznik, tekst: string) => {
      const mg = 22 * dpr, dol = 88 * dpr;
      const dx = x - W / 2, dy = y - H / 2;
      const f = Math.min((W / 2 - mg) / Math.max(1, Math.abs(dx)), (dy > 0 ? H / 2 - dol : H / 2 - mg) / Math.max(1, Math.abs(dy)));
      const bx = W / 2 + dx * f;
      let by = H / 2 + dy * f;
      // Not under the plate with the street's name.
      const pod = (tabliczka.offsetTop + tabliczka.offsetHeight + 28) * dpr;
      if (bx < (tabliczka.offsetLeft + tabliczka.offsetWidth + 20) * dpr && by < pod) by = pod;
      naBrzegu.push({ x: bx, y: by, a: Math.atan2(dy, dx), m, tekst });
    };
    // Quests: those taken always show, those to take with their switch.
    for (const q of poziomy[zoom].id === 'swiat' ? [] : game.activeQuests()) {
      if (!q.pos) continue;
      const [x, y] = toS(q.pos.x, q.pos.y);
      const m: Znacznik = { x, y, ikona: 'zadanie', nazwa: q.title, opis: `${q.text} · ${drogaM(q.pos.x, q.pos.y)}`, waga: -10, kolor: q.color, zadanie: q.id };
      if (wKadrze(x, y, 14 * dpr)) wszystkie.push(m);
      else brzeg(x, y, m, formatCzasKrotki(Math.hypot(q.pos.x - hero.x, q.pos.y - hero.y) / PX_PER_M));
    }
    if (widac('zadania')) for (const q of game.missionMarkers()) {
      if (!odkryte(q.x, q.y)) continue;
      const [x, y] = toS(q.x, q.y);
      wszystkie.push({ x, y, ikona: 'zadanie', nazwa: tx('Ktoś ma dla ciebie zadanie', 'Someone has a quest for you'), opis: drogaM(q.x, q.y), waga: -5, cel: { nazwa: tx('Zadanie', 'Quest'), x: q.x, y: q.y } });
    }
    const auto = game.parking;
    if (auto && dzielnica()) {
      const [x, y] = toS(auto.x, auto.y);
      wszystkie.push({ x, y, ikona: 'parking', nazwa: tx('Twój zaparkowany pojazd', 'Your parked vehicle'), opis: drogaM(auto.x, auto.y), waga: -8, cel: { nazwa: tx('Zaparkowany pojazd', 'Parked vehicle'), x: auto.x, y: auto.y } });
    }
    if (widac('wlasne') && !city.loch) for (const w of session.wlasneMiejsca) {
      const q = city.fromLatLon(w.lat, w.lon), [x, y] = toS(q.x, q.y);
      if (wKadrze(x, y)) wszystkie.push({ x, y, ikona: 'wlasne', nazwa: w.n, opis: `${tx('Własne miejsce', 'My place')} · ${drogaM(q.x, q.y)}`, waga: -7, cel: { nazwa: w.n, x: q.x, y: q.y }, wlasne: w });
    }
    // The hubs copied from a coachman's map (kept in the save); out of view on the close levels: at the edge.
    const guided = game.drogaDo();
    if (widac('podroz') || (guided && v)) for (const h of dzielnica() ? huby : [...huby, ...odwiedzoneDworce(huby, tu)]) {
      const prowadzi = guided?.nazwa === h.nazwa && guided.lat === h.lat;
      if (!prowadzi && !widac('podroz')) continue;
      const q = city.fromLatLon(h.lat, h.lon), [x, y] = toS(q.x, q.y);
      const m: Znacznik = { x, y, ikona: h.rodzaj === 'port' ? 'port' : 'station', nazwa: h.nazwa, opis: `${rodzajHuba(h)} · ${formatCzasPodrozy(h.km * 1000)}`, waga: prowadzi ? -9 : -2, hub: h, kolor: prowadzi ? MAPA_PODROZNIKA.kolor : undefined };
      if (wKadrze(x, y, 14 * dpr)) wszystkie.push(m);
      else if (dzielnica() && h.km <= MAPA_PODROZNIKA.promienKm * 1.2) brzeg(x, y, m, formatCzasKrotki(h.km * 1000));
    }
    // Places, only where already explored.
    const warstwa = new Map<Place['kind'], Warstwa>();
    for (const w of WARSTWY) for (const r of w.rodzaje) if (widac(w.id)) warstwa.set(r, w.id);
    if (warstwa.size) for (const m of city.places) {
      if (!warstwa.has(m.kind) || m.id.includes('#')) continue;
      const [x, y] = toS(m.door.x, m.door.y);
      if (!wKadrze(x, y) || !odkryte(m.door.x, m.door.y)) continue;
      if (m.kind === 'station' && wszystkie.some((q) => q.hub && Math.hypot(q.x - x, q.y - y) < 260 * PX_PER_M * skala && q.nazwa === m.name)) continue;
      wszystkie.push({ x, y, ikona: m.kind, nazwa: m.name || nazwaRodzaju(m.kind), opis: `${nazwaRodzaju(m.kind)} · ${drogaM(m.door.x, m.door.y)}`, waga: waznosc(m.kind), cel: { nazwa: m.name || nazwaRodzaju(m.kind), x: m.door.x, y: m.door.y } });
    }
    wszystkie.sort((a, b) => a.waga - b.waga);
    // The edge: markers touching each other become one (quests and own places apart from the rest).
    const { iw, ih } = wymiar();
    const brzegi: { x: number; y: number; a: number; m: Znacznik[]; tekst: string }[] = [];
    for (const b of naBrzegu) {
      const g = brzegi.find((q) => osobne(q.m[0]) === osobne(b.m) && Math.abs(q.x - b.x) < iw * 1.6 && Math.abs(q.y - b.y) < ih * 2);
      if (g) { g.m.push(b.m); continue; }
      let x = b.x;
      for (const q of brzegi) if (Math.abs(q.x - x) < iw * 1.6 && Math.abs(q.y - b.y) < ih * 2) x = q.x + (x < W / 2 ? 1 : -1) * iw * 2;
      brzegi.push({ ...b, x, m: [b.m] });
      zajete.dodaj(x - iw, b.y - ih * 1.7, x + iw, b.y + ih * 1.7);
    }
    return { wszystkie, brzegi };
  };

  const osobne = (q: Znacznik) => (q.ikona === 'zadanie' || q.ikona === 'wlasne' ? q.ikona : '');
  const wymiar = () => {
    const k = dzielnica() ? 1.05 : 1.2;
    return { iw: Math.round(IKONA_W * k) * dpr, ih: Math.round(IKONA_H * k) * dpr };
  };
  /** Shifts tried, in icons, the nearest first. */
  const przesuniecia = [-1.6, -1.1, -0.6, 0, 0.6, 1.1, 1.6].flatMap((x) => [-1.6, -1.1, -0.6, 0, 0.6, 1.1, 1.6].map((y) => [x, y])).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));

  /** Draws the icons: what stands close together is one icon with a number; an icon steps off a street's name. */
  const znaczniki = (ctx: CanvasRenderingContext2D, H: number, { wszystkie, brzegi }: ReturnType<typeof zbierz>, zajete: Zajete) => {
    const { iw, ih } = wymiar();
    const lacz = dzielnica() ? 2 : 1.4; // how near (in icons) two places become one
    const kol: typeof grupy = [];
    for (const m of wszystkie) {
      const tych = kol.filter((q) => osobne(q.m[0]) === osobne(m));
      const g = tych.find((q) => Math.abs(q.x0 - m.x) < iw * lacz && Math.abs(q.y0 - m.y) < ih * lacz);
      if (g) { g.m.push(m); continue; }
      const wolne = przesuniecia.find(([dx, dy]) => { const x = m.x + dx * iw, y = m.y + dy * ih; return zajete.wolne(x - iw * 0.55, y - ih * 0.6, x + iw * 0.65, y + ih * 0.55); });
      // Nowhere to stand: with the nearest neighbour, unless it is far (then it stays where it belongs).
      const sasiad = wolne ? undefined : tych.map((q) => ({ q, d: Math.hypot(q.x0 - m.x, q.y0 - m.y) })).filter((q) => q.d < iw * 4).sort((a, b) => a.d - b.d)[0];
      if (sasiad) { sasiad.q.m.push(m); continue; }
      const [dx, dy] = wolne ?? [0, 0], x = m.x + dx * iw, y = m.y + dy * ih;
      zajete.dodaj(x - iw * 0.55, y - ih * 0.6, x + iw * 0.65, y + ih * 0.55);
      kol.push({ x, y, x0: m.x, y0: m.y, m: [m] });
    }
    for (const b of brzegi) {
      kol.push({ x: b.x, y: b.y, x0: b.x, y0: b.y, m: b.m });
      const kolor = b.m[0].kolor;
      ctx.fillStyle = kolor ?? p.napis;
      ctx.strokeStyle = '#1e1a24';
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      const d = kolor ? 1.12 : 0.86;
      const strz = (f: number, a: number) => [b.x + Math.cos(b.a + a) * f * iw, b.y + Math.sin(b.a + a) * f * iw] as const;
      ctx.moveTo(...strz(d, 0));
      ctx.lineTo(...strz(d - 0.24, 0.36));
      ctx.lineTo(...strz(d - 0.24, -0.36));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      napis(ctx, b.tekst, b.x, b.y + (b.y > H * 0.7 ? -1 : 1) * ih * (kolor ? 1.3 : 0.95), 13, p.napis);
    }
    grupy = kol;
    ctx.imageSmoothingEnabled = false;
    for (const g of [...kol].reverse()) {
      const pierwszy = g.m[0], kolor = g.m.find((m) => m.kolor)?.kolor;
      if (kolor) {
        const promien = pierwszy.waga === -10 && !brzegi.some((b) => b.m === g.m) ? game.goalRadius() * skala : 0;
        ctx.strokeStyle = '#1e1a24';
        ctx.lineWidth = 6 * dpr;
        ctx.beginPath();
        ctx.arc(g.x, g.y, Math.max(iw * 0.72, promien), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = kolor;
        ctx.lineWidth = 3.5 * dpr;
        ctx.stroke();
      }
      const obraz = ikona(pierwszy.ikona, zaraz);
      if (obraz) ctx.drawImage(obraz, Math.round(g.x - iw / 2), Math.round(g.y - ih / 2), iw, ih);
      if (g.m.length > 1) {
        const t = String(g.m.length), r = 8 * dpr, bx = g.x + iw * 0.46, by = g.y - ih * 0.46;
        ctx.font = `${13 * dpr}px 'Jersey Exp', sans-serif`;
        const sz = Math.max(r * 2, ctx.measureText(t).width + 8 * dpr);
        ctx.fillStyle = '#1e1a24';
        ctx.fillRect(bx - sz / 2, by - r, sz, r * 2);
        ctx.fillStyle = '#f6e6c2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t, bx, by + dpr);
      }
    }
    ctx.imageSmoothingEnabled = true;
    // The own places always, the few hubs of the region: with their names.
    for (const g of kol) {
      const m = g.m[0].wlasne ? g.m[0] : dzielnica() ? undefined : g.m.find((q) => q.hub);
      if (m && zajete.zajmij(g.x, g.y + ih * 0.95, szerokosc(ctx, m.nazwa, 13), 14 * dpr)) napis(ctx, m.nazwa, g.x, g.y + ih * 0.95, 13, p.napis);
    }
  };

  const szerokosc = (ctx: CanvasRenderingContext2D, t: string, px: number) => {
    ctx.font = `${px * dpr}px 'Jersey Exp', sans-serif`;
    return ctx.measureText(t).width + 6 * dpr;
  };
  const napis = (ctx: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, kolor: string, gruby = false) => {
    ctx.font = `${gruby ? 'bold ' : ''}${px * dpr}px ${gruby ? "'Jersey Exp Gruby', " : ''}'Jersey Exp', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = p.obwodka;
    ctx.lineWidth = Math.max(3, px * 0.26) * dpr;
    ctx.strokeText(t, x, y);
    ctx.fillStyle = kolor;
    ctx.fillText(t, x, y);
  };

  /** Towns and villages by their size, only the known ones; gold dots where the hero has been. */
  const nazwyMiejsc = (ctx: CanvasRenderingContext2D, k: Kadr, dz: number, id: string, zajete: Zajete, znane: Punkt[]) => {
    const bylem = visitedPoints(game);
    for (const n of nazwyWidoku(k, dpr, dz, zaraz)) {
      if (n.typ === 'dzielnica' || (id === 'swiat' && n.typ === 'wies')) continue;
      // A town is known once the hero has seen any of it (its radius from its people, like the cannons' generator).
      const zasieg = 1.5 + 0.0095 * Math.sqrt(n.ludzie);
      if (!znane.some((q) => Math.abs(q.lat - n.lat) < 0.3 && kmBetween(q, n) <= zasieg)) continue;
      const [x, y] = naEkran(k, n.lat, n.lon);
      const t = n.nazwa;
      const px = n.typ === 'wies' ? 13 : n.ludzie >= 1e6 ? 19 : n.typ === 'miasto' ? 17 : 14;
      const w = szerokosc(ctx, t, px) * 1.06, h = px * 1.15 * dpr;
      if (x < w / 2 || y < h * 2 || x > k.W - w / 2 || y > k.H - h) continue;
      // Over its dot; when the hero stands in the middle of the town, over or under him.
      const pudlo = (q: number) => [x - w / 2 - 6 * dpr, q - h / 2 - 3 * dpr, x + w / 2 + 6 * dpr, q + h / 2 + 3 * dpr] as const;
      const ky = [y - h * 0.85, y - h * 0.6 - 22 * dpr, y + h * 0.6 + 22 * dpr].find((q) => zajete.wolne(...pudlo(q)));
      if (ky === undefined) continue;
      zajete.dodaj(...pudlo(ky));
      const bylo = bylem.some((q) => kmBetween(q, n) <= 12);
      ctx.fillStyle = bylo ? '#f7c531' : p.obwodka;
      ctx.strokeStyle = p === NOC ? '#fbf0d2' : '#1e1a24';
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.arc(x, y, (bylo ? 4.5 : 2.6) * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      napis(ctx, t, x, ky, px, p.napis, n.typ === 'miasto');
      opisane.push(n.nazwa);
    }
  };

  /** The hero: an arrow the way he faces, in a ring that can't be missed. */
  const bohater = (ctx: CanvasRenderingContext2D, W: number, H: number, toS: (x: number, y: number) => readonly [number, number]) => {
    const [x, y] = toS(hero.x, hero.y);
    if (x < 0 || y < 0 || x > W || y > H) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(228,59,68,.2)';
    ctx.beginPath();
    ctx.arc(0, 0, 19 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(Math.atan2(hero.facing.y, hero.facing.x));
    ctx.fillStyle = '#e43b44';
    ctx.strokeStyle = '#ffffff';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(13 * dpr, 0);
    ctx.lineTo(-8 * dpr, -9 * dpr);
    ctx.lineTo(-4 * dpr, 0);
    ctx.lineTo(-8 * dpr, 9 * dpr);
    ctx.closePath();
    ctx.strokeStyle = '#1e1a24';
    ctx.lineWidth = 7 * dpr;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4 * dpr;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  };

  /** The scale bar, labelled as time on foot. */
  const podzialka = (ctx: CanvasRenderingContext2D, H: number) => {
    const kmPx = geo ? geo.skala / (40075 * Math.cos((geo.lat * Math.PI) / 180)) : skala * 1000 * PX_PER_M;
    const km = [0.125, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].find((q) => q * kmPx > 44 * dpr) ?? 2000;
    const x = 14 * dpr, y = H - 14 * dpr, d = km * kmPx;
    for (const [kolor, g] of [[p.obwodka, 6], [p.napis, 2.5]] as const) {
      ctx.strokeStyle = kolor;
      ctx.lineWidth = g * dpr;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(x, y - 5 * dpr);
      ctx.lineTo(x, y);
      ctx.lineTo(x + d, y);
      ctx.lineTo(x + d, y - 5 * dpr);
      ctx.stroke();
    }
    const t = km === 0.125 ? '⅛ min' : km === 0.25 ? '¼ min' : km === 0.5 ? '½ min' : formatCzasKrotki(km * 1000);
    napis(ctx, t, x + Math.max(d / 2, 18 * dpr), y - 11 * dpr, 13, p.napis);
  };

  const zamknijKarte = () => {
    root.querySelector('.mm-karta')?.remove();
    if (nowe) { nowe = null; zaraz(); }
  };
  /** The card with a name for a new own place, or a new name for one already there. */
  const nazwij = (w: Wlasne) => {
    const stare = session.wlasneMiejsca.includes(w);
    zamknijKarte();
    const box = el('form', 'mm-karta mm-hub'), pole2 = el('input', 'm-input mm-nazwa');
    pole2.maxLength = WLASNE_MIEJSCA.nazwaZnakow;
    pole2.autocomplete = 'off';
    pole2.spellcheck = false;
    pole2.value = w.n || domyslnaNazwa();
    pole2.setAttribute('aria-label', tx('Nazwa miejsca', 'Name of the place'));
    // The game's own keys (M, Escape on the window) don't belong to the name.
    pole2.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
    const ok = el('button', 'mm-zapisz', stare ? tx('Zapisz', 'Save') : tx('⭐ Dodaj', '⭐ Add'));
    ok.type = 'submit';
    const row = el('div', 'mm-rzad');
    row.append(ok, guzik('', '✕', zamknijKarte));
    box.append(el('b', '', tx('Własne miejsce', 'My place')), pole2, row);
    box.onsubmit = (e) => {
      e.preventDefault();
      w.n = pole2.value.trim() || domyslnaNazwa();
      if (!stare) session.wlasneMiejsca.push(w);
      const v = widoczek();
      if (v && !wlaczone(v).has('wlasne')) { przelacz(v, 'wlasne'); odswiezPanel(); }
      game.zapiszWkrotce();
      zamknijKarte();
      zaraz();
    };
    pole.append(box);
    if (!stare) nowe = w;
    zaraz();
  };

  // ---------------------------------------------------------------- fingers and mouse
  let szczypta = 0;
  const wPolu = (e: { clientX: number; clientY: number }) => naEkranie(e.clientX, e.clientY);
  const rozstaw = () => { const [a, b] = [...palce.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', (e) => {
    if (!palce.size) ruch = 0;
    palce.set(e.pointerId, wPolu(e));
    canvas.setPointerCapture(e.pointerId);
    if (palce.size === 2) { szczypta = rozstaw(); ruch = 99; }
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    const bylo = palce.get(e.pointerId);
    if (!bylo) return;
    const q = wPolu(e);
    palce.set(e.pointerId, q);
    if (palce.size === 2) {
      const f = rozstaw() / (szczypta || 1);
      if (f > 1.4 || f < 0.7) { szczypta = rozstaw(); ustaw(zoom + (f > 1 ? -1 : 1)); }
      return;
    }
    const dx = (q.x - bylo.x) * dpr, dy = (q.y - bylo.y) * dpr;
    ruch += Math.hypot(dx, dy) / dpr;
    przesun = { x: przesun.x + dx, y: przesun.y + dy };
    if (geo) {
      const ll = zEkranu(geo, geo.W / 2 - dx, geo.H / 2 - dy);
      if (Math.abs(ll.lat) < 80) c = city.fromLatLon(ll.lat, ll.lon);
    } else c = { x: c.x - dx / skala, y: c.y - dy / skala };
    zaraz();
  });
  const koniec = (e: PointerEvent, tap: boolean) => {
    if (!palce.delete(e.pointerId)) return;
    if (ruch) zaraz();
    canvas.style.cursor = 'grab';
    if (!tap || palce.size || ruch > 8) return;
    const byla = root.querySelector('.mm-karta');
    zamknijKarte();
    const q = wPolu(e), x = q.x * dpr, y = q.y * dpr;
    const g = grupy.map((r) => ({ r, d: Math.hypot(r.x - x, r.y - y) })).filter((r) => r.d < 26 * dpr).sort((a, b) => a.d - b.d)[0];
    if (g) return karta(game, pole, g.r.m, zaraz, nazwij);
    // An empty spot: with a card open the tap only closes it, else a place of the player's own.
    if (byla || city.loch) return;
    const ll = geo ? zEkranu(geo, x, y) : city.toLatLon(c.x + (x - canvas.width / 2) / skala, c.y + (y - canvas.height / 2) / skala);
    if (session.wlasneMiejsca.length >= WLASNE_MIEJSCA.maks) return;
    nazwij({ n: '', lat: Math.round(ll.lat * 1e6) / 1e6, lon: Math.round(ll.lon * 1e6) / 1e6 });
  };
  canvas.addEventListener('pointerup', (e) => koniec(e, true));
  canvas.addEventListener('pointercancel', (e) => koniec(e, false));
  let kolko = 0;
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.timeStamp < kolko || Math.abs(e.deltaY) < 4) return;
    kolko = e.timeStamp + 260;
    ustaw(zoom + Math.sign(e.deltaY));
  }, { passive: false });

  // The screen changed size while the map is open (owner, 8 Nov 2026: an iPhone turned sideways kept the old size).
  const uloz = () => {
    // Not a media query: while the page is turned (src/obrot.ts) CSS still sees the upright screen.
    root.classList.toggle('mm-pion', window.innerWidth < window.innerHeight);
    root.classList.toggle('mm-maly', Math.min(window.innerWidth, window.innerHeight) < 560);
    zaraz();
  };
  const obs = new ResizeObserver(uloz);
  obs.observe(pole);
  window.addEventListener('resize', uloz);
  sprzatanie = () => { obs.disconnect(); window.removeEventListener('resize', uloz); };
  uloz();
  ustaw(zoom);
}

const rodzajHuba = (h: Hub) => ({
  kolej: tx('Dworzec kolejowy', 'Railway station'), autobus: tx('Dworzec autobusowy', 'Bus station'), port: tx('Port promowy', 'Ferry port'), armata: tx('Armata miejska', 'City cannon'),
  metro: tx('Właz metra (pinball)', 'Metro hatch (pinball)'), wylot: tx('Wylot z miasta', 'Way out of town'), cel: tx('Cel', 'Goal'),
})[h.rodzaj];

/** The card of a tapped icon; several places in one spot make a list first. */
function karta(game: GameScene, pole: HTMLElement, m: Znacznik[], redraw: () => void, nazwij: (w: Wlasne) => void) {
  pole.querySelector('.mm-karta')?.remove();
  const box = el('div', 'mm-karta mm-hub');
  const zamknij = () => box.remove();
  if (m.length > 1) {
    box.append(el('b', '', tx(`W tym miejscu: ${m.length}`, `Here: ${m.length}`)));
    const lista = el('div', 'mm-lista');
    for (const q of m) {
      const b = guzik('mm-pozycja', '', () => karta(game, pole, [q], redraw, nazwij));
      b.append(ikonaHtml(q.ikona), el('span', '', q.nazwa));
      lista.append(b);
    }
    box.append(lista, guzik('', tx('Zamknij', 'Close'), zamknij));
  } else {
    const q = m[0], guided = game.drogaDo();
    box.append(el('b', '', q.hub ? `${IKONA_HUBA[q.hub.rodzaj]} ${q.nazwa}` : q.nazwa), el('span', '', q.opis));
    const row = el('div', 'mm-rzad');
    const cel: Hub | null = q.hub ?? (q.cel ? { nazwa: q.cel.nazwa, ...game.city.toLatLon(q.cel.x, q.cel.y), rodzaj: 'cel', km: 0 } : null);
    if (cel && guided?.nazwa === cel.nazwa && Math.abs(guided.lat - cel.lat) < 1e-6) row.append(guzik('', tx('✋ Przestań prowadzić', '✋ Stop guiding'), () => { game.prowadzDo(null); zamknij(); redraw(); }));
    else if (cel) row.append(guzik('', tx('🧭 Prowadź', '🧭 Guide me'), () => { game.prowadzDo(cel); closeMinimap(); }));
    // A taken quest: its own arrow, switched on again if it was off in the journal.
    if (q.zadanie) row.append(guzik('', tx('🧭 Prowadź', '🧭 Guide me'), () => { if (session.bezStrzalki.includes(q.zadanie!)) game.toggleArrow(q.zadanie!); closeMinimap(); }));
    const w = q.wlasne;
    if (w) {
      const zmien = guzik('', '✏', () => nazwij(w));
      zmien.setAttribute('aria-label', tx('Zmień nazwę', 'Rename'));
      let pewne = false;
      const usun = guzik('mm-usun', '🗑', () => {
        if (!pewne) { pewne = true; usun.textContent = tx('Usunąć?', 'Delete?'); return; }
        session.wlasneMiejsca = session.wlasneMiejsca.filter((x) => x !== w);
        game.zapiszWkrotce();
        zamknij();
        redraw();
      });
      usun.setAttribute('aria-label', tx('Usuń', 'Delete'));
      row.append(zmien, usun);
    }
    row.append(guzik('', '✕', zamknij));
    box.append(row);
  }
  pole.append(box);
}

type Punkt = { lat: number; lon: number };

/** „Moje miejsce 3”: the first number not taken yet. */
function domyslnaNazwa() {
  for (let i = session.wlasneMiejsca.length + 1; ; i++) {
    const n = tx(`Moje miejsce ${i}`, `My place ${i}`);
    if (!session.wlasneMiejsca.some((w) => w.n === n)) return n;
  }
}

/** Stations and ports the hero has travelled from or to that are not on the copied list. */
function odwiedzoneDworce(huby: Hub[], tu: Punkt): Hub[] {
  const out: Hub[] = [];
  for (const s of session.byl) {
    if ([...huby, ...out].some((h) => kmBetween(h, s) < 0.4)) continue;
    out.push({ nazwa: s.name, lat: s.lat, lon: s.lon, km: kmBetween(tu, s), rodzaj: /^port[|:]/.test(s.key) ? 'port' : /autobus|PKS|d\.a\./i.test(s.name) ? 'autobus' : 'kolej' });
  }
  return out;
}

/** Everything the wide views may uncover: explored land, places visited, hubs copied from somebody's map. */
const znaneMiejsca = (game: GameScene, cellKm: number): Punkt[] => [...knownCells(game, cellKm), ...visitedPoints(game), ...huby];

/** Where the hero has been, in lat/lon: stations ridden to/from, maps with fog, the map he is on. */
function visitedPoints(game: GameScene) {
  const { world } = worldInfo();
  const pts: { lat: number; lon: number }[] = session.byl.map((s) => ({ lat: s.lat, lon: s.lon }));
  const towns = new Set<string>(session.byl.map((s) => s.mapId));
  for (const id of [...Object.keys(session.fogs), game.city.id]) {
    towns.add(id);
    const o = worldOrigin(id);
    if (o) pts.push({ lat: o.lat, lon: o.lon });
  }
  for (const t of world.towns) if (towns.has(t.id) && t.stations[0]) pts.push(t.stations[0]);
  pts.push(game.city.toLatLon(game.player.x, game.player.y));
  return pts;
}

/** Half the shorter side of „Świat”: wide enough for every known place around the hero. */
function promienSwiata(game: GameScene) {
  const here = game.city.toLatLon(game.player.x, game.player.y);
  let half = 0;
  for (const q of [...knownCells(game, POZNANE_KRATKA_KM.swiat), ...visitedPoints(game), ...session.wlasneMiejsca])
    half = Math.max(half, Math.abs(q.lat - here.lat) * 111.32, Math.abs(q.lon - here.lon) * 111.32 * Math.cos((here.lat * Math.PI) / 180));
  return Math.min(KRAJ_WIDOK.maksKm, Math.max(KRAJ_WIDOK.minKm, half * KRAJ_WIDOK.zapas + 40));
}

/**
 * Where the hero has been, roughly (owner, 13 Oct 2026: „nie rysuj dokładnie dróg, pokaż orientacyjnie”):
 * every explored fog chunk (~130 m) of every map, turned into lat/lon and counted in cells of `cellKm`.
 */
const knownCache = new Map<number, { lat: number; lon: number }[]>();
function knownCells(game: GameScene, cellKm: number) {
  const hit = knownCache.get(cellKm);
  if (hit) return hit;
  const out = knownCellsNow(game, cellKm);
  knownCache.set(cellKm, out);
  return out;
}

function knownCellsNow(game: GameScene, cellKm: number) {
  const cells = new Map<string, { lat: number; lon: number }>();
  const fogs: [string, { s: number; chunks: Record<string, string> } | undefined][] = [
    ['lublin', game.city.id === 'lublin' ? game.explored.chunkKeys() : session.fog],
    ...Object.entries(session.fogs).filter(([id]) => id !== game.city.id),
  ];
  if (game.city.id !== 'lublin') fogs.push([game.city.id, game.explored.chunkKeys()]);
  const chunkPx = 64 * FOG_CELL;
  for (const [id, fog] of fogs) {
    if (!fog?.chunks) continue;
    const s = fog.s || PX_PER_M;
    const map = id === game.city.id ? game.city : cachedMap(id);
    const o = worldOrigin(id);
    // A world map not loaded this session: the same projection as CityMap.world (origin = its own point).
    const toLL = map
      ? (xm: number, ym: number) => map.toLatLon(xm * PX_PER_M, ym * PX_PER_M)
      : o
        ? (xm: number, ym: number) => {
          const mLat = 111132.954 - 559.822 * Math.cos((2 * o.lat * Math.PI) / 180);
          const mLon = 111412.84 * Math.cos((o.lat * Math.PI) / 180);
          return { lat: o.lat - ym / mLat, lon: o.lon + xm / mLon };
        }
        : null;
    if (!toLL) continue;
    for (const key of Object.keys(fog.chunks)) {
      const [cx, cy] = key.split(',').map(Number);
      const ll = toLL(((cx + 0.5) * chunkPx) / s, ((cy + 0.5) * chunkPx) / s);
      if (!Number.isFinite(ll.lat)) continue;
      const gy = Math.floor((ll.lat * 111.32) / cellKm);
      const gx = Math.floor((ll.lon * 111.32 * Math.cos((ll.lat * Math.PI) / 180)) / cellKm);
      const k = `${gx},${gy}`;
      if (!cells.has(k)) cells.set(k, ll);
    }
  }
  return [...cells.values()];
}

function kmBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const dy = (a.lat - b.lat) * 111.32;
  const dx = (a.lon - b.lon) * 111.32 * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return Math.hypot(dx, dy);
}
