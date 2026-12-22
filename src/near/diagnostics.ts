import type { GameScene } from '../scenes/GameScene';
import { letGo } from '../guard';
import { tx } from '../i18n';

interface Stats {
  id: string;
  ping: number;
  transport: string;
  sent: number;
  received: number;
  distance: number | null;
  voice: boolean;
  pause: () => void;
  move: (distance:number)=>Promise<boolean>;
  spawn: ()=>boolean;
}

export function diagnostics(game: GameScene, signal: AbortSignal, stats: () => Stats) {
  if (signal.aborted) return;
  const root = document.createElement('aside');
  root.id = 'pilot-stats';
  root.style.cssText = 'position:fixed;bottom:calc(5px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:7;color:#ffe8b5;text-align:center;font:700 14px/1.35 "Alegreya Sans",sans-serif;pointer-events:none;user-select:none';
  const button = (text: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = 'border:1px solid #d59d48;border-radius:6px;min-height:32px;padding:4px 10px;background:#30261fea;color:#ffe8b5;box-shadow:0 2px 0 #16110c;touch-action:manipulation;cursor:pointer;font:inherit;pointer-events:auto';
    return b;
  };
  const toggle = button(tx('Test sieci', 'Network test'));
  const box = document.createElement('div');
  box.id = 'pilot-values';
  box.style.cssText = 'border:2px solid #c4924c;border-radius:8px;padding:8px;background:#241d1af5;color:#ffefcd;margin-bottom:5px;text-align:left;pointer-events:auto;min-width:195px;max-width:245px;overflow-wrap:anywhere';
  box.hidden = true;
  toggle.setAttribute('aria-controls', box.id);
  toggle.setAttribute('aria-expanded', 'false');
  const values = document.createElement('div');
  values.style.cssText = 'white-space:pre-line;font-variant-numeric:tabular-nums;margin:0 0 6px';
  const test = button(tx('Rozłącz na 10 s', 'Go offline for 10 s'));
  const quit = button(tx('Wyjdź', 'Exit'));
  quit.style.marginLeft = '6px';
  const tools=document.createElement('div')
  tools.style.cssText='max-width:230px;display:flex;flex-wrap:wrap;gap:3px;margin:6px 0'
  const note=document.createElement('div')
  note.style.maxWidth='224px'
  for(const dist of [14,200,300,400,550]){
    const b=button(dist+' m')
    b.onclick=async()=>{
      if(tools.inert)return
      tools.inert=true
      try{
        const ok=await stats().move(dist)
        note.textContent=ok?tx('Przeniesiono postać.','Moved.'):tx('Podejdź bliżej drugiej postaci.','Get closer to your partner.')
      }catch{note.textContent=tx('Brak wolnego miejsca.','No free space.')}
      finally{tools.inert=false}
    }
    tools.append(b)
  }
  if(stats().id==='Gniewko'){
    const spawn=button(tx('Przywołaj wroga','Spawn enemy'))
    spawn.onclick=()=>{note.textContent=stats().spawn()?tx('Wróg w pobliżu.','Enemy nearby.'):tx('Poczekaj lub podejdź bliżej.','Wait or move closer.')}
    tools.append(spawn)
  }
  box.style.maxHeight='60vh';box.style.overflowY='auto'
  box.append(values,tools,note,test,quit);
  root.append(box, toggle);
  document.body.append(root);

  let pausedUntil = 0;
  const refresh = () => {
    if (box.hidden) return;
    const s = stats();
    const ms = Number.isFinite(s.ping) && s.ping >= 0 ? Math.round(s.ping) + ' ms' : '—';
    const m = s.distance === null ? '—' : Math.round(s.distance) + ' m';
    const kb = (n: number) => (n / 1000).toFixed(1);
    values.textContent = [
      s.id + ' · ' + s.transport,
      Math.round(game.game.loop.actualFps) + ' FPS  ·  ' + ms,
      '↑ ' + kb(s.sent) + ' kB   ↓ ' + kb(s.received) + ' kB',
      tx('Odległość ', 'Distance ') + m + ' · ' + (s.voice ? tx('Głos', 'Voice') : tx('Cisza', 'Silent')),
    ].join('\n');
    const left = Math.ceil((pausedUntil - performance.now()) / 1000);
    test.disabled = left > 0;
    test.textContent = left > 0 ? tx('Powrót za ', 'Back in ') + left + ' s' : tx('Rozłącz na 10 s', 'Go offline for 10 s');
  };
  const show = (open: boolean) => {
    box.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? tx('Schowaj', 'Hide') : tx('Test sieci', 'Network test');
    refresh();
  };
  toggle.onclick = () => show(!!box.hidden);
  test.onclick = () => {
    if (performance.now() < pausedUntil) return;
    pausedUntil = performance.now() + 10000;
    stats().pause();
    refresh();
  };
  quit.onclick = () => { letGo(); location.replace('/'); };
  root.onkeydown = e => {
    if (e.key === 'Escape') show(false);
    e.stopPropagation();
  };
  for (const event of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'keyup', 'click']) {
    root.addEventListener(event, e => e.stopPropagation(), {signal});
  }
  document.addEventListener('pointerdown', e => {
    if (!box.hidden && !root.contains(e.target as Node)) show(false);
  }, {signal, capture:true});
  const timer = window.setInterval(refresh, 500);
  signal.addEventListener('abort', () => { clearInterval(timer); root.remove(); }, {once:true});
}
