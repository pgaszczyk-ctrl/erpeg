import {tx} from '../../../i18n'
import {addFruit,fruitCount,takeFruit} from '../../../inventory'
import type {Gra} from '../gra'
import type {Gildia,Warta} from './plan'

type Opcja=[string,()=>void]
const dalej=()=>tx('Dalej','Continue')
export const tytul=()=>tx('Nocna zmiana','Night shift')
export const nazwa=(id:Gildia)=>({
 mapy:tx('Kartografowie','Cartographers'),tryby:tx('Mechanicy','Mechanics'),poczta:tx('Kurierzy','Couriers')
})[id]

function wyprawka(id:Gildia){
 return ({
  mapy:{surowiec:'miedz',ile:1,opis:tx('ruda miedzi ×1','copper ore ×1')},
  tryby:{surowiec:'zebatki',ile:2,opis:tx('zębatki ×2','gears ×2')},
  poczta:{surowiec:'wloczka',ile:3,opis:tx('włóczka ×3','yarn ×3')}
 } as const)[id]
}
export function gildie(g:Gra,wybierz:(id:Gildia)=>void){
 const opis={
  mapy:tx('Kartografowie mają dwie mapy tej samej rury. Jedna prowadzi pod górę. Sprawdzisz, której można ufać?', 'The mapmakers have two plans for one pipe. One runs uphill. Can you tell which plan to trust?'),
  tryby:tx('Mechanikom stanął licznik. Przyda się zębatka, choć stary budzik też powinien wystarczyć.', 'The mechanics have a broken meter. A spare gear would help. An old alarm clock should do in a pinch.'),
  poczta:tx('Kurierzy od tygodnia wożą puste skrzynki. Płacą im za pełne. Ja bym zajrzała pod wieko.', 'The couriers have been hauling empty crates all week. They get paid for full ones. I’d look under the lid.')
 }
 const lista=()=>g.mowi('Julka',tx('Na początek jeden dyżur. O wpis do gildii zapytają po robocie. Z kim chcesz iść?', 'Try one shift first. They’ll ask about membership afterwards. Who do you want to work with?'),true,
   (['mapy','tryby','poczta'] as const).map<Opcja>(id=>[nazwa(id),()=>g.mowi('@',tx('Co jest do zrobienia?', 'What’s the job?'),false,
     [[dalej(),()=>g.mowi('Julka',opis[id],true,[[tx('Biorę ten dyżur','Take this shift'),()=>wybierz(id)],[tx('Kto jeszcze szuka ludzi?', 'Who else needs a hand?'),lista]])]])]))
 g.mowi('Julka',tx('List jest od Igi. Dowodzi nocną zmianą. Zwykle pisze tylko wtedy, kiedy trzeba jej pożyczyć ludzi.', 'It’s from Iga. She runs the night watch. She usually writes when she needs to borrow a pair of hands.'),true,
  [[tx('A co ze smokiem?', 'What about the dragon?'),()=>g.mowi('@',tx('Umiem odkręcić smokowi ogon. O ile jest na śruby.', 'I can take a dragon’s tail off. As long as it’s bolted on.'),false,[[dalej(),lista]])]])
}

export function cel(w:Warta){
 switch(w.etap){
  case 'wyjazd':return tx('Odbierz przejazd na posterunku albo spotkaj patrol na miejscu.', 'Collect your ride at the guard post or meet the patrol here.')
  case 'trop':return ({
   mapy:tx('Porównaj plany przy słupku pomiarowym.','Compare the plans at the survey stake.'),
   tryby:tx('Napraw licznik. Możesz użyć jednej zębatki lub części budzika.','Fix the meter with one gear or a part from the alarm clock.'),
   poczta:tx('Sprawdź skrzynkę z pieczęcią nocnej zmiany.','Inspect the crate bearing the night watch seal.')
  })[w.gildia]
  case 'gniazdo':return tx('Sprawdź, co grzeje się w skrzyni z podwójnym dnem.','Check what’s keeping warm inside the false-bottomed crate.')
  case 'meldunek':return tx('Wróć do Igi i zdecyduj, co trafi do raportu.','Return to Iga and decide what goes in the report.')
  case 'koniec':return w.raport==='jawny'?tx('Ludzie przynoszą wełnę dla małego. Straż pilnuje kolejki.', 'People are bringing wool for the hatchling. The watch keeps the queue in order.'):
    tx('W księdze jest tylko naprawa. Iga sama zostaje przy małym na noc.', 'The ledger only mentions a repair. Iga stays with the hatchling overnight.')
 }
}

export function odprawa(g:Gra,w:Warta,start:()=>void){
 const tekst=w.plan.miasto?tx('Iga. Nocna zmiana. Przez trzy noce mieliśmy tu lód na wiadrach. A mój licznik pokazuje, że grzejemy jak w lipcu.', 'Iga. Night watch. Three nights of ice on the buckets. Yet my meter says it’s as warm as July.'):
   tx('Iga, nocna zmiana. Przez trzy noce zamarzała nam woda. Wzięliśmy licznik i wóz. Tu sprawdzimy, co nam kradnie ciepło.', 'Iga, night watch. Our water froze three nights running. We brought the meter and cart to find out what’s stealing our heat.')
 g.mowi('Iga',tekst,true,[[dalej(),()=>g.mowi('@',tx('A trzeci stroik? Ten z listu.', 'And the third tuning fork? The one in your letter.'),false,
   [[dalej(),()=>g.mowi('Iga',tx('Milczy od północy. Wtedy mój brat zszedł z warty. Zapytaj go, a powie, że spał.', 'Silent since midnight. That’s when my brother went off duty. Ask him and he’ll say he was asleep.'),true,
    [[tx('Zaczynam dyżur','Start the shift'),start]])]])]])
}

// One interaction per saved stage. An old callback cannot spend another gear.
export function sprawdz(g:Gra,w:Warta){
 const zywe=()=>g.dane.q14===w&&g.s.status==='koniec'
 function zapisz(z:Partial<Warta>,info:string){
   if(!zywe())return
   g.dane.q14={...w,...z}
   g.zapisz(()=>g.toast(info,4500))
 }
 const pudlo=tx('W skrzyni nr 4 coś stuka. Dwa razy, potem raz.','Something taps inside crate four. Twice, then once.')
 const trop=(wlasny=false)=>zapisz({etap:'gniazdo',dowod:wlasny?'wlasny':'teren'},pudlo)
 const zadanie=(opis:string,opcje:Opcja[])=>g.okno(opis,opcje,nazwa(w.gildia))
 if(w.etap==='trop'){
  if(w.gildia==='mapy'){
    const a=()=>zadanie(tx('Na obu planach woda płynie od zbiornika. Na pierwszym rura wznosi się o dwa metry. Na drugim opada. Na miejscu nie ma pompy.', 'On both plans water flows from a tank. One pipe rises two metres. The other slopes down. There’s no pump.'),[
     [tx('Idź za spadkiem','Follow the downhill line'),()=>zadanie(tx('Za zakrętem na starej mapie jest mur. Na nowej ktoś dorysował wóz. Ołówkiem, jeszcze się rozmazuje.', 'Beyond the bend the old plan shows a wall. Someone pencilled a cart onto the new one. The graphite still smudges.'),[
       [tx('Odbij szkic na kalce','Trace the cart'),()=>trop()],[tx('Wróć do planów','Check the plans again'),a]])],
     [tx('Sprawdź podejście','Follow the uphill line'),()=>g.toast(tx('Sucho. Nawet kurz leży równo.','Dry. Even the dust is undisturbed.'))]])
    return a()
  }
  if(w.gildia==='tryby'){
    const opcje:Opcja[]=[]
    if(fruitCount('zebatki')>0)opcje.push([tx('Zużyj jedną zębatkę','Use one gear'),()=>{
      if(zywe()&&takeFruit('zebatki',1))trop(true)
    }])
    const budzik=()=>zadanie(tx('Trzpień licznika jest kwadratowy. Koło dzwonka ma okrągły otwór, a wskazówki siedzą na kwadracie.', 'The meter shaft is square. The bell wheel has a round hole. The hands sit on a square shaft.'),[
      [tx('Wyjmij koło dzwonka','Take the bell wheel'),()=>g.toast(tx('Kręci się luzem.','It spins freely.'))],
      [tx('Zdejmij wskazówki','Remove the hands'),()=>zadanie(tx('Zęby pasują, ale sprężyna spycha koło z osi.', 'The teeth mesh, but the spring pushes the wheel off its shaft.'),[
        [tx('Załóż zawleczkę','Fit the retaining pin'),()=>trop()],[tx('Zacznij od nowa','Start over'),budzik]])]])
    opcje.push([tx('Rozbierz budzik','Dismantle the alarm clock'),budzik])
    return zadanie(tx('Z licznika ktoś wyjął całe koło. Zostawił zawleczkę. Obok tyka budzik Igi.', 'Someone took a whole gear out of the meter and left the pin. Iga’s alarm clock is ticking beside it.'),opcje)
  }
  return zadanie(tx('Na liście są trzy puste skrzynie po dwa kilo. Wóz wrócił cięższy o osiem. Na kwicie ktoś dopisał czwartą skrzynię.', 'The manifest lists three empty crates, two kilos each. The cart returned eight kilos heavier. Someone added a fourth crate to the receipt.'),[
    [tx('Sprawdź czwartą plombę','Check the fourth seal'),()=>zadanie(tx('Lak jest cały, za to na spodzie zostały ślady po kluczu.','The wax is intact. There are fresh wrench marks underneath.'),[
      [tx('Zerwij plombę','Break the seal'),()=>g.toast(tx('Kurier odpowiada za plombę. Sprawdź spód.', 'You’re liable for that seal. Look underneath.'))],
      [tx('Poluzuj dolną śrubę','Loosen the bottom bolt'),()=>trop()]])],
    [tx('Podpisz pusty kurs','Sign for an empty cart'),()=>g.toast(tx('Po tym, co było z kalką? Policz skrzynie.', 'After what happened with the carbon copy? Count again.'))]])
 }
 if(w.etap==='gniazdo'){
  const rozwiazanie=w.plan.miasto?
   tx('Podłączmy skrzynię do rury powrotnej. Najpierw ogrzejemy ludziom wodę. Dla małego jeszcze wystarczy.', 'Put the crate on the return pipe. The heat left after warming the water should be enough for him.'):
   tx('Przełączmy przewód w wozie. W drodze powrotnej wystarczy mu ciepło z osi. A u was znów będzie ciepła woda.', 'Switch the line on the cart. The axle will keep him warm on the way home. Your people get their hot water back.')
  const brat=tx('Brat Igi','Iga’s brother')
  g.mowi(brat,tx('Cicho. Dopiero zasnął.', 'Quiet. He’s only just fallen asleep.'),true,[[dalej(),()=>g.mowi('@',tx('To… smok? Zmieściłby mi się w kapturze.', 'Is that… a dragon? He’d fit in my hood.'),false,[[dalej(),()=>g.mowi(brat,
   tx('Po odlocie matki mały ledwo oddychał. Podpiąłem skrzynię pod arkion. Całe ciepło poszło tu. Wyjąłem stroik, żeby go nie znaleźli.', 'His mother flew away. He was barely breathing. The arkion diverted all the heat to his crate. I pulled the fork so nobody could find him.'),true,
     [[tx('A ludzie bez ciepła?', 'And the people left in the cold?'),()=>g.mowi('@',rozwiazanie,false,
      [[tx('Przełącz przewód','Switch the pipe'),()=>zapisz({etap:'meldunek'},tx('Stroik znów drga. Spod wieka słychać ciche chrapanie.', 'The fork hums again. A faint snore comes from the crate.'))]])]])]])]])
 }
 if(w.etap==='meldunek'){
   const kit=wyprawka(w.gildia)
   const raport=(jawny:boolean)=>g.mowi('@',jawny?
     tx('Wpisz małego do księgi. Przyda się ktoś do karmienia.', 'Put the hatchling in the book. We could use help feeding him.'):
     tx('Wpisz naprawę przewodu. Gniazda lepiej nie zaznaczać.', 'Record the pipe repair. Better leave the nest off the map.'),false,
     [[dalej(),()=>g.mowi('Iga',tx('Dobrze. A tu jest druga kartka. Bez kalki, możesz sprawdzić. Zostajesz w gildii?','All right. Here’s a second form. No carbon paper, see for yourself. Want to join the guild?')+'\n'+tx('Na początek dostaniesz ', 'Your starter kit includes ')+kit.opis,true,
       [true,false].map(tak=>[tak?tx('Dołącz','Join')+' · '+nazwa(w.gildia):tx('Zostaję przy straży','Stay independent'),()=>{
         if(!zywe())return
         if(tak)for(let i=0;i<kit.ile;i++)addFruit(kit.surowiec)
         const stan={...w,etap:'koniec' as const,raport:jawny?'jawny' as const:'tajny' as const,czlonek:tak}
         zapisz(stan,cel(stan)+(tak?'\n+ '+kit.opis:''))
       }]))]])
   g.mowi('Iga',tx('Brat przyznał się, zanim zdążyłam zapytać. Mam tu wpisać, co było w skrzyni?', 'My brother confessed before I could ask. Should I put what was inside the crate in my report?'),true,[
     [tx('Powiedz, co znaleziono','Report the discovery'),()=>raport(true)],[tx('Pomiń gniazdo','Leave out the nest'),()=>raport(false)]])
 }
}
