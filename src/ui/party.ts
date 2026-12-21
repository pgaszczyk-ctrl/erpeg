import QRCode from 'qrcode';
import { tx } from '../i18n';
import { session } from '../quests';
import { renderuj } from '../chibi/rysownik';
import { enabled, hasInvite, takeInvite, inviteUrl, request, inParty, partySize } from '../party/client';
import type { Command, Goal, Hero, Notice, Party, Signal, Snapshot } from '../party/protocol';
import { safeOutfit } from '../party/world';
import './party.css';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = cls;
  return e;
}
function button(label: string, action: () => void, cls = '') {
  const b = el('button',label,cls);
  b.type = 'button';
  b.onclick = action;
  return b;
}
const goals = () => ({
  walk: tx('Wspólny patrol','Patrol'), dungeon: tx('Wyprawa do lochu','Dungeon run'), rift: tx('Szczelina','Rift'),
});
const signals = () => ({ here: tx('Do mnie!','On me!'), wait: tx('Poczekaj!','Wait!'), ready: tx('Gotowe!','Ready!') });
const level = (n: number) => tx('Poz. ','Lv. ') + n;
function member(h: Hero, leader: boolean) {
  const card = el('div','','d-member');
  const c = el('canvas');
  c.width = 64;
  c.height = 76;
  const {w,h:height,ox,oy,px} = renderuj({...safeOutfit(h.outfit),portret:true,calyStroj:true},-.38,0,52);
  c.getContext('2d')!.putImageData(new ImageData(px,w,height),Math.round(32-ox),64-oy);
  const info = el('div');
  info.append(el('strong',h.name + (h.self ? tx(' (Ty)',' (you)') : '')),el('small',level(h.level)));
  if (!h.self) {
    const distance = el('small');
    distance.dataset.seat = String(h.seat);
    info.append(distance);
  }
  if (leader) info.append(el('small',tx('★ Lider','★ Leader'),'d-gold'));
  card.append(c,info);
  return card;
}
// The ranging hint only uses in-game coordinates already visible to the party.
function showDistances(root: HTMLElement, s: Snapshot) {
  const seat = s.party?.members.find(m=>m.self)?.seat;
  const here = s.poses?.find(p=>p.seat===seat)?.pose;
  for (const label of Array.from(root.querySelectorAll<HTMLElement>('[data-seat]'))) {
    const there = s.poses?.find(p=>String(p.seat)===label.dataset.seat)?.pose;
    if (!here || !there) {
      label.textContent = tx('Brak pozycji','No position');
      continue;
    }
    const deg = Math.PI / 180;
    const a = here.lat * deg, b = there.lat * deg, delta = (there.lon-here.lon) * deg;
    const d = Math.sin((b-a)/2)**2 + Math.cos(a)*Math.cos(b)*Math.sin(delta/2)**2;
    const meters = Math.round(12742000 * Math.asin(Math.sqrt(Math.min(1,d))));
    const bearing = Math.atan2(Math.sin(delta)*Math.cos(b), Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(delta));
    const direction = ['N','NE','E','SE','S','SW','W','NW'][(Math.round(bearing*4/Math.PI)+8)%8];
    label.textContent = (meters < 1000 ? meters+' m' : (meters/1000).toFixed(1)+' km') + (meters>2 ? ' · '+direction : '');
  }
}
function summary(n: Notice) {
  const row = el('div','','d-notice');
  row.append(el('strong',n.leader + ' · ' + level(n.level)),el('span',goals()[n.goal]),
    el('small',tx('Wolne miejsca: ','Free slots: ') + n.free));
  return row;
}
function reason(e: Snapshot['error']) {
  return e ? {
    invalid:tx('Nie ma takiego zaproszenia.','Invitation not found.'),
    expired:tx('Zaproszenie wygasło. Poproś o nowy kod.','Invite expired. Ask for a new code.'),
    full:tx('Drużyna jest pełna.','Party full.'),
    member:tx('Masz już drużynę.','Already in a party.'),
    denied:tx('Ta akcja jest niedostępna.','Action unavailable.'),
  }[e] : '';
}
const offline = () => tx('Brak połączenia z drużyną.','Party connection lost.');
export function partyPanel(root: HTMLElement, board?: string) {
  const view = el('div','','d-party');
  const status = el('div','','d-status');
  status.role = 'status';
  root.append(view,status);
  const read: Command = {op:'read',board};
  let busy = false, disposed = false, confirmation = '', signature = '', deadline = 0;
  let goal: Goal = 'walk';
  const sharing = () => el('small',tx('Drużyna widzi Twoją postać i jej położenie w grze. Na powierzchni możecie razem atakować grupy i stwory z łowisk. Każdy uczestnik odbiera własny łup.',
    'Your party sees your character and in-game position. Fight groups and hunting ground creatures together on the surface. Each contributor gets their own loot.'));
  const create = () => {
    const row = el('div','','d-line');
    const select = el('select');
    select.ariaLabel = tx('Cel wyprawy','Party goal');
    for (const [value,text] of Object.entries(goals())) select.add(new Option(text,value));
    select.value = goal;
    select.onchange = () => { goal = select.value as Goal; };
    row.append(select,button(tx('Zwołaj drużynę','Form party'),() => run({op:'create',goal,board})));
    return row;
  };
  function roster(p: Party, now: number) {
    const header = el('div','','d-line');
    header.append(el('strong',goals()[p.goal] + ' · ' + p.members.length + '/4','d-gold'),
      button(tx('Opuść drużynę','Leave party'),() => run({op:'leave'}),'d-muted'));
    const layout = el('div','','d-layout'), grid = el('div','','d-grid');
    for (let i=0;i<4;i++) grid.append(p.members[i] ? member(p.members[i],i===0) :
      el('div',tx('Wolne miejsce','Open slot'),'d-member d-empty'));
    layout.append(grid);
    if (!p.board && p.members[0].self && p.members.length < 4) {
      const invite = el('div','','d-invite');
      if (p.invite) {
        const link = inviteUrl(p.invite.code);
        const qr = el('canvas');
        qr.ariaLabel = tx('Kod QR zaproszenia','Invitation QR code');
        void QRCode.toCanvas(qr,link,{margin:4,scale:4}).catch(() => qr.remove());
        const a = el('a',p.invite.code);
        a.href = link;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        deadline = performance.now() + p.invite.until - now;
        invite.append(qr,a,el('small','','d-clock'));
      } else invite.append(el('small',tx('Kod wygasł','Code expired')),
          button(tx('Nowy kod','New code'),() => run({op:'renew'})));
      layout.append(invite);
    }
    view.append(header,layout);
    if (p.board) view.append(el('small',tx('Ogłoszenie na słupie','Listed on a noticeboard')));
  }
  function draw(s: Snapshot) {
    view.replaceChildren();
    deadline = 0;
    if (s.preview) {
      view.append(el('strong',tx('Zaproszenie do drużyny','Party invitation'),'d-gold'),summary(s.preview),
        el('span',tx('Dołączysz jako ','Join as ') + session.name + tx('. Zostajesz na miejscu.','. You stay where you are.')));
      const row = el('div','','d-line');
      if (s.preview.free) row.append(button(tx('Przyjmuję','Accept'),() => run({op:'join',code:confirmation})));
      else row.append(el('span',reason('full')));
      row.append(button(tx('Odrzucam','Decline'),() => run(read),'d-muted'));
      view.append(sharing(),row);
    } else if (board) {
      if (!s.notices.length) view.append(el('span',tx('Na tym słupie nie ma ogłoszeń.','No listings on this board.')));
      for (const n of s.notices) {
        const row = summary(n);
        if (!s.party && n.free) row.append(button(tx('Dołącz','Join'),() => run({op:'boardJoin',board,id:n.id})));
        view.append(row);
      }
      if (!s.party) view.append(sharing(),create());
      else view.append(el('small',tx('Skład znajdziesz w Kufrze.','See your party in the trunk.')));
    } else if (s.party) roster(s.party,s.now);
    else {
      const row = el('div','','d-line');
      const code = el('input');
      code.maxLength = 6;
      code.placeholder = tx('Kod drużyny','Party code');
      code.ariaLabel = code.placeholder;
      code.autocomplete = 'off';
      const inspect = () => run({op:'inspect',code:code.value.trim().toUpperCase()});
      code.onkeydown = e => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') void inspect(); };
      row.append(code,button(tx('Dołącz','Join'),inspect));
      view.append(el('strong',tx('Wędrujesz solo','Travelling solo'),'d-gold'),
        el('span',tx('Wybierz cel i zaproś do trzech osób.','Choose a goal and invite up to three others.')),
        sharing(),create(),el('small',tx('Prywatna drużyna nie pojawi się na słupach.','Private parties stay off noticeboards.')),
        el('hr'),row);
    }
  }
  async function run(cmd: Command, poll = false) {
    if (busy || disposed) return;
    busy = true;
    try {
      const s = await request(cmd);
      if (disposed || !root.isConnected) return;
      if (cmd.op === 'inspect') confirmation = s.preview ? cmd.code : '';
      else confirmation = '';
      if (board && cmd.op !== 'read' && !s.error) {
        busy = false;
        return void run(read);
      }
      if (!poll || status.textContent === offline()) status.textContent = reason(s.error);
      const next = JSON.stringify([s.notices,s.party?.members,s.party?.id,s.party?.invite]);
      if (!poll || signature !== next || !view.childElementCount) draw(s);
      if (s.party) showDistances(view,s);
      signature = next;
      tick();
    } catch { status.textContent = offline(); }
    finally { busy = false; }
  }
  function tick() {
    const clock = view.querySelector('.d-clock');
    if (!clock || !deadline) return;
    const t = Math.max(0,Math.ceil((deadline-performance.now())/1000));
    clock.textContent = tx('Wygasa za ','Expires in ') + Math.floor(t/60) + ':' + String(t%60).padStart(2,'0');
    if (!t) void run(read,true);
  }
  void run(!board && hasInvite() ? {op:'inspect',code:takeInvite()} : read);
  let count = 0;
  const timer = setInterval(() => {
    if (!root.isConnected) return stop();
    tick();
    if (++count % 2 === 0 && !confirmation && (board || inParty() || status.textContent === offline())) void run(read,true);
  },1000);
  function stop() { disposed = true; clearInterval(timer); }
  return stop;
}

type HeroAnchor = { x: number; y: number; width: number; height: number };
export function partyHud(anchor: () => HeroAnchor | null) {
  if (!enabled()) return () => {};
  const root = el('div','','d-hud');
  const menu = el('div','','d-signal-menu');
  const bubble = el('div','','d-signal-bubble');
  bubble.setAttribute('role','status');
  menu.hidden = bubble.hidden = root.hidden = true;
  let last = 0, closed = false, waiting = false, joined = false, shownUntil = 0, frame = 0;
  let down: {id:number; x:number; y:number; t:number} | undefined;
  const toggle = button('',() => {} ,'d-hero-tap');
  toggle.ariaLabel = toggle.title = tx('Sygnały drużyny','Party signals');
  toggle.setAttribute('aria-expanded','false');
  function open(on: boolean) {
    menu.hidden = !on;
    toggle.setAttribute('aria-expanded',String(on));
  }
  // The actual body is the tap target. Joysticks, world targets and the attack
  // pad continue to use their existing listeners. A slide is not a tap.
  toggle.onpointerdown = e => {
    if (down || e.button !== 0) return;
    down = {id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};
    toggle.setPointerCapture(e.pointerId);
  };
  toggle.onpointerup = e => {
    if (down?.id === e.pointerId &&
        Math.hypot(e.clientX-down.x,e.clientY-down.y) < 14 &&
        performance.now()-down.t < 500 && !root.hidden) open(!!menu.hidden);
    down = undefined;
  };
  toggle.onpointercancel = toggle.onlostpointercapture = () => { down = undefined; };
  toggle.onclick = e => { if (!e.detail && !root.hidden) open(!!menu.hidden); };
  const away = (e: PointerEvent) => { if (!root.contains(e.target as Node)) open(false); };
  document.addEventListener('pointerdown',away,true);
  root.append(toggle,menu,bubble);
  document.getElementById('hud')?.append(root);

  function say(message: string) {
    bubble.textContent = message;
    shownUntil = performance.now() + 3000;
  }
  function place() {
    const a = joined && inParty() ? anchor() : null;
    root.hidden = !a;
    if (!a) { open(false); down = undefined; }
    else {
      root.style.transform = 'translate('+Math.round(a.x)+'px,'+Math.round(a.y)+'px)';
      root.style.setProperty('--hero-half',Math.round(a.height/2)+'px');
      toggle.style.width = Math.round(a.width)+'px';
      toggle.style.height = Math.round(a.height)+'px';
      bubble.hidden = performance.now() >= shownUntil || !menu.hidden;
    }
    frame = requestAnimationFrame(place);
  }
  frame = requestAnimationFrame(place);
  let failures = 0, lastParty = '';
  async function sync(signal?: Signal) {
    try {
      const s = await request(signal ? {op:'signal',signal} : inParty() ? {op:'sync',pose:null} : {op:'read'});
      if (closed) return;
      failures = 0;
      if (lastParty !== s.party?.id) { last = 0; shownUntil = 0; lastParty = s.party?.id ?? ''; }
      joined = !!s.party;
      const ping = s.party?.ping;
      if (s.error) say(reason(s.error));
      if (ping && ping.seq > last && s.now - ping.at < 6000) {
        last = ping.seq;
        say(ping.name + ' · ' + signals()[ping.signal]);
      }
    } catch { if (!closed && (signal || ++failures === 3)) say(offline()); }
  }
  for (const signal of ['here','wait','ready'] as Signal[]) {
    const b = button(signals()[signal],() => {
      open(false);
      void sync(signal);
    });
    b.dataset.signal = signal;
    menu.append(b);
  }
  // Single flight. In solo mode one read on login restores a party after
  // a reload. Only the roster and noticeboard UI poll when explicitly open.
  let timer = 0, next = 0, initial = true;
  async function poll() {
    if (closed || waiting || document.hidden) return;
    if (!inParty() && !initial) { joined = false; open(false); return; }
    waiting = true;
    const start = performance.now();
    await sync();
    initial = failures > 0;
    // One dropped sync should leave time for all four poses in the 3 s history.
    // Keep exponential backoff on a longer outage or when playing alone.
    const shortRetry = failures === 1 && partySize() > 1;
    next = start + (shortRetry ? 500 : failures ? Math.min(15000,1000 * 2 ** Math.min(failures,4)) : partySize() > 1 ? 400 : 1700);
    waiting = false;
  }
  const visible = () => { if (!document.hidden) next = 0; };
  document.addEventListener('visibilitychange',visible);
  void poll();
  timer = window.setInterval(() => {
    if (!inParty() && !initial) { joined = false; open(false); return; }
    if (performance.now() >= next) void poll();
  },100);
  return () => {
    closed = true; cancelAnimationFrame(frame); clearInterval(timer);
    document.removeEventListener('visibilitychange',visible);
    document.removeEventListener('pointerdown',away,true); root.remove();
  };
}
