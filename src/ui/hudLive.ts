import { cssHp } from './paskiHp';
import { skroty } from '../skroty';
// The controls of the new-controls test (walka/live.ts, owner 26 Oct 2026), laid out like the new exp-lore:
//  - bottom right an ATTACK stick: a tap attacks (the nearest enemy), dragging aims (a bow/wand shows the aim line),
//    letting go attacks that way; held still long enough it is the strong blow;
//  - left of it the SKILL chosen at a training place (costs stamina/mana, own cooldown), above it HEAL;
//  - life and stamina/mana are two tubes beside the production telescope HUD's portrait (hudTeleskop.ts
//    teleskopRurki/ustawRurki – owner: „użyj tego HUD-u, tylko dodaj 2 rurki”, no life flask);
//  - the movement joystick stays a Phaser drawing bottom-left (UIScene), fixed in place.
// Plain HTML outside #game, so taps on it never reach the joystick or the map.
import { pressAttack, dragAttack, releaseAttack, cancelPress, requestUnik, requestStrong, requestHeal, requestInteraction } from '../controls';
import { tx } from '../i18n';
import { naEkranie } from '../obrot';
import { ustawRurki } from './hudTeleskop';
import { comicHud, mountComicHud, comicIcon } from './comicHud';
import { zastosujKompakt } from './kompakt';

export interface LiveHudView {
  hp: number;
  maxHp: number;
  extra: number;
  zatruty?: boolean;
  potions: number;
  fruit: number;
  noHeal: boolean;
  bron: { pic: string | null; label: string; warn: boolean; title: string; amunicja?: number; ikonaAmunicji?: string };
}

export interface LiveZasoby {
  cel?: { nazwa: string; hp: number; kolor: number; lider: boolean };
  unik: { czas: number; stac: boolean; koszt: number };
  s: number;
  sMax: number;
  m: number;
  mMax: number;
  magia: boolean;
  wyczerpany: boolean;
  /** Out of breath: attack, special and dodge don't answer. */
  zadyszka?: boolean;
  bezpiecznie: boolean;
  umiej: { nazwa: string; ikona: string };
  wybor?: { id: string; nazwa: string }[];
  wybierz?: (id: string) => void;
  aktywna?: string;
  cooldown?: number;
  cooldownLeft?: number;
  cost?: number;
  gotowy: boolean;
  stac: boolean;
}

/** How far the fixed joystick and the attack buttons stand in from the screen's edges (owner, 26 Oct 2026: they sat
 * right at the edge – too far for the thumbs). */
export const ODSTEP_OD_KRAWEDZI = 40;

const CSS = `
#hud-ster{position:fixed;inset:0;z-index:6;pointer-events:none;font-family:'Alegreya Sans',system-ui,sans-serif}
#hud-ster.off{display:none}#hud-ster.dim{opacity:.4}#hud-ster.dim *{pointer-events:none!important}
#hud-ster .hs{position:absolute;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;
  border-radius:50%;display:grid;place-items:center;cursor:pointer;padding:0;color:#fff3ce}
#hud-ster .hs-atak{right:calc(${40 + ODSTEP_OD_KRAWEDZI}px + env(safe-area-inset-right));bottom:calc(48px + env(safe-area-inset-bottom));width:100px;height:100px;
  border:2px solid #eac280;background:radial-gradient(circle at 50% 40%,rgba(217,156,62,.32),rgba(60,36,14,.45));
  box-shadow:inset 0 0 0 7px rgba(239,192,107,.22),0 4px 14px rgba(0,0,0,.35)}
#hud-ster .hs-atak .nub{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;
  background:radial-gradient(circle at 40% 35%,#b98a4c,#5e3f1c);border:2px solid #efcf93;box-shadow:0 4px 10px rgba(0,0,0,.4);pointer-events:none;
  display:grid;place-items:center}
#hud-ster .hs-atak .nub img{width:32px;height:32px;image-rendering:pixelated}
#hud-ster .hs-atak.zadyszka{filter:grayscale(.8) brightness(.6)}
#hud-ster .hs-atak .nub b{font-size:22px;line-height:1}
#hud-ster .hs-atak.on{border-color:#ffe2a0;box-shadow:inset 0 0 0 7px rgba(255,214,120,.4),0 0 18px rgba(255,190,80,.45)}
#hud-ster .hs-miernik{position:absolute;left:-14px;top:-14px;width:calc(100% + 28px);height:calc(100% + 28px);overflow:visible;pointer-events:none;opacity:0;transition:opacity .5s}
#hud-ster .hs-miernik.on{opacity:1;transition:opacity .08s}
#hud-ster .hs-miernik path{fill:none;stroke-linecap:round}
#hud-ster .hs-miernik .tlo{stroke:rgba(30,26,36,.85);stroke-width:7}
#hud-ster .hs-miernik .wypelnienie{stroke:#f7c531;stroke-width:4}
#hud-ster .hs-miernik .iskra{fill:#fffbe6;stroke:#f7c531;stroke-width:1;opacity:0;shape-rendering:crispEdges}
#hud-ster .hs-miernik .iskra.blysk{animation:hs-iskra .6s steps(4) both}
@keyframes hs-iskra{0%{opacity:1;fill:#ffffff}50%{opacity:1;fill:#fff1a8}100%{opacity:0}}
#hud-ster .hs-miernik text{font:800 11px 'Alegreya Sans',sans-serif;fill:#f7c531;stroke:#1e1a24;stroke-width:3;paint-order:stroke}
#hud-ster .hs-amm{position:absolute;left:50%;transform:translateX(-50%);bottom:-34px;padding:1px 7px;border-radius:9px;background:#24170b;border:1px solid #c9973f;
  color:#ffe6a8;font:800 12px/16px 'Alegreya Sans',sans-serif;white-space:nowrap;pointer-events:none;box-shadow:0 1px 0 #1e1a24}
#hud-ster .hs-amm.malo{color:#ff8a7a;border-color:#d9534f}
@media (max-height:420px), (orientation:portrait) and (pointer:coarse){#hud-ster .hs-amm{bottom:-27px}}
html body.hud-kompakt #hud-ster .hs-amm{bottom:2px;font-size:11px;line-height:14px}
#hud-ster small{position:absolute;left:50%;transform:translateX(-50%);bottom:-17px;font:800 10px/1 'Alegreya Sans',sans-serif;letter-spacing:1px;
  color:#fff3ce;text-shadow:0 1px 0 #000,0 0 3px #000;white-space:nowrap;pointer-events:none}
#hud-ster .hs-cel{position:absolute;top:calc(7px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(222px,calc(100% - 255px));box-sizing:border-box;padding:2px 7px 5px;
  color:#ffe2a1;background:#24202bed;border:2px solid #14111b;border-radius:6px;box-shadow:inset 0 0 0 1px #926335;text-align:center;font:500 14px/18px 'Alegreya Sans',sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#hud-ster .hs-cel:empty{display:none}
#hud-ster .hs-cel.lider{font-weight:900;color:#ffda74;-webkit-text-stroke:.35px currentColor}
#hud-ster .hs-cel:after{content:"";display:block;height:5px;border:1px solid #100d1c;
  clip-path:polygon(2px 0,calc(100% - 2px) 0,100% 2px,100% 5px,calc(100% - 2px) 100%,2px 100%,0 5px,0 2px);
  background:linear-gradient(#fff5e17a 1px,transparent 1px) left/var(--hp) 100% no-repeat,
    linear-gradient(to right,var(--kolor-hp) var(--hp),#100d1c var(--hp))}
#hud-ster .hs-unik{right:calc(202px + env(safe-area-inset-right));bottom:calc(145px + env(safe-area-inset-bottom));width:57px;height:59px;background:#30485b;border:2px solid #f0ca87}
#hud-ster .hs-unik svg{width:63%;height:63%;pointer-events:none}
#hud-ster .hs-unik .hs-cd{border-radius:50%}
@media (max-height:420px),(orientation:portrait) and (pointer:coarse){#hud-ster .hs-unik{right:calc(239px + env(safe-area-inset-right));bottom:calc(106px + env(safe-area-inset-bottom));width:50px;height:52px}}
html body.hud-kompakt #hud-ster .hs-unik{right:calc(var(--kr) + 137px * var(--k));bottom:calc(var(--kb) + 86px * var(--k));width:calc(50px * var(--k));height:calc(53px * var(--k))}
#hud-ster .hs-spec{right:calc(${154 + ODSTEP_OD_KRAWEDZI}px + env(safe-area-inset-right));bottom:calc(50px + env(safe-area-inset-bottom));width:70px;height:70px;font-size:26px;
  border:2px solid #f0ca87;background:radial-gradient(circle at 40% 35%,#3a5c55,#1d3833);box-shadow:0 4px 14px rgba(0,0,0,.4)}
#hud-ster .hs-lecz{right:calc(${62 + ODSTEP_OD_KRAWEDZI}px + env(safe-area-inset-right));bottom:calc(242px + env(safe-area-inset-bottom));width:56px;height:56px;font-size:22px;
  border:2px solid #e8a3a0;background:radial-gradient(circle at 40% 35%,#7d2a26,#3d1210);box-shadow:0 4px 14px rgba(0,0,0,.4)}
#hud-ster .hs-akcja{right:calc(102px + env(safe-area-inset-right));bottom:calc(168px + env(safe-area-inset-bottom));width:56px;height:56px;
 border:2px solid #f0ca87;background:radial-gradient(circle at 40% 35%,#54705a,#243d32);box-shadow:0 4px 14px #0006}
#hud-ster .hs-akcja:disabled{pointer-events:none}
#hud-ster .hs-akcja.gotowa{filter:brightness(1.25) drop-shadow(0 0 5px #ffd36a)}
#hud-ster .hs-akcja:active{filter:brightness(1.3)}
#hud-ster .hs-akcja .hs-icon{width:70%;height:70%;display:grid;place-items:center;pointer-events:none}
#hud-ster .hs-akcja svg{width:100%;height:100%}
#hud-ster .nie{filter:grayscale(.85) brightness(.7)}
#hud-ster .hs-n{position:absolute;right:-4px;top:-4px;min-width:18px;height:18px;border-radius:9px;background:#24170b;border:1px solid #c9973f;
  font:700 11px/16px sans-serif;color:#fff;text-align:center;pointer-events:none}
#hud-ster .hs-cd{position:absolute;inset:0;border-radius:50%;pointer-events:none;background:conic-gradient(rgba(0,0,0,.55) var(--cd,0%),transparent 0)}
@media (max-height:420px), (orientation:portrait) and (pointer:coarse){#hud-ster .hs-atak{bottom:calc(30px + env(safe-area-inset-bottom));width:90px;height:90px}
  #hud-ster .hs-spec{bottom:calc(32px + env(safe-area-inset-bottom));right:calc(${142 + ODSTEP_OD_KRAWEDZI}px + env(safe-area-inset-right));width:62px;height:62px}
  #hud-ster .hs-lecz{bottom:calc(140px + env(safe-area-inset-bottom));right:calc(${58 + ODSTEP_OD_KRAWEDZI}px + env(safe-area-inset-right));width:50px;height:50px}}
@media (max-height:420px), (orientation:portrait) and (pointer:coarse){#hud-ster .hs-akcja{bottom:calc(125px + env(safe-area-inset-bottom));right:calc(178px + env(safe-area-inset-right));width:50px;height:50px}}
@media (pointer:fine){#hud-ster .hs{transform:scale(.85);transform-origin:right bottom}}

/* Compact (small phones sideways, ui/kompakt.ts; owner, 29 Nov 2026): ATTACK in the bottom-right corner (sizes × --ks, bigger on tablets), the rest close
   on an arc round it, icons only (cost/cooldown as a small number), half see-through until touched; ACT shows only with
   something to act on, HEAL only when hurt with something to heal with. Arc: attack centre C, skill at 180°, heal at
   135°, act at 90°, 86 px from C. */
html body.hud-kompakt #hud-ster{--k:var(--ks,1);--kr:calc(18px * var(--k) + env(safe-area-inset-right));--kb:calc(12px * var(--k) + env(safe-area-inset-bottom))}
html.exp-obrot body.hud-kompakt #hud-ster{--kr:calc(18px * var(--k) + env(safe-area-inset-top));--kb:calc(12px * var(--k) + env(safe-area-inset-right))}
html body.hud-kompakt #hud-ster small{display:none!important}
html body.hud-kompakt #hud-ster .hs{opacity:.72;transition:opacity .15s,transform .18s}
html body.hud-kompakt #hud-ster .hs:active,html body.hud-kompakt #hud-ster .hs-atak.on{opacity:1}
html body.hud-kompakt #hud-ster .hs-atak{right:var(--kr)!important;bottom:var(--kb)!important;width:calc(92px * var(--k))!important;height:calc(96px * var(--k))!important}
html body.hud-kompakt #hud-ster .hs-atak .nub{width:calc(46px * var(--k))!important;height:calc(46px * var(--k))!important;margin:calc(-23px * var(--k)) 0 0 calc(-23px * var(--k))!important}
html body.hud-kompakt #hud-ster .hs-atak .nub img{width:calc(32px * var(--k));height:calc(32px * var(--k))}
html body.hud-kompakt #hud-ster .hs-spec{right:calc(var(--kr) + 102px * var(--k))!important;bottom:calc(var(--kb) + 17px * var(--k))!important;width:calc(60px * var(--k))!important;height:calc(63px * var(--k))!important}
html body.hud-kompakt #hud-ster .hs-lecz{right:calc(var(--kr) + 82px * var(--k))!important;bottom:calc(var(--kb) + 83px * var(--k))!important;width:calc(50px * var(--k))!important;height:calc(53px * var(--k))!important}
html body.hud-kompakt #hud-ster .hs-akcja{right:calc(var(--kr) + 21px * var(--k))!important;bottom:calc(var(--kb) + 108px * var(--k))!important;width:calc(50px * var(--k))!important;height:calc(53px * var(--k))!important}
html body.hud-kompakt #hud-ster .hs-akcja:not(.gotowa),html body.hud-kompakt #hud-ster .hs-lecz.ukryj{opacity:0!important;transform:scale(.5);pointer-events:none!important}
html body.hud-kompakt #hud-ster .hs-akcja.gotowa{opacity:.95}
/* The verb of the selected object (owner, 30 Nov 2026: „przycisk pokazuje napis Zbierz jabłka albo Ścinaj”) – above the
   button, also on the compact HUD where the other labels are hidden. */
#hud-ster .hs-anapis{position:absolute;left:50%;bottom:calc(100% + 4px);transform:translateX(-50%);font:800 12px/1 'Alegreya Sans',sans-serif;
  color:#fff3ce;background:#272224;border:2px solid #171519;padding:3px 6px;white-space:nowrap;pointer-events:none;text-shadow:0 1px 0 #000}
#hud-ster .hs-anapis[hidden]{display:none}
/* Desktop HUD stacks HEAL right above ACT: the plate goes to the left of the button there. */
html body:not(.hud-kompakt) #hud-ster .hs-anapis{left:auto;right:calc(100% + 6px);bottom:50%;transform:translateY(50%)}
html body.hud-kompakt #hud-ster .hs-anapis{font-size:calc(11px * var(--k))}
html body.hud-kompakt #hud-ster .hs-picker{right:calc(var(--kr) + 168px * var(--k))!important;bottom:calc(var(--kb) + 26px * var(--k))!important;width:calc(78px * var(--k))!important}
#hud-ster .hs-koszt{display:none}
html body.hud-kompakt #hud-ster .hs-koszt:not(:empty){display:block;position:absolute;right:0;bottom:2px;min-width:16px;height:16px;padding:0 3px;box-sizing:border-box;
  border:2px solid #19171b;border-radius:3px;background:#e4b34c;color:#201a17;font:900 10px/12px sans-serif;text-align:center;pointer-events:none}
html body.hud-kompakt #hud-ster .hs-koszt.czeka{background:#302b28;color:#fff1c9}
`;

let ster: HTMLDivElement | null = null;
let puscDrazekAtaku: (() => void) | undefined;
let cyklDrazkaAtaku: AbortController | undefined;
let el: {
  atak: HTMLButtonElement; nub: HTMLElement; atakImg: HTMLImageElement; atakTxt: HTMLElement; atakAmm: HTMLElement;
  cel: HTMLElement; unik: HTMLButtonElement; unikCd: HTMLElement;
  spec: HTMLButtonElement; specIk: HTMLElement; specSmall: HTMLElement; specCd: HTMLElement; specKoszt: HTMLElement;
  picker: HTMLDivElement; slider: HTMLInputElement;
  akcja: HTMLButtonElement; akcjaNapis: HTMLElement;
  lecz: HTMLButtonElement; leczIk: HTMLElement; leczN: HTMLElement;
} | null = null;

function style() {
  if (document.getElementById('hud-live-css')) return;
  const s = document.createElement('style');
  s.id = 'hud-live-css';
  s.textContent = CSS;
  document.head.append(s);
}

export function zamontujHudLive() {
  odmontujHudLive();
  style();
  mountComicHud();
  zastosujKompakt();
  ster = document.createElement('div');
  ster.id = 'hud-ster';
  const mk = (cls: string, label: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `hs ${cls}`;
    b.title = b.ariaLabel = label;
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    return b;
  };

  // The attack stick (exp-lore): tap = attack, drag = aim, let go = attack that way.
  const atak = mk('hs-atak', 'Atak (Spacja): dotknij, albo przeciągnij, żeby wycelować, i puść');
  const nub = document.createElement('span');
  nub.className = 'nub';
  const atakImg = document.createElement('img');
  atakImg.alt = '';
  const atakTxt = document.createElement('b');
  atakTxt.textContent = '⚔';
  nub.append(atakImg, atakTxt);
  const atakSmall = document.createElement('small');
  atakSmall.textContent = tx('ATAK', 'ATTACK');
  // Arrows (bolts, bullets) left, under the button (owner, 8 Dec 2026).
  const atakAmm = document.createElement('span');
  atakAmm.className = 'hs-amm';
  atakAmm.hidden = true;
  atak.append(nub, atakSmall, atakAmm);
  // Training gauge: a quarter circle hugging the attack button (owner, 5 Dec 2026), from 9 o'clock up to 12 o'clock.
  const SVG = 'http://www.w3.org/2000/svg';
  miernik = document.createElementNS(SVG, 'svg');
  miernik.setAttribute('class', 'hs-miernik');
  miernik.setAttribute('viewBox', '0 0 128 128');
  miernik.setAttribute('aria-hidden', 'true');
  const luk = 'M 8 64 A 56 56 0 0 1 64 8';
  const tlo = document.createElementNS(SVG, 'path'); tlo.setAttribute('class', 'tlo'); tlo.setAttribute('d', luk);
  miernikWyp = document.createElementNS(SVG, 'path'); miernikWyp.setAttribute('class', 'wypelnienie'); miernikWyp.setAttribute('d', luk);
  miernikWyp.setAttribute('pathLength', '100'); miernikWyp.setAttribute('stroke-dasharray', '0 100');
  miernikTxt = document.createElementNS(SVG, 'text'); miernikTxt.setAttribute('x', '14'); miernikTxt.setAttribute('y', '24');
  miernikIskra = document.createElementNS(SVG, 'rect'); miernikIskra.setAttribute('class', 'iskra');
  miernikIskra.setAttribute('width', '4'); miernikIskra.setAttribute('height', '4');
  miernik.append(tlo, miernikWyp, miernikIskra, miernikTxt);
  atak.append(miernik);
  let start: { x: number; y: number; id: number } | null = null;
  atak.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    atak.setPointerCapture(e.pointerId);
    const p0 = naEkranie(e.clientX, e.clientY);
    start = { x: p0.x, y: p0.y, id: e.pointerId };
    atak.classList.add('on');
    pressAttack();
  });
  atak.addEventListener('pointermove', (e) => {
    if (start?.id !== e.pointerId) return;
    const p = naEkranie(e.clientX, e.clientY);
    const dx = p.x - start.x, dy = p.y - start.y, len = Math.hypot(dx, dy), r = atak.clientWidth * 0.34, k = Math.min(1, r / (len || 1));
    nub.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    dragAttack(dx, dy);
  });
  const zakoncz = (strzal: boolean) => {
    if (!start) return;
    const { id } = start;
    start = null;
    nub.style.transform = '';
    atak.classList.remove('on');
    if (atak.hasPointerCapture(id)) atak.releasePointerCapture(id);
    if (strzal) releaseAttack();
    else cancelPress();
  };
  puscDrazekAtaku = () => zakoncz(false);
  cyklDrazkaAtaku = new AbortController();
  const sygnal = { signal: cyklDrazkaAtaku.signal };
  window.addEventListener('orientationchange', puscDrazekAtaku, sygnal);
  window.addEventListener('blur', puscDrazekAtaku, sygnal);
  document.addEventListener('visibilitychange', puscDrazekAtaku, sygnal);
  const up = (e: PointerEvent) => {
    if (start?.id === e.pointerId) zakoncz(e.type === 'pointerup');
  };
  atak.addEventListener('pointerup', up);
  atak.addEventListener('pointercancel', up);
  atak.addEventListener('lostpointercapture', up);

  const cel = document.createElement('div');
  cel.className = 'hs-cel';
  const unik = mk('hs-unik', tx('Unik', 'Dodge') + ' (' + skroty.unik + ')');
  unik.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true" fill="#ffdb80" stroke="#1b1522" stroke-width="2.1" stroke-linejoin="round">
    <path d="M17 4l12 5-6 10 3 4 6 1 1 6H14l-5-6 8-11-3-3Z"/><path d="M11 22l6 5h15M15 14l9 4M17 10l10 4" fill="none"/>
    <path d="M3 9h8M1 15h9M3 21h4" stroke="#fff1bc" stroke-width="2.5"/></svg>`;
  const unikCd = document.createElement('span');
  unikCd.className = 'hs-cd';
  const podpis = document.createElement('small');
  podpis.textContent = tx('UNIK', 'DODGE');
  unik.append(unikCd, podpis);
  unik.addEventListener('pointerdown', e => { e.preventDefault(); requestUnik(); });
  const spec = mk('hs-spec', tx('Umiejętność', 'Skill') + ' (' + skroty.moc + ')');
  const specIk = document.createElement('span');
  if (comicHud) specIk.className = 'hs-icon';
  const specCd = document.createElement('span');
  specCd.className = 'hs-cd';
  const specSmall = document.createElement('small');
  // Compact HUD: the cost (or seconds left) as a small number instead of the long label.
  const specKoszt = document.createElement('span');
  specKoszt.className = 'hs-koszt';
  spec.append(specIk, specCd, specSmall, specKoszt);
  spec.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    requestStrong();
  });

  const lecz = mk('hs-lecz', tx('Lecz', 'Heal') + ' (' + skroty.lecz + ')');
  const leczIk = document.createElement('span');
  if (comicHud) leczIk.className = 'hs-icon';
  const leczN = document.createElement('span');
  leczN.className = 'hs-n';
  const leczSmall = document.createElement('small');
  leczSmall.textContent = tx('LECZ', 'HEAL');
  lecz.append(leczIk, leczN, leczSmall);
  lecz.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    requestHeal();
  });

  const akcja = mk('hs-akcja', tx('Interakcja', 'Interact') + ' (' + skroty.akcja + ')');
  akcja.removeAttribute('title'); // The accessible name follows the target without a browser tooltip.
  const akcjaIk = document.createElement('span'); akcjaIk.className = 'hs-icon';
  akcjaIk.innerHTML = comicIcon('interact');
  const akcjaSmall = document.createElement('small'); akcjaSmall.textContent = tx('AKCJA', 'ACT');
  const akcjaNapis = document.createElement('span'); akcjaNapis.className = 'hs-anapis'; akcjaNapis.hidden = true;
  akcja.disabled = true;
  akcja.append(akcjaIk, akcjaSmall, akcjaNapis);
  // Native button click supports touch, mouse and Enter without sending a weapon press.
  akcja.addEventListener('click', e => { e.preventDefault(); requestInteraction(); });

  // Separate selector: sliding never casts a skill or starts aiming/moving.
  const picker = document.createElement('div');
  picker.className = 'hs-picker'; picker.hidden = true;
  const slider = document.createElement('input');
  slider.type = 'range'; slider.min = '0'; slider.step = '1';
  slider.setAttribute('aria-label', 'Wybierz umiejętność');
  picker.append(slider);
  for (const type of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click'])
    picker.addEventListener(type, e => e.stopPropagation());
  // Range navigation belongs to the selector; gameplay keys and Escape still reach the game.
  for (const type of ['keydown', 'keyup']) picker.addEventListener(type, e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes((e as KeyboardEvent).key)) e.stopPropagation();
  });
  slider.addEventListener('input', () => {
    const u = ostatnieZasoby?.wybor?.[Number(slider.value)];
    if (u) ostatnieZasoby?.wybierz?.(u.id);
  });
  ster.append(cel, picker, spec, unik, lecz, akcja, atak);
  document.body.append(ster);
  el = { cel, unik, unikCd, atak, nub, atakImg, atakTxt, atakAmm, spec, specIk, specSmall, specCd, specKoszt, picker, slider, lecz, leczIk, leczN, akcja, akcjaNapis };
}

let miernik: SVGElement | null = null, miernikWyp: SVGPathElement | null = null, miernikTxt: SVGTextElement | null = null;
let miernikCzas = 0;
let miernikIskra: SVGRectElement | null = null;

/** Training progress shown as a quarter-circle gauge round the attack button; fades after 2.5 s. */
export function pokazMiernikTreningu(udzial: number, ikona: string, zysk?: number) {
  if (!miernik || !miernikWyp || !miernikTxt) return false;
  const u = Math.max(0.02, Math.min(1, udzial));
  miernikWyp.setAttribute('stroke-dasharray', `${(u * 100).toFixed(1)} 100`);
  // No „+1” (owner, 7 Dec 2026): a white-gold pixel flashes at the end of the arc when practice is gained.
  miernikTxt.textContent = ikona;
  if (zysk && miernikIskra) {
    try {
      const pt = miernikWyp.getPointAtLength(miernikWyp.getTotalLength() * u);
      miernikIskra.setAttribute('x', (Math.round(pt.x) - 2).toString());
      miernikIskra.setAttribute('y', (Math.round(pt.y) - 2).toString());
      miernikIskra.classList.remove('blysk');
      void miernikIskra.getBoundingClientRect();
      miernikIskra.classList.add('blysk');
    } catch { /* a path not laid out yet */ }
  }
  miernik.classList.add('on');
  clearTimeout(miernikCzas);
  miernikCzas = window.setTimeout(() => miernik?.classList.remove('on'), 2500);
  return true;
}

export function odmontujHudLive() {
  puscDrazekAtaku?.();
  cyklDrazkaAtaku?.abort();
  puscDrazekAtaku = cyklDrazkaAtaku = undefined;
  miernik = miernikWyp = miernikTxt = null;
  miernikIskra = null;
  document.body.classList.remove('hud-comic-a');
  ostatnieZasoby = null;
  ster?.remove();
  ster = null;
  el = null;
}

export function hudLiveWidoczny(tryb: 'on' | 'dim' | 'off') {
  if (tryb === 'off') puscDrazekAtaku?.();
  ster?.classList.toggle('off', tryb === 'off');
  ster?.classList.toggle('dim', tryb === 'dim');
}

export function ustawHudLive(v: LiveHudView) {
  ustawRurki({ hp: v.hp, hpMax: v.maxHp, extra: v.extra, zatruty: v.zatruty });
  if (!el) return;
  // The stick's knob shows the weapon in hand.
  if (v.bron.pic) {
    if (el.atakImg.getAttribute('src') !== v.bron.pic) el.atakImg.src = v.bron.pic;
    el.atakImg.hidden = false;
    el.atakTxt.hidden = true;
  } else {
    el.atakImg.hidden = true;
    el.atakTxt.hidden = false;
  }
  const amm = v.bron.amunicja;
  el.atakAmm.hidden = amm === undefined;
  if (amm !== undefined) {
    const t = `${v.bron.ikonaAmunicji ?? '🏹'} ${amm}`;
    if (el.atakAmm.textContent !== t) el.atakAmm.textContent = t;
    el.atakAmm.classList.toggle('malo', v.bron.warn);
    el.atakAmm.title = v.bron.title;
  }
  const heal = v.potions > 0 ? 'heal' : 'fruit';
  if (comicHud) {
    if (el.leczIk.dataset.icon !== heal) { el.leczIk.innerHTML = comicIcon(heal); el.leczIk.dataset.icon = heal; }
  } else el.leczIk.textContent = v.potions > 0 ? '🧪' : '🍎';
  el.leczN.textContent = `${v.potions > 0 ? v.potions : v.fruit}`;
  el.lecz.classList.toggle('nie', v.noHeal || v.hp >= v.maxHp);
  // Compact HUD hides it while it can't do anything (full life, or nothing to heal with).
  el.lecz.classList.toggle('ukryj', v.noHeal || v.hp >= v.maxHp);
  el.lecz.title = el.lecz.ariaLabel = v.hp >= v.maxHp ? tx('Leczenie: pełne życie', 'Heal: full health')
    : v.noHeal ? tx('Leczenie: za mało owoców i brak mikstur', 'Heal: not enough fruit and no potions')
    : tx('Leczenie', 'Heal') + ' (' + skroty.lecz + ')';
}

let ostatnieZasoby: LiveZasoby | null = null;
export function ustawZasobyHud(z: LiveZasoby) {
  ostatnieZasoby = z;
  if (el) {
    const cel = z.cel && z.cel.hp > 0 ? z.cel : undefined;
    const nazwa = cel?.nazwa ?? '';
    if (el.cel.textContent !== nazwa) el.cel.textContent = nazwa;
    el.cel.classList.toggle('lider', !!cel?.lider);
    if (cel) {
      el.cel.style.setProperty('--hp', `max(4px, ${cel.hp * 100}%)`);
      el.cel.style.setProperty('--kolor-hp', cssHp(cel.kolor));
    }
    const u = z.unik;
    el.unikCd.style.setProperty('--cd', Math.round(u.czas * 100) + '%');
    el.unik.classList.toggle('nie', !u.stac);
    el.unik.setAttribute('aria-disabled', String(!u.stac || u.czas > 0));
    el.unik.title = el.unik.ariaLabel = tx('Unik', 'Dodge') + ' (' + skroty.unik + ')' + ' · ' + (u.koszt ? tx('10% sił', '10% stamina') : tx('za darmo', 'free'));
  }
  ustawRurki({ s: z.magia ? z.m : z.s, sMax: z.magia ? z.mMax : z.sMax, mana: z.magia, slabo: z.wyczerpany, zadyszka: !!z.zadyszka });
  if (!el) return;
  el.atak.classList.toggle('zadyszka', !!z.zadyszka);
  if (comicHud) {
    if (el.specIk.dataset.icon !== z.aktywna) { el.specIk.innerHTML = comicIcon(z.aktywna ?? 'mocny'); el.specIk.dataset.icon = z.aktywna; }
  } else el.specIk.textContent = z.umiej.ikona;
  // The seconds left show on the button itself; no stamina = „BRAK SIŁ” (report #10).
  el.specSmall.textContent = !z.gotowy && z.cooldownLeft ? `${z.cooldownLeft} s` : !z.stac ? (z.magia ? tx('BRAK MANY', 'NO MANA') : tx('BRAK SIŁ', 'NO STAMINA')) : `${z.umiej.nazwa.toUpperCase()} · ${z.cost ?? ''}`;
  const czeka = !z.gotowy && !!z.cooldownLeft;
  el.specKoszt.textContent = czeka ? `${z.cooldownLeft}s` : z.cost !== undefined ? String(z.cost) : '';
  el.specKoszt.classList.toggle('czeka', czeka);
  const resource = z.magia ? tx('mana', 'mana') : tx('siły', 'stamina');
  const cost = z.cost === undefined ? '' : ` · ${tx('Koszt', 'Cost')} ${z.cost} (${resource})`;
  const reason = !z.stac ? ` · ${z.magia ? tx('Za mało many', 'Not enough mana') : tx('Za mało sił', 'Not enough stamina')}` : '';
  const wait = !z.gotowy && z.cooldownLeft ? ` · ${tx('Odnowienie', 'Ready in')} ${z.cooldownLeft} s` : '';
  el.spec.title = el.spec.ariaLabel = `${z.umiej.nazwa} (${skroty.moc})${cost}${reason}${wait}`;
  const choices = z.wybor ?? [];
  el.picker.hidden = !comicHud || choices.length < 2;
  el.slider.max = String(Math.max(0, choices.length - 1));
  el.slider.value = String(Math.max(0, choices.findIndex(u => u.id === z.aktywna)));
  el.slider.setAttribute('aria-valuetext', z.umiej.nazwa);
  el.slider.title = `${tx('Przesuń, żeby zmienić umiejętność', 'Slide to change the skill')}: ${choices.map(u => u.nazwa).join(' / ')}`;
  el.spec.setAttribute('aria-disabled', String(!z.stac || !z.gotowy));
  el.spec.classList.toggle('nie', !z.stac);
  el.specCd.style.setProperty('--cd', `${Math.round(Math.max(0, Math.min(1, z.cooldown ?? (z.gotowy ? 0 : 1))) * 100)}%`);
}


/** The label and availability describe the one selected world object used by E and ACT. */
export function ustawInterakcjeHud(ready: boolean, label?: string, krotko?: string) {
  if (el && el.akcja.disabled === ready) el.akcja.disabled = !ready;
  el?.akcja.classList.toggle('gotowa', ready);
  if (el) { const n = ready && krotko ? krotko : ''; if (el.akcjaNapis.textContent !== n) el.akcjaNapis.textContent = n; el.akcjaNapis.hidden = !n; }
  if (el) {
    const name = ready ? label ?? tx('Interakcja', 'Interact') : tx('Podejdź do celu interakcji', 'Approach an interaction target');
    const accessible = name + ' (' + skroty.akcja + ')';
    if (el.akcja.ariaLabel !== accessible) el.akcja.ariaLabel = accessible;
  }
}
