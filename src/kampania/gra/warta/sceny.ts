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
  mapy:tx('Kartografowie mają dwa plany tego samego wodociągu. Na jednym woda płynie pod górę. Sprawdzisz, kto się pomylił?', 'The mapmakers have two plans for one pipe. One runs uphill. Can you tell which plan to trust?'),
  tryby:tx('Mechanicy chcą zajrzeć do licznika. Weź zębatkę, jeśli masz. Jak nie, Iga podobno ma stary budzik, z którym jest gotowa się rozstać.', 'The mechanics have a broken meter. A spare gear would help. An old alarm clock should do in a pinch.'),
  poczta:tx('Kurierzy od tygodnia wożą puste skrzynie, a ktoś płaci im jak za pełne. Na ich miejscu zajrzałabym pod wieko.', 'The couriers have been hauling empty crates all week. They get paid for full ones. I’d look under the lid.')
 }
 const lista=()=>g.mowi('Julka',tx('Spokojnie, na początek masz pomóc jednej z trzech gildii. Po dyżurze zdecydujesz, czy chcesz do niej wstąpić. Z kim idziesz?', 'Try one shift first. They’ll ask about membership afterwards. Who do you want to work with?'),true,
   (['mapy','tryby','poczta'] as const).map<Opcja>(id=>[nazwa(id),()=>g.mowi('@',tx('Co jest do zrobienia?', 'What’s the job?'),false,
     [[dalej(),()=>g.mowi('Julka',opis[id],true,[[tx('Biorę ten dyżur','Take this shift'),()=>wybierz(id)],[tx('Kto jeszcze szuka ludzi?', 'Who else needs a hand?'),lista]])]])]))
 g.mowi('Julka',tx('To od Igi. Dowodzi nocną zmianą i od trzech dni szuka kogoś, kto zna się na smokach. Powiedziałam, że mamy kogoś z doświadczeniem.', 'It’s from Iga. She runs the night watch. She usually writes when she needs to borrow a pair of hands.'),true,
  [[tx('Mnie? Do smoka?', 'What about the dragon?'),()=>g.mowi('@',tx('Julka, ja umiem smokowi odkręcić ogon. I to pod warunkiem, że jest na śruby.', 'I can take a dragon’s tail off. As long as it’s bolted on.'),false,[[dalej(),lista]])]])
}

export function cel(w:Warta){
 switch(w.etap){
  case 'wyjazd':return tx('Odbierz przejazd na posterunku albo spotkaj patrol na miejscu.', 'Collect your ride at the guard post or meet the patrol here.')
  case 'trop':return ({
   mapy:tx('Porównaj plany przy słupku pomiarowym.','Compare the plans at the survey stake.'),
   tryby:tx('Napraw licznik. Możesz użyć jednej zębatki lub części budzika.','Fix the meter with one gear or a part from the alarm clock.'),
   poczta:tx('Porównaj ładunek wozu z listem przewozowym.','Check the load against the manifest.')
  })[w.gildia]
  case 'gniazdo':return tx('Sprawdź, co grzeje się w skrzyni z podwójnym dnem.','Check what’s keeping warm inside the false-bottomed crate.')
  case 'meldunek':return tx('Wróć do Igi i zdecyduj, co trafi do raportu.','Return to Iga and decide what goes in the report.')
  case 'koniec':return w.raport==='jawny'?tx('Ludzie ustawiają się w kolejce z wełną dla małego. Straż pilnuje porządku.', 'People are bringing wool for the hatchling. The watch keeps the queue in order.'):
    tx('W księdze jest tylko wzmianka o naprawie. Iga zostaje na noc, żeby doglądać małego.', 'The ledger only mentions a repair. Iga stays with the hatchling overnight.')
 }
}

export function odprawa(g:Gra,w:Warta,start:()=>void){
 const tekst=w.plan.miasto?tx('Jestem Iga. To ja prosiłam o pomoc. Od trzech dni z kranów leci zimna woda, a według licznika zużywamy tyle ciepła co zwykle.', 'Iga. Night watch. Three nights of ice on the buckets. Yet my meter says it’s as warm as July.'):
   tx('Jestem Iga. To ja pisałam. U nas od trzech dni nie ma ciepłej wody. Przywieźliśmy wóz z całym osprzętem, bo gdzieś po drodze ginie nam ciepło.', 'Iga, night watch. Our water froze three nights running. We brought the meter and cart to find out what’s stealing our heat.')
 g.mowi('Iga',tekst,true,[[dalej(),()=>g.mowi('@',tx('Mój stroik odbierał sygnał od dwóch innych. Jeden nagle ucichł. To ten wasz?', 'And the third tuning fork? The one in your letter.'),false,
   [[dalej(),()=>g.mowi('Iga',tx('Tak, dokładnie o północy. Mój brat kończył wtedy wartę. Twierdzi, że poszedł prosto do łóżka. Sprawdźmy, co się wtedy działo przy wozie.', 'Silent since midnight. That’s when my brother went off duty. Ask him and he’ll say he was asleep.'),true,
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
 const pudlo=tx('Ze skrzyni numer cztery dobiega stukanie. Dwa szybkie uderzenia, po chwili jeszcze jedno.','Something taps inside crate four. Twice, then once.')
 const trop=(wlasny=false)=>zapisz({etap:'gniazdo',dowod:wlasny?'wlasny':'teren'},pudlo)
 const zadanie=(opis:string,opcje:Opcja[])=>g.okno(opis,opcje,nazwa(w.gildia))
 if(w.etap==='trop'){
  if(w.gildia==='mapy'){
    const a=()=>zadanie(tx('Woda spływa ze zbiornika. Po drodze nie ma pompy. Na jednym planie rura wznosi się dwa metry ponad poziom wody w zbiorniku, na drugim opada. Którędy pójdziesz?', 'On both plans water flows from a tank. One pipe rises two metres. The other slopes down. There’s no pump.'),[
     [tx('Idź za spadkiem','Follow the downhill line'),()=>zadanie(tx('Za zakrętem rura powinna się kończyć przy murze. Na nowszym planie ktoś dorysował w tym miejscu wóz. Grafit rozmazuje się pod palcem.', 'Beyond the bend the old plan shows a wall. Someone pencilled a cart onto the new one. The graphite still smudges.'),[
       [tx('Odbij szkic na kalce','Trace the cart'),()=>trop()],[tx('Wróć do planów','Check the plans again'),a]])],
     [tx('Sprawdź podejście','Follow the uphill line'),()=>g.toast(tx('Sucho. Nawet kurz leży równo.','Dry. Even the dust is undisturbed.'))]])
    return a()
  }
  if(w.gildia==='tryby'){
    const opcje:Opcja[]=[]
    if(fruitCount('zebatki')>0)opcje.push([tx('Zużyj jedną zębatkę','Use one gear'),()=>{
      if(zywe()&&takeFruit('zebatki',1))trop(true)
    }])
    const budzik=()=>zadanie(tx('Licznik ma kwadratowy trzpień. Kółko dzwonka ma okrągły otwór, ale pod wskazówkami budzika widać kwadratową oś.', 'The meter shaft is square. The bell wheel has a round hole. The hands sit on a square shaft.'),[
      [tx('Wyjmij koło dzwonka','Take the bell wheel'),()=>g.toast(tx('Kręci się luzem.','It spins freely.'))],
      [tx('Zdejmij wskazówki','Remove the hands'),()=>zadanie(tx('Zęby pasują, ale sprężyna spycha koło z osi.', 'The teeth mesh, but the spring pushes the wheel off its shaft.'),[
        [tx('Załóż zawleczkę','Fit the retaining pin'),()=>trop()],[tx('Zacznij od nowa','Start over'),budzik]])]])
    opcje.push([tx('Rozbierz budzik','Dismantle the alarm clock'),budzik])
    return zadanie(tx('Ktoś wyjął z licznika zębatkę, a zawleczkę odłożył na bok. Tuż obok tyka budzik Igi.', 'Someone took a whole gear out of the meter and left the pin. Iga’s alarm clock is ticking beside it.'),opcje)
  }
  const skrzynia=(waga:boolean,spod:boolean)=>{
    const opcje:Opcja[]=[]
    if(!waga)opcje.push([tx('Zważ czwartą skrzynię','Weigh the fourth crate'),()=>skrzynia(true,spod)])
    if(!spod)opcje.push([tx('Obejrzyj spód czwartej skrzyni','Look under the fourth crate'),()=>skrzynia(waga,true)])
    if(spod)opcje.push([tx('Poluzuj dolną śrubę','Loosen the bottom bolt'),()=>trop()])
    const opis=[]
    if(!waga&&!spod)opis.push(tx('W wykazie są trzy puste skrzynie po dwa kilo. Na wozie stoją cztery, a cały ładunek waży czternaście kilo. Kurier już macza pióro w kałamarzu.',
      'The manifest lists three empty crates at two kilos each. There are four on the cart, and the load weighs fourteen kilos. The courier is already dipping his pen in the ink.'))
    if(waga)opis.push(tx('Osiem kilo. Dokładnie o tyle ładunek jest cięższy, niż wynika z wykazu.',
      'Eight kilos. That accounts for all the extra weight on the cart.'))
    if(spod)opis.push(tx('Plomba na wieku jest cała. Na dolnej śrubie widać świeże ślady klucza. Możesz zdjąć dno bez zrywania plomby.',
      'The seal on the lid is intact. There are fresh wrench marks on the bottom bolt. You can remove the base without breaking the seal.'))
    zadanie(opis.join('\n'),opcje)
  }
  return skrzynia(false,false)
 }
 if(w.etap==='gniazdo'){
  const rozwiazanie=w.plan.miasto?
   tx('Podepnijmy skrzynię do rury powrotnej. Najpierw ogrzejemy ludziom wodę. W tej, która wraca, zostanie dość ciepła dla małego.', 'Put the crate on the return pipe. The heat left after warming the water should be enough for him.'):
   tx('Przepnijmy przewód w wozie. Od rozgrzanej osi mały będzie miał dość ciepła na drogę, a po powrocie znów będziecie mogli grzać wodę.', 'Switch the line on the cart. The axle will keep him warm on the way home. Your people get their hot water back.')
  const brat=tx('Brat Igi','Iga’s brother')
  g.mowi(brat,tx('Tylko proszę cię, nie stukaj w wieko. Dopiero co zasnął.', 'Quiet. He’s only just fallen asleep.'),true,[[dalej(),()=>g.mowi('@',tx('To jest smok? Przecież on by mi się w kapturze zmieścił.', 'Is that… a dragon? He’d fit in my hood.'),false,[[dalej(),()=>g.mowi(brat,
   tx('Jak matka odleciała, mały ledwo oddychał. Podłączyłem ogrzewanie skrzyni do arkionu i całe ciepło poszło tutaj. Wyjąłem stroik, żeby go nie znaleźli.', 'His mother flew away. He was barely breathing. The arkion diverted all the heat to his crate. I pulled the fork so nobody could find him.'),true,
     [[tx('A co z ciepłą wodą?', 'And the people left in the cold?'),()=>g.mowi('@',rozwiazanie,false,
      [[tx('Przełącz przewód','Switch the pipe'),()=>zapisz({etap:'meldunek'},tx('Stroik znów drga. Spod wieka skrzyni dobiega ciche chrapanie.', 'The fork hums again. A faint snore comes from the crate.'))]])]])]])]])
 }
 if(w.etap==='meldunek'){
   const kit=wyprawka(w.gildia)
   const raport=(jawny:boolean)=>g.mowi('@',jawny?
     tx('Wpisz, że znaleźliśmy małego smoka. Jak ludzie się dowiedzą, może ktoś pomoże wam go karmić.', 'Put the hatchling in the book. We could use help feeding him.'):
     tx('Wpisz, że udało się naprawić ogrzewanie. Im mniej osób wie, gdzie mały śpi, tym lepiej.', 'Record the pipe repair. Better leave the nest off the map.'),false,
     [[dalej(),()=>g.mowi('Iga',tx('Dobrze. Tu masz wniosek o przyjęcie do gildii. Jedna kartka, bez kalki. Możesz sprawdzić. Chcesz do nich dołączyć?','All right. Here’s a second form. No carbon paper, see for yourself. Want to join the guild?')+'\n'+tx('Wyprawka gildii · ', 'Your starter kit includes ')+kit.opis,true,
       [true,false].map(tak=>[tak?tx('Dołącz','Join')+' · '+nazwa(w.gildia):tx('Na razie bez gildii','Stay independent'),()=>{
         if(!zywe())return
         if(tak)for(let i=0;i<kit.ile;i++)addFruit(kit.surowiec)
         const stan={...w,etap:'koniec' as const,raport:jawny?'jawny' as const:'tajny' as const,czlonek:tak}
         zapisz(stan,cel(stan)+(tak?'\n+ '+kit.opis:''))
       }]))]])
   g.mowi('Iga',tx('Brat sam mi wszystko opowiedział. Naprawę już wpisałam do raportu. Jak myślisz, wspomnieć też o tym, co było w skrzyni?', 'My brother confessed before I could ask. Should I put what was inside the crate in my report?'),true,[
     [tx('Wpiszmy smoka','Report the discovery'),()=>raport(true)],[tx('Tylko naprawa','Leave out the nest'),()=>raport(false)]])
 }
}
