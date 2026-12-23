import {tx} from '../../../i18n'
import data from './story.json'
type Signal={poKwestii:number;id:string;opis:string}
type Block={id:string;tekst:string;tekstEn:string;kwestie:string[][];sygnaly?:Signal[];pauza?:boolean}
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
export function label(p:Progress){
 if(p.scene===0)return tx('Odbierz wiadomość o jabłkach.','Pick up the message about the apples.')
 if(p.scene===1)return tx('Zanieś paczkę starszemu panu.','Take the parcel to the old man.')
 if(p.scene===5)return tx('Podążaj za stroikiem do Eryka.','Follow the tuning fork to Eryk.')
 if(memory(p))return tx('Wróć do wspomnienia przy wejściu.','Return to the rift to resume the memory.')
 if(p.scene===11)return tx('Porozmawiaj z Erykiem po powrocie.','Talk to Eryk now that you’re back.')
 if(p.scene===12)return tx('Możesz odwiedzać kolejne wspomnienia.','You can now visit more memories.')
 return tx('Dokończ spotkanie z Erykiem.','Finish talking to Eryk.')
}

// Story lines keep the speaker key and both languages together. Only IDs and positions are saved.
const names:Record<string,string>={
 'Starszy pan':'Old man','List od Julki':'Letter from Julka','Głos Eryka':'Eryk’s voice',
 'Młody Eryk':'Young Eryk','Młynarka':'Miller','Kapitan Czarnego Ptaka':'Black Bird captain',
 'Żołnierz Czarnego Ptaka':'Black Bird soldier'
}
const speech=([,pl,en]:string[])=>tx(pl,en)
function steps(p:Progress){
 const list:Step[]=[],i=p.scene,s=scenes[i]
 const signals:Record<string,string>={
  lower_fork:tx('Puść stroik','Let go of the tuning fork'),raise_fork:tx('Chwyć stroik','Pick up the tuning fork'),tune_home:tx('I · Ustaw powrót','I · Set your return'),
  mute_echo:tx('II · Przyłóż stroik do dzwonu','II · Touch the fork to the bell'),bell_strike:tx('Posłuchaj','Listen'),fire_seen:tx('Zawołaj Eryka','Call out to Eryk'),return_home:tx('I · Wróć do Eryka','I · Return to Eryk')
 }
 function add(who:string,text:string,actions:[string,string][]=[['next',tx('Dalej','Continue')]],flag?:string){
  list.push({who:tx(who,names[who]??who),text,actions,flag})
 }
 function lines(rows:string[][]=[],cues:Signal[]=[]){
  rows.forEach((line,j)=>{
   add(line[0],speech(line))
   for(const cue of cues.filter(a=>a.poKwestii===j+1)){
    const id=cue.id
    // These cues never consumed a dialogue cursor. Keep saved positions stable.
    if(id==='first_eye'||id==='pull_back'||id==='recall')continue
    const text:Record<string,string>={
      bell_strike:tx('Młody Eryk ciągnie za linę. Tym razem serce dzwonu uderza o metal.','Young Eryk pulls the rope. This time the clapper strikes the bell.'),
      return_home:tx('Przesuń obrączkę do pierwszego nacięcia.','Slide the ring to the first notch.'),
      lower_fork:tx('Sprawdź, czy żołnierz zniknie razem z obrazem Orwina.','See if the soldier vanishes along with Orwin’s image.'),
      raise_fork:tx('Przywołaj Orwina, żeby mógł zobaczyć znak na tarczy.','Call Orwin back so he can see the emblem on the shield.'),
      tune_home:tx('Które nacięcie pozwoli ci wrócić?','Which notch lets you return?'),
      mute_echo:tx('Dzwon wciąż słychać po obu stronach szczeliny. Jak zatrzymasz echo?','The bell still rings on both sides of the rift. How will you stop the echo?'),
      fire_seen:tx('Orwin przelatuje tuż nad mostem. Kiedy mija młyn, w jednym z okien pojawia się płomień.','Orwin flies low over the bridge. As he passes the mill, a flame appears in one of the windows.')}
    const actions:[string,string][]=[[id,signals[id]]]
    if(id==='tune_home')actions.push(['wrong',tx('II · Wycisz echo','II · Silence the echo')])
    if(id==='mute_echo')actions.push(['leave',tx('I · Wycofaj się','I · Retreat')])
    add(id==='fire_seen'?tx('Nad mostem','Above the bridge'):id==='bell_strike'?tx('Dzwon przy młynie','Mill bell'):tx('Stroik','Tuning fork'),text[id]??cue.opis,actions,id)
   }
  })
 }
 if(i===12){add(tx('Ukończono „Ostatni na moście”','“Last on the Bridge” complete'),label(p),[['close',tx('Zakończ','Finish')]]);return list}
 lines(s.warianty?.[p.origin]?.kwestie??s.kwestie,s.sygnaly)
 if(s.odpowiedzi){
  const block=s.odpowiedzi.find(b=>b.id===p.reply)
  const prompt=list.at(-1)!
  prompt.actions=s.odpowiedzi.map(b=>[b.id,tx(b.tekst,b.tekstEn)])
  if(!block)return list
  lines(block.kwestie,block.sygnaly)
 }
 if(s.pytania){
  // The menu keeps its cursor even when all questions have been asked.
  const topics=s.pytania.filter(b=>!p.seen.includes('ask/'+b.id))
  const more=topics.length>0
  const actions=topics.map<[string,string]>(b=>['ask/'+b.id,tx(b.tekst,b.tekstEn)])
  if(i===1){
   actions.push(['continue',tx('Posłuchajmy stroika','Let’s listen to the tuning fork')])
   add('Orwin',more?tx('O co jeszcze chcesz nas zapytać?','Anything else you’d like to ask us?'):
     tx('Eryku, słyszysz ten dźwięk?','Eryk, can you hear that?'),actions,'menu')
  }else if(i===3){
   actions.push(['continue',tx('Co mam zrobić?','What should I do?')])
   add('Eryk',more?tx('Mam pomysł. Chcesz jeszcze o coś zapytać?','I have an idea. Any questions before we start?'):
     tx('Czekaj. Słyszysz? Znowu dzwoni.','Wait. Hear that? It’s ringing again.'),actions,'menu')
  }else{
   actions.push(['continue',more?tx('Tak, przyniosę','Yes, I will'):tx('Wrócę na most','I’ll go back to the bridge')])
   add('Hania',more?tx('A przyniesiesz mi go, jak znajdziesz?','Will you bring it back if you find it?'):
     tx('Dziękuję!','Thank you!'),actions,'menu')
  }
  const q=s.pytania.find(b=>b.id===p.question)
  if(q){lines(q.kwestie);list.at(-1)!.actions=[['menu',more?tx('Wróć do pytań','Back to questions'):tx('Dalej','Continue')]];return list}
 }
 lines(s.poWyborze)
 if(i===2||i===9){
  const cap=i===9
  // Preserve the round indices used in saved fights.
  const turns=cap?['knife','shield','sword','knife']:['sword','shield','knife']
  const attack=turns[p.round]
  const threats:Record<string,string>=cap?{
   sword:tx('Kapitan chowa nóż, dobywa miecza i unosi go nad głowę.','The captain puts his knife away, draws his sword and raises it overhead.'),
   shield:tx('Kapitan zasłania się tarczą. Przez chwilę nie widzi, co robisz.','The captain hides behind his shield. For a moment he can’t see what you’re doing.'),
   knife:p.round===0
    ?tx('Kapitan wyciąga nóż zza tarczy i rzuca się na ciebie.','The captain pulls a knife from behind his shield and lunges at you.')
    :tx('Kapitan odrzuca tarczę i znów sięga po nóż. Tym razem zachodzi cię z boku.','The captain drops his shield and reaches for his knife again. This time he comes at you from the side.')
  }:{
   sword:tx('Żołnierz unosi miecz nad głowę. Masz czas, żeby uskoczyć w bok.','The soldier raises his sword overhead. You have time to dodge to one side.'),
   shield:tx('Żołnierz zasłania się tarczą. Złap za jej krawędź i pociągnij w dół.','The soldier hides behind his shield. Grab the rim and pull it down.'),
   knife:tx('Żołnierz odrzuca tarczę, wyciąga nóż i rusza prosto na ciebie.','The soldier casts his shield aside, draws a knife and charges at you.')
  }
  const actions:[string,string][]=attack==='knife'
   ?[['grab',tx('Złap za nadgarstek','Grab his wrist')],['block',tx('Odepchnij go','Shove him back')]]
   :[['dodge',tx('Uskocz w bok','Dodge sideways')],['grab',tx('Odciągnij tarczę','Pull the shield aside')],['block',tx('Zablokuj cios','Block the blow')]]
  add(cap?'Kapitan Czarnego Ptaka':'Żołnierz Czarnego Ptaka',threats[attack]??tx('Przeciwnik traci równowagę.','Your opponent loses his balance.'),actions,attack??'won')
  if(p.hurt===3)list[list.length-1]={who:tx('Próba nieudana','Defeat'),text:tx('Przeciwnik wytrącił ci broń. Możesz ponowić samo starcie.','Your opponent disarmed you. You can retry just this fight.'),actions:[['retry',tx('Spróbuj ponownie','Try again')]],flag:'lost'}
  else if(p.round>=turns.length)list.at(-1)!.actions=[['disarm',tx('Wytrąć miecz','Knock the sword away')]]
  if(i===2)add(tx('Tarcza','Shield'),tx('Żołnierz zniknął. Na ziemi została tarcza z wizerunkiem czarnego ptaka.','The soldier vanished. A shield bearing a black bird lies on the ground.'),[['shield_mark',tx('Obejrzyj znak','Examine the emblem')]],'shield_mark')
 }
 if(i===6){
  const axle=p.reply==='axle'
  add(tx('Na moście','On the bridge'),axle?tx('Koło ugrzęzło w szczelinie między deskami.','The wheel is stuck between two planks.'):tx('Młynarka potrzebuje miejsca, żeby wycofać wózek.','The miller needs room to back up the cart.'),[[p.reply+'-act',axle?tx('Unieś oś wózka','Lift the axle'):tx('Stań przy poręczy i zatrzymaj tłum','Hold the crowd back by the railing')]],'wheel')
  add(tx('Droga do miasta','Road to town'),tx('Koło jest wolne. Hania trzyma się matki.','The wheel is free. Hania clings to her mother.'),[['family',axle?tx('Popchnij wózek w stronę miasta','Push the cart towards town'):tx('Osłoń rodzinę w drodze do miasta','Escort the family to town')]],'family')
 }
 if(i===7)add(tx('Przeprawa','Crossing'),tx('Dziewczynka pokazuje ci czerwony bucik. Przy pasku wisi mały mosiężny dzwoneczek.','The girl shows you her red shoe. A little brass bell hangs from the strap.'),[['shoe_mark',tx('Przejdź do młyna','Go to the mill')]],'shoe_mark')
 if(i===8)add(tx('Przy młynie','By the mill'),tx('Kapitan przytrzymuje butem linę dzwonu. Przy jego pasie kołysze się czerwony bucik.','The captain has his boot on the bell rope. A red shoe swings from his belt.'),[['captain',tx('Podejdź do kapitana','Approach the captain')]],'captain')
 if(i===0)add(tx('Paczka','Parcel'),tx(s.cel,'Take the apples to the old man and ask how he knows about the sound of your tuning fork.'),[['accept_invitation',tx('Odbierz paczkę','Collect the parcel')]],'accept_invitation')
 if(i===5)add(tx('Pierwsza szczelina','The First Rift'),tx('Wspomnienie Eryka · poziom 7 · solo · bez opłaty. Możesz wrócić za pomocą pierwszego nacięcia.','Eryk’s memory · level 7 · solo · free. Use the first notch to return.'),[['enter_solo',tx('Wejdź do wspomnienia','Enter the memory')],['close',tx('Jeszcze nie teraz','Not yet')]],'enter_solo')
 if(i===11)list.at(-1)!.actions=[['finish_intro',tx('Zakończ rozmowę','End conversation')]]
 return list
}
export function view(p:Progress):Step{
 if(memory(p)&&p.outside)return {who:tx('Pierwsza szczelina','The First Rift'),text:tx('Wspomnienie czeka. Wrócisz do ostatniej przerwanej czynności.','The memory will resume where you left off.'),actions:[['resume',tx('Wróć do wspomnienia','Resume the memory')],['close',tx('Zostanę tutaj','I’ll stay here')]]}
 const z=steps(p)[p.cursor]
 if(!z)throw Error('Nieprawidłowy etap')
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
 if((key==='enter_solo'||key==='resume')&&!(level>=7))return stay(tx('Wymagany poziom 7. Stroik jest gotowy. Wróć po awansie.','Level 7 required. The tuning fork is ready. Come back after you level up.'))
 if(key==='wrong')return stay(tx('Najpierw ustaw powrót na pierwszym nacięciu.','Set the ring to the first notch so you can return.'))
 const p={...prev,revision:prev.revision+1,marks:[...prev.marks],seen:[...prev.seen]}
 const mark=(id:string)=>{if(!p.marks.includes(id))p.marks.push(id)}
 const done=(msg='',close=false)=>({p,close,msg})
 const row=scenes[p.scene]?.odpowiedzi?.find(a=>a.id===key)
 if(key==='close'||key==='leave'||row?.pauza){
  p.outside=true
  if(p.marks.includes('fire_seen')&&p.scene===10){p.scene=11;p.cursor=0;mark('return_home')}
  return done(row?.kwestie[0]?speech(row.kwestie[0]):'',true)
 }
 if(key==='resume'){p.outside=false;return done()}
 if(key==='retry'){p.hurt=0;p.round=0;return done()}
 if(['dodge','block','grab'].includes(key)){
  if(step.flag==='knife'){
   p.round++
   const result=key==='grab'
    ?tx('Łapiesz go za nadgarstek. Wyrywa rękę, ale cios chybia.','You grab his wrist. He pulls free, but the blow misses.')
    :tx('Odpychasz go obiema rękami. Cofa się o kilka kroków.','You shove him back with both hands. He stumbles backwards.')
   return done(result)
  }
  if(key!==(step.flag==='sword'?'dodge':'grab')){
   p.hurt++
   if(step.flag==='shield')return done(tx('Przeciwnik spycha cię tarczą. Złap za jej krawędź i odciągnij ją na bok.','Your opponent pushes you back with his shield. Grab the rim and pull it aside.'))
   return done(tx('Miecz spada z góry z całej siły. Gdy przeciwnik go uniesie, uskocz w bok.','The sword comes down hard. Dodge to one side as soon as your opponent raises it.'))
  }
  p.round++;return done()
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
