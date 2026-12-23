import {formatCzasKrotki} from '../../czasPodrozy'
import {lang,tx} from '../../i18n'
import {session} from '../../quests'
import {dlugosc} from '../lokalna/droga'
import {opisPunktu} from '../teksty/punkty'
import type {Gra} from './gra'
import {WOZ_KMH} from './q10/tempo'

/** Only checked legs enter the estimate. The two tables are one stop.
 * Walking times use the same nominal speed as the rest of the map. */
function rozklad(g:Gra) {
  const w=g.s.miejsca['6D']?.wariant
  if(w==='przy_wyjezdzie')return tx(
    'Droga odcięta. Kustoszka przywiozła zaplombowaną próbkę ze składu nr 7. Sprawdzisz ją tutaj, bez opłaty.',
    'The road is cut off. The keeper brought a sealed sample from Depot No. 7. Examine it here, free of charge.')
  const odcinek=(e:'6B'|'6C'|'6D'|'6F')=>dlugosc((g.dane.trasy[e]??[]).map(p=>g.city.fromLatLon(p.lat,p.lon)))
  const tam=odcinek('6B')+odcinek('6C')+odcinek('6D')
  const powrot=odcinek('6F')
  const cel=opisPunktu('6D',w,lang).nazwa
  const postoj=g.s.miejsca['6F']?.wariant==='pompa'?tx('do pompy','to the pump'):tx('na ten postój','to this stop')
  return [
    tx('Kosze → para → ','Baskets → steam → ')+cel,
    tx('Pieszo ','Walk ')+formatCzasKrotki(tam)+tx('  •  Wozem ','  •  Wagon ')+formatCzasKrotki(tam,WOZ_KMH),
    tx('Powrót wozem ','Wagon back ')+postoj+' · '+formatCzasKrotki(powrot,WOZ_KMH),
    tx('Straż płaci za oba kursy. Koszt dla ciebie 0 monet.','The guard pays both fares. Your cost is 0 coins.'),
  ].join('\n')
}

function kosze(g:Gra,rozmowa:()=>void) {
  const surowe=tx('Wszystkie surowe jabłka są na miejscu.','All the raw apples are still here.')
  const pieczone=tx('Po pieczonych jabłkach została lepka plama. Na pokrywie widać głęboką rysę po pazurze.','The baked apples are gone. Just a sticky patch and a claw mark.')
  const otworz=(lewy:boolean)=>g.okno(lewy?surowe:pieczone,[
    [lewy?tx('Otwórz prawy','Open the right one'):tx('Otwórz lewy','Open the left one'),()=>{
      g.toast(lewy?pieczone:surowe,3000)
      rozmowa()
    }],
  ])
  g.okno(tx('Z lewego kosza pachnie świeżymi jabłkami. Pokrywa prawego jest osmalona.','The left basket smells of the orchard. The right lid is scorched.'),[
    [tx('Otwórz lewy','Open the left one'),()=>otworz(true)],
    [tx('Otwórz prawy','Open the right one'),()=>otworz(false)],
  ])
}

/** A close, a wrong attempt or a repeated visit must never lose a clue. */
export function przed10(g:Gra,rozmowa:()=>void) {
  switch(g.s.etap){
    case '6A':
      return g.okno(rozklad(g),[[tx('Odbierz odlew','Collect the cast'),rozmowa]],tx('Kurs do składu nr 7','Depot No. 7 route'))
    case '6B':return kosze(g,rozmowa)
    case '6C':g.przelot();break
  }
  rozmowa()
}

function dopasuj(g:Gra,tekst:string,odpowiedzi:string[],trafny:number,wskazowka:string,sukces:()=>void) {
  const proba=()=>g.okno(tekst,odpowiedzi.map((n,i)=>[n,()=>{
    if(i===trafny)return sukces()
    g.toast(wskazowka,3200)
    proba()
  }]))
  proba()
}

function forma(g:Gra) {
  dopasuj(g,
    tx('W wosku brakuje ogonka po prawej. Którą formę odbijesz? Odcisk będzie lustrzany.',
       'The wax is missing a stem on the right. Which mould will you press? The print will be mirrored.'),
    [tx('Ogonek w prawo','Stem to the right'),tx('Ogonek w lewo','Stem to the left')],1,
    tx('Odwróć formę przed przyłożeniem.','Flip the mould before pressing.'),
    ()=>g.okno(tx('Pod złożoną pieczęcią widnieje wpis „Bryłę powierzam rodzinie piekarzy, dopóki piec jest w użyciu”. Dokument podpisał krasnoludzki przewoźnik.',
                  '“To the baker’s family, while the oven is in use.” Signed by a dwarven carrier.'),
      [[tx('Zabierz odcisk','Keep the print'),()=>g.zmien('dalej')]],tx('Pełna pieczęć','Complete seal')))
}

function odczyty(g:Gra) {
  switch(g.s.podetap){
    case 0: {
      const podpowiedz=tx('Wasze pierwsze uderzenie to moje drugie. A więc wasze drugie to moje trzecie.', 'Your first chime was my second. So your second was my third.')
      const porownaj=(pomoc:boolean):void=>g.mowi(tx('Kustoszka','Keeper'),
        tx('Zaczęłam liczyć uderzenia zegara o jedno wcześniej niż wy. U was stroik drgnął przy drugim, piątym i szóstym uderzeniu. Który zapis z mojego notesu pasuje?',
           'I started counting the chimes one beat before you did. Your fork moved on chimes two, five and six. Which reading in my notes matches?')+
        (pomoc?'\n'+podpowiedz:''),false,
        ['1 · 4 · 5','2 · 5 · 6','3 · 6 · 7'].map((zapis,i)=>[zapis,()=>i===2?g.zmien('dalej'):porownaj(true)]))
      return porownaj(session.level.wiek<=6)
    }
    case 1:
      return dopasuj(g,
        tx('Skargi na dzwoniące garnki wpisano do księgi 300 i 150 lat temu. Teraz znów napływają. Ile lat mija między kolejnymi zgłoszeniami?',
           '300 and 150 years ago, pans rang for a few nights. This time the noise has grown for weeks. How often does it start?'),
        [tx('150 lat','150 years'),tx('300 lat','300 years'),tx('1000 lat','1,000 years')],0,
        tx('Porównaj kolejne wpisy, nie tylko skrajne.','Compare consecutive entries, including the middle one.'),()=>g.zmien('dalej'))
    case 2:
      return dopasuj(g,
        tx('Na nowych szkicach jasny punkt mija kolejno gwiazdy 3, 8 i 5. Który rysunek przedstawia ten sam tor?',
           'The new sketches show a bright dot passing stars 3, 8 and 5, in that order. Which chart shows the same path?'),
        [tx('150 lat temu','150 years ago')+' · 3→5→8',tx('300 lat temu','300 years ago')+' · 3→8→6',tx('1000 lat temu','1,000 years ago')+' · 3→8→5'],2,
        tx('Nałóż szkice w kolejności obserwacji.','Lay the sketches in observation order.'),
        ()=>g.okno(tx('Na odwrocie karty widnieje znajoma nazwa. To od komety Arkion nazwano minerał, który spadł przy jej pierwszym przelocie. Po tysiącu lat kometa wraca.',
                     '“Arkion.” The comet is back after a thousand years. Fragments of the mineral fell on its first passage.'),
          [[tx('Zabierz kartę','Take the chart'),()=>g.zmien('dalej')]],tx('Odwrotna strona','Back of the chart')))
  }
}

/** All earned knowledge and the prepaid trip are owned by Q02, never by
 * the UI. Three separate 6E commits allow a restart at the last reading. */
export function q10(g:Gra,w:string) {
  switch(g.s.etap){
    case '6D':return forma(g)
    case '6E':return odczyty(g)
    case '6F':
      return g.okno(tx('Na liście przewozowym jest pieczęć pompowni. Pełny odcisk wystarczy, żeby wstrzymać odbiór.',
                       'The pump house stamped the waybill. The complete seal is enough to halt collection.'),
        [[tx('Zabezpiecz dokument','Secure the deed'),()=>g.zmien(w)]])
    default:g.zmien(w)
  }
}
