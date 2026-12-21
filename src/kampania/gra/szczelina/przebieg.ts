import data from './story.json'
type Signal={poKwestii:number;id:string;opis:string}
type Block={id:string;tekst:string;kwestie:string[][];sygnaly?:Signal[];pauza?:boolean}
type Chapter={id:string;tytul:string;cel:string;kwestie?:string[][];warianty?:{kwestie:string[][]}[];odpowiedzi?:Block[];pytania?:Block[];poWyborze?:string[][];sygnaly?:Signal[]}
export const scenes:Chapter[]=data.sceny
export type Step={who:string;text:string;actions:[string,string][];flag?:string}
export type Progress={version:1;scene:number;cursor:number;origin:number;reply:string;question:string;seen:string[];marks:string[];outside:boolean;round:number;hurt:number;revision:number}
export function start(origin=2):Progress{
 return {version:1,scene:0,cursor:0,origin,reply:'',question:'',seen:[],marks:[],outside:true,round:0,hurt:0,revision:0}
}
export const memory=(p:Progress)=>p.scene>=6&&p.scene<=10
export const unlocked=(p:Progress|undefined,level:number)=>!!p&&p.scene===12&&p.marks.includes('finish_intro')&&level>=7
export const destination=(p:Progress)=>p.scene===0?'A':p.scene<5?'B':'D'
export const label=(p:Progress)=>p.scene===0?'Odbierz wiadomość o jabłkach.':p.scene===1?'Zanieś paczkę starszemu panu.':p.scene===5?'Podążaj za stroikiem do Eryka.':memory(p)?'Wróć do wspomnienia przy wejściu.':p.scene===11?'Porozmawiaj z Erykiem po powrocie.':p.scene===12?'Możesz odwiedzać kolejne wspomnienia.':'Dokończ spotkanie z Erykiem.'
const signals:Record<string,string>={
 lower_fork:'Puść stroik',raise_fork:'Chwyć stroik',tune_home:'I · Ustaw powrót',
 mute_echo:'II · Przyłóż stroik do dzwonu',bell_strike:'Posłuchaj',fire_seen:'Zawołaj Eryka',return_home:'I · Wróć do Eryka'
}
function steps(p:Progress){
 const list:Step[]=[],i=p.scene,s=scenes[i]
 function add(who:string,text:string,actions:[string,string][]=[['next','Dalej']],flag?:string){
  list.push({who,text,actions,flag})
 }
 function lines(rows:string[][]=[],cues:Signal[]=[]){
  rows.forEach(([who,speech],j)=>{
   add(who,speech)
   for(const cue of cues.filter(a=>a.poKwestii===j+1)){
    const id=cue.id
    // These cues never consumed a dialogue cursor. Keep saved positions stable.
    if(id==='first_eye'||id==='pull_back'||id==='recall')continue
    const text:Record<string,string>={lower_fork:'Sprawdź, czy żołnierz zniknie razem z obrazem Orwina.',raise_fork:'Przywołaj Orwina, żeby mógł zobaczyć znak na tarczy.',tune_home:'Które nacięcie pozwoli ci wrócić?',mute_echo:'Dzwon wciąż słychać po obu stronach szczeliny. Jak zatrzymasz echo?',fire_seen:'Orwin przelatuje tuż nad mostem. Kiedy mija młyn, w jednym z okien pojawia się płomień.'}
    const actions:[string,string][]=[[id,signals[id]]]
    if(id==='tune_home')actions.push(['wrong','II · Wycisz echo'])
    if(id==='mute_echo')actions.push(['leave','I · Wycofaj się'])
    add(id==='fire_seen'?'Nad mostem':id==='bell_strike'?'Dzwon przy młynie':'Stroik',text[id]??cue.opis,actions,id)
   }
  })
 }
 if(i===12){add('Ukończono „Ostatni na moście”',label(p),[['close','Zakończ']]);return list}
 lines(s.warianty?.[p.origin]?.kwestie??s.kwestie,s.sygnaly)
 if(s.odpowiedzi){
  const block=s.odpowiedzi.find(b=>b.id===p.reply)
  const prompt=list.at(-1)!
  prompt.actions=s.odpowiedzi.map(b=>[b.id,b.tekst])
  if(!block)return list
  lines(block.kwestie,block.sygnaly)
 }
 if(s.pytania){
  add('Gracz','Chcesz jeszcze o coś zapytać?',[...s.pytania.map(b=>['ask/'+b.id,b.tekst] as [string,string]),['continue','Wróć do rozmowy']],'menu')
  const q=s.pytania.find(b=>b.id===p.question)
  if(q){lines(q.kwestie);list.at(-1)!.actions=[['menu','Wróć do pytań']];return list}
 }
 lines(s.poWyborze)
 if(i===2||i===9){
  const cap=i===9
  const turns=cap?['knife','shield','sword','knife']:['sword','shield','sword']
  const threats:Record<string,string>={sword:'Unosi miecz nad głowę. Zejdź z linii ciosu.',shield:'Zasłania twarz tarczą. Możesz podejść i złapać go za nadgarstek.',knife:'Sięga lewą ręką za tarczę. Zablokuj nóż.'}
  add(cap?'Kapitan Czarnego Ptaka':'Żołnierz Czarnego Ptaka',threats[turns[p.round]]??'Miecz upada na ziemię.',[['dodge','Unik'],['grab','Chwyt'],['block','Blok']],turns[p.round]??'won')
  if(p.hurt===3)list[list.length-1]={who:'Próba nieudana',text:'Przeciwnik wytrącił ci broń. Możesz ponowić samo starcie.',actions:[['retry','Spróbuj ponownie']],flag:'lost'}
  else if(p.round>=turns.length)list.at(-1)!.actions=[['disarm','Wytrąć miecz']]
  if(i===2)add('Tarcza','Żołnierz zniknął. Na ziemi została tarcza z wizerunkiem czarnego ptaka.',[['shield_mark','Obejrzyj znak']],'shield_mark')
 }
 if(i===6){
  const axle=p.reply==='axle'
  add('Na moście',axle?'Koło ugrzęzło w szczelinie między deskami.':'Młynarka potrzebuje miejsca, żeby wycofać wózek.',[[p.reply+'-act',axle?'Unieś oś wózka':'Stań przy poręczy i zatrzymaj tłum']],'wheel')
  add('Droga do miasta','Koło jest wolne. Hania trzyma się matki.',[['family',axle?'Popchnij wózek w stronę miasta':'Osłoń rodzinę w drodze do miasta']],'family')
 }
 if(i===7)add('Przeprawa','Dziewczynka pokazuje ci czerwony bucik. Przy pasku wisi mały mosiężny dzwoneczek.',[['shoe_mark','Przejdź do młyna']],'shoe_mark')
 if(i===8)add('Przy młynie','Kapitan przytrzymuje butem linę dzwonu. Przy jego pasie kołysze się czerwony bucik.',[['captain','Podejdź do kapitana']],'captain')
 if(i===0)add('Paczka',s.cel,[['accept_invitation','Odbierz paczkę']],'accept_invitation')
 if(i===5)add('Pierwsza szczelina','Wspomnienie Eryka · poziom 7 · solo · bez opłaty. Możesz wrócić za pomocą pierwszego nacięcia.',[['enter_solo','Wejdź do wspomnienia'],['close','Jeszcze nie teraz']],'enter_solo')
 if(i===11)list.at(-1)!.actions=[['finish_intro','Zakończ rozmowę']]
 return list
}
export function view(p:Progress):Step{
 if(memory(p)&&p.outside)return {who:'Pierwsza szczelina',text:'Wspomnienie czeka. Wrócisz do ostatniej przerwanej czynności.',actions:[['resume','Wróć do wspomnienia'],['close','Zostanę tutaj']]}
 const z=steps(p)[p.cursor]
 if(!z)throw Error('Nieprawidłowy etap')
 if(z.flag==='menu')z.actions=z.actions.filter(([k])=>!p.seen.includes(k))
 return z
}
export function valid(x:unknown):x is Progress{
 const p=x as Progress
 if(!p||p.version!==1||![p.scene,p.origin,p.cursor,p.round,p.hurt,p.revision].every(n=>Number.isSafeInteger(n)&&n>=0)||p.scene>12||p.origin>3||p.hurt>3||p.round>4||typeof p.outside!=='boolean'||typeof p.reply!=='string'||typeof p.question!=='string'||![p.seen,p.marks].every(a=>Array.isArray(a)&&a.length<=48&&a.every(k=>typeof k==='string')))return false
 if(p.scene>=6&&!p.marks.includes('enter_solo')||p.scene>=11&&!p.marks.includes('return_home')||p.scene===12&&!p.marks.includes('finish_intro'))return false
 try{return !!view({...p,outside:false})}catch{return false}
}
export function move(prev:Progress,key:string,level:number,revision=prev.revision){
 const stay=(msg='')=>({p:prev,close:false,msg})
 if(revision!==prev.revision)return stay()
 const step=view(prev)
 if(!step.actions.some(([id])=>id===key)&&key!=='close')return stay()
 if((key==='enter_solo'||key==='resume')&&!(level>=7))return stay('Wymagany poziom 7. Stroik jest gotowy. Wróć po awansie.')
 if(key==='wrong')return stay('Najpierw ustaw powrót na pierwszym nacięciu.')
 const p={...prev,revision:prev.revision+1,marks:[...prev.marks],seen:[...prev.seen]}
 const mark=(id:string)=>{if(!p.marks.includes(id))p.marks.push(id)}
 const done=(msg='',close=false)=>({p,close,msg})
 const row=scenes[p.scene]?.odpowiedzi?.find(a=>a.id===key)
 if(key==='close'||key==='leave'||row?.pauza){
  p.outside=true
  if(p.marks.includes('fire_seen')&&p.scene===10){p.scene=11;p.cursor=0;mark('return_home')}
  return done(row?.kwestie[0]?.[1]??'',true)
 }
 if(key==='resume'){p.outside=false;return done()}
 if(key==='retry'){p.hurt=0;p.round=0;return done()}
 if(['dodge','block','grab'].includes(key)){
  if(key!==({knife:'block',sword:'dodge',shield:'grab'} as Record<string,string>)[step.flag!]){p.hurt++;return done('Cios dosięga celu.')}
  p.round++;return done('Udało się!')
 }
 if(key.startsWith('ask/')){p.question=key.slice(4);p.seen.push(key)}
 if(key==='menu'){p.question='';p.cursor=steps(p).findIndex(a=>a.flag==='menu');return done()}
 if(row)p.reply=key
 if(key!=='next'&&key!=='continue'&&!key.startsWith('ask/'))mark(key)
 if(key==='disarm')mark(p.scene===2?'disarm_guard':'disarm_captain')
 p.cursor++
 if(p.cursor<steps(p).length)return done()
 const from=p.scene++
 p.cursor=0;p.reply='';p.question='';p.round=0;p.hurt=0;p.seen=[]
 if(from===5)p.outside=false
 if(from===10)p.outside=true
 return done('',from===0||from===4||from===10)
}
