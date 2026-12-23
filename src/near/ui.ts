import {mountFriends} from './friends';
import { tx } from '../i18n';
import type { Action, Invite, Person, Point, Snapshot, Speech } from './types';
import { gestures, icon, phrases, portrait, shortcutIcon, type MicState } from './uiArt';
import './ui.css';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls='', text='') {
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=text;
  return node;
}
function button(label:string, action:()=>void, cls='', art?:Node) {
  const b=el('button',cls,art?'':label);
  b.type='button';
  b.ariaLabel=label;
  b.title=label;
  if(art) b.append(art);
  b.onclick=e=>{e.stopPropagation(); action();};
  return b;
}
type Tab='friends'|'people'|'chat'|'emote'|'options'|'member';
const name=(p:Person)=>p.name.slice(0,40);
const until=(ms:number)=>performance.now()+ms;

export class NearUI {
  private root=el('div','near-ui');
  private dock=el('div','n-dock');
  private bar=el('div','n-bar');
  private faces=el('div','n-faces');
  private stopFriends?:()=>void;
  private panel=el('section','n-panel');
  private notice=el('div','n-toast');
  private launch=button(tx('Rozmowy','Conversations'),()=>{
    if(!this.panel.hidden) this.hide(); else this.open('chat');
  },'n-open',icon('chat'));
  private shortcuts=el('div','n-shortcuts');
  private mic=button('',()=>this.toggleMic(),'n-mic');
  private feedback=button(tx('Prześlij opinię lub zgłoś błąd','Send feedback or report a bug'),()=>{
    this.hide();
    this.onFeedback?.();
  },'n-feedback',shortcutIcon('bug'));
  onFeedback?:()=>void;
  private targets=new Map<string,HTMLButtonElement>();
  private bubbles=new Map<string,{node:HTMLElement,end:number}>();
  private speaking=new Set<string>();
  private muted=new Set<string>();
  private names=new Map<string,string>();
  private state?:Snapshot;
  private tab:Tab='chat';
  private selected='';
  private pending='';
  private inviteNode?:HTMLElement;
  private deadline=0;
  private fadedAt=0;
  private noticeUntil=0;
  private facesKey='';
  private lastMenu='';
  private frame=0;
  private mode:'say'|'shout'|'whisper'='say';
  private draft='';
  private closing=false;
  private abort=new AbortController();
  private resize=new ResizeObserver(()=>this.layout());

  constructor(private send:(a:Action)=>void, private point:(id:string)=>Point|null, private unlock?:()=>void, private visibility?:{active:()=>boolean; toggle:()=>void}, private friendToken?:string) {
    this.root.id='near-hud';
    this.root.hidden=this.panel.hidden=this.notice.hidden=true;
    this.notice.role='status';
    this.bar.append(this.launch,this.faces);
    this.shortcuts.append(this.mic,this.feedback);
    this.dock.append(this.bar,this.shortcuts,this.panel,this.notice);
    this.root.append(this.dock);
    document.body.append(this.root);
    const signal=this.abort.signal;
    this.resize.observe(document.body);
    const hud=document.getElementById('hud-tel');
    if(hud) this.resize.observe(hud);
    window.addEventListener('resize',()=>requestAnimationFrame(()=>this.layout()),{signal});
    // Enter is an attack outside text fields. Use '/' to open the composer.
    this.launch.title+=' (/)';
    document.addEventListener('keydown',e=>{
      if(e.defaultPrevented || e.repeat || e.isComposing || e.key!=='/' || e.altKey || e.ctrlKey || e.metaKey ||
        this.root.hidden || !this.panel.hidden || !this.launch.getClientRects().length ||
        document.querySelector('#menu, .m-screen, #loading-map:not([hidden]), #character, [role=dialog]:not([hidden])') ||
        (e.target as HTMLElement)?.closest?.('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      this.open('chat');
      this.panel.querySelector<HTMLElement>('.n-write input,.n-grid button')?.focus({preventScroll:true});
    },{signal});
    document.addEventListener('pointerdown',e=>{
      if(!this.root.contains(e.target as Node)) this.hide();
    },{signal,capture:true});
    this.root.onpointerdown=e=>e.stopPropagation();
    this.root.onkeydown=e=>{
      if(e.key==='Escape') { e.preventDefault(); this.hide(); }
      e.stopPropagation();
    };
    this.root.onkeyup=e=>e.stopPropagation();
    this.layout();
    this.frame=requestAnimationFrame(this.place);
  }

  private toggleMic() {
    const s=this.state;
    if(!s)return;
    if(this.visibility&&!this.visibility.active()){
      this.open('options');return;
    }
    if(s.quiet)return this.notify(tx('Rozmowy czasowo wyłączone przez moderatora.','Chat temporarily disabled by a moderator.'));
    if(s.self.child&&!s.friendVoice)return this.notify(tx('Głos jest dostępny dla kont testowych.','Voice is available for test accounts.'));
    if(s.circle.length){
      if(s.muted)this.unlock?.();
      this.send({type:'mute',value:!s.muted});
    }else{
      if(!s.voiceEnabled)this.unlock?.();
      this.send({type:'voice',value:!s.voiceEnabled});
    }
  }
  private updateMic(s:Snapshot,paired:boolean) {
    const mode:MicState=paired?(s.muted?'muted':'live'):s.voiceEnabled?'ready':'off';
    if(this.mic.dataset.state===mode)return;
    const label={
      off:tx('Włącz gotowość do rozmowy','Enable voice invitations'),
      ready:tx('Wyłącz gotowość do rozmowy','Disable voice invitations'),
      live:tx('Wycisz swój mikrofon','Mute your microphone'),
      muted:tx('Przywróć swój mikrofon','Unmute your microphone')
    }[mode];
    this.mic.dataset.state=mode;
    this.mic.ariaLabel=this.mic.title=label;
    this.mic.replaceChildren(shortcutIcon(mode));
  }
  private layout() {
    // All coordinates are CSS pixels in the game's body, including a rotated phone.
    const hud=document.getElementById('hud-tel');
    const scale=hud?.style.transform.match(/scale\(([.0-9]+)\)/)?.[1];
    this.dock.classList.toggle('n-short',this.root.clientHeight<360);
    this.dock.style.setProperty('--drop',Math.round(65*Number(scale||1)+10)+'px');
    this.dock.style.setProperty('--room',Math.max(136,this.root.clientHeight-(hud?.offsetTop||16)-65*Number(scale||1)-82)+'px');
  }
  private place=()=>{
    if(this.closing) return;
    this.frame=requestAnimationFrame(this.place);
    if(this.root.hidden) return;
    const now=performance.now();
    if(this.inviteNode && now>=this.deadline) this.fade();
    if(this.inviteNode && this.fadedAt && now>=this.fadedAt) this.clearInvite();
    if(!this.notice.hidden && now>=this.noticeUntil) this.notice.hidden=true;
    for(const [id,b] of this.bubbles) {
      if(now>=b.end) { b.node.remove(); this.bubbles.delete(id); continue; }
      const p=this.point(id);
      b.node.hidden=!p;
      if(p) b.node.style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y-(id===this.state?.self.id?8:28))+'px) translate(-50%,-100%)';
    }
    for(const [id,hit] of this.targets) {
      const p=this.point(id);
      hit.hidden=!p;
      if(p) hit.style.transform='translate('+Math.round(p.x-16)+'px,'+Math.round(p.y)+'px)';
    }
  };
  private clearInvite() {
    this.inviteNode?.remove();
    this.inviteNode=undefined;
    this.fadedAt=0;
    this.faces.hidden=false;
  }
  private fade() {
    if(!this.inviteNode || this.fadedAt) return;
    this.inviteNode.inert=true;
    this.inviteNode.classList.add('n-out');
    this.fadedAt=until(200);
  }
  private showInvite(inv:Invite, ms:number) {
    if(inv.id===this.pending || ms<=0) return;
    this.clearInvite();
    this.pending=inv.id;
    this.deadline=until(Math.min(15000,ms));
    const box=this.inviteNode=el('div','n-invite');
    const candidate=inv.kind==='approve' && inv.candidate ? inv.candidate : inv.from;
    const question=inv.kind==='party'?tx('Drużyna?','Party up?'):
      inv.kind==='approve'?tx('Dołączy?', 'Let them in?'):tx('Pogadamy?', 'Voice chat?');
    const info=el('div','n-id');
    const line=el('small');
    line.append(el('span','',name(candidate)));
    // A group invite must not be mistaken for a private two-person conversation.
    if(inv.kind!=='approve' && inv.size && inv.size>1) line.append(el('b','','+'+(inv.size-1)));
    info.append(line,el('strong','',question));
    box.role='group';
    box.ariaLabel=line.textContent+' · '+question;
    box.ariaLive='polite';
    const reply=(yes:boolean)=>{
      if(this.pending!==inv.id || this.fadedAt || performance.now()>=this.deadline) return;
      this.fade();
      if(yes && inv.kind!=='party') { this.hide(); this.unlock?.(); }
      this.send({type:'answer',id:inv.id,yes});
    };
    box.append(portrait(candidate),info,
      button(tx('Zgoda','Accept'),()=>reply(true),'n-yes',icon('yes')),
      button(tx('Nie teraz','Not now'),()=>reply(false),'n-no',icon('no')));
    this.bar.append(box);
    this.faces.hidden=true;
  }
  blockedNames(users:{id:string,name:string}[]){for(const p of users)this.names.set(p.id,p.name)}
  update(s:Snapshot) {
    if(this.closing) return;
    const first=this.root.hidden;
    this.state=s;
    this.root.hidden=false;
    if(first) this.layout();
    for(const p of s.peers) this.names.set(p.id,name(p));
    if(this.names.size>250) {
      for(const id of this.names.keys()) if(!s.blocked.includes(id)) this.names.delete(id);
    }
    for(const [id,b] of this.bubbles) if(s.blocked.includes(id)) { b.node.remove(); this.bubbles.delete(id); }
    const ids=new Set<string>();
    for(const p of s.peers) {
      if(ids.size>=40 || s.blocked.includes(p.id) || p.id===s.self.id) continue;
      ids.add(p.id);
      if(this.targets.has(p.id)) continue;
      const hit=button(name(p),()=>this.select(p.id),'n-hit',el('span'));
      hit.removeAttribute('title');
      hit.hidden=true;
      this.targets.set(p.id,hit);
      this.root.prepend(hit);
    }
    for(const [id,b] of this.targets) if(!ids.has(id)) { b.remove(); this.targets.delete(id); }
    if(s.invite && !s.blocked.includes(s.invite.from.id) &&
      (s.invite.kind==='party'||((!s.self.child||s.friendVoice) && s.voiceEnabled))) this.showInvite(s.invite,s.invite.expires-s.now);
    else this.fade();
    const list=s.circle.filter(p=>p.id!==s.self.id && !s.blocked.includes(p.id));
    const key=JSON.stringify([s.muted,s.voiceEnabled,list.map(p=>[p.id,p.name])]);
    if(key!==this.facesKey) {
      this.facesKey=key;
      this.faces.replaceChildren();
      for(const p of list) {
        const b=button(name(p),()=>this.select(p.id),'n-contact',portrait(p));
        b.dataset.contact=p.id;
        b.classList.toggle('speaking',this.speaking.has(p.id));
        this.faces.append(b);
      }
      this.updateMic(s,list.length>0);
      this.launch.title=list.length ? (s.muted?tx('Mikrofon wyciszony','Microphone muted'):tx('Rozmowa głosowa','Voice chat')) : tx('Rozmowy (/)','Conversations (/)');
      this.launch.classList.toggle('n-live',list.length>0 && !s.muted);
      this.launch.classList.toggle('n-mute',list.length>0 && s.muted);
    }
    if(!this.panel.hidden && (!['chat','emote','friends'].includes(this.tab) || (s.self.child && this.panel.querySelector('.n-write'))) &&
      this.lastMenu!==this.signature(s)) this.open(this.tab);
  }
  private signature(s:Snapshot) {
    return JSON.stringify([this.visibility?.active(),s.voiceEnabled,s.friendVoice,s.quiet,s.muted,s.blocked,s.self.child,s.party.map(p=>p.id),
      s.circle.map(p=>p.id),s.peers.map(p=>[p.id,p.name,p.distance<=150,p.distance<=200,p.canVoice,p.party]).sort()]);
  }
  speech(m:Speech) {
    const s=this.state;
    if(!s||s.blocked.includes(m.id)||this.closing) return;
    if(s.self.child && m.mode!=='quick' && m.mode!=='emote') return;
    const text=m.mode==='quick'?phrases()[Number(m.text)]:m.mode==='emote'?gestures()[Number(m.text)]?.[0]:
      m.mode==='call'?tx('Zaczekaj!', 'Wait for me!'):m.text.slice(0,140);
    if(!text) return;
    this.bubbles.get(m.id)?.node.remove();
    this.bubbles.delete(m.id);
    // Keep dense streets readable and bound the number of moving DOM labels.
    if(this.bubbles.size>=6) {
      const id=this.bubbles.keys().next().value!;
      this.bubbles.get(id)?.node.remove();
      this.bubbles.delete(id);
    }
    const node=el('div','n-bubble n-'+m.mode);
    node.append(el('span','',text));
    node.hidden=true;
    this.root.prepend(node);
    const ms={whisper:5000,say:7000,quick:7000,shout:8000,call:5000,emote:3000}[m.mode];
    this.bubbles.set(m.id,{node,end:until(ms)});
  }
  notify(text:string) {
    this.notice.textContent=text.slice(0,180);
    this.notice.hidden=false;
    this.noticeUntil=until(3300);
  }
  talking(id:string,value:boolean) {
    if(value) this.speaking.add(id); else this.speaking.delete(id);
    for(const b of Array.from(this.faces.querySelectorAll<HTMLElement>('[data-contact]')))
      if(b.dataset.contact===id) b.classList.toggle('speaking',value);
  }
  select(id:string) { this.selected=id; this.open('member'); }
  private hide() {
    this.stopFriends?.();this.stopFriends=undefined;
    this.panel.hidden=true;
    this.panel.replaceChildren();
  }
  private act(a:Action) { this.hide(); this.send(a); }
  private open(tab:Tab,handle?:string) {
    this.stopFriends?.();this.stopFriends=undefined;
    const s=this.state;
    if(!s) return;
    if(this.visibility&&!this.visibility.active())tab='options';
    this.tab=tab;
    this.lastMenu=this.signature(s);
    this.panel.hidden=false;
    const nav=el('div','n-nav'),content=el('div','n-list');
    const links:[Tab,string][]=[
      ['chat',tx('Powiedz','Say')],['emote',tx('Gest','Emote')],
      ['people',tx('Obok','Nearby')],['options',tx('Opcje','Options')],
    ];
    if(this.friendToken&&this.visibility?.active())links.splice(3,0,['friends',tx('Znajomi','Friends')]);
    for(const [id,label] of links) {
      const b=button(label,()=>this.open(id));
      b.ariaPressed=String(this.tab===id);
      nav.append(b);
    }
    nav.append(button(tx('Zamknij','Close'),()=>this.hide(),'n-close',el('span','','×')));
    this.panel.replaceChildren(nav,content);
    if(tab==='friends'&&this.friendToken){
      this.stopFriends=mountFriends(content,this.friendToken,handle);
    } else if(tab==='chat') {
      if(!s.self.child) this.composer(content);
      const grid=el('div','n-grid');
      phrases().forEach((label,i)=>grid.append(button(label,()=>this.act({type:'speech',mode:'quick',text:String(i)}))));
      content.append(grid);
    } else if(tab==='emote') {
      const grid=el('div','n-emotes');
      gestures().forEach(([emoji,label],i)=>grid.append(button(label,
        ()=>this.act({type:'speech',mode:'emote',text:String(i)}),'',el('span','',emoji))));
      content.append(grid);
    } else if(tab==='options') {
      if(this.visibility){
        const enabled=this.visibility.active();
        content.append(button(enabled?tx('Ukryj mnie na mapie','Hide me on the map'):tx('Pokaż mnie na mapie','Show me on the map'),()=>{
          this.hide();this.visibility?.toggle()
        }));
        if(!enabled)return;
      }
      if(s.quiet)content.append(el('span','',tx('Rozmowy czasowo wyłączone przez moderatora.','Chat temporarily disabled by a moderator.')));
      else if(!s.self.child||s.friendVoice) {
        content.append(button(s.voiceEnabled?tx('Wyłącz rozmowy głosowe','Disable voice chat'):tx('Włącz rozmowy głosowe','Enable voice chat'),()=>{
          if(!s.voiceEnabled) this.unlock?.();
          this.send({type:'voice',value:!s.voiceEnabled});
        },'n-gold'));
        if(s.voiceEnabled && s.circle.length) content.append(this.micButton(s));
      }
      if(s.circle.length) content.append(this.leave('voice'));
      if(s.party.length) content.append(this.leave('party'));
      if(s.blocked.length) content.append(el('strong','',tx('Zablokowani','Blocked players')));
      for(const [i,to] of s.blocked.entries()) content.append(button(tx('Odblokuj ','Unblock ')+(this.names.get(to)||tx('gracza ','player ')+(i+1)),
        ()=>this.send({type:'unblock',to})));
      if(!content.children.length) content.append(el('span','',tx('Brak zablokowanych graczy.','No blocked players.')));
    } else if(tab==='people') {
      const seen=new Set<string>([s.self.id,...s.blocked]);
      for(const p of [...s.circle,...s.party,...s.peers]) {
        if(seen.has(p.id)) continue;
        seen.add(p.id);
        const tag=s.circle.some(m=>m.id===p.id)?tx('Głos','Voice'):s.party.some(m=>m.id===p.id)?tx('Drużyna','Party'):'';
        content.append(button(name(p)+(tag?' · '+tag:''),()=>this.select(p.id)));
      }
      if(!content.children.length) content.append(el('span','',tx('Nikogo w pobliżu.','Nobody nearby.')));
    } else this.member(content,s);
  }
  private composer(content:HTMLElement) {
    const form=el('form','n-write');
    const channel=el('select');
    channel.ariaLabel=tx('Zasięg','Range');
    channel.add(new Option(tx('Szept','Whisper'),'whisper'));
    channel.add(new Option(tx('Mowa','Talk'),'say'));
    channel.add(new Option(tx('Krzyk','Shout'),'shout'));
    channel.value=this.mode;
    channel.onchange=()=>{this.mode=channel.value as typeof this.mode;};
    const field=el('input');
    field.maxLength=120;
    field.autocomplete='off';
    field.value=this.draft;
    field.oninput=()=>{this.draft=field.value;};
    field.placeholder=field.ariaLabel=tx('Powiedz coś…','Say something…');
    const submit=el('button','n-gold','➤');
    submit.type='submit';
    submit.ariaLabel=tx('Wyślij','Send');
    form.append(channel,field,submit);
    form.onsubmit=e=>{
      e.preventDefault();
      const text=field.value.trim();
      if(text) {this.draft=''; this.act({type:'speech',mode:this.mode,text});}
    };
    content.append(form);
  }
  private micButton(s:Snapshot) {
    return button(s.muted?tx('Włącz mikrofon','Unmute microphone'):tx('Wycisz mikrofon','Mute microphone'),()=>{
      if(s.muted) this.unlock?.();
      this.send({type:'mute',value:!s.muted});
    });
  }
  private leave(kind:'voice'|'party') {
    return button(kind==='voice'?tx('Zakończ rozmowę','Leave conversation'):tx('Opuść drużynę','Leave party'),
      ()=>this.act({type:'leave',kind}),'n-warn');
  }
  private member(content:HTMLElement,s:Snapshot) {
    const to=this.selected;
    const peer=s.peers.find(p=>p.id===to);
    const voice=s.circle.find(p=>p.id===to);
    const party=s.party.find(p=>p.id===to);
    const p=peer||voice||party;
    if(!p||s.blocked.includes(to)) { this.hide(); return; }
    const head=el('div','n-person');
    head.append(portrait(p),el('strong','',name(p)+' · '+tx('Poz. ','Lv. ')+p.level));
    content.append(head);
    if(voice) {
      content.append(button(this.muted.has(to)?tx('Przywróć głos gracza','Unmute player'):tx('Wycisz gracza','Mute player'),()=>{
        const value=!this.muted.has(to);
        if(value) this.muted.add(to); else this.muted.delete(to);
        this.send({type:'mutePeer',to,value});
        this.open('member');
      }),this.micButton(s),this.leave('voice'));
    } else if((!s.self.child||s.friendVoice) && peer) {
      if(!s.voiceEnabled) content.append(button(tx('Włącz rozmowy głosowe','Enable voice chat'),()=>{
        this.unlock?.(); this.send({type:'voice',value:true});
      },'n-gold'));
      else if(peer.distance>200) content.append(el('small','',tx('Podejdź na 200 m, żeby zaprosić do rozmowy.','Move within 200 m to invite.')));
      else if(!peer.canVoice) content.append(el('small','',tx('Głos włączony. Drugi gracz musi też włączyć głos i być dostępny.','Voice enabled. The other player must also enable voice and be available.')));
      else content.append(button(tx('Pogadamy?', 'Voice chat?'),()=>{
        this.unlock?.(); this.act({type:'invite',kind:'voice',to});
      },'n-gold'));
    } else if(this.friendToken&&peer) content.append(el('small','',tx('Rozmowy głosowe są dostępne dla kont testowych.','Voice is available for test accounts.')));
    if(this.friendToken&&peer)content.append(button(tx('Dodaj do znajomych','Add friend'),()=>this.open('friends',to)));
    if(party) content.append(this.leave('party'));
    else if(peer && peer.distance<=200 && !peer.party) content.append(button(tx('Zaproś do drużyny','Invite to party'),()=>this.act({type:'invite',kind:'party',to})));
    if(!s.self.child && peer && peer.distance<=150)
      content.append(button(tx('Zawołaj','Call out'),()=>this.act({type:'speech',mode:'call',text:'',to})));
    const row=el('div','n-grid');
    row.append(button(tx('Zgłoś','Report'),()=>{
      row.replaceChildren()
      for(const [reason,title] of [['spam','Spam'],['abuse',tx('Nękanie','Harassment')],['other',tx('Inne','Other')]] as const)
        row.append(button(title,()=>this.act({type:'report',to,reason}),'n-warn'))
    },'n-warn'),
      button(tx('Zablokuj','Block'),()=>this.act({type:'block',to}),'n-warn'));
    content.append(row);
  }
  close() {
    this.hide();
    this.closing=true;
    this.abort.abort();
    this.resize.disconnect();
    cancelAnimationFrame(this.frame);
    this.root.remove();
  }
}
