import {lang,tx} from '../../i18n'
import {stylRegionu} from '../../content/styleRegionow'
import {rozmowa,widokEtapu} from '../teksty'
import type {Gra} from './gra'
import type {StanKampanii} from '../stan'
import {PX_PER_M as M} from '../../map/CityMap'
import {prosto} from '../../nabor/miejsca'
import type {InteractionTarget} from '../../interaction'
import {odl,type XY} from '../lokalna/droga'
import {rysuj12,type Stacja} from './q12/rysunek'

// The actual decision, the apple and the payout belong to Q02's replay ledger.
// These extra flags live only inside the same character's Story.piec.
export interface Dane12 {
  zeznanie?: 'nazwisko' | 'milczenie' | 'przyjeto'
  list?: boolean
  zlecenie?: 'przyjete' | 'wykonane'
}
type Decyzja=NonNullable<StanKampanii['zakonczenie']>
type Opcja=[string,()=>void]
const dalej=()=>tx('Dalej','Continue')
const zapisz=(g:Gra,zmiana:Dane12,po?:()=>void)=>{
  g.dane.q12={...g.dane.q12,...zmiana}
  g.zapisz(po)
}

/** The witness gets the first turn. Nobody repeats it when the player returns to a draft. */
export function przed12(g:Gra,rozmowa:()=>void):void{
  const {s}=g
  if(s.status==='koniec')return list12(g)
  if(s.etap!=='8D'||s.propozycja||g.dane.q12?.zeznanie)return rozmowa()
  const odpowiedz=(tekst:string,zeznanie:Dane12['zeznanie']='przyjeto')=>
    g.mowi('@',tekst,false,[[dalej(),()=>zapisz(g,{zeznanie},rozmowa)]])
  if(s.powiernik==='marcin'){
    g.mowi('Julka',tx('Na szkicu widzę boczny tor, a w zeznaniu ani słowa o tym, kto ci go pokazał. Kogo mam tu wpisać?','The drawing shows a side track. Your statement never says who showed it to you.'),true,[
      [tx('Powiedz Julce','Tell Julka'),()=>odpowiedz(tx('To Marcin pokazał mi drogę. To on też wymazywał adresy z kopii dla wozaków.','Marcin. He was erasing addresses from the drivers’ lists.'),'nazwisko')],
      [tx('Zachowaj tajemnicę','Keep the secret'),()=>odpowiedz(tx('Wpisz moje nazwisko. Za ten szkic odpowiadam ja.','Put me down as responsible for the drawing.'),'milczenie')],
    ])
  }else if(s.powiernik==='piekarka'){
    g.mowi(tx('Piekarka','Baker'),tx('Sąsiedzi wywiesili kopię zgłoszenia. Adresy zasłonili, spokojnie. A o piecu wolałabym opowiedzieć sama.','The neighbours posted a copy. No addresses. And I’ll speak for my own oven.'),true,[
      [dalej(),()=>odpowiedz(tx('Dobrze. Zacznijmy od tego, co masz do powiedzenia.','You go first.'))],
    ])
  }else{
    g.mowi('Julka',tx('Marcin złożył już zeznanie. Będzie mi pomagał przepisywać dokumenty w archiwum. Posadziłam go przy swoim biurku.','Marcin gave a statement. He’ll be copying forms in the archives. At my desk.'),true,[
      [dalej(),()=>odpowiedz(tx('To jeszcze na wszelki wypadek schowaj gumkę.','You keep the eraser.'))],
    ])
  }
}

export function q12(g:Gra,w:string):void{
  const {s}=g
  if(s.status==='koniec')return
  if(s.etap==='8E'){
    if(w==='dalej')g.zmien(w,false,()=>list12(g))
    return
  }
  if(s.etap!=='8D')return
  if(w==='piec'||w==='pompa'||w==='klan'){
    // Reopen the normal cost preview only after the new draft has been saved.
    g.zmien(w,false,()=>g.rozmowa())
    return
  }
  if(w!=='potwierdz'||!s.propozycja)return
  const p=s.propozycja
  const ruch={
    piec:tx('Włóż zawór do gniazda pieca','Fit the valve to the oven'),
    pompa:tx('Włóż zawór do gniazda pompy','Fit the valve to the pump'),
    klan:tx('Podaj zawór majstrowi','Hand the valve to the mechanic'),
  }
  g.okno(tx('Zawór jest w twoich rękach. Gdy go oddasz, umowa zacznie obowiązywać.',
    'You’re holding the valve. Once you let it go, the deal takes effect.'),[
    [ruch[p],()=>g.zmien('potwierdz')],
    [tx('Zmień decyzję','Change the plan'),()=>g.rozmowa()],
  ],tx('Dwa kotły','Two boilers'))
}

function skutek(g:Gra){
  if(g.s.powiernik==='piekarka')return tx('Obok wisi kopia bez nazwisk i adresów.','An anonymous copy hangs beside it, with all addresses removed.')
  if(g.s.powiernik==='julka')return tx('Kopię w archiwum sporządził Marcin pod nadzorem Julki.','Marcin filed a copy in the archives under Julka’s supervision.')
  return g.dane.q12?.zeznanie==='nazwisko'
    ?tx('Julka wezwała Marcina w sprawie wytartych adresów.','Julka has called Marcin in about the erased addresses.')
    :tx('Pod szkicem bocznego toru widnieje twój podpis.','Your signature appears below the drawing of the side track.')
}
export function zlecenie(p:Decyzja){
  return {
    piec:{cel:'7A' as const,tytul:tx('Drewno do pompy','Firewood for the pump'),opis:tx('Przy pompowni czeka wóz z drewnem. Pomóż Tadeuszowi rozładować szczapy.','A cart of firewood is waiting at the pump. Help Tadeusz unload it.'),akcja:tx('Rozładuj drewno','Unload the firewood'),wynik:tx('Tadeusz ma już opał na cały tydzień.','Tadeusz has a week’s supply of firewood.')},
    pompa:{cel:'1B' as const,tytul:tx('Oszczędny palnik','Efficient burner'),opis:tx('Porównaj przy piecu dwa palniki z odzysku. Na ten sam wypiek powinno pójść mniej opału.','Compare two salvaged burners by the oven. Find the one that uses less fuel per batch.'),akcja:tx('Porównaj palniki','Compare burners'),wynik:tx('Piekarka wymienia palnik. Starczy drewna na sobotnie bułki.','The baker is changing the burner. She can now afford to bake rolls on Saturday.')},
    klan:{cel:'7A' as const,tytul:tx('Pierwszy rachunek','First invoice'),opis:tx('Porównaj rachunek klanu z plombami przy pompie.','Check the clan’s invoice against the seals at the pump.'),akcja:tx('Sprawdź rachunek','Check the invoice'),wynik:tx('Majster skreślił opłatę za drugą wizytę.','The mechanic crossed out the charge for a second visit.')},
  }[p]
}

export function wpis12(g:Gra):string{
  const p=g.s.zakonczenie
  if(!p)return ''
  const z=zlecenie(p)
  const d=g.dane.q12
  const wpis=d?.zlecenie==='wykonane'?z.wynik:d?.zlecenie==='przyjete'?z.opis:widokEtapu('8E',{...g.s,jezyk:lang}).wpis
  if(g.dane.q14)return wpis
  return wpis+' '+(d?.list?tx('Odpowiedź wysłana. Julka czeka przy tablicy posterunku.', 'Reply sent. Meet Julka at the guard post board.'):tx('Gołąb przyniósł list.','A pigeon brought a letter.'))
}

export function list12(g:Gra):void{
  if(g.s.status!=='koniec')return
  const punkt=g.s.miejsca['8E']
  const suchy=punkt&&stylRegionu(punkt.lat,punkt.lon).id==='suchy'
  const list=rozmowa('8E',{...g.s,jezyk:lang,klimat:suchy?'suchy':undefined}).tekst
  const opcje:Opcja[]=[]
  if(!g.dane.q12?.list)opcje.push([tx('Odpisz, że pomożesz','Offer to help'),()=>zapisz(g,{list:true},()=>g.toast(tx('Gołąb zabrał odpowiedź. Zapytaj Julkę o nocną zmianę.', 'Reply sent. Ask Julka about the night shift.')))])
  opcje.push([tx('Zobacz tablicę','Read the noticeboard'),()=>tablica12(g)])
  const odczyt=tx('Dwa stroiki drgają coraz mocniej. Trzeci rysuje prostą kreskę.','Two tuning forks vibrate more strongly. The third draws a flat line.')
  g.okno(odczyt+'\n'+list,opcje,g.dane.q12?.list?tx('Odpowiedź wysłana','Reply sent'):tx('List od gołębia','Pigeon post'))
}

export function tablica12(g:Gra):void{
  const p=g.s.zakonczenie
  if(!p||g.s.status!=='koniec')return
  const z=zlecenie(p), stan=g.dane.q12?.zlecenie
  const opcje:Opcja[]=[]
  if(!stan)opcje.push([tx('Podejmij zlecenie','Take the job'),()=>zapisz(g,{zlecenie:'przyjete'},()=>g.toast(z.opis,4500))])
  opcje.push([tx('Przeczytaj list','Read the letter'),()=>list12(g)])
  g.okno((stan==='wykonane'?z.wynik:z.opis)+'\n'+skutek(g),opcje,z.tytul)
}

function praca(g:Gra,p:Decyzja){
  const z=zlecenie(p)
  const koniec=()=>{
    if(g.dane.q12?.zlecenie==='przyjete')zapisz(g,{zlecenie:'wykonane'},()=>g.toast(z.wynik,4000))
  }
  if(p==='piec')return koniec()
  const powtorz=()=>g.toast(tx('Sprawdź jeszcze raz.','Check again.'))
  if(p==='pompa'){
    g.okno(tx('Na blachę bułek mały palnik zużywa trzy szczapy, duży dwie. Który zostawisz?','The small burner needs three logs per tray of rolls. The large one needs two. Which will you keep?'),[
      [tx('Mały','Small'),powtorz],[tx('Duży','Large'),koniec],
    ],z.tytul)
  }else{
    const ksiega=tx('W księdze jest tylko jeden wjazd ekipy klanu na to zlecenie.','The gate log shows just one visit by the clan crew for this job.')
    const plomby=tx('Na kwitach widnieją numery 36 i 37. Te same numery są na obu plombach przy pompie.',
      'The receipts list seals 36 and 37. Both numbers match the seals on the pump.')
    const sprawdz=(wjazd:boolean,numery:boolean)=>{
      const opcje:Opcja[]=[]
      if(!wjazd)opcje.push([tx('Sprawdź księgę wjazdów','Check the gate log'),()=>sprawdz(true,numery)])
      if(!numery)opcje.push([tx('Porównaj numery plomb','Compare seal numbers'),()=>sprawdz(wjazd,true)])
      if(wjazd&&numery)opcje.push([tx('Zakwestionuj drugi dojazd','Dispute the second visit'),koniec])
      const opis=tx('Na rachunku są dwie plomby i dwa dojazdy.','The invoice lists two seals and two visits.')
      const dowody=tx('Obok leżą księga wjazdów i kwity z numerami plomb.','The gate log and the receipts with the seal numbers are next to it.')
      g.okno([opis,!wjazd&&!numery&&dowody,wjazd&&ksiega,numery&&plomby].filter(Boolean).join('\n'),opcje,z.tytul)
    }
    sprawdz(false,false)
  }
}

const nazwa=(id:Stacja)=>({'1A':tx('Ogłoszenie','Notice'),'1B':tx('Piekarnia','Bakery'),'7A':tx('Pompa','Pump'),'8E':tx('Ślad łuski','Scale mark')})[id]

function obejrzyj(g:Gra,id:Stacja,ogryzek:boolean){
  if(id==='1A')return tablica12(g)
  const p=g.s.zakonczenie!
  const opis=id==='8E'
    ?ogryzek?tx('Ogryzek jest jeszcze ciepły. W popiele odcisnęła się łuska.','The apple core is still warm. A scale left a mark in the ash.'):tx('Drugie jabłko czeka przy wylocie.','The second apple waits by the vent.')
    :id==='1B'?{
      piec:tx('Stroik na obejmie drży. Na ladzie pachną ciepłe bochenki.','The tuning fork on the bracket hums. Fresh loaves line the counter.'),
      pompa:tx('Z komina leci dym. Na szyldzie jedna godzina wypieku.','Smoke curls from the chimney. The sign lists just one baking time.'),
      klan:tx('Na zaworze wisi plomba klanu. Ciepło przyjechało z pompowni w izolowanych zbiornikach.','The valve bears the clan seal. Heat arrived from the pump in insulated tanks.'),
    }[p]:{
      piec:tx('Tadeusz dokłada do kotła. Woda płynie.','Tadeusz feeds the boiler. Water flows.'),
      pompa:tx('Woda płynie bez dokładania drewna. Na obejmie bryły drga stroik.','Water flows without firewood. The tuning fork vibrates on the stone’s bracket.'),
      klan:tx('Plomba na miejscu. Pompa tłoczy wodę, a gorąca para ogrzewa zbiorniki.','The seal is intact. The pump draws water while hot steam heats the tanks.'),
    }[p]
  const z=zlecenie(p),opcje:Opcja[]=[]
  if(z.cel===id&&g.dane.q12?.zlecenie==='przyjete')opcje.push([z.akcja,()=>praca(g,p)])
  opcje.push([tx('Ogłoszenie','Notice'),()=>tablica12(g)])
  g.okno(opis,opcje,id==='8E'&&!ogryzek?tx('Jabłko','Apple'):nazwa(id))
}

type Punkt=XY & {id:Stacja}
type Obiekt=Punkt & {klucz:string; usun:()=>void}
const stacje:Stacja[]=['8E','1B','7A','1A']
// On a compact map the accepted job takes precedence at a reused station.
const doPieca:Stacja[]=['1B','8E','7A','1A']
const doPompy:Stacja[]=['7A','8E','1B','1A']

/** One instance per scene. Reproject stored coordinates upon a sector change.
 * Only active during the epilogue and later. No pickups or repeatable payout. */
export class Skutki12{
  private widoczne=new Map<Stacja,Obiekt>()
  private jablko?:string
  private ostatnio?:{s:StanKampanii;city:Gra['city'];x:number;y:number;praca:boolean}
  update(g:Gra){
    const {s,city,player}=g
    if(!s.zakonczenie||city.loch)return this.destroy()
    const ostatnio=this.ostatnio,praca=g.dane.q12?.zlecenie==='przyjete'
    if(ostatnio?.s===s&&ostatnio.city===city&&ostatnio.praca===praca&&odl(ostatnio,player)<1)return
    this.ostatnio={s,city,praca,x:player.x,y:player.y}
    if(s.status!=='koniec')this.jablko=s.numer
    const punkty:Punkt[]=[]
    const kolejnosc=praca?(s.zakonczenie==='pompa'?doPieca:doPompy):stacje
    for(const id of kolejnosc){
      const m=s.miejsca[id]
      if(!m)continue
      const p=city.fromLatLon(m.lat,m.lon)
      const d=odl(player,p)
      if(id==='8E'&&s.status==='koniec'&&d>30)this.jablko=undefined
      if(d>125||id==='8E'&&s.status!=='koniec')continue
      // The active apple or a reused station takes precedence on a tiny map.
      if(punkty.some(o=>odl(o,p)<9))continue
      if(s.status!=='koniec'&&s.miejsca['8E']){
        const a=s.miejsca['8E']
        if(odl(city.fromLatLon(a.lat,a.lon),p)<9)continue
      }
      punkty.push({...p,id})
    }
    for(const [id,o] of this.widoczne)if(!punkty.some(p=>p.id===id)){
      o.usun();this.widoczne.delete(id)
    }
    for(const p of punkty){
      const o=this.widoczne.get(p.id),ogryzek=p.id==='8E'&&this.jablko!==s.numer
      const klucz=[s.numer,s.zakonczenie,ogryzek,p.x,p.y].join('/')
      if(o?.klucz===klucz)continue
      o?.usun()
      this.widoczne.set(p.id,{...p,klucz,usun:rysuj12(g.sc,p,p.id,s.zakonczenie,ogryzek)})
    }
  }
  cele(g:Gra):InteractionTarget[]{
    const {s,player,city}=g
    if(s.status!=='koniec'||player.level||player.isDead||city.loch)return []
    const lista:InteractionTarget[]=[]
    for(const o of this.widoczne.values()){
      if(odl(player,o)>6||!prosto(city,player,o))continue
      const ogryzek=this.jablko!==s.numer
      lista.push({id:'kampania.skutek.'+o.id,x:o.x,y:o.y,kind:'use',range:5*M,
        label:o.id==='8E'&&!ogryzek?tx('Jabłko','Apple'):nazwa(o.id),
        run:()=>{
          if(this.widoczne.get(o.id)!==o||g.s!==s||player.level||player.isDead||
             odl(player,o)>5.1||!prosto(city,player,o))return
          obejrzyj(g,o.id,ogryzek)
        }})
    }
    return lista
  }
  destroy(){
    for(const o of this.widoczne.values())o.usun()
    this.widoczne.clear()
    this.jablko=undefined
    this.ostatnio=undefined
  }
}
