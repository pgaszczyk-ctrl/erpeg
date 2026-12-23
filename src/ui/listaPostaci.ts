import { tx } from '../i18n';
import { cleanLook, type Look } from '../look';
import { fryzura, wygladGracza } from './postacEdytor';
import { SKORY_51, WLOSY_51, STROJ_CHIBI } from '../content/wygladPostaci';
import { DOMYSLNA_TRUDNOSC, TRUDNOSCI, trudnoscZWieku } from '../content/trudnosc';

interface Postac {
  name: string;
  look?: Look | null;
  exp: number | string;
  age?: number | null;
  last_seen: string | null;
  created_at?: string;
}

function kiedy(c: Postac) {
  return Date.parse(c.last_seen || '') || Date.parse(c.created_at || '') || 0;
}

// A static sprite per visible row. Share one worker per batch, with no animation loop.
function sylwetki(rows: {canvas: HTMLCanvasElement; hero: Postac}[]) {
  const jobs = rows.filter(r => r.hero.look);
  if (!jobs.length) return;
  let worker: Worker;
  try { worker = new Worker(new URL('../chibi/chibi.worker.ts', import.meta.url), {type:'module'}); }
  catch { return; }
  const timer = window.setTimeout(stop, 10000);
  function stop() { clearTimeout(timer); worker.terminate(); }
  worker.onerror = stop;
  let id = 0;
  function next() {
    const row = jobs[id];
    if (!row?.canvas.isConnected) return stop();
    const w = wygladGracza(cleanLook(row.hero.look), row.hero.name);
    const o = {styl:'A', plec:w.p, fryz:fryzura(w.p,w.f).chibi, fryzId:w.f, twarzId:w.t ?? 0, zarost:w.z ?? 0, portret:true,
      rekrut:true, podwiniete:1, kolory:{skora:SKORY_51[w.s].hex, wlosy:WLOSY_51[w.w].hex,
        mundur:STROJ_CHIBI.koszula, spodnie:STROJ_CHIBI.spodnie, szal:'#c64430'}};
    worker.postMessage({id, o, yaw:.16, faza:0, H:56});
  }
  worker.onmessage = ({data}) => {
    const {canvas} = jobs[id];
    if (!canvas.isConnected) return stop();
    const ctx = canvas.getContext('2d');
    if (!data.failed && ctx) {
      ctx.putImageData(new ImageData(new Uint8ClampedArray(data.px), data.w, data.h),
        Math.round(32-data.ox), 60-data.oy);
      canvas.classList.add('m-drawn');
    }
    id++;
    next();
  };
  next();
}

export function pokazPostacie<T extends Postac>(list: HTMLElement, chars: T[],
    select: (c: T, button: HTMLButtonElement) => void) {
  const sorted = [...chars].sort((a,b) => kiedy(b)-kiedy(a));
  list.replaceChildren();
  if (!sorted.length) {
    list.textContent = tx('Brak postaci. Stwórz pierwszą postać.', 'No characters yet. Create your first one.');
    return;
  }
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'm-link m-more';
  const toggle = (open: boolean) => {
    more.textContent = open ? tx('Pokaż mniej','Show less') : tx('Więcej','More') + ' (+' + (sorted.length-3) + ')';
    more.setAttribute('aria-expanded', String(open));
  };
  function append(chars: T[]) {
    const batch = chars.map(hero => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'm-btn m-char m-hero';
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 64;
      canvas.setAttribute('aria-hidden','true');
      const info = document.createElement('span');
      const name = document.createElement('b');
      name.textContent = hero.name;
      const stats = document.createElement('small');
      const level = trudnoscZWieku(hero.age ?? 12);
      const mode = TRUDNOSCI[level];
      const label = level === DOMYSLNA_TRUDNOSC ? tx('Normalny','Normal') : tx(mode.nazwa,mode.en);
      stats.textContent = [hero.exp + ' EXP', label].filter(Boolean).join(' · ');
      info.append(name,stats);
      if (hero.last_seen && Number.isFinite(Date.parse(hero.last_seen))) {
        const date = document.createElement('small');
        date.textContent = tx('Ostatnia gra ', 'Last played ') + new Date(hero.last_seen).toLocaleDateString(tx('pl-PL','en-GB'));
        info.append(date);
      }
      const arrow = document.createElement('span');
      arrow.textContent = '▶';
      arrow.setAttribute('aria-hidden','true');
      row.append(canvas, info, arrow);
      row.onclick = () => select(hero,row);
      list.append(row);
      return {canvas,hero};
    });
    sylwetki(batch);
  }
  append(sorted.slice(0,3));
  if (sorted.length <= 3) return;
  toggle(false);
  list.append(more);
  more.onclick = () => {
    const expand = more.getAttribute('aria-expanded') !== 'true';
    if (expand) {
      more.remove();
      append(sorted.slice(3));
      list.append(more);
      list.querySelectorAll('button')[3].focus({preventScroll:true});
    } else {
      for (const extra of Array.from(list.querySelectorAll('.m-char')).slice(3)) extra.remove();
      more.focus();
    }
    toggle(expand);
  };
}
