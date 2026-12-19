import type {Gra} from './gra'
import type {Slime} from '../../objects/Slime'
import type {StanKampanii} from '../stan'
import {tx} from '../../i18n'
import {RANGI} from '../../balans/grupy/dane'
import {mnoznikZywiolu,ODPORNOSCI} from '../../content/zywioly'
import {skladniki} from './materialy'
export {para11} from './q11/para'

export interface Dane11 {
  wejscie?: boolean // I cleared. Q02 records II as 8A/walka, III as 8A/zwyciestwo.
  korba?: boolean
}
type Opcja = [string,()=>void]

/** The lookout and the actual enemy use the same fixed profile, regardless of inventory. */
export function zagrozenie11(s:Pick<StanKampanii,'numer'>) {
  let n=0
  for (const znak of s.numer) n=(n*31+znak.charCodeAt(0))>>>0
  return n%2 ? 'naped' : 'chochliki'
}
function profil(g:Gra) {
  const naped=zagrozenie11(g.s)==='naped'
  const oslona=naped&&!g.dane.q11?.korba
  const odpornosc=naped ? {...ODPORNOSCI.rurowy_golem,piorun:1.5} : {...ODPORNOSCI.wielki_glut}
  const profilOdpornosci=oslona ? 'fizyczny' as const : undefined
  return {naped,oslona,odpornosc,profilOdpornosci}
}

/** Same base HP/hit progression as ordinary waves. III is one reinforced guardian. */
export function ustaw11(g:Gra,e:Slime,n:0|1|2|3) {
  if (n===0 || n===1) return
  const r=RANGI[n]
  e.rescaleLife(r.hp*(n===3?2:1)/e.kind.hp)
  e.power=r.cios
  if(n===3) {
    const {odpornosc,profilOdpornosci}=profil(g)
    e.odpornosc=odpornosc
    e.obronaFali={chroniony:true,profilOdpornosci}
  }
}

export function cel11(g:Gra) {
  if(g.s.etap!=='8A')return
  if(g.s.final==='walka')return g.dane.q11?.korba
    ?tx('Osłona wyłączona. Wybierz III falę lub tor.','Shield off. Choose wave III or the track.')
    :tx('Przygotuj się do III fali lub wybierz boczny tor.','Prepare for wave III or use the side track.')
  if(g.dane.q11?.wejscie)return tx('Wejście wolne. Wybierz II falę lub boczny tor.','Gate clear. Choose wave II or the side track.')
}

// Save the favour before applying it, so a failed save never charges twice.
// przed11 resolves the next interaction from the persisted stage and helper.
function pomoc(g:Gra,opis:string) {
  g.zmien('pomoc',false,()=>g.toast(opis,4200))
}

function naprawa(g:Gra) {
  const nazwy=[tx('Ruda żelaza','Iron ore'),tx('Zębatki','Gears'),tx('Sadza','Soot')]
  const czesci=skladniki('mocowania')
  const brak=czesci.some(a=>a.ile<a.n)
  const wykaz=czesci.map(({ile,n},i)=>nazwy[i]+' '+ile+'/'+n).join(' · ')
  const opcje:Opcja[]=[]
  if(!brak)opcje.push([tx('Przykręć mocowania','Fit the mounts'),()=>g.zmien('dalej')])
  else{
    opcje.push([tx('Pomóż w rozładunku','Help unload'),()=>rozladunek(g)])
    if(g.s.powiernik==='piekarka'&&!g.s.pomocUzyta)
      opcje.push([tx('Użyj części od sąsiadów','Use the neighbours’ parts'),()=>pomoc(g,
        tx('Części od sąsiadów czekają przy wozie. Zamocuj obejmy.','The neighbours’ parts are by the wagon. Fit the mounts.'))])
  }
  g.okno(wykaz+'\n'+(brak
    ?tx('Majster dołoży brakujące części za rozładunek i czyszczenie rury.','Unload the cart and clean the pipe. The mechanic will cover the shortfall.')
    :tx('Do dna wozu trzeba przykręcić dwie obejmy.','Bolt two clamps to the wagon bed.')),opcje)
}

function rozladunek(g:Gra) {
  const blad=()=>g.toast(tx('Ładunek się zsuwa. Zacznij jeszcze raz przy wozie.','The load slipped. Start again by the wagon.'))
  g.okno(tx('Rury leżą na pochyłym wozie. Jak zdjąć pierwszą bezpiecznie?','The pipes are on a sloping cart. How will you unload the first one?'),[
    [tx('Rozwiąż wszystkie liny','Untie all the ropes'),blad],
    [tx('Podeprzyj rury klinem','Wedge the pipes'),()=>g.okno(
      tx('W przewodzie zalega sadza. Sprężone powietrze wypchnie ją w stronę ludzi.','Soot blocks the pipe. Compressed air would blast it at the crowd.'),[
        [tx('Przeciągnij szczotkę','Pull the brush through'),()=>g.zmien('dalej',true)],
        [tx('Wpuść powietrze','Open the air valve'),()=>g.toast(tx('Majster zakręca zawór. Spróbuj jeszcze raz.','The mechanic closes the valve. Try again.'))]
      ])]
  ])
}

function zwiad(g:Gra) {
  const p=profil(g)
  const procent=(typ:'fizyczny'|'piorun'|'mroz'|'ogien')=>Math.round(100*mnoznikZywiolu(p.odpornosc,typ,p.profilOdpornosci))+'%'
  const opis=p.naped
    ?tx('III • Rurowy golem. Cios fizyczny '+procent('fizyczny')+', piorun '+procent('piorun')+'. Przed walką możesz wyłączyć pancerz korbą.',
        'III • Pipe golem. Physical '+procent('fizyczny')+', lightning '+procent('piorun')+'. The crank disables its armour before combat.')
    :tx('III • Wielki chochlik. Ogień '+procent('ogien')+', mróz '+procent('mroz')+'. Nasyć broń esencją mrozu.',
        'III • Giant imp. Fire '+procent('ogien')+', frost '+procent('mroz')+'. Infuse your weapon with frost.')
  g.okno(opis+'\n'+tx('Boczny tor omija ostatnią falę. Skrzynia tylko za zwycięstwo w III.','The side track skips the last wave. Only wave III awards a chest.'),[
    [tx('Podejdź do składu','Approach the yard'),()=>g.zmien('dalej')],
    [tx('Kup lub uwarz esencję','Buy or brew essence'),()=>g.alchemia()]
  ],tx('Zwiad • zadawane obrażenia','Lookout • damage dealt'))
}

function bok(g:Gra) {
  if(g.dane.q11?.wejscie||g.s.final==='walka'||(g.s.powiernik==='marcin'&&g.s.pomocUzyta))
    return g.zmien('obejscie')
  // An unguarded entrance marked on Marcin's sketch avoids the short escort.
  if(g.s.powiernik==='marcin'){
    g.okno(tx('Na szkicu jest też furtka za torami. Można tamtędy przeprowadzić majstra.','The sketch shows a gate behind the tracks. You can lead the mechanic through it.'),[
      [tx('Osłaniaj majstra','Cover the mechanic'),()=>oslona(g)],
      [tx('Użyj szkicu Marcina','Use Marcin’s sketch'),()=>pomoc(g,
        tx('Furtka jest otwarta. Przeprowadź majstra.','The gate is open. Lead the mechanic through.'))]
    ])
  }else oslona(g)
}
function oslona(g:Gra){
  g.toast(tx('Osłoń majstra przy zwrotnicy.','Cover the mechanic at the switch.'))
  g.fala(0,()=>g.zmien('obejscie'))
}

function trzecia(g:Gra) {
  const {oslona,naped}=profil(g)
  const opcje:Opcja[]=[[tx('Rozpocznij III falę','Start wave III'),()=>g.fala(3,()=>g.zmien('zwyciestwo'))]]
  if(oslona)opcje.push([tx('Użyj korby','Use the crank'),()=>g.okno(
    tx('Zębatka napina sprężynę. Żeby rozłączyć pancerz, zwolnij naciąg.','A cog tensions the spring. Release it to disconnect the armour.'),[
      [tx('Nakręć sprężynę','Wind the spring'),()=>{g.toast(tx('Pancerz trzyma.','The armour holds.'));trzecia(g)}],
      [tx('Zwolnij zapadkę','Release the pawl'),()=>{
        g.dane.q11={...g.dane.q11,korba:true}
        g.toast(tx('Pancerz rozłączony. Zwykłe ciosy mają pełną siłę.','Armour disconnected. Physical attacks hit at full strength.'))
        g.zapisz()
      }]
    ])])
  opcje.push([tx('Wybierz boczny tor','Take the side track'),()=>bok(g)])
  g.okno(oslona?tx('Pancerz zatrzymuje 95% zwykłego ciosu. Piorun przebije osłonę.','Armour stops 95% of a physical hit. Lightning cuts through it.')
    :naped?tx('Pancerz jest odłączony.','Armour is disconnected.'):tx('Wielki chochlik jest wrażliwy na mróz.','The giant imp is vulnerable to frost.'),opcje)
}

function tor(g:Gra) {
  const n=g.s.podetap
  const tekst=[
    tx('Dwie kreski na stroiku. Na tabliczce przy tłoku widnieje jedna.','Two marks on the fork. The piston plate shows one.'),
    tx('Przednie koło dotyka ogranicznika. Lina jest napięta.','The front wheel rests against the stop. The rope is taut.'),
    tx('Lewy tor prowadzi pod parę. Na prawym majster czeka z klinem.','Steam covers the left rail. The mechanic waits with a wedge on the right.')
  ][n]
  const ruchy=[
    [tx('Zwiększ ciśnienie','Raise pressure'),tx('Upuść do jednej kreski','Vent down to one mark')],
    [tx('Zwolnij hamulec','Release the brake'),tx('Przetnij linę','Cut the rope')],
    [tx('Przestaw w lewo','Switch left'),tx('Przestaw w prawo','Switch right')]
  ][n]
  const opcje:Opcja[]=ruchy.map((r,i)=>[r,()=>{
    if(i===[1,0,1][n])return g.zmien('dalej')
    g.toast(tx('Ogranicznik zatrzymał wóz. Powtórz ostatni ruch.','The stop caught the cart. Retry this move.'))
    tor(g)
  }])
  if(n===0&&g.s.powiernik==='julka'&&!g.s.pomocUzyta)
    opcje.push([tx('Poproś straż o pomoc','Ask the guard for help'),()=>pomoc(g,
      tx('Strażnik trzyma dźwignię. Przesuń wóz do ogranicznika.','The guard holds the lever. Move the cart to the stop.'))])
  g.okno(tekst,opcje,tx('Boczny tor','Side track')+' · '+(n+1)+'/3')
}

export function przed11(g:Gra,rozmowa:()=>void):void {
  const s=g.s
  if(s.etap==='7C'&&s.powiernik==='piekarka'&&s.pomocUzyta)return g.zmien('dalej',true)
  if(s.etap==='8B'&&s.podetap===0&&s.powiernik==='julka'&&s.pomocUzyta)return g.zmien('dalej')
  if(s.etap==='8A'&&s.powiernik==='marcin'&&s.pomocUzyta)return g.zmien('obejscie')
  if(s.etap==='8A'&&g.dane.q11?.wejscie&&!s.final){
    g.okno(tx('Wloty pary zaczynają gwizdać. Podczas II fali wyjdź poza pulsujący obrys, zanim buchnie para.',
              'The vents whistle. During wave II leave the pulsing ring before the steam erupts.'),[
      [tx('Rozpocznij II falę','Start wave II'),()=>g.fala(2,()=>g.zmien('walka'))],
      [tx('Wybierz boczny tor','Take the side track'),()=>bok(g)]
    ])
    return
  }
  rozmowa()
}

export function q11(g:Gra,w:string):void {
  switch(g.s.etap){
    case '7A':
      g.okno(tx('Przykładasz odlew do zaworu. Ogonek jabłka pasuje co do milimetra.','You hold the cast against the valve. The apple stem fits perfectly.'),[
        [tx('Pokaż złożoną pieczęć','Show the complete seal'),()=>g.zmien('dalej')]
      ])
      return
    case '7B':
      g.okno(tx('Dźwignia opada. Przejmij ją jednym ruchem, żeby Tadeusz mógł zawiązać but.','The lever drops. Take over with one tap so Tadeusz can tie his shoe.'),[
        [tx('Chwyć dźwignię','Grab the lever'),()=>g.zmien('dalej')]
      ])
      return
    case '7C': return naprawa(g)
    case '7D': return zwiad(g)
    case '8A':
      if(w==='obejscie')return bok(g)
      if(w==='walka'&&!g.s.final&&!g.dane.q11?.wejscie){
        g.toast(tx('I fala • Osłoń wóz.','Wave I • Defend the wagon.'))
        g.fala(1,()=>{
          g.dane.q11={...g.dane.q11,wejscie:true}
          g.toast(tx('Wejście wolne. Wróć do wozu.','Entrance clear. Return to the wagon.'))
          g.zapisz()
        })
      }else if(w==='zwyciestwo'&&g.s.final==='walka')trzecia(g)
      return
    case '8B': return tor(g)
    case '8C':
      g.okno(tx('Koła stoją. Zablokuj je przed załadunkiem kotła.','The wheels have stopped. Lock them before loading the boiler.'),[
        [tx('Zaciągnij hamulec','Set the brake'),()=>g.zmien('dalej')],
        [tx('Zwolnij hamulec','Release the brake'),()=>g.toast(tx('Wóz rusza. Majster podkłada klin.','The wagon rolls. The mechanic wedges the wheel.'))]
      ])
  }
}
