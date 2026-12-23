// Q09 • Props and puzzle inputs are local until the host commits one Q02 action.
// Spoken turns, questions and the choice of confidant stay in the shared conversation.
import {tx} from '../../i18n'
import type {Gra} from './gra'
import {skladniki} from './materialy'

type Akcja = () => void

/** A wrong move changes the hint, never the evidence, resources or revision. */
function proba(g:Gra, tytul:string, tekst:string, ruchy:string[], cel:number, uwaga:string, dalej:Akcja){
  const pokaz=(t:string)=>g.okno(t,ruchy.map((r,i):[string,Akcja]=>[r,i===cel?dalej:()=>pokaz(uwaga)]),tytul)
  pokaz(tekst)
}

function stempel(g:Gra, dalej:Akcja){
  const gdzie=g.s.miejsca['4A']?.wariant
  const znak=gdzie==='targ'
    ? tx('Obie skrzynie są pełne gruszek. Na skrzyni z wozu numer 7 jabłko ma ten sam ułamany ogonek co na klamrze.',
         'Both crates hold pears. The apple on the crate from wagon 7 has the same broken stem as the one on the clasp.')
    : gdzie==='woz'
    ? tx('Pod workiem śrub widać jabłko z ułamanym ogonkiem. To samo na klamrze i na burcie wozu numer 7.',
         'Under the sack of bolts is an apple with a broken stem. The same mark is on the clasp and the side of wagon 7.')
    : tx('Na starym stemplu woźnicy brakuje końcówki ogonka. Ten sam ubytek widać na klamrze i na piecu.',
         'The tip of the stem is missing from the driver’s stamp. You notice the same gap on the clasp and the oven.')
  proba(g,tx('Znak jabłka','Apple mark'),znak+' '+tx('Kto zostawił znak?','Who left the mark?'),
    [tx('Sadownik','The grower'),tx('Przewoźnik','The carrier')],1,
    tx('Skrzynie, piec i klamrę łączy jeden kurs. Kto je przewoził?',
       'The crates, oven and clasp all made the same trip. Who carried them?'),dalej)
}

function stroiki(g:Gra){
  const [m,z,n]=skladniki('stroiki')
  const ilosc=(a:typeof m)=>a.ile+'/'+a.n
  const stan=tx('Ruda miedzi','Copper ore')+' '+ilosc(m)+' · '+tx('Zębatki','Gears')+' '+ilosc(z)+' · '+
    tx('Nić pajęcza lub włóczka','Spider thread or yarn')+' '+ilosc(n)
  const tytul=tx('Dwa stroiki','Two tuning forks')
  if([m,z,n].every(a=>a.ile>=a.n)){
    g.okno(stan,[[tx('Złóż oba stroiki','Build both forks'),()=>g.zmien('dalej')]],tytul)
    return
  }
  // Recover a spring and a cord from the broken scale. The host consumes the available
  // ingredients on success and covers only the shortfall, with nothing added to the bag.
  const linka=()=>g.mowi(tx('Majster','Mechanic'),
    tx('Przytrzymam linkę. Spróbuj podważyć supeł tą igłą. Potrzebuję całej linki, od końca do końca.',
      'I’ll hold the cord. See if you can work the knot loose with this needle. I need the full length.'),
    false,[[tx('Rozplącz linkę','Untie the cord'),()=>g.zmien('dalej',true)]])
  g.okno(stan+'\n'+tx('Majster dołoży brakujące części, jeśli rozbierzesz zepsutą wagę. Z odzyskanych elementów złożycie oba stroiki.',
    'Use the parts you have. Dismantle the broken scale and the mechanic will supply the rest and build both forks.'),
    [[tx('Rozbierz wagę','Dismantle the scale'),linka]],tytul)
}

function probka(g:Gra, dalej:Akcja){
  const tytul=tx('Okopcona płytka','Sooty plate')
  proba(g,tytul,
    tx('Na płytce z pieca widać dwa wąskie zęby i jeden szeroki. Żelazo zostawiło prostą kreskę, a próbka z kufra trzy zęby, z których ostatni jest szeroki.',
       'The oven trace has two narrow peaks and a broad one. Iron leaves a flat line. The sample in the chest shows three peaks, the last one broad.'),
    [tx('Piec i żelazo','Oven and iron'),tx('Piec i próbka','Oven and sample')],1,
    tx('Żelazo wystygło. Przyłóż do siebie płytki o trzech zębach.','The iron has cooled. Match the two plates with three peaks.'),
    ()=>g.okno(tx('Obie rysy pasują. Na odwrocie płytki z kufra czytasz „Arkion, dawniej zwany ogniem wieków. Część brył nadal leży tam, gdzie spadły. Pozostałe rozwieźli kupcy”.',
      'The traces line up. On the back it says “Sample of arkion, once called the fire of ages”. Some stones still lie where they fell. Traders carried the rest.'),
      [[tx('Zachowaj odczyt','Keep the reading'),dalej]],tx('Etykieta próbki','Sample label')))
}

function odbitka(g:Gra, dalej:Akcja){
  const gdzie=g.s.miejsca['5A']?.wariant==='golab'
    ? tx('Gołąb przyniósł przesyłkę od Julki.', 'The pigeon has brought a packet from Julka.')
    : tx('Julka podaje ci zgłoszenie piekarki.', 'Julka hands you the baker’s report.')
  const kalka=g.s.kopia
    ? tx('Kładziesz obok swoją kopię.', 'You lay your copy beside it.')
    : tx('Porównujesz je z odbitką z akt.', 'You compare it with a copy from the files.')
  const tytul=tx('Zgłoszenie kradzieży','Theft report')
  g.okno(gdzie+' '+kalka+' '+tx('Podpisy i pieczęcie się zgadzają. Kiedy przesuwasz palcem po kartce Julki, wyczuwasz pod nim okruszki gumki.',
    'The signatures and seals match. You run a finger over Julka’s sheet and feel bits of eraser.'),
    [[tx('Obejrzyj kartkę pod światło','Hold it up to the light'),()=>g.okno(
      tx('W papierze zostały wgłębienia po piórze. Litera po literze odczytujesz adres piekarni. Ktoś go starł.',
        'You can still see the marks left by the pen. Letter by letter you make out the bakery address. Someone erased it.'),
      [[tx('Sprawdź pozostałe tropy','Check the other leads'),dalej]],tytul)]],tytul)
}

function woz(g:Gra, dalej:Akcja){
  const tytul=tx('Kopia woźnicy','Driver’s copy')
  const skrytka=g.s.miejsca['5B']?.wariant==='skladzik'
  const formularz=()=>g.mowi(tx('Woźnica','Driver'),
    tx('Nazwisko właścicielki? Pokaż mi, gdzie ja mam je wpisać.', 'The owner’s name? Show me where I’m supposed to put it.'),
    false,[[tx('Porównaj formularze','Compare the forms'),dalej]])
  if(g.s.miejsca['5B']?.wariant==='dowod')return g.okno(
    tx('Między papierami znajdujesz formularz woźnicy.', 'You find the driver’s form among the papers.'),
    [[tx('Porównaj formularze','Compare the forms'),dalej]],tytul)
  if(skrytka)return g.okno(
    tx('Z dachu kapie woda. Skrzynia z formularzami stoi już w kałuży.', 'The roof leaks. The box of forms is sitting in a puddle.'),
    [[tx('Przenieś skrzynię na półkę','Lift the box onto a shelf'),formularz]],tytul)
  g.mowi(tx('Woźnica','Driver'),tx('Podsuń mi te deski pod koło, bo zaraz ugrzęznę po osie.', 'Slip those boards under the wheel before I sink up to the axles.'),
    false,[[tx('Podłóż deski pod koło','Slide the boards under the wheel'),formularz]])
}

function golab(g:Gra, dalej:Akcja){
  g.okno(tx('Dotykasz blaszki na zamku bębna. Ten gwizd już znasz. Tak samo odzywały się łuski na zaworze w piekarni.',
    'You touch a tab on the drum lock. That whistle is familiar. The scales on the bakery valve made the same sound.'),
    [[tx('Powtórz rytm z piekarni','Repeat the bakery pattern'),dalej]],tx('Zamek bębna','Drum lock'))
}

function arkusze(g:Gra, dalej:Akcja){
  // The missing third clue is always in the hiding place, no matter which pair was taken.
  const trzeci=!g.s.tropy.includes('5B')
    ? tx('W skrytce jest formularz woźnicy bez pola na właściciela.','The hideout holds the driver’s form with no owner box.')
    : !g.s.tropy.includes('5C')
    ? tx('W skrytce jest odcisk jabłka ze starego pieca i kawałek kredy.','The hideout holds an apple imprint from the old oven and a piece of chalk.')
    : tx('W skrytce jest kartka z wiadomością. „Wystarczy wymazać numer domu. Bez niego woźnica do nich nie trafi”.','The hideout holds a note. “Without the house number the wagon won’t go there.”')
  const tytul=tx('Trzy arkusze','Three sheets')
  const podpis=()=>g.okno(tx('Twój podpis odbił się na wszystkich trzech kartkach. Na dwóch widnieje pod zgłoszeniem kradzieży. Na trzeciej ktoś wydrukował w tym miejscu zupełnie inne zdanie.',
    'Hold the sheets up to the light. Your signature is on all three, but the sentence above it is different on the last one.'),
    [[tx('Pokaż podpis Marcinowi','Show Marcin the signature'),dalej]],tytul)
  const dol=()=>proba(g,tytul,
    tx('Przez otwory w dwóch kartkach widać stół. Otwór w kopii woźnicy jest po przeciwnej stronie.',
       'You can see the table through both holes. On the driver’s sheet the hole is on the opposite side.'),
    [tx('Obróć dolny arkusz','Rotate the bottom sheet'),tx('Zostaw jak jest','Leave it as it is')],0,
    tx('Podpis wypada poza ramką. Dopasuj trzeci otwór.','The signature misses the box. Align the third hole.'),podpis)
  proba(g,tytul,trzeci+' '+tx('Kartki mają różne brzegi, ale przebiła je jedna szpilka. Jak nałożysz dwie pierwsze?',
    'The papers were trimmed differently, but one pin pierced all three. How do you align the first two?'),
    [tx('Według krawędzi','Match the edges'),tx('Według dziurek','Match the pinholes')],1,
    tx('Rogi się pokrywają, pieczęcie nie. Znajdź ślad po szpilce.',
       'The corners match but the seals don’t. Look for the pinholes.'),dol)
}

export function przed09(g:Gra, rozmowa:Akcja):void{
  switch(g.s.etap){
    case '5A': return odbitka(g,rozmowa)
    case '5B': return woz(g,rozmowa)
    case '5C': return proba(g,tx('Ślad kredy','Chalk mark'),
      tx('Na starym piecu ktoś narysował coś kredą. Spod sadzy widać tylko kawałek linii. Jak odczytasz resztę?',
         'Someone drew on the soot beside the cold oven. Rain washed away some chalk. How do you reveal the rest?'),
      [tx('Oświetl z boku','Shine light from the side'),tx('Zetrzyj sadzę','Wipe off the soot')],0,
      tx('Razem z sadzą zejdzie kreda. Spróbuj pod światło.','Wiping will take the chalk off too. Try the light.'),rozmowa)
    case '5D': return golab(g,rozmowa)
    case '5E': return arkusze(g,rozmowa)
    default: rozmowa()
  }
}

export function q09(g:Gra, w:string):void{
  const dalej=()=>g.zmien(w)
  switch(g.s.etap){
    case '4A': return stempel(g,dalej)
    case '4B': return stroiki(g)
    case '4C': return probka(g,dalej)
    default: dalej()
  }
}
