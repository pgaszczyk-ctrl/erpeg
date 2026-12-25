import { kolejnaTwarz, opiszTwarz, kolejnyZarost, opiszZarost } from './przyciskTwarzy';
import {biomes, legacyBiomes} from '../astral/cave';
import {lastPlan} from '../astral/memory';
import {astralParty} from '../party/client';
import { enabled as partyEnabled } from '../party/client';
import { partyPanel } from './party';
import { shopName } from './shopData';
import { pancerzRows, requirementRows, weaponRows, type StatRow } from './weaponStats';
import { zakladkiPlecaka, kratkiZakladki, nazwaZasobu, obrazZasobu, pustaZakladka, type Widok } from './zakladkiPlecaka';
import { ustawieniaKlawiszy } from '../skroty';
import './kartaEkwipunku.css';
import { NAMIOT } from '../content/hotele';
import { KAMIEN_TEKSTY } from '../content/kamienTeleportacji';
import { efektyKarty } from './efektyKarty';
import { nazwaFlakonu } from './flakony';
import { esencja } from '../content/esencje';
import { stronaKsiegiStworow } from './ksiegaStworow';
import { formatCzasKrotki } from '../czasPodrozy';
import { PROFESJE, PROFESJA, profesja } from '../content/profesje';
import { specjalnyZEkwipunku, umiejetnoscOId } from '../content/umiejetnosci';
import { ZYWIOLY } from '../content/zywioly';
import { przewijanieDotykiem, PROG_GESTU } from './przewijanie';
import { naEkranie } from '../obrot';
import { collectStoryItems } from '../prolog/rewards';
import { lang, tx, tr } from '../i18n';
import {demonName} from '../astral/demons';
import { ODLAMKI, ODLAMKI_SMOK, ODLAMKI_TEKSTY, nazwaZloz, zlozaWlaczone } from '../content/odlamki';
import { obrazBryly } from '../odlamekObraz';
import { MIEJSCA, PLECAK, UMIEJETNOSCI, MAKS_POZIOM, TALIZMANY, type Miejsce, type Umiejetnosc } from '../content/przedmioty';
import { LECZENIE_OWOCAMI, OWOCE, type Owoc } from '../content/sklepy';
import { bagCells, slotCell, slotDrag, slotLabel, slotIcon, qualityDots } from './slots';
import { itemLargeUrl, itemAssetUrl } from './itemIcon';
import { poziomPostaci, postepPostaci, szybkoscPostaci, zyciePostaci } from '../content/historia';
import { premiaBroni, udzialTreningu } from '../content/bron';
import { maxStaminy, maxMany } from '../content/zasoby';
import {
  gear, firstFreeBagSlot, item, konfliktRak, weaponRequirement, powerRequirement, powerSkill, specjalnyBroni, zywiolBroni, lancuchWymaga, totalFruit, availableSkills, skillProgress, skillLevel, cooldown, hitChance, defense, equipFromBag, unequip, wyjmijDoUpuszczenia, type Place, type Slot, zablokowany, moveThing, wypijEliksir, condition, ownedAmmo, fruitCount, wyjmijZasob,
} from '../inventory';
import { session, stanOsiagniec, saveNow, poczatekSesji } from '../quests';
import { AMUNICJA, STRZALY } from '../content/zuzycie';
import { kadrKufra, pozaKufra } from '../chibi/pokazKufra';
import { renderuj } from '../chibi/rysownik';
import { strojPostaci } from '../chibi/LudzikChibi';
import { ENEMY_KINDS } from '../objects/Slime';
import { OSIAGNIECIA } from '../content/osiagniecia';
import { MISJE } from '../content/fabula';
import { wygladGracza, losowyWyglad, fryzura as fryzuraWyg, type Wyglad } from './postacEdytor';
import { FRYZURY, SKORY_51, WLOSY_51 } from '../content/wygladPostaci';

// The "Kufer" (owner's spec from the 🎨 Grafika chat, 5 Oct 2026): a steampunk trunk of dark
// wood and brass over the paused, blurred world. On a computer three tabs – Kufer (three columns:
// Postać – the 9 equipment places and the backpack; Stan – level on nixie tubes, EXP and life tubes
// like the HUD's, skills; Zasoby – drum counters), Dziennik zadań (the quest log) and Księga
// osiągnięć (seals from content/osiagniecia.ts + statistics). On a phone the three columns are
// tabs of their own (owner, 6 Oct 2026: scrolling down the trunk was a pain), and what still
// doesn't fit scrolls with a brass slider on the right (`brassScroll`). The camera is only the
// HUD's button (ui/brag.ts showPhoto). Closed with the brass ✕ button, Escape or the phone's back button.

let open: HTMLDivElement | null = null;

type Page = 'party' | 'kufer' | 'postac' | 'stan' | 'zasoby' | 'zadania' | 'ksiega' | 'stwory' | 'opcje';
/** Narrow screens (the trunk's three columns would stack): each column gets a tab of its own. */
const narrow = () => window.matchMedia('(max-width: 960px)').matches;
const pages = (): [Page, string, string][] =>
  narrow()
    ? [['postac', '🎒', tx('Postać', 'Character')], ['stan', '⚙️', tx('Statystyki', 'Stats')], ['zadania', '📜', tx('Dziennik', 'Journal')], ['ksiega', '📖', tx('Księga', 'Book')], ['stwory', '🐾', tx('Stwory', 'Creatures')], ['opcje','⚙',tx('Opcje','Options')]]
    : [['kufer', '🧳', tx('Kufer', 'Trunk')], ['zadania', '📜', tx('Dziennik zadań', 'Quest log')], ['ksiega', '📖', tx('Księga osiągnięć', 'Achievements')], ['stwory', '🐾', tx('Księga stworów', 'Bestiary')], ['opcje','⚙',tx('Opcje','Options')]];
/** The same page on the current screen width (Kufer ↔ Postać/Stan/Zasoby). */
// Owner, 27 Oct 2026: Statystyki and Zasoby left too much empty room as separate tabs – on narrow
// screens they share one tab, side by side when there is room (`.k-cols2`), else one under the other.
const fitPage = (p: Page): Page => (narrow() ? (p === 'kufer' ? 'postac' : p === 'zasoby' ? 'stan' : p) : p === 'postac' || p === 'stan' || p === 'zasoby' ? 'kufer' : p);
/** Removes the drag listeners of the equipment. */
let dispose: (() => void) | null = null;
/** Removes the finger scrolling of the trunk's page (ui/przewijanie.ts). */
let odepnijPrzewijanie: (() => void) | null = null;
/** The page shown last (the trunk opens there again). */
let page: Page = 'kufer';
/** Called once when the trunk closes (the world goes on). */
let closed: (() => void) | null = null;
/** Our entry in the browser history (the phone's back button closes the trunk). */
let historyEntry = false;

export function isCharacterOpen() {
  return !!open;
}

const onBack = () => {
  historyEntry = false;
  closeCharacter();
};

export function closeCharacter() {
  if (!open) return;
  dispose?.();
  dispose = null;
  odepnijPrzewijanie?.();
  odepnijPrzewijanie = null;
  open.remove();
  open = null;
  window.removeEventListener('popstate', onBack);
  if (historyEntry) {
    historyEntry = false;
    history.back();
  }
  if (wygladZmieniony || plecakZmieniony) {
    // The world sleeps while the trunk is open. Refresh the HUD portrait once for the final look.
    if (wygladZmieniony) (window as unknown as { __game?: { events: { emit: (e: string) => void } } }).__game?.events.emit('hero-look');
    plecakZmieniony = false;
    wygladZmieniony = false;
    void saveNow(hpPrzyZamknieciu()).catch(() => { /* saved with the next save point */ });
  }
  const c = closed;
  closed = null;
  c?.();
}

/** An active quest for the quest log. */
export interface QuestLine {
  akcje?: { tekst: string; wybierz: () => void }[];
  id: string;
  title: string;
  text: string;
  color: string;
  main: boolean;
  /** Where it was taken. */
  start?: string;
  /** Where the goal is and how far, e.g. "Jana Pawła II, Lublin (nie tak blisko)"; null = no place. */
  far: string | null;
  /** Its guiding arrow is on. */
  arrow: boolean;
  /** No arrow or map button at all (e.g. comet shards: only words). */
  bezStrzalki?: boolean;
}

/** Sleeping bag availability and hand-off to the scene. */
export interface TentAction {
  ok: boolean;
  why: string;
  pitch: () => void;
}

export interface CharacterHost {
  hp: number;
  maxHp: number;
  onChange: () => void;
  eat: () => number | null;
  fruitPerHeal?: number;
  quests: () => QuestLine[];
  toggleArrow: (id: string) => void;
  showQuestOnMap?: (id: string) => void;
  tent?: TentAction;
  /** „Użyj” on a backpack item (the testers' teleport stone); the trunk closes first. */
  uzyj?: (id: string) => void;
  /** Open here (HUD: the character button, gold → Zasoby, the quest line → the quest log). */
  opcje?: [string, () => void][];
  page?: 'eq' | 'gold' | 'party' | 'quests' | 'wyglad';
  /** Księga stworów: rysunek stwora (ui/ksiegaStworow.ts). */
  obrazStwora?: (rodzaj: string) => string | undefined;
  /** When the trunk closes. */
  onClose: (drops: Slot[]) => void;
}

export function toggleCharacter(host: CharacterHost) {
  if (open) closeCharacter();
  else {
    if (host.page) page = host.page === 'party' ? 'party' : host.page === 'quests' ? 'zadania' : host.page === 'gold' ? 'zasoby' : 'postac';
    show(host);
  }
}

function el(tag: string, cls = '', text = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

// ---------------------------------------------------------------- the editor figure (pack 51)
/** The look was changed in this opening of the trunk (saved quietly when it closes). */
let wygladZmieniony = false;
let plecakZmieniony = false;
let hpPrzyZamknieciu = () => session.hp;

// The same movement threshold applies to the portrait, its tools and vertical trunk scrolling.
function gestWygladu(button: HTMLButtonElement, klik: () => void,
    obrot?: { kat: () => number; ustaw: (poczatek: number, dx: number) => void }) {
  let start: { id: number; x: number; y: number; kat: number } | undefined;
  let gest: 'obrot' | 'przewijanie' | undefined;
  button.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || start) return;
    start = { id: e.pointerId, ...naEkranie(e.clientX, e.clientY), kat: obrot?.kat() ?? 0 };
    gest = undefined;
    button.setPointerCapture(e.pointerId);
  };
  const ruch = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    const q = naEkranie(e.clientX, e.clientY);
    const dx = q.x - start.x, dy = q.y - start.y;
    if (!gest && Math.max(Math.abs(dx), Math.abs(dy)) >= PROG_GESTU)
      gest = Math.abs(dx) > Math.abs(dy) ? 'obrot' : 'przewijanie';
    if (gest === 'obrot') obrot?.ustaw(start.kat, dx);
  };
  button.onpointermove = ruch;
  button.onpointerup = e => {
    if (start?.id !== e.pointerId) return;
    ruch(e);
    start = undefined;
    // Some mobile browsers omit click immediately after a swipe.
    if (!gest) klik();
  };
  button.onpointercancel = button.onlostpointercapture = e => {
    if (start?.id === e.pointerId) start = undefined;
  };
  // Native keyboard and assistive activation have no preceding pointer gesture.
  button.onclick = e => { if (e.detail === 0) klik(); };
}

// One canvas for the lifetime of the trunk. Keep the last frame visible while drawing,
// with at most one job running and one (the latest choice) waiting.
function portretEkwipunku() {
  const obraz = document.createElement('canvas');
  const H = narrow() ? 54 : 68;
  let worker: Worker | undefined;
  const kierunki = 32;
  let kat = 0, nr = 0, awaria = false;
  let kadr = 0, od = performance.now(), edycja = false, uzbrojony = false;
  const ograniczRuch = matchMedia('(prefers-reduced-motion: reduce)');
  const klatka = () => kat + kierunki * kadr;
  let klucz = '';
  let stroj: Record<string, unknown>;
  type Klatka = { obraz: ImageData; x: number; y: number };
  const klatki = new Map<number, Klatka>();
  let praca: { id: number; klatka: number; stroj: typeof stroj } | undefined;
  // One camera for the entire outfit catalogue, including the wizard's hat.
  // Align the model's origin, never the outer pixels of hair, boots or a blade.
  const stopy = Math.ceil(H * 1.21);
  obraz.width = Math.ceil(H * 1.03);
  obraz.height = stopy + Math.ceil(H * .14);
  const pokaz = (f: Klatka) => {
    obraz.getContext('2d')!.putImageData(f.obraz, f.x, f.y);
  };
  const zapamietaj = (k: number, w: number, h: number, ox: number, oy: number, px: Uint8ClampedArray<ArrayBuffer>) => {
    let x = Math.round(obraz.width / 2 - ox);
    if (k >= 6 * kierunki) {
      // Only a long swing in profile may need a little extra space at one edge.
      let min = w, max = 0;
      for (let i=3; i<px.length; i+=4) if (px[i] > 64) {
        const col = (i >> 2) % w;
        min = Math.min(min, col);
        max = Math.max(max, col);
      }
      x = Math.max(1-min, Math.min(x, obraz.width-2-max));
    }
    const f = { obraz: new ImageData(px,w,h), x, y: stopy - oy };
    // Bound the cache even when inspecting the same item from all sides.
    if (klatki.size >= 56) klatki.delete(klatki.keys().next().value!);
    klatki.set(k, f);
    // Show intermediate views during a long drag, but never replace a newer cached view.
    if (klatka() === k || (k < kierunki && !klatki.has(klatka()))) pokaz(f);
    if (klatka() === k) obraz.removeAttribute('aria-busy');
  };
  const zamknij = () => {
    clearInterval(zegar);
    worker?.terminate();
    worker = undefined;
    praca = undefined;
  };
  const lokalnie = () => {
    zamknij();
    awaria = true;
    kadr = 0;
    const { w, h, ox, oy, px } = renderuj(stroj, yaw(), 0, H);
    zapamietaj(kat, w, h, ox, oy, px);
  };
  const yaw = () => -.38 + kat * 2 * Math.PI / kierunki;
  const zlec = () => {
    const gotowa = klatki.get(klatka());
    if (gotowa) {
      pokaz(gotowa);
      obraz.removeAttribute('aria-busy');
      return;
    }
    obraz.setAttribute('aria-busy', 'true');
    if (praca) return;
    if (awaria) return lokalnie();
    try {
      if (!worker) {
        const nowy = new Worker(new URL('../chibi/chibi.worker.ts', import.meta.url), { type: 'module' });
        worker = nowy;
        nowy.onerror = () => { if (worker === nowy) lokalnie(); };
        nowy.onmessage = ({ data }) => {
          if (worker !== nowy || !praca || data.id !== praca.id) return;
          const wynik = praca;
          praca = undefined;
          if (wynik.stroj !== stroj) return zlec();
          if (data.failed) return lokalnie();
          zapamietaj(wynik.klatka, data.w, data.h, data.ox, data.oy, new Uint8ClampedArray(data.px));
          if (!klatki.has(klatka())) zlec();
        };
      }
      praca = { id: ++nr, klatka: klatka(), stroj };
      worker.postMessage({ id: nr, ...pozaKufra(stroj, kadr, yaw()), yaw: yaw(), H });
    } catch { lokalnie(); }
  };
  const zegar = window.setInterval(() => {
    const teraz = performance.now();
    if (!obraz.isConnected || document.hidden) { od = teraz; return; }
    const pauza = edycja || ograniczRuch.matches || obraz.parentElement?.matches(':active');
    if (pauza) od = teraz;
    if (praca) return;
    const nowy = pauza ? 0 : kadrKufra(teraz - od, uzbrojony);
    if (nowy === kadr) return;
    kadr = nowy;
    zlec();
  }, 60);
  const obroc = (k: number) => {
    const nowy = (k % kierunki + kierunki) % kierunki;
    if (kat === nowy) return;
    kat = nowy;
    od = performance.now();
    kadr = 0;
    zlec();
  };
  const steruj = (pic: HTMLButtonElement, klik: () => void) => {
    gestWygladu(pic, klik, {
      kat: () => kat,
      ustaw: (poczatek, dx) => obroc(poczatek + Math.round(dx * kierunki / (2 * pic.offsetWidth))),
    });
    pic.onkeydown = e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      e.stopPropagation();
      obroc(kat + (e.key === 'ArrowRight' ? 1 : -1));
    };
  };
  const wstawEkwipunek = (box: HTMLElement, bezHelmu: boolean) => {
    if (obraz.parentElement !== box) box.append(obraz);
    const eq = bezHelmu ? { ...gear.equip, helm: null } : gear.equip;
    const o = strojPostaci(session.look, session.name, eq);
    const nowy = JSON.stringify(o);
    if (klucz === nowy && edycja === bezHelmu) return;
    edycja = bezHelmu;
    uzbrojony = !!eq.bron;
    od = performance.now();
    kadr = 0;
    klucz = nowy;
    stroj = { ...o, portret: true, calyStroj: true };
    klatki.clear();
    zlec();
  };
  return { wstawEkwipunek, steruj, zamknij };
}

/** Saves the editor's choice in the look (also the copy the test server keeps for saving) and marks the HUD for refresh. */
function ustawWyglad(w: Wyglad) {
  const wyg = { t: w.t ?? 0, z: w.z ?? 0, f: w.f, w: w.w, s: w.s };
  session.look = { ...session.look, wyg };
  session.productionLook = { ...session.productionLook, wyg };
  wygladZmieniony = true;
}

// Update the colour samples and the equipped figure in place. Preserve focus, bag cells and the active card.
function panelWygladu(pic: HTMLButtonElement, podglad: ReturnType<typeof portretEkwipunku>, otwarty: boolean) {
  const panel = el('div', 'k-styl');
  const ster = el('div', 'k-styl-wybory');
  panel.id = 'k-styl-wybory';
  pic.setAttribute('aria-controls', panel.id);
  const pasek = el('div', 'k-styl-pasek');
  const przycisk = (cls: string, klik: () => void) => {
    const b = document.createElement('button');
    b.className = cls;
    b.type = 'button';
    gestWygladu(b, klik);
    return b;
  };
  let w = wygladGracza(session.look, session.name);
  const fr = FRYZURY[w.p];
  const zmien = (nowy: Wyglad) => {
    w = nowy;
    ustawWyglad(w);
    odswiez(true);
  };
  // Stepped contours on a shared 16 × 16 grid. The two samples follow the selected colours.
  const ikona = (rysunek: string) =>
    `<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${rysunek}</svg>`;
  const twarz = przycisk('k-wyg-twarz', () => zmien({ ...w, t: kolejnaTwarz(w.t) }));
  const fryz = przycisk('k-wyg-fryzura', () => {
    const i = fr.findIndex(x => x.id === w.f);
    zmien({ ...w, f: fr[(i + 1) % fr.length].id });
  });
  fryz.innerHTML = ikona('<path d="M2 1h2v2h2v2h2v2h1V5h2V3h2V1h2v4h-2v2h-2v2H9v2H7V9H5V7H3V5H2z"/><path fill-rule="evenodd" d="M2 9h4v1h1v4H6v1H2v-1H1v-4h1zm1 2v2h2v-2zm7-2h4v1h1v4h-1v1h-4v-1H9v-4h1zm1 2v2h2v-2z"/><path fill="#fff1ba" d="M7 7h2v2H7z"/>');
  const wlosy = przycisk('k-wyg-wlosy', () => zmien({ ...w, w: (w.w + 1) % WLOSY_51.length }));
  wlosy.innerHTML = ikona('<path d="M1 6h1V4h2V2h3V1h5v2h2v2h1v9h-3v-3h-2V9H9v3H6v-2H5v2H3v2H1z"/><path fill="var(--barwa)" d="M2 7h1V5h2V3h3V2h3v2h2v2h1v6h-1v-2h-2V8H8v2H7V8H5v2H3v1H2z"/><path fill="#fff9" d="M4 6h2V4h4v1H7v2H4z"/>');
  const skora = przycisk('k-wyg-skora', () => zmien({ ...w, s: (w.s + 1) % SKORY_51.length }));
  skora.innerHTML = ikona('<path d="M1 8h3V3h2V1h3v1h3v2h2v8h-1v2h-2v1H6v-1H5v-1H4v-1H3v-1H2v-1H1z"/><path fill="var(--barwa)" d="M2 9h2v1h1V4h1v4h1V2h1v5h1V3h2v5h1V5h1v6h-1v2h-2v1H7v-1H6v-1H5v-1H4v-1H2z"/><path fill="#fff9" d="M7 9h4v1H7z"/>');
  const zarost = przycisk('k-wyg-zarost', () => zmien({ ...w, z: kolejnyZarost(w.z) }));
  ster.append(twarz);
  if (w.p === 'm') {
    ster.append(zarost);
    panel.classList.add('k-styl-zarost');
  }
  ster.append(fryz, wlosy, skora);
  const los = przycisk('k-wyg-los', () => zmien({ p: w.p, ...losowyWyglad(w.p) }));
  los.setAttribute('aria-label', tx('Losuj wygląd', 'Randomise appearance'));
  los.innerHTML = ikona('<path fill-rule="evenodd" d="M3 1h10v2h2v10h-2v2H3v-2H1V3h2zm0 2v10h10V3z"/><path d="M4 4h2v2H4zm6 0h2v2h-2zM7 7h2v2H7zm-3 3h2v2H4zm6 0h2v2h-2z"/>');
  const gotowe = przycisk('k-styl-gotowe', () => { odswiez(false); pic.focus({ preventScroll: true }); });
  gotowe.setAttribute('aria-label', tx('Gotowe', 'Done'));
  gotowe.innerHTML = ikona('<path d="M1 8h3v2h2v1h1V9h2V7h2V5h2V3h3v3h-2v2h-2v2h-2v2H8v2H5v-1H4v-1H2v-2H1z"/>');
  podglad.steruj(pic, () => odswiez(!otwarty));
  const odswiez = (aktywny: boolean) => {
    otwarty = aktywny;
    panel.hidden = !aktywny;
    if (aktywny) panel.parentElement?.querySelector('.k-styl-pomoc')?.remove();
    pic.setAttribute('aria-expanded', String(aktywny));
    opiszTwarz(twarz, w.t);
    if (w.p === 'm') opiszZarost(zarost, w.z);
    fryz.setAttribute('aria-label', tx('Zmień fryzurę', 'Change hairstyle') + ' – ' + fryzuraWyg(w.p, w.f).nazwa());
    wlosy.setAttribute('aria-label', tx('Zmień kolor włosów', 'Change hair colour') + ' – ' + WLOSY_51[w.w].nazwa());
    skora.setAttribute('aria-label', tx('Zmień odcień skóry', 'Change skin tone') + ' – ' + SKORY_51[w.s].nazwa());
    wlosy.style.setProperty('--barwa', WLOSY_51[w.w].hex);
    skora.style.setProperty('--barwa', SKORY_51[w.s].hex);
    podglad.wstawEkwipunek(pic, aktywny);
  };
  pasek.append(los, gotowe);
  panel.append(ster, pasek);
  odswiez(otwarty);
  return panel;
}

/** Digits on drums like an old till; leading zeros dimmed. */
function drums(n: number | bigint, width: number) {
  const s = String(typeof n === 'bigint' ? n : Math.max(0, Math.floor(n)));
  const pad = s.padStart(width, '0');
  const box = el('span', 'k-odo');
  [...pad].forEach((d, i) => box.append(el('span', `k-dg${i < pad.length - s.length ? ' k-dim' : ''}`, d)));
  box.setAttribute('aria-label', s);
  return box;
}

/** A glass tube lying down (the HUD's tubes, bigger, with 5 marks). */
function tube(share: number, kind: 'hp' | 'xp', label: string) {
  const t = el('div', `k-tube k-tube-${kind}`);
  const fill = el('div', 'k-tube-fill');
  const pct = Math.max(0, Math.min(1, share)) * 100;
  fill.style.width = `${pct}%`;
  t.setAttribute('aria-valuenow', String(pct));
  t.setAttribute('aria-valuemax', '100');
  t.append(fill, el('div', 'k-tube-marks'));
  t.setAttribute('role', 'meter');
  t.setAttribute('aria-label', label);
  return t;
}

/** The skill an item in the main or second hand trains (its level shows on a nixie badge). */
function skillOfItem(id: string | null): Umiejetnosc | null {
  const it = item(id);
  if (!it) return null;
  if (it.rodzaj === 'luk') return 'luk';
  if (it.rodzaj === 'magia') return 'magia';
  return it.miejsce === 'bron' ? 'miecz' : null;
}

function show(host: CharacterHost) {
  let hp = host.hp;
  wygladZmieniony = false;
  hpPrzyZamknieciu = () => hp;
  const { maxHp, eat, tent } = host;
  const bags = NAMIOT.rodzaje.map((kind, i) => ({
    name: tx(kind.nazwa, kind.nazwaEn), url: itemAssetUrl(`tent:${i}`),
    nights: session.namioty.reduce((sum, t) => sum + (t.max === kind.noclegow ? t.left : 0), 0),
  })).filter(b => b.nights > 0);
  const nights = session.namioty.reduce((sum, t) => sum + t.left, 0);
  // Save once on close, even after several consecutive drags.
  const onChange = () => { plecakZmieniony = true; host.onChange(); };
  const scrollTo = host.page === 'gold' ? 'k-zasoby' : null;
  const drops: Slot[] = [];
  const podglad = portretEkwipunku();
  let skrotWygladu = host.page === 'wyglad';
  closed = () => {
    slider.destroy();
    podglad.zamknij();
    host.onClose(drops);
  };
  const root = el('div') as HTMLDivElement;
  root.id = 'character';
  root.onclick = (e) => {
    if (e.target === root) closeCharacter();
  };
  const box = el('div', 'k-box');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', tx('Kufer', 'Trunk'));
  for (const c of ['lt', 'rt', 'lb', 'rb']) box.append(el('span', `k-rivet k-${c}`));
  const top = el('div', 'k-top');
  const tabs = el('div', 'k-tabs');
  const valve = el('button', 'k-valve') as HTMLButtonElement;
  valve.type = 'button';
  valve.setAttribute('aria-label', tx('Zamknij kufer', 'Close trunk'));
  valve.title = tx('Zamknij (Esc)', 'Close (Esc)');
  // A plain ✕ on brass (owner, 18 Oct 2026: the red valve wasn't understood as „close”).
  valve.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  valve.onclick = closeCharacter;
  top.append(tabs, valve);
  const body = el('div', 'k-body');
  box.append(top, el('div', 'k-pipe'), body);
  odepnijPrzewijanie?.();
  odepnijPrzewijanie = przewijanieDotykiem(body);
  root.append(box);
  document.body.append(root);
  open = root;
  // The phone's back button closes the trunk instead of leaving the game.
  try {
    history.pushState({ kufer: true }, '');
    historyEntry = true;
    window.addEventListener('popstate', onBack);
  } catch {
    historyEntry = false;
  }

  const actions = el('div', 'c-actions k-card');
  let wybrany: Place | undefined;
  /** The tab over the backpack grid, and the cell of goods picked in it. */
  let widok: Widok = 'plecak';
  let wybranyZasob: string | undefined;
  const komunikat = (tekst: string) => actions.replaceChildren(el('div', 'c-actions-title', tekst));
  const akcja = (id: 'nos' | 'plecak' | 'wyrzuc', opis: string, klik: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'k-akcja';
    b.dataset.akcja = id;
    b.title = opis;
    b.setAttribute('aria-label', opis);
    // Owner, 15 Dec 2026: the icon says where the item goes – a figure (put on) or a backpack (take off).
    const ikona = id === 'wyrzuc' ? '<path d="M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7"/>'
      : id === 'plecak' ? '<path stroke-linejoin="miter" d="M9 6V3h6v3M6 6h12v2h2v13H4V8h2zM8 13h8v5H8zM8 9h8"/>'
      : '<path stroke-linejoin="miter" d="M10 2h4v1h1v4h-1v1h-4V7H9V3h1zM8 10h8v1h3v2h2v4h-4v-3h-1v8h-3v-5h-2v5H8v-8H7v3H3v-4h2v-2h3z"/>';
    b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ikona + '</svg>';
    b.onclick = klik;
    return b;
  };
  /** The trash button of a card: asks first, or explains why the thing can't be dropped. */
  const kosz = (nazwa: string, opis: HTMLElement, stan: HTMLElement, nieWolno: string, wroc: () => void, wyrzuc: () => void) =>
    akcja('wyrzuc', tx('Wyrzuć na ziemię', 'Drop on the ground'), () => {
      const pytanie = el('div', 'k-potwierdz');
      pytanie.setAttribute('role','alertdialog');
      if (nieWolno) {
        const ok = el('button', 'c-btn c-muted', 'OK');
        ok.onclick = wroc;
        pytanie.append(el('strong', '', nieWolno), ok);
        opis.replaceChildren(pytanie);
        ok.focus({preventScroll:true});
        return;
      }
      const tekst = tx('Na pewno wyrzucić na ziemię?', 'Really drop it on the ground?');
      pytanie.setAttribute('aria-label', tekst + ' ' + nazwa);
      const nie = el('button', 'c-btn c-muted', tx('Cofnij', 'Back'));
      const tak = el('button', 'c-btn k-tak', tx('Wyrzuć', 'Drop'));
      nie.onclick = () => { wroc(); actions.querySelector<HTMLButtonElement>('[data-akcja=wyrzuc]')?.focus({preventScroll:true}); };
      tak.onclick = wyrzuc;
      const wybor = el('div', 'k-wybor');
      wybor.append(nie, tak);
      pytanie.append(el('strong', '', tekst), wybor);
      opis.replaceChildren(pytanie);
      opis.scrollTop = 0;
      stan.querySelectorAll('button').forEach(b=>b.disabled=true);
      nie.focus({preventScroll:true});
    });
  const zaznacz = (jest: (c: HTMLElement) => boolean) =>
    actions.closest('.k-wrap')?.querySelectorAll<HTMLElement>('.sl-cell').forEach(c => c.classList.toggle('k-wybrany', jest(c)));
  /** The card of one cell of gathered goods; dropping takes only this cell. */
  const pokazZasob = (kind: Owoc, n: number, klucz: string) => {
    wybranyZasob = klucz;
    wybrany = undefined;
    const nazwa = nazwaZasobu(kind), razem = fruitCount(kind);
    const card = el('div', 'c-card-body'), head = el('div', 'c-card-head'), icon = el('span', 'c-card-icon');
    const opis = el('div', 'k-opis'), stan = el('div', 'k-operacje');
    icon.append(obrazZasobu(kind));
    stan.append(kosz(`${nazwa} × ${n}`, opis, stan, '', () => pokazZasob(kind, n, klucz), () => {
      const zabrany = wyjmijZasob(kind, n);
      if (zabrany) drops.push(zabrany);
      wybranyZasob = undefined;
      onChange();
      render();
    }));
    head.append(icon, el('div', 'c-card-name', nazwa), stan);
    opis.append(rows([[tx('Masz', 'You have'), String(razem)], [tx('Cena w sklepie', 'Shop price'), tx(`${OWOCE[kind].cena} za sztukę`, `${OWOCE[kind].cena} each`)]]));
    if (kind === 'kamien') opis.append(el('div', 'c-card-desc', tx('Kamienie z pola. Kto potrafi je zbadać?', 'Field stones. Who can examine them?')));
    card.append(head, opis);
    actions.replaceChildren(card);
    zaznacz(c => c.dataset.zasob === klucz);
  };
  const pokaz = (at: Place) => {
    if (at.zone === 'chest') return;
    const id = at.zone === 'eq' ? gear.equip[at.m] : null;
    const sl = at.zone === 'bag' ? gear.bag[at.i] : id ? { item: id } : null;
    if (!sl) {
      if (at.zone === 'eq') komunikat(TALIZMANY.includes(at.m) ? 'Przeciągnij tu talizman z plecaka.' : MIEJSCA[at.m] + ' – pusto.');
      return;
    }
    wybrany = at;
    wybranyZasob = undefined;
    const zalozony = at.zone === 'eq';
    const it = 'item' in sl ? item(sl.item) : undefined;
    const nazwa = 'item' in sl ? it?.nazwa ?? sl.item : 'esencja' in sl ? nazwaFlakonu(esencja(sl.esencja)) : '';
    const card = 'item' in sl ? itemCard(sl.item, at.zone === 'eq' && at.m === 'dystans') : el('div', 'c-card-body');
    if (!('item' in sl)) {
      const head = el('div', 'c-card-head'), icon = el('span', 'c-card-icon');
      icon.append(slotIcon(sl));
      head.append(icon, el('div', 'c-card-name', nazwa));
      card.append(head, el('div', 'c-card-desc', slotLabel(sl)));
    }
    const head = card.querySelector<HTMLElement>('.c-card-head')!;
    const opis = el('div', 'k-opis');
    opis.tabIndex = 0;
    while (head.nextSibling) opis.append(head.nextSibling);
    card.append(opis);
    const stan = el('div','k-operacje');
    head.append(stan);
    const odswiez = (next?: Place) => { wybrany = next; onChange(); render(); };
    if ('item' in sl) {
      const efekty = efektyKarty(sl.item, render);
      if (efekty) opis.prepend(efekty);
    } else if (at.zone === 'bag' && 'esencja' in sl && esencja(sl.esencja)?.cel === 'postac') {
      const wypij = el('button', 'c-btn k-wypij', tx('Wypij', 'Drink')) as HTMLButtonElement;
      wypij.onclick = () => {
        if (wypijEliksir(at.i, sl)) odswiez({ zone: 'eq', m: 'bron' });
      };
      opis.prepend(wypij);
    }
    if (it?.uzycie && at.zone === 'bag' && host.uzyj) {
      const uzyj = el('button', 'c-btn k-uzyj', KAMIEN_TEKSTY.uzyj) as HTMLButtonElement;
      uzyj.type = 'button';
      uzyj.onclick = () => { closeCharacter(); host.uzyj!(it.id); };
      opis.prepend(uzyj);
    }
    if (it && !it.pojazd && !it.leczenie && !it.uzycie) {
      const przycisk = akcja(zalozony ? 'plecak' : 'nos', zalozony ? tx('Zdejmij do plecaka', 'Unequip to backpack') : tx('Załóż', 'Equip'), () => {
        if (at.zone === 'eq') {
          if (gear.equip[at.m] !== it.id) return;
          const free = firstFreeBagSlot();
          if (!unequip(at.m)) {
            opis.replaceChildren(el('div', 'c-card-desc', tx('Plecak pełny. Najpierw zrób miejsce.', 'Backpack full. Make some room first.')));
            return;
          }
          odswiez({ zone: 'bag', i: free });
        } else if (at.zone === 'bag' && gear.bag[at.i] === sl) {
          const m = equipFromBag(at.i);
          if (m) odswiez({zone:'eq',m});
        }
      });
      przycisk.disabled = zalozony ? it.id === 'kijek' : !!(konfliktRak(it.id) || weaponRequirement(it.id));
      stan.append(przycisk);
    }
    const nieWolno = !!it && zablokowany(it.id) ? tx('To sprzęt straży – oddasz go po szkoleniu, nie można go wyrzucić.', 'This is the guard’s kit – you return it after training, it can’t be dropped.')
      : !!it && zalozony && it.id === 'kijek' ? tx('Kijek zostaje w ręce, gdy nie masz innej broni.', 'The stick stays in your hand while you have no other weapon.') : '';
    stan.append(kosz(nazwa, opis, stan, nieWolno, () => pokaz(at), () => {
      const zabrany = wyjmijDoUpuszczenia(at, sl);
      if (zabrany) drops.push(zabrany);
      odswiez();
    }));
    actions.replaceChildren(card);
    zaznacz(c => c.dataset.zone===at.zone && c.dataset.key===(at.zone==='eq'?at.m:String(at.i)));
  };
  const section = (title: string, id?: string) => {
    const s = el('section', 'k-well');
    if (id) s.id = id;
    s.append(el('div', 'k-plate', title));
    return s;
  };

  // ---------------------------------------------------------------- Kufer: Postać
  const sectionPostac = () => {
    const s = section(tx('Postać', 'Character'), 'k-postac');
    const lewa = el('div', 'k-lewa');
    const prawa = el('div', 'k-prawa');
    const wrap = el('div', 'sl-wrap k-wrap');
    const cell = (m: Miejsce) => {
      const id = gear.equip[m];
      const c = slotCell(id ? { item: id } : null, { zone: 'eq', m }, TALIZMANY.includes(m) ? 'sl-tal' : '');
      const k = skillOfItem(id);
      if (k && (m === 'bron' || m === 'dystans')) c.append(el('span', 'k-nixbadge', String(skillLevel(k))));
      if (id) c.classList.add('k-on');
      return c;
    };
    const doll = el('div', 'k-doll');
    const left = el('div', 'k-col');
    for (const m of ['amulet', 'bron', 'dystans'] as Miejsce[]) left.append(cell(m));
    const right = el('div', 'k-col');
    for (const m of ['helm', 'zbroja', 'buty'] as Miejsce[]) right.append(cell(m));
    const frame = el('div', 'k-dag');
    const pic = document.createElement('button');
    pic.type = 'button';
    pic.className = 'k-dag-pic k-dag-modul';
    pic.title = tx('Kliknij, aby zmienić wygląd. Przeciągnij, aby obrócić postać.',
      'Click to change your appearance. Drag to rotate your character.');
    pic.setAttribute('aria-label', tx('Wygląd postaci. Obracaj strzałkami w lewo i w prawo.',
      'Appearance. Rotate with the left and right arrow keys.'));
    frame.append(pic);
    doll.append(left, frame, right);
    const tal = el('div', 'k-tal');
    for (const m of ['talizman', 'talizman2', 'talizman3'] as Miejsce[]) tal.append(cell(m));
    const bag = el('div', 'sl-grid sl-bag');
    const wybierzWidok = (w: Widok) => {
      widok = w;
      wybrany = wybranyZasob = undefined;
      render();
      box.querySelector<HTMLElement>(`[data-widok="${w}"]`)?.focus({ preventScroll: true });
    };
    const zasoby = widok === 'plecak' ? null : kratkiZakladki(widok, 30);
    if (zasoby) {
      bag.classList.add('zp-siatka');
      bag.append(...zasoby.cells);
      for (const { kind, n, cell: c, klucz } of zasoby.kratki) {
        c.onclick = () => pokazZasob(kind, n, klucz);
        c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } };
      }
    } else bag.append(...bagCells(true));
    lewa.append(doll, tal, panelWygladu(pic, podglad, skrotWygladu));
    skrotWygladu = false;
    const glowkaPlecaka = el('div', 'k-bag-head');
    {
      const party=astralParty();
      const stone=el('button','c-btn',tx('♦ Kamień wyzwania','♦ Challenge stone'));
      stone.id='challenge-stone';
      stone.style.cssText='font-size:13px;padding:3px 6px;white-space:normal';
      stone.hidden=!party?.members[0].self||party.members.length<2;
      stone.onclick=()=>{closeCharacter();window.dispatchEvent(new Event('challenge-stone'))};
      glowkaPlecaka.append(stone);
    }
    const pending = session.story.prolog?.pendingRewards;
    if (pending?.length) {
      const odbierz = el('button', 'c-btn', tx(`Odbierz depozyt (${pending.length})`, `Collect stored items (${pending.length})`)) as HTMLButtonElement;
      odbierz.onclick = async () => {
        odbierz.disabled = true;
        collectStoryItems(session.story.prolog!,gear,PLECAK.miejsc);
        host.onChange();
        try { await saveNow(session.hp); render(); }
        catch { odbierz.disabled = false; odbierz.textContent = tx('Ponów zapis depozytu', 'Retry saving stored items'); }
      };
      glowkaPlecaka.append(odbierz);
    }
    prawa.append(zakladkiPlecaka(widok, wybierzWidok), glowkaPlecaka, bag);
    wrap.append(lewa, prawa, actions);
    s.append(wrap, el('div', 'c-note k-podpowiedz', tx('Przeciągaj rzeczy, żeby je założyć, zdjąć albo zamienić. Esencję przeciągnij na broń.', 'Drag items to equip, unequip or swap them. Drag an essence onto a weapon.')));
    if (nights > 0 && tent) {
      const sleep = tx('Śpij i zakończ grę', 'Sleep and exit');
      const count = tx(`Noce: ${nights}`, `Nights left: ${nights}`);
      const tb = document.createElement('button');
      tb.className = `c-btn k-namiot${tent.ok ? '' : ' c-muted'}`;
      tb.type = 'button';
      const icons = el('span', 'k-spiwory');
      for (const b of bags) icons.append(Object.assign(new Image(), { src: b.url, alt: '', draggable: false }));
      const label = el('span', '', sleep);
      label.append(el('small', '', count));
      tb.append(icons, label);
      tb.title = [sleep, count, ...bags.map(b => `${b.name}: ${b.nights}`)].join(' · ');
      tb.setAttribute('aria-label', tb.title);
      tb.onclick = () => {
        if (!tb.isConnected || tb.disabled) return;
        if (!tent.ok) {
          const reason = el('div', 'c-actions-title', tent.why || tx('Tu nie możesz spać.', 'You cannot sleep here.'));
          reason.setAttribute('role', 'alert');
          actions.replaceChildren(reason);
          return;
        }
        tb.disabled = true;
        closeCharacter();
        tent.pitch();
      };
      glowkaPlecaka.append(tb);
    }

    dispose?.();
    dispose = slotDrag(wrap, {
      drop: (from, to) => {
        wybrany = undefined;
        const msg = moveThing(from, to);
        onChange();
        render();
        if (msg) actions.replaceChildren(el('div', 'c-actions-title', msg));
      },
      tap: pokaz,
    });
    const zasob = zasoby?.kratki.find(k => k.klucz === wybranyZasob) ?? (wybrany ? undefined : zasoby?.kratki[0]);
    if (zasob) pokazZasob(zasob.kind, zasob.n, zasob.klucz);
    else if (widok !== 'plecak' && !zasoby?.kratki.length && !wybrany) komunikat(pustaZakladka(widok));
    else if (wybrany || gear.equip.bron) pokaz(wybrany ?? {zone:'eq',m:'bron'});
    return s;
  };

  // Keep the five headline values together, even before a new hero owns a bow or learns magic.
  const nazwaCechy = (k: Umiejetnosc) => tx(UMIEJETNOSCI[k].nazwa, { miecz: 'Strength', luk: 'Accuracy', magia: 'Focus' }[k]);
  const podstawy = () => {
    const lista = el('dl', 'k-podstawy');
    lista.setAttribute('aria-label', tx('Postać', 'Character'));
    const cecha = (nazwa: string, wartosc: string, udzial: number, opis: string, rodzaj: 'xp' | 'hp' = 'xp') => {
      const pole = el('div', 'k-cecha');
      pole.title = opis;
      pole.append(el('dt', '', nazwa), el('dd', '', wartosc), tube(udzial, rodzaj, opis));
      lista.append(pole);
    };
    const lvl = poziomPostaci(session.exp), pr = postepPostaci(session.exp);
    cecha(tx('Poziom', 'Level'), String(lvl), pr.udzial, tx(`Do poziomu ${lvl + 1} brakuje ${pr.brakuje} EXP`, `${pr.brakuje} EXP to level ${lvl + 1}`));
    const zdrowie = `${Math.round(hp * 10) / 10} / ${maxHp}`;
    cecha('HP', zdrowie, hp / maxHp, tx('Zdrowie ', 'Health ') + zdrowie, 'hp');
    for (const k of ['miecz', 'magia', 'luk'] as const) {
      const {level, into, need} = skillProgress(k);
      const postep = level >= MAKS_POZIOM ? tx('maks.', 'max') : `${into} / ${need}`;
      cecha(nazwaCechy(k), String(level), into / need, nazwaCechy(k) + ' · ' + postep);
    }
    return lista;
  };

  // Keep expanded sections open while the player equips items or eats.
  const rozwiniete = new Set<string>();
  const szczegoly = (tytul: string) => {
    const d = document.createElement('details');
    d.className = 'k-szczegoly';
    d.open = rozwiniete.has(tytul);
    d.append(el('summary', '', tytul));
    d.ontoggle = () => {
      if (!d.isConnected) return;
      if (d.open) rozwiniete.add(tytul);
      else rozwiniete.delete(tytul);
      slider.update();
    };
    return d;
  };

  // ---------------------------------------------------------------- Kufer: Stan
  const sectionStan = () => {
    const s = section(tx('Rozwój postaci', 'Character progress'));
    s.append(el('div', 'c-stat', session.konto ? tx('Zapis na koncie', 'Saved to account') : tx('Grasz jako gość na tym urządzeniu', 'Playing as a guest on this device')));
    const lvl = poziomPostaci(session.exp);
    const postep = postepPostaci(session.exp);
    const lvInfo = el('div', 'k-level-info');
    if (session.story.title) lvInfo.append(el('span', 'k-titleline', `🏅 ${session.story.title}`));
    // Profession (report #25): chosen at the guard chief from level PROFESJA.odPoziomu.
    lvInfo.append(el('span', 'k-titleline', profesja.id ? `${PROFESJE[profesja.id].ikona} ${tr(PROFESJE[profesja.id].nazwa)}` : lvl >= PROFESJA.odPoziomu ? ((session.flagi.sluzby ?? 0) >= PROFESJA.sluzb ? tx('🛡 Profesja: wybierz u szefa straży', '🛡 Profession: choose at the guard chief') : tx(`🛡 Profesja: najpierw ${PROFESJA.sluzb - (session.flagi.sluzby ?? 0)} zlecenia straży (posterunek)`, `🛡 Profession: first ${PROFESJA.sluzb - (session.flagi.sluzby ?? 0)} guard assignments (guard post)`)) : tx(`🛡 Profesja od ${PROFESJA.odPoziomu}. poziomu`, `🛡 Profession from level ${PROFESJA.odPoziomu}`)));
    s.append(lvInfo);
    const exp = el('div', 'k-row');
    const nazwa = tx('Doświadczenie', 'Experience');
    const licznik = postep.exp < 1_000_000_000n ? drums(postep.exp, 6) : el('span', 'k-val', String(postep.exp));
    licznik.style.overflowWrap = 'anywhere';
    exp.append(el('span', 'k-lbl', nazwa), licznik, el('span', 'k-unit', 'EXP'));
    const pasek = `${postep.zdobyto} / ${postep.koszt} EXP`;
    const brak = tx(`Do poziomu ${lvl + 1}`, `To level ${lvl + 1}`);
    s.append(exp, el('div', 'k-sub', `${pasek} · ${brak}: ${postep.brakuje} EXP`));
    const bonusy = szczegoly(tx('Obrona i premie poziomu', 'Defence and level bonuses'));
    const premiaHP = zyciePostaci(session.level.serca, session.exp) - session.level.serca * 2;
    // Tabela B00 zaokrągla połówki do parzystej cyfry (38,625% → 38,62%). Walka używa pełnej premii.
    const format = { style: 'percent', maximumFractionDigits: 2, roundingMode: 'halfEven' } as const;
    const procent = (n: number) => '+' + n.toLocaleString(tx('pl-PL', 'en-US'), format);
    bonusy.append(rows([
      [tx('❤ Życie z poziomu', '❤ Health from level'), `+${premiaHP} HP`],
      [tx('⚔ Obrażenia z poziomu', '⚔ Damage from level'), procent(premiaBroni(lvl, 1).postac)],
      [tx('👢 Ruch z poziomu', '👢 Speed from level'), procent(szybkoscPostaci(session.exp) - 1)],
      [tx('⚡ Maks. stamina / mana', '⚡ Max stamina / mana'), `${maxStaminy(lvl)} / ${maxMany(lvl)}`],
      [tx('🛡 Pancerz', '🛡 Armour'), String(defense())],
    ]));
    const sesja = szczegoly(tx('Ta sesja', 'This session'));
    // Hunt analyser: this play session's gains (EXP per hour, gold earned, creatures beaten).
    if (poczatekSesji.t) {
      const ms = Math.max(60_000, Date.now() - poczatekSesji.t);
      const h = ms / 3_600_000;
      const e = postep.exp - BigInt(poczatekSesji.exp), g = session.stats.earned - poczatekSesji.earned;
      const naGodzine = (e * 3_600_000n + (e < 0n ? -1n : 1n) * (BigInt(ms) / 2n)) / BigInt(ms);
      const k = Object.values(session.stats.kills).reduce((a, b) => a + b, 0) - poczatekSesji.kills;
      sesja.append(rows([
        [tx('⏱ Czas gry', '⏱ Play time'), `${Math.floor(h)} h ${Math.round((h % 1) * 60)} min`],
        [tx('✨ Doświadczenie', '✨ Experience'), `${e >= 0n ? '+' : ''}${e} EXP (${naGodzine}/h)`],
        [tx('💰 Zarobione złoto', '💰 Gold earned'), `+${g} (${Math.round(g / h)}/h)`],
        [tx('⚔ Pokonane stwory', '⚔ Creatures beaten'), String(k)],
      ]));
    }
    const n = host.fruitPerHeal ?? LECZENIE_OWOCAMI.owocow;
    const canEat = totalFruit() >= n && hp < maxHp;
    const leczenie = 2 * LECZENIE_OWOCAMI.serduszek;
    const eatBtn = el('button', `c-btn${canEat ? '' : ' c-muted'}`, tx(`🍎 Zjedz ${n} owoców → +${leczenie} HP`, `🍎 Eat ${n} fruit → +${leczenie} HP`)) as HTMLButtonElement;
    eatBtn.disabled = !canEat;
    eatBtn.title = hp >= maxHp ? tx('Masz pełne zdrowie', 'Full health') : tx(`Masz ${totalFruit()} owoców`, `You have ${totalFruit()} fruit`);
    eatBtn.onclick = () => {
      const now = eat();
      if (now != null) hp = now;
      render();
    };
    s.append(eatBtn);
    const umiejetnosci = szczegoly(tx('Trening i skuteczność', 'Training and combat'));
    for (const k of availableSkills()) {
      const pr = skillProgress(k);
      const top = pr.level >= MAKS_POZIOM;
      const row = el('div', 'k-skill');
      const nazwa = nazwaCechy(k);
      const postepy = top ? '' : `${pr.into}/${pr.need} ${tx('do następnego', 'to next level')} · `;
      const trafia = k === 'magia' ? '' : ` · ${tx('trafia', 'hit chance')} ${Math.round(hitChance(k, false, session.level.celnosc) * 100)}%`;
      row.append(
        el('div', 'k-skill-name', `${nazwa} – ${tx('poziom', 'level')} ${pr.level}${top ? tx(' (maks.)', ' (max)') : ''}`),
        el('div', 'k-skill-info', `${postepy}${tx('przerwa', 'cooldown')} ${cooldown(k)} ms${trafia}${pr.level > 1 && udzialTreningu(lvl) < 1 ? tx(` · trening działa w ${Math.round(udzialTreningu(lvl) * 100)}% (pełny od 10. poziomu)`, ` · training works at ${Math.round(udzialTreningu(lvl) * 100)}% (full from level 10)`) : ''}`),
        tube(pr.into / pr.need, 'xp', `${nazwa}: ${Math.round((pr.into / pr.need) * 100)}%`),
      );
      umiejetnosci.append(row);
    }
    s.append(umiejetnosci, bonusy);
    if (poczatekSesji.t) s.append(sesja);
    return s;
  };

  // ---------------------------------------------------------------- Kufer: gold, diamonds, ammunition, nights
  // Gathered goods have their own tabs by the backpack (owner, 23 Dec 2026), not a line each here.
  const sectionZasoby = () => {
    const s = section(tx('Sakiewka', 'Purse'), 'k-zasoby');
    const line = (icon: Node | string, name: string, n: number, width: number) => {
      const r = el('div', 'k-res');
      const ic = el('span', 'k-res-ic');
      ic.append(icon);
      r.append(ic, el('span', 'k-res-name', name), drums(n, width));
      return r;
    };
    const gold = line('🪙', tx('Złoto', 'Gold'), session.coins, 7);
    gold.classList.add('k-gold');
    s.append(gold);
    const memory=session.story.f07?.kamien;
    if(memory&&!memory.depozyt)s.append(line('🪨',tx('Kamień pamięci','Memory stone'),1,1));
    if (session.diamenty) {
      const pic = document.createElement('img');
      pic.src = `${import.meta.env.BASE_URL}${itemAssetUrl('diament')}`;
      s.append(line(pic, tx('Diamenty', 'Diamonds'), session.diamenty, 4));
    }
    for (const k of ownedAmmo()) {
      const pic = document.createElement('img');
      pic.src = `${import.meta.env.BASE_URL}${itemAssetUrl(k)}`;
      pic.className = 'k-res-pic';
      s.append(line(pic, tx(AMUNICJA[k].nazwa, { strzaly: 'Arrows', belty: 'Bolts', naboje: 'Bullets' }[k]), gear.ammo[k], 3));
    }
    for (const b of bags) s.append(line(Object.assign(document.createElement('img'), { src: b.url, alt: '' }), b.name + tx(' · noce', ' · nights'), b.nights, 4));
    return s;
  };

  // ---------------------------------------------------------------- Dziennik zadań
  const pageZadania = () => {
    const s = section('Dziennik zadań');
    const quests = host.quests();
    const log = el('div', 'c-quests');
    if (!quests.some((q) => q.id !== 'odlamki')) log.append(el('div', 'c-quest', 'Brak aktywnych zadań. Zapytaj w świątyni, urzędzie, na policji albo porozmawiaj z mieszkańcami.'));
    for (const q of quests) {
      const row = el('div', 'c-quest');
      const dot = el('span', 'c-qdot', q.main ? '⭐' : '');
      dot.style.background = q.main ? 'transparent' : q.color;
      const txt = el('div', 'c-qtext');
      const name = el('b', '', q.title);
      name.style.color = q.color;
      txt.append(name);
      if (q.start) txt.append(el('small', '', `📍 Start: ${q.start}`));
      txt.append(el('small', '', `👉 Teraz: ${q.text}`));
      for (const a of q.akcje ?? []) {
        const b = el('button', 'c-btn', a.tekst);
        b.onclick = () => { a.wybierz(); render(); };
        txt.append(b);
      }
      if (q.far) txt.append(el('small', '', `🧭 Cel: ${q.far}`));
      if (q.far && !q.bezStrzalki) {
        const b = el('button', `c-btn c-arrow${q.arrow ? '' : ' c-muted'}`, q.arrow ? '➤ Strzałka włączona' : '➤ Włącz strzałkę') as HTMLButtonElement;
        b.onclick = () => {
          host.toggleArrow(q.id);
          render();
        };
        txt.append(b);
        if (host.showQuestOnMap) {
          const mapButton = el('button', 'c-btn', tx('Pokaż na mapie', 'Show on map'));
          mapButton.onclick = () => host.showQuestOnMap?.(q.id);
          txt.append(mapButton);
        }
      }
      row.append(dot, txt);
      log.append(row);
    }
    s.append(log);
    body.append(s);
  };

  // ------------------------------------------- Gablota (content/odlamki.ts): przyszły Rezonator – dowody i sygnatury.
  // Pokazuje tylko zebrane próbki, bez licznika „N z M” i bez listy brakujących miejsc (gracz nie wie za dużo).
  const gablotaOdlamkow = () => {
    const mam = ODLAMKI.filter((o) => session.flagi[ODLAMKI_SMOK.klucz(o.id)]);
    if (!zlozaWlaczone() || !mam.length) return null;
    const s = section(`${tr(ODLAMKI_TEKSTY.gablota)}: ${tr(nazwaZloz(session.flagi))}`);
    const g = el('div', 'k-gablota');
    for (const o of mam) {
      const c = el('div', 'k-odlamek');
      const img = document.createElement('img');
      img.src = obrazBryly(o.odcien).toDataURL();
      img.alt = tr(o.nazwa);
      const sila = session.flagi[ODLAMKI_SMOK.droga(o.id)] === 3;
      c.append(img, el('b', '', tr(o.nazwa)), el('small', '', sila ? `${tr(o.cecha)} (${tr(ODLAMKI_TEKSTY.zdobytaSila)})` : tr(o.cecha)));
      g.append(c);
    }
    s.append(g);
    if (mam.length >= 2) s.append(el('div', 'k-sub', tr(ODLAMKI_TEKSTY.porownanie)));
    return s;
  };

  // ---------------------------------------------------------------- Księga osiągnięć
  const pageKsiega = () => {
    const st = session.stats;
    const stan = stanOsiagniec();
    const zabite = stan.zabite;
    const gablota = gablotaOdlamkow();
    if (gablota) body.append(gablota);
    if(session.flagi.gryzel){
      const diary=section(tx('Pamiętnik postaci','Character journal'));
      const worlds = session.flagi.gryzelMapa === 2 ? biomes : legacyBiomes;
      const biome = worlds[session.flagi.gryzelBiom] ?? worlds[0];
      const plan = lastPlan(session.flagi, st.kills.Gryzel, lang);
      diary.append(el('div', 'k-sub', new Date(session.flagi.gryzel).toLocaleDateString(lang === 'pl' ? 'pl-PL' : 'en-GB') + ' · ' + tx(biome[0], biome[1])),
        el('div', '', session.flagi.gryzelFlor?tx('Flor Nienaruszalny schował się pod liściem. Kijanki jeszcze długo krążyły wokół wyspy.',
          'Flor the Unbroken sank beneath a leaf. The tadpoles circled the island long after.') : session.flagi.gryzelOby?tx('Oby padł. Echo uderzeń o stal długo niosło się po jamie.',
          'Oby fell. The clang of steel echoed through the cavern.'):tx('Pokonaliśmy Gryzla.','We defeated Grisel.')));
      if (plan) {
        diary.append(el('strong', '', plan.title + ' · ' + tx('legendarny schemat ', 'legendary blueprint ') + plan.progress));
        if (plan.latest) diary.append(el('div', '', plan.latest[1]));
        diary.append(el('div', 'k-sub', plan.complete
          ? tx('Pamiętam już cały schemat. Mogę go odtworzyć u kowala pod znakiem kowadła.',
               'I remember the entire blueprint. I can show it to the smith at the anvil sign.')
          : tx('Kowal pod znakiem kowadła pomoże mi odtworzyć wspomnienia.',
               'The smith at the anvil sign can help me recall these memories.')));
      }
      body.append(diary);
    }
    const s = section('Księga osiągnięć');
    const seals = el('div', 'k-seals');
    let got = 0;
    for (const o of OSIAGNIECIA) {
      const ile = o.ile(stan);
      const ok = ile >= o.cel;
      if (ok) got++;
      const c = el('div', `k-seal${ok ? ' k-seal-on' : ''}`);
      c.append(el('div', 'k-seal-ic', o.ikona), el('div', 'k-seal-name', o.nazwa), el('div', 'k-seal-desc', o.opis));
      if (!ok) {
        const pr = el('div', 'k-seal-pr', `${Math.floor(Math.min(ile, o.cel)).toLocaleString('pl-PL')} / ${o.cel.toLocaleString('pl-PL')}`);
        c.append(pr);
      }
      seals.append(c);
    }
    // One seal per quest series (admin panel „Główna nazwa questa”): all its missions done.
    const series = new Map<string, { all: number; done: number }>();
    for (const m of [...MISJE, ...session.extra]) {
      if (!m.seria) continue;
      const v = series.get(m.seria) ?? { all: 0, done: 0 };
      v.all++;
      if (session.missions[m.id] === 'done') v.done++;
      series.set(m.seria, v);
    }
    for (const [name, v] of series) {
      const ok = v.done >= v.all;
      if (ok) got++;
      const c = el('div', `k-seal${ok ? ' k-seal-on' : ''}`);
      c.append(el('div', 'k-seal-ic', '⚙'), el('div', 'k-seal-name', name), el('div', 'k-seal-desc', 'Ukończ całą historię.'));
      if (!ok) c.append(el('div', 'k-seal-pr', `${v.done} / ${v.all}`));
      seals.append(c);
    }
    s.append(el('div', 'k-sub', `Zdobyte pieczęcie: ${got} z ${OSIAGNIECIA.length + series.size}`), seals);
    body.append(s);
    const t = section('Kronika');
    const kills = (Object.entries(st.kills) as [string, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    t.append(rows([
      ['🚶 W drodze', formatCzasKrotki(st.m)],
      ['👹 Pokonane potwory', String(zabite)],
      ...kills.map(([k, n]) => [`   ${k==='Gryzel'||k==='Oby'||k==='Flor'?demonName(k,lang):ENEMY_KINDS[k as keyof typeof ENEMY_KINDS]?.name ?? k}`, String(n)] as [string, string]),
      ['🏆 Rozbite gangi', String(st.gangs ?? 0)],
      ['⚔ Wygrane pojedynki', String(st.duels ?? 0)],
      ['📜 Wykonane zlecenia', String(st.missions)],
      ['🧩 Rozwiązane zagadki', String(st.riddles ?? 0)],
      ['🍎 Zebrane plony', String(st.fruit)],
      ['💰 Zarobione', `${st.earned} złota`],
      ['🛒 Wydane', `${st.spent} złota`],
    ]));
    body.append(t);
  };

  let probaKsiegi = 0;
  const render = () => {
    const keep = body.scrollTop;
    body.replaceChildren();
    tabs.replaceChildren();
    actions.replaceChildren();
    page = fitPage(page);
    const tabsForScreen = pages();
    if (partyEnabled()) tabsForScreen.splice(-1,0,['party','⚑',tx('Drużyna','Party')]);
    else if (page === 'party') page = fitPage('kufer');
    for (const [id, icon, label] of tabsForScreen) {
      const t = el('button', `k-tab${id === page ? ' k-tab-on' : ''}`) as HTMLButtonElement;
      t.type = 'button';
      t.append(el('span', 'k-tab-ic', icon), el('span', 'k-tab-l', label));
      t.setAttribute('aria-pressed', String(id === page));
      t.dataset.strona = id;
      t.title = t.ariaLabel = label;
      t.onclick = () => {
        page = id;
        probaKsiegi = 0;
        render();
        body.scrollTop = 0;
      };
      tabs.append(t);
    }
    if (page === 'kufer') {
      const cols = el('div', 'k-cols');
      cols.append(podstawy(), sectionPostac(), sectionStan(), sectionZasoby());
      body.append(cols);
    } else if (page === 'postac') body.append(sectionPostac());
    else {
      dispose?.();
      dispose = null;
      if (page === 'stan') {
        const cols = el('div', 'k-cols2');
        cols.append(podstawy(), sectionStan(), sectionZasoby());
        body.append(cols);
      }
      else if (page === 'zasoby') body.append(sectionZasoby());
      else if (page === 'zadania') pageZadania();
      else if (page === 'party') {
        const panel = section(tx('Drużyna','Party'));
        panel.classList.add('d-well');
        body.append(panel);
        dispose = partyPanel(panel);
      }
      else if (page === 'opcje') {
        const panel = el('div', 'k-opcje'), lista = el('section');
        lista.append(el('h3', '', tx('Gra', 'Game')));
        for (const [tekst, akcja] of host.opcje ?? []) {
          const b = el('button', '', tekst);
          b.onclick = () => { closeCharacter(); akcja(); };
          lista.append(b);
        }
        panel.append(lista, ustawieniaKlawiszy());
        body.append(panel);
      }
      else if (page === 'stwory') {
        const proba = probaKsiegi++;
        body.append(stronaKsiegiStworow(host, () => { if (open && page === 'stwory') render(); }, proba));
      } else pageKsiega();
    }
    body.scrollTop = keep;
    slider.update();
  };
  const slider = brassScroll(box, body);

  render();
  if (scrollTo) document.getElementById(scrollTo)?.scrollIntoView({ block: 'start' });
  if (host.page !== 'gold') pokazWygladRaz(root);
}

// Wait for an equipment visit. Opening the journal first must not consume this hint.
function pokazWygladRaz(root: HTMLElement) {
  const pic = root.querySelector<HTMLButtonElement>('.k-dag-pic');
  if (session.immortal || !pic || pic.getAttribute('aria-expanded') === 'true') return;
  const klucz = 'exp-wyglad-pokazany:' + session.name.toLowerCase();
  try {
    if (localStorage.getItem(klucz)) return;
    localStorage.setItem(klucz, '1');
  } catch { return; }
  // An inline hint leaves the very first drag available, including on touch screens.
  const opis = el('div', 'k-styl-pomoc', tx('Dotknij postaci, by zmienić wygląd. Przeciągnij, by ją obrócić.',
    'Tap the character to change appearance. Drag to rotate.'));
  root.querySelector('.k-lewa')?.append(opis);
}

/** A label/value list, one stat per row (the shop's item card uses the same pattern: `dl.s26-stats`). */
function rows(list: ([string, string] | [string, string, string])[]) {
  const out = el('div', 'c-statlist');
  for (const [k, v, cls] of list) {
    const row = el('div', cls ? `c-stat ${cls}` : 'c-stat');
    row.append(el('span', 'c-stat-k', k), el('span', 'c-stat-v', v));
    out.append(row);
  }
  return out;
}

function statRows(id: string, offHand: boolean): StatRow[] {
  const it = item(id);
  if (!it || it.miejsce === 'talizman' || it.miejsce === 'amulet' || it.pojazd) return [];
  if (it.miejsce === 'bron') return weaponRows(it, offHand ? 'off' : 'owned');
  const rodzaj = it.miejsce === 'dystans' && it.rodzaj;
  const what = rodzaj === 'magia' ? tx('Moc czarów', 'Spell power') : rodzaj === 'luk' ? tx('Moc strzał', 'Arrow power') : tx('Pancerz', 'Armour');
  const out: StatRow[] = [[what, rodzaj ? `+${it.moc}` : String(it.moc)]];
  const worn = item(gear.equip[it.miejsce]);
  if (worn && worn.miejsce === it.miejsce && worn.id !== id && (worn.rodzaj ?? '') === (it.rodzaj ?? '')) {
    const d = it.moc - worn.moc;
    out.push([tx('Masz założone', 'Equipped'), `${rodzaj ? '+' : ''}${worn.moc}${d ? ` (${d > 0 ? '▲ +' : '▼ '}${d})` : tx(', tyle samo', ', same')}`]);
  }
  if (it.miejsce === 'dystans' && it.rodzaj === 'luk') out.push(['W kołczanie', `${gear.ammo.strzaly} / ${STRZALY.kolczan} strzał`]);
  out.push(...pancerzRows(it));
  return out;
}

/** "Wytrzymałość" 312/600 – its own row, for things that wear out (worn, broken, glass). */
function wearRow(id: string): [string, string] | null {
  const c = condition(id);
  if (!c) return null;
  const it = item(id);
  const wears = session.level.zuzycie || it?.szklany;
  const label = tx('Wytrzymałość', 'Durability');
  if (!wears && c.left > 0) return [label, tx('nie zużywa się na tym poziomie', 'no wear at this difficulty')];
  return c.left <= 0
    ? [label, tx('🔧 zepsuty – napraw w sklepie', '🔧 broken – repair at a shop')]
    : [label, `${c.left} / ${c.max}${it?.szklany ? tx(' (potem pęknie)', ' (then shatters)') : ''}`];
}

/**
 * The item's card: icon + name up top, then every stat on its own row (attack/defence vs. what's worn, the
 * skill it trains, durability, an imbued essence), the description last as plain text (owner, 26 Oct 2026:
 * the old single packed sentence – name, comma, a stat +1, a value – was unreadable; this is the same
 * icon/name/stats/description layout the HTML shop already uses for its item card).
 */
function itemCard(id: string, offHand: boolean) {
  const it = item(id);
  const card = el('div', `c-card-body${it && ['bron', 'zbroja', 'helm', 'buty'].includes(it.miejsce) ? ' weapon-card' : ''}`);
  const head = el('div', 'c-card-head');
  const icon = el('span', 'c-card-icon');
  icon.append(slotIcon({ item: id }));
  // Big item card: the artist's 256 px picture instead of enlarging the 64 px icon (order 45).
  const big = card.classList.contains('weapon-card') ? itemLargeUrl(id) : null;
  const pic = icon.querySelector('img');
  if (big && pic && big !== pic.getAttribute('src')) { pic.src = big; pic.classList.add('item-hd'); }
  const dots = qualityDots(id); if (dots) icon.append(dots);
  head.append(icon, el('div', 'c-card-name', it ? shopName(it) : id));
  card.append(head);
  const list: ([string, string] | [string, string, string])[] = statRows(id, offHand);
  const k = skillOfItem(id);
  if (it && it.miejsce !== 'bron') list.push(...requirementRows(it));
  // The special attack comes from the equipment (owner, 24 Nov 2026): what this item gives, or – for the weapon in
  // hand – what the hand + second hand give together right now.
  if (it?.miejsce === 'bron' && k) {
    const druga = gear.equip.bron === id ? gear.equip.dystans : null;
    if (it.oburacz) list.push([tx('Chwyt', 'Grip'), tx('Oburącz', 'Two-handed')]);
    if (konfliktRak(id)) list.push(['Ekwipunek', konfliktRak(id), 'brak']);
    list.push([tx('Atak specjalny', 'Special attack'), umiejetnoscOId(specjalnyBroni(id) ?? specjalnyZEkwipunku(k, druga, id)).nazwa]);
  } else if (it?.miejsce === 'dystans') {
    if (konfliktRak(id)) list.push(['Ekwipunek', konfliktRak(id), 'brak']);
    const reka = gear.equip.bron ? skillOfItem(gear.equip.bron) : null;
    const z = it.rodzaj === 'magia' ? 'magia' : it.rodzaj === 'luk' ? 'luk' : 'miecz';
    if (z === 'miecz' || !reka || reka === z) list.push([tx('Atak specjalny', 'Special attack'), umiejetnoscOId(specjalnyZEkwipunku(z, id, gear.equip.bron)).nazwa]);
  }
  // The item's own power (glow, lightning, the blows' element, its own special): from skill N (red until then).
  const moce = [
    ...(it?.efekt && MOCE[it.efekt] ? [MOCE[it.efekt]] : []),
    ...(it?.zywiol ? [`ciosy: ${ZYWIOLY[it.zywiol].ikona} ${ZYWIOLY[it.zywiol].nazwa.toLowerCase()}`] : []),
    ...(it?.specjalny ? [umiejetnoscOId(it.specjalny).nazwa] : []),
  ];
  if (it && moce.length && it.miejsce !== 'talizman' && (it.mocWymaga || it.zywiol || it.efekt === 'pioruny' || it.efekt === 'swiatlo')) {
    const ps = powerSkill(id);
    list.push([it.mocWymaga ? `Moc od ${UMIEJETNOSCI[ps].dopelniacz} ${it.mocWymaga}` : 'Moc', moce.join(' · '), ...(powerRequirement(id) ? ['brak'] : [])] as [string, string, string] | [string, string]);
  }
  if (it?.lancuch) list.push([`Łańcuch piorunów od ${UMIEJETNOSCI.magia.dopelniacz} ${it.lancuch.magia}`, `${Math.round(it.lancuch.szansa * 100)}% ciosów`, ...(lancuchWymaga(id) ? ['brak'] : [])] as [string, string, string] | [string, string]);
  const w = wearRow(id);
  if (w) list.push(w);
  // What the blows carry right now (essence, else the weapon's own power), for the weapon in hand.
  if (it?.miejsce === 'bron' && (gear.equip.bron === id || offHand)) { const z = zywiolBroni(id) ?? (it.rodzaj === 'magia' ? 'magia' : 'fizyczny'); list.push([tx('Żywioł ciosów', 'Element'), `${ZYWIOLY[z].ikona} ${ZYWIOLY[z].nazwa}`]); }
  if (list.length) card.append(rows(list));
  if (it?.opis) card.append(el('div', 'c-card-desc', it.opis));
  if (it?.leczenie) card.append(el('div', 'c-card-desc', `Leczy: +${it.leczenie} ${it.leczenie === 1 ? 'serce' : it.leczenie < 5 ? 'serca' : 'serc'}. Zużywane po miksturach i jadalnych zbiorach.`));
  return card;
}

/** Names of item powers on the item card. */
const MOCE: Record<string, string> = { swiatlo: 'świeci (widać dalej)', pioruny: 'pioruny', szczescie: 'szczęście', szybkosc: 'szybkość', zycie: 'życie', celnosc: 'celność', obrona: 'obrona' };

/**
 * A brass slider along the trunk's right edge (owner, 6 Oct 2026: on a phone, swiping the trunk
 * fought with dragging things): a rail with a valve-wheel knob, shown only when the page doesn't fit.
 * Drag the knob or tap the rail; the page also still scrolls the usual way.
 */
function brassScroll(box: HTMLElement, body: HTMLElement) {
  const rail = el('div', 'k-rail');
  const knob = el('div', 'k-knob');
  rail.append(knob);
  box.append(rail);
  const update = () => {
    const max = body.scrollHeight - body.clientHeight;
    rail.style.display = max > 4 ? '' : 'none';
    if (max <= 4) return;
    rail.style.top = `${body.offsetTop + 6}px`;
    rail.style.height = `${body.offsetHeight - 12}px`;
    const free = rail.clientHeight - knob.offsetHeight;
    knob.style.transform = `translateY(${(free * body.scrollTop) / max}px) rotate(${body.scrollTop / 2}deg)`;
  };
  // In the page's own coordinates (obrot.ts: an upright phone shows the page turned, screen Y isn't the rail's axis).
  const scrollToY = (y: number) => {
    const free = Math.max(1, rail.clientHeight - knob.offsetHeight);
    let top = 0;
    for (let n: HTMLElement | null = rail; n; n = n.offsetParent as HTMLElement | null) top += n.offsetTop;
    const t = (y - top - knob.offsetHeight / 2) / free;
    body.scrollTop = Math.max(0, Math.min(1, t)) * (body.scrollHeight - body.clientHeight);
  };
  rail.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    rail.setPointerCapture(e.pointerId);
    scrollToY(naEkranie(e.clientX, e.clientY).y);
    const move = (ev: PointerEvent) => scrollToY(naEkranie(ev.clientX, ev.clientY).y);
    const up = () => {
      rail.removeEventListener('pointermove', move);
      rail.removeEventListener('pointerup', up);
      rail.removeEventListener('pointercancel', up);
    };
    rail.addEventListener('pointermove', move);
    rail.addEventListener('pointerup', up);
    rail.addEventListener('pointercancel', up);
  });
  body.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  const observer = new ResizeObserver(update);
  observer.observe(body);
  requestAnimationFrame(update);
  const destroy = () => {
    window.removeEventListener('resize', update);
    observer.disconnect();
  };
  return { update, destroy };
}
