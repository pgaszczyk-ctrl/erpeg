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
  const linka=()=>proba(g,tytul,
    tx('Sprężyna zdjęta. Linka jest cała, ale supeł nie przejdzie przez oczko.',
       'The spring is free. The cord is intact, but the knot won’t fit through the eyelet.'),
    [tx('Rozwiąż supeł','Undo the knot'),tx('Przetnij linkę','Cut the cord')],0,
    tx('Po przecięciu linka będzie za krótka.','A cut cord would be too short.'),()=>g.zmien('dalej',true))
  const waga=()=>proba(g,tytul,
    tx('Na szalce leży ciężarek. Sprężyna napina linkę. Co zdejmiesz najpierw?',
       'There’s a weight on the pan. The spring pulls the cord tight. What do you remove first?'),
    [tx('Sprężynę','The spring'),tx('Ciężarek','The weight')],1,
    tx('Sprężyna jest napięta. Trzeba odciążyć szalkę.','The spring is under tension. Unload the pan first.'),linka)
  g.okno(stan+'\n'+tx('Majster dołoży brakujące części, jeśli rozbierzesz zepsutą wagę. Z odzyskanych elementów złożycie oba stroiki.',
    'Use the parts you have. Dismantle the broken scale and the mechanic will supply the rest and build both forks.'),
    [[tx('Rozbierz wagę','Dismantle the scale'),waga]],tytul)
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
    ? tx('Gołąb przyniósł kartkę Julki.','The pigeon brought Julka’s note.')
    : tx('Julka podaje kopię dla patrolu.','Julka hands you the patrol copy.')
  const kalka=g.s.kopia
    ? tx('Przykładasz własną kopię.','You put your own copy against it.')
    : tx('Pod spodem jest odbitka z akt.','There is a file copy underneath.')
  proba(g,tx('Pod światło','Against the light'),
    gdzie+' '+kalka+' '+tx('Na obu widać pieczęć. Nazwa ulicy prześwituje tylko z dolnej kartki. Czego brakuje na górnej?',
      'Both show the seal. The street name shows through from the bottom sheet only. What is missing on top?'),
    [tx('Pieczęci','The seal'),tx('Adresu','The address')],1,
    tx('Obie pieczęcie są całe. Na miejscu ulicy widać okruszki gumki.',
       'Both seals are intact. There are eraser crumbs where the street name should be.'),dalej)
}

function woz(g:Gra, dalej:Akcja){
  const tytul=tx('Kopia woźnicy','Driver’s copy')
  const skrytka=g.s.miejsca['5B']?.wariant==='skladzik'
  const formularz=()=>proba(g,tytul,
    tx('Na formularzu patrolu pod adresem jest nazwisko właściciela. U woźnicy zaraz po adresie zaczyna się spis ładunku.',
      'On the patrol copy the owner’s name is below the address. On the driver’s copy the cargo list starts there instead.'),
    [tx('Zaznacz brak właściciela','Mark missing owner'),tx('Zaznacz brak adresu','Mark missing address')],0,
    tx('Adres piekarni ocalał. Sprawdź następny wiersz.','The bakery address survived. Look at the next line.'),dalej)
  proba(g,tytul,skrytka
    ? tx('Przeciekający dach. Skrzynia z formularzami stoi w kałuży.','A leaking roof. The box of forms is sitting in a puddle.')
    : tx('Koło grzęźnie w błocie. Woźnica podaje dwie suche deski.','A wheel is sinking into the mud. The driver hands you two dry planks.'),
    skrytka?[tx('Otwórz w kałuży','Open it in the puddle'),tx('Przenieś na półkę','Lift it onto a shelf')]:
      [tx('Pchaj w błoto','Push into the mud'),tx('Podłóż deski pod koło','Slide planks under the wheel')],1,
    skrytka?tx('Najpierw znajdź suche miejsce.','Find a dry spot first.'):
      tx('Koło buksuje. Trzeba utwardzić podłoże.','The wheel spins. Give it a firm surface.'),formularz)
}

function golab(g:Gra, dalej:Akcja){
  const blaszki=[tx('Niska','Low'),tx('Środkowa','Middle'),tx('Wysoka','High')]
  const kolejnosc=[0,2,1]
  function ustaw(i:number){
    const tytul=tx('Blaszki','Tabs')+' · '+i+'/3'
    proba(g,tytul,tx('Zamek bębna powtarza gwizdy spod pieca. Niski, wysoki, środkowy.',
      'The drum lock repeats the whistles from under the oven. Low, high, middle.'),
      blaszki,kolejnosc[i],tx('Blaszka nie weszła. Teraz ','That tab won’t fit. Next up — ')+blaszki[kolejnosc[i]].toLowerCase()+'.',
      i===2?dalej:()=>ustaw(i+1))
  }
  ustaw(0)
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
