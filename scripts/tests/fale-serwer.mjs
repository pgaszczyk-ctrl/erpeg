// Dziennik walk z prawdziwego kodu gry (fale I–V: ulica i scenki, podziemia, przerwy, odwrót) dla funkcji serwera
// exp1129.sprawdz_walke. Serwer odrzuca CAŁY zapis przy każdej różnicy, więc uruchom po każdej zmianie fal.
// node scripts/tests/fale-serwer.mjs > plik.json → [{opis, kroki:[{stary, nowy, exp0, exp1, ms}]}]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
const vite=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},
  plugins:[{name:'test-live',transform(_,id){if(id.endsWith('/walka/live.ts'))return 'export const live=()=>true;'}}]});
try {
  const load=p=>vite.ssrLoadModule('/src/'+p+'.ts');
  const {Posilki,seedKanalu}=await load('balans/posilki');
  const pam=await load('balans/pamiec');
  const {punkt,losowanie}=await load('balans/rozliczenie');
  const {OPISY_SCENEK}=await load('content/scenki');
  // EXP jak w GameScene.onEnemyKilled: ENEMY_KINDS (panel administratora jest pusty).
  const EXP=Object.fromEntries([...readFileSync('src/objects/Slime.ts','utf8').matchAll(/^  (\w+): \{.*? exp: (\d+)/gm)].map(m=>[m[1],+m[2]]));
  const {premiaGrupy:PREMIA}=await load('balans/nagrody');
  const {PX_PER_M:M}=await load('map/CityMap');
  const bazaExp=k=>{assert(k in EXP,k);return EXP[k]};
  const wynik=[],rozmiary={};
  let nonce=1;
  const warianty=[['ulica','glut'],['ulica','wilk'],...Object.keys(OPISY_SCENEK).map(s=>['scenka',s])];
  for(const [zrodlo,co] of warianty)for(let proba=0;proba<5;proba++){
    const opis=zrodlo==='scenka'?OPISY_SCENEK[co]:null,gatunek=opis?.grupa.kind??co;
    let exp=2000,stats={kills:{},gangs:0,scenki:0};
    pam.wczytajSwiat({czas:Date.now(),dane:{},generacja:'gen'+nonce,rew:0,nr:0,pozaWalka:0,ruchy:[],nrExtra:0,extra:[]});
    const m={mapa:'w:51.2000,22.5000',zrodlo,id:co+'|'+proba,x:1100,y:800,gatunek},k=punkt(m),seed=seedKanalu(m);
    const kroki=[];
    let stary={swiat:{czas:Date.now(),dane:{},generacja:'gen'+nonce,rew:0,nr:0,pozaWalka:0,ruchy:[],nrExtra:0,extra:[]},stats:structuredClone(stats),daily:{}},exp0=exp;
    const zapisz=()=>{const swiat=structuredClone(pam.zapiszSwiat());const nowy={swiat,stats:structuredClone(stats),daily:{}};
      kroki.push({nowy,exp0,exp1:exp});pam.potwierdz(swiat);exp0=exp;};
    const zabij=(kind,a)=>{const w=pam.wyplata({k,kind,...a},exp,()=>bazaExp(kind));exp+=w.suma;stats.kills[kind]=(stats.kills[kind]??0)+1};
    let akt=[],blisko=true;
    const h={ustaw:(m,_,cs)=>cs.map(czlonek=>({czlonek,punkt:m})),przyWejsciu:()=>blisko,maxHp:()=>10,
      stworz:(u,p,o)=>{const a={u,hp:o.hp};akt.push(a);return a},usun:()=>{},sygnal:()=>{},
      nagroda:(m,plan)=>{const w=pam.stan(k);const l=PREMIA(plan,losowanie(k,w.cykl,'fala'+plan.fala));(w.premie??={})[plan.fala]=l.map(t=>({...t}));return true}};
    const scena=n=>new Posilki(nonce,n?'loch:x':m.mapa,M,h,n?{seed,poziom:n}:undefined);
    let f=scena();
    const ile=opis?1+opis.grupa.ile[proba%2]:3;
    for(let i=0;i<ile;i++)zabij(opis?(i===0?opis.elita:i%2===0&&opis.grupa.domieszka?opis.grupa.domieszka:opis.grupa.kind):co,{i,ile});
    {const w=pam.wyplata({k,kind:'!final',i:0,ile:1,...(opis?{scenka:co}:{})},exp,()=>0);exp+=w.suma;stats[opis?'scenki':'gangs']++}
    zapisz();
    assert(f.poPierwszej(m,m));f.krok(m,16);zapisz();
    const bij=a=>{const {plan,czlonek}=a.u;assert(f.zabity(a.u,a));zabij(czlonek.kind,{i:plan.czlonkowie.indexOf(czlonek),ile:plan.czlonkowie.length,fala:plan.fala,ranga:plan.ranga})};
    for(let i=0;i<400&&!akt.length;i++)f.krok(m,50);
    rozmiary[akt.length]=(rozmiary[akt.length]??0)+1;
    zapisz();                                   // fala II stoi, nikt jeszcze nie padł
    bij(akt.shift());f.krok(m,16);zapisz();     // połowa
    if(proba===4){                              // odwrót: ranga niżej, dobicie po powrocie
      f.krok({x:m.x+300*M,y:m.y},16);zapisz();akt=[];
      for(let i=0;i<40&&!akt.length;i++)f.krok(m,500);
      for(const a of akt.splice(0))bij(a);f.krok(m,16);zapisz();
    }else{
      for(const a of akt.splice(0))bij(a);f.krok(m,16);zapisz();
      for(let n=3;n<=5;n++){
        f.odloz();f=scena(n);f.krok(m,16);zapisz();
        bij(akt.shift());f.krok(m,16);zapisz();
        for(const a of akt.splice(0))bij(a);f.krok(m,16);zapisz();
      }
    }
    f.odloz();
    wynik.push({opis:zrodlo+' '+co+' '+proba,stary,kroki});nonce+=100;
  }
  // Lochy: piętra 1–6 z premią za oczyszczenie, przywołany pomocnik w „extra”.
  const {klucz}=await load('balans/rozliczenie'),{expZaWrogaWLochu,nagrodaFali=()=>1}=await load('content/lochy');
  for(let p=1;p<=6;p++){
    const swiat={czas:Date.now(),dane:{},generacja:'loch'+p,rew:0,nr:0,pozaWalka:0,ruchy:[],nrExtra:0,extra:[]};
    pam.wczytajSwiat(structuredClone(swiat));
    let exp=60000,exp0=exp;const stats={kills:{},gangs:0,scenki:0},stary={swiat,stats:structuredClone(stats),daily:{}},kroki=[];
    const k=klucz('loch','loch:krypta:77:51.25000:22.56000'+(p>1?':p'+p:''),'pietro'),sklad=['szkielet','zombie','bandyta','upior'];
    const padl=(kind,n)=>{exp+=n;stats.kills[kind]=(stats.kills[kind]??0)+1};
    const zapisz=()=>{const s=structuredClone(pam.zapiszSwiat());kroki.push({nowy:{swiat:s,stats:structuredClone(stats),daily:{}},exp0,exp1:exp});pam.potwierdz(s);exp0=exp};
    padl(sklad[0],pam.wyplata({k,kind:sklad[0],i:0,ile:4,pietro:p},exp,()=>bazaExp(sklad[0])).suma);
    padl('szczur',pam.extraExp(expZaWrogaWLochu(bazaExp('szczur'),p),'wrog','szczur',p));zapisz();
    for(let i=1;i<4;i++)padl(sklad[i],pam.wyplata({k,kind:sklad[i],i,ile:4,pietro:p,...(i===3&&{straznik:true})},exp,()=>bazaExp(sklad[i])).suma);
    zapisz();wynik.push({opis:'loch poziom '+p,stary,kroki});
  }
  // Drużyna: fala I w „ruchy”, wspólne fale II–V w „extra” (GameScene.sharedDeath), bez bloku `fale`. Udział może być niepełny.
  const {planGrupy}=await load('balans/grupy/index');
  for(const [i,gatunek] of ['glut','wilk','kopacz','szczur','bandyta'].entries())for(const udzial of [1,.5]){
    const sc=Object.entries(OPISY_SCENEK).find(([,o])=>o.grupa.kind===gatunek);
    const generacja='druzyna'+i+udzial,swiat={czas:Date.now(),dane:{},generacja,rew:0,nr:0,pozaWalka:0,ruchy:[],nrExtra:0,extra:[]};
    pam.wczytajSwiat(structuredClone(swiat));
    let exp=2000,exp0=exp,n=0;const stats={kills:{},gangs:0,scenki:0},stary={swiat,stats:structuredClone(stats),daily:{}},kroki=[];
    const k=punkt({mapa:'lublin',zrodlo:'scenka',id:gatunek+udzial}),bral=()=>udzial===1||n++%2===0;
    const zapisz=()=>{const s=structuredClone(pam.zapiszSwiat());kroki.push({nowy:{swiat:s,stats:structuredClone(stats),daily:{}},exp0,exp1:exp});pam.potwierdz(s);exp0=exp};
    const [typ,o]=sc,ile=1+o.grupa.ile[0];
    for(let j=0;j<ile;j++){const kind=j===0?o.elita:j%2===0&&o.grupa.domieszka?o.grupa.domieszka:o.grupa.kind;
      if(!bral())continue;exp+=pam.wyplata({k,kind,i:j,ile},exp,()=>bazaExp(kind)).suma;stats.kills[kind]=(stats.kills[kind]??0)+1}
    if(udzial===1){exp+=pam.wyplata({k,kind:'!final',i:0,ile:1,scenka:typ},exp,()=>0).suma;stats.scenki++}
    zapisz();
    for(let fala=2;fala<=5;fala++){
      for(const c of planGrupy({ziarno:'pokoj',gatunek,fala}).czlonkowie)if(bral()){exp+=pam.extraExp(bazaExp(c.kind)*nagrodaFali(fala),'wrog',c.kind,1,1,fala);stats.kills[c.kind]=(stats.kills[c.kind]??0)+1}
      zapisz();
    }
    wynik.push({opis:'drużyna '+gatunek+' udział '+udzial,stary,kroki});
  }
  console.error('PASS dziennik:',wynik.length,'spotkań,',wynik.reduce((s,w)=>s+w.kroki.length,0),'zapisów, wielkość fali II:',JSON.stringify(rozmiary));
  console.log(JSON.stringify(wynik));
} finally { await vite.close(); }
