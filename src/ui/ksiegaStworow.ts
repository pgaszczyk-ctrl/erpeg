// Księga stworów (atlas łowisk i bestiariusza, etap 2a – właściciel 13.12.2026): zakładka Kufra obok Księgi osiągnięć.
// Karta każdej rodziny z content/bestiariusz.ts KSIEGA. Przed pierwszym spotkaniem tylko cień sylwetki i „Spotykany: …”;
// po spotkaniu rysunek (ten sam generator chibi co w świecie, z boku), rola z podpowiedzią ruchu, sztuczka, trop,
// łup, licznik pokonanych i odznaka za elitę. Teksty PL/EN; przy „Bez pająków” pająk to Przędziuch.
import { KSIEGA, ROLE, kartaRodzaju } from '../content/bestiariusz';
import { session } from '../quests';
import { tx } from '../i18n';
import { ENEMY_KINDS } from '../objects/Slime';
import type { RodzajWroga } from '../content/fabula';

const STYL = `
.ks-head { display:flex; justify-content:space-between; align-items:baseline; gap:8px; margin:2px 0 8px; }
.ks-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(230px, 1fr)); gap:10px; }
.ks-card { position:relative; display:grid; grid-template-columns:76px 1fr; gap:8px; padding:8px; background:#2a2018; border:2px solid #1e1a24;
  box-shadow: inset 0 0 0 2px #6b4a2a, 3px 3px 0 #120e14; color:#efe3c8; font-size:13px; line-height:1.3; }
.ks-card.ks-nie { opacity:.82; }
.ks-pic { width:76px; height:76px; display:flex; align-items:center; justify-content:center; background:#d8c8a0;
  border:2px solid #1e1a24; box-shadow: inset 0 0 0 2px #b89a5a; }
.ks-pic img { max-width:72px; max-height:72px; image-rendering:pixelated; }
.ks-nie .ks-pic img { filter: brightness(0) opacity(.55); }
.ks-name { font-weight:bold; color:#f7d27a; font-size:15px; }
.ks-new { position:absolute; top:-6px; right:-4px; background:#b8862a; color:#1e1a24; font-size:10px; font-weight:bold; padding:1px 5px; border:2px solid #1e1a24; }
.ks-row { margin-top:2px; }
.ks-row b { color:#d9b46a; font-weight:normal; }
.ks-badge { display:inline-block; margin-top:4px; padding:1px 6px; background:#3a2a1a; border:1px solid #c9993a; color:#f2c84a; font-size:12px; }
.ks-badge.off { border-color:#5a4a3a; color:#8a7a62; }
`;

export interface HostKsiegi {
  obrazStwora?: (rodzaj: string) => string | undefined;
}

function el(tag: string, cls?: string, txt?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt !== undefined) e.textContent = txt;
  return e;
}

/** Ile kart poznanych (widziany albo pokonany którykolwiek rodzaj karty). */
export function poznane(): { ile: number; z: number } {
  let ile = 0;
  for (const k of KSIEGA) if (k.rodzaje.some(widziany)) ile++;
  return { ile, z: KSIEGA.length };
}

function widziany(r: string) {
  const st = session.stats;
  return !!st.widziane?.[r] || (st.kills[r] ?? 0) > 0;
}

/**
 * Strona Księgi stworów. `odswiez` – gdy rysunek jeszcze się liczy w tle, strona przerysuje się za chwilę
 * (najwyżej kilka razy).
 */
export function stronaKsiegiStworow(host: HostKsiegi, odswiez: () => void, proba = 0): HTMLElement {
  const root = el('div', 'ks');
  const st = el('style');
  st.textContent = STYL;
  root.append(st);
  const { ile, z } = poznane();
  const head = el('div', 'ks-head');
  head.append(el('h3', 'k-h', tx('Księga stworów', 'Bestiary')), el('span', 'k-sub', tx(`Poznane: ${ile} z ${z}`, `Known: ${ile} of ${z}`)));
  root.append(head);
  root.append(el('div', 'k-sub', tx('Każdy region ma swoje stwory – podróżuj, żeby zapełnić Księgę.', 'Every region has its own creatures – travel to fill the Book.')));
  const grid = el('div', 'ks-grid');
  let brakuje = false;
  for (const k of KSIEGA) {
    const zna = k.rodzaje.some(widziany);
    const card = el('div', `ks-card${zna ? '' : ' ks-nie'}`);
    const pic = el('div', 'ks-pic');
    const url = host.obrazStwora?.(k.rodzaje[0]);
    if (url) {
      const img = Object.assign(document.createElement('img'), { src: url, alt: zna ? k.nazwa() : '?' });
      // Całkowite powiększenie (ostre piksele), żeby rysunek wypełniał ramkę.
      img.onload = () => { const s = Math.max(1, Math.floor(72 / Math.max(img.naturalWidth, img.naturalHeight))); img.style.width = img.naturalWidth * s + 'px'; img.style.height = img.naturalHeight * s + 'px'; };
      pic.append(img);
    }
    else { brakuje = true; pic.append(el('span', '', '…')); }
    const info = el('div');
    info.append(el('div', 'ks-name', zna ? k.nazwa() : '???'));
    const row = (l: string, v: string) => { const r = el('div', 'ks-row'); r.append(el('b', '', `${l}: `), document.createTextNode(v)); info.append(r); };
    row(tx('Spotykany', 'Found'), tx(k.region.pl, k.region.en));
    if (zna) {
      const rola = ROLE[k.rola];
      row(tx('Rola', 'Role'), `${tx(rola.pl, rola.en)} – ${tx(rola.jak.pl, rola.jak.en)}`);
      if (k.sztuczka) row(tx('Sztuczka', 'Trick'), k.sztuczka());
      row(tx('Trop', 'Sign'), tx(k.trop.pl, k.trop.en));
      row(tx('Łup', 'Loot'), k.lup());
      const zabite = k.rodzaje.reduce((n, r) => n + (session.stats.kills[r] ?? 0), 0);
      row(tx('Pokonane', 'Defeated'), String(zabite));
      for (const e of k.elity) {
        const ma = (session.stats.kills[e] ?? 0) > 0;
        const nazwa = kartaRodzaju(e)?.rodzaje[0] === e ? kartaRodzaju(e)!.nazwa() : ENEMY_KINDS[e as RodzajWroga]?.name ?? e;
        info.append(el('div', `ks-badge${ma ? '' : ' off'}`, `${ma ? '⭐' : '☆'} ${tx('Elita', 'Elite')}: ${ma ? nazwa : '???'}`));
      }
    }
    if (k.nowy) card.append(el('div', 'ks-new', tx('NOWE', 'NEW')));
    card.append(pic, info);
    grid.append(card);
  }
  root.append(grid);
  if (brakuje && proba < 6) setTimeout(odswiez, 700);
  return root;
}
