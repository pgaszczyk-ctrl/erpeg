import type {DemonId} from './demons';
import type {Lang} from '../i18n';

// Only collecting a scroll advances a new plan. Reopening the
// smith, a retry of the same receipt and a reload must never advance a plan.
const pieces = [
  {
    pl: ['Obuch', 'Kowal składa siedem warstw stali. W środku zostawia pustą komorę.'],
    en: ['Hammerhead', 'The smith folds seven layers of steel around a hollow chamber.'],
  },
  {
    pl: ['Serce', 'Do komory trafia kryształ. W jego wnętrzu przeskakuje mała błyskawica.'],
    en: ['Heart', 'A crystal slips into the chamber. A tiny bolt of lightning flickers inside.'],
  },
  {
    pl: ['Żyły', 'Z każdej warstwy stali biegnie do kryształu cienka miedziana żyła.'],
    en: ['Veins', 'A fine copper vein runs from each layer of steel to the crystal.'],
  },
  {
    pl: ['Bijak', 'Kowal nacina na czole młota znak burzy. Końce nacięć dotykają miedzi.'],
    en: ['Striking face', 'The smith cuts a storm rune into the face of the hammer. Each stroke meets a copper vein.'],
  },
  {
    pl: ['Trzonek', 'Kowal wycina trzonek z gałęzi dębu, który przetrwał uderzenie pioruna.'],
    en: ['Haft', 'The smith carves the haft from a branch of an oak that survived a lightning strike.'],
  },
  {
    pl: ['Uchwyt', 'Pod skórzanym oplotem widać dwa pierścienie z miki. Iskry gasną tuż przed dłonią kowala.'],
    en: ['Grip', 'Two rings of mica lie beneath the leather wrap. Sparks die just short of the smith’s hand.'],
  },
  {
    pl: ['Strojenie', 'Sześć uderzeń w kowadło i siódme w ziemię. Kryształ odpowiada grzmotem.'],
    en: ['Tuning', 'Six blows on the anvil and a seventh on the ground. The crystal answers with thunder.'],
  },
] as const;

// Total for one rift boss, shared between contributors of all three encounters.
export const GRYZEL_XP=2000;
export const LEGACY_RIFT_XP=1050;
type Flags=Record<string,number>;
type Part={pl:readonly [string,string];en:readonly [string,string]};
const part=(p:string,s:string,e:string,t:string):Part=>({pl:[p,s],en:[e,t]});
const plans:{key:string;pl:string;en:string;parts:readonly Part[]}[]=[
  {key:'Mlot',pl:'Młot Piorunów',en:'Hammer of Thunder',parts:pieces},
  {key:'Luk',pl:'Łuk Przypływu',en:'Tide Bow',parts:[
    part('Ramiona','Dwie listwy z wraku schną wygięte na żebrach wieloryba.','Limbs','Two planks from a wreck dry against the curve of a whale rib.'),
    part('Cięciwa','Łuczniczka splata trzy mokre nici. Każda drży w innym rytmie.','String','An archer braids three wet threads. Each trembles at a different tempo.'),
    part('Nasady','W nacięciach z masy perłowej słychać szum fal.','Nocks','Surf whispers from the mother-of-pearl notches.')]},
  {key:'Miecz',pl:'Miecz Zaćmienia',en:'Eclipse Blade',parts:[
    part('Głownia','Na stole leżą dwie połówki ostrza. Tylko jedna rzuca cień.','Blade','Two halves of a blade lie on the bench. Only one casts a shadow.'),
    part('Spoina','Kowal łączy oba brzegi cienką strugą srebra.','Seam','A thread of silver joins the two edges.'),
    part('Jelec','Czarny dysk na jelcu zasłania odbicie słońca. Ostrze znika.','Guard','A dark disc eclipses the reflected sun. The blade vanishes.')]},
  {key:'Tarcza',pl:'Tarcza Siedmiu Ech',en:'Shield of Seven Echoes',parts:[
    part('Płyta','Kowal wybija w płycie siedem zagłębień o różnej głębokości.','Plate','The smith hammers seven dimples of different depths into the plate.'),
    part('Dzwonki','Pod płytą zawiesza małe mosiężne dzwonki.','Bells','Tiny brass bells hang beneath the plate.'),
    part('Umbo','Ostatni nit ucisza dzwonki. Odzywają się dopiero po ciosie.','Boss','The last rivet silences the bells until the shield takes a blow.')]},
  {key:'Topor',pl:'Topór Kaldery',en:'Caldera Axe',parts:[
    part('Klin','W szczelinie bazaltu tkwi klin z czerwonej stali.','Wedge','A wedge of red steel sits in a crack in the basalt.'),
    part('Ostrze','Obsydianowe łuski zachodzą na siebie jak pióra.','Edge','Obsidian scales overlap like feathers.'),
    part('Stylisko','Kowal owija drewno drutem, który żarzy się pod palcami.','Haft','The smith wraps the wood in wire that glows beneath his fingers.')]},
  {key:'Rozdzka',pl:'Różdżka Polarnej Nocy',en:'Polar Night Wand',parts:[
    part('Rdzeń','W pustej rurce ze srebra zamknięto smugę zorzy.','Core','A wisp of aurora hangs inside a hollow silver tube.'),
    part('Pryzmat','Kryształ na końcu rurki rozszczepia blask gwiazd.','Prism','A crystal at the tip splits the starlight.'),
    part('Oprawa','Po siódmym obrocie pierścienia gaśnie światło w kuźni.','Setting','On the seventh turn of the ring the forge goes dark.')]},
  {key:'Zbroja',pl:'Pancerz Cierni',en:'Thorn Mail',parts:[
    part('Ogniwa','Płatnerz nawleka na ciernie ogniwa z zielonej stali.','Links','An armourer threads green steel rings onto thorns.'),
    part('Splot','Gałązki przeplatają się z metalem i wypuszczają pąki.','Weave','Twigs wind through the metal and start to bud.'),
    part('Klamra','Gdy zapina klamrę, ciernie zwracają się na zewnątrz.','Clasp','When the clasp clicks shut, the thorns turn outwards.')]},
  {key:'Helm',pl:'Hełm Żużlowy',en:'Cinder Helm',parts:[
    part('Czerep','W blasze odciśnięto słoje zwęglonego pnia.','Shell','The plate bears the rings of a charred tree.'),
    part('Przyłbica','Płatnerz szlifuje dwa okruchy wulkanicznego szkła.','Visor','The smith polishes two shards of volcanic glass.'),
    part('Wyściółka','Pod skórą ukrywa warstwę chłodnego popiołu.','Lining','A layer of cool ash lies beneath the leather.')]},
  {key:'Buty',pl:'Buty Bazaltowe',en:'Basalt Boots',parts:[
    part('Podeszwa','Siedem kamiennych płytek łączą elastyczne zawiasy.','Sole','Flexible hinges join seven stone plates.'),
    part('Obcas','W obcasie tkwi grudka rozżarzonej skały.','Heel','A glowing pebble sits inside the heel.'),
    part('Sprzączka','Po zapięciu klamry szlak na lawie stygnie.','Buckle','Closing the buckle cools the path across the lava.')]},
  {key:'Lotos',pl:'Amulet Lotosu',en:'Lotus Amulet',parts:[
    part('Oprawa','Wygnij złoty drut w kształt liścia.','Setting','Bend the gold wire into a leaf.'),
    part('Płatki','Każdy płatek ma inne nacięcie u nasady.','Petals','Cut a different notch at the base of each petal.'),
    part('Serce','W środku osadź kamień koloru rozlewiska.','Heart','Set a stone the colour of the lagoon in the centre.')]},
  {key:'Rozlewisko',pl:'Pierścień Rozlewiska',en:'Lagoon Ring',parts:[
    part('Obręcz','Dwa pasma srebra oplatają ciemny rdzeń.','Band','Wind two silver strands around a dark core.'),
    part('Oko','Wypoleruj bursztyn tak, żeby przypominał żabie oko.','Eye','Polish the amber until it resembles a frog’s eye.'),
    part('Znak','Wewnątrz obręczy wyryj trzynaście fal.','Mark','Engrave thirteen waves inside the band.')]}
];
const flag=(i:number)=>'gryzelPlan'+plans[i].key;
function count(f:Flags,kills:number,i:number){
  const n=f[flag(i)]??(i===0?kills:0);
  return Number.isSafeInteger(n)&&n>0?Math.min(n,plans[i].parts.length):0;
}
// Preserve earned D08 memories before incrementing kills. A kill is not a pickup.
export function freezeLegacy(f:Flags,previousKills:number){
  f[flag(0)]=count(f,previousKills,0);
  f.gryzelPoprzedni=f.gryzelOstatni||f.gryzelPoprzedni||0;
  f.gryzelOstatni=0;
}
const tables:Record<DemonId,string[]>={
  Gryzel:['Mlot','Luk','Miecz','Topor','Rozdzka'],
  Flor:['Lotos','Rozlewisko'],
  Oby:['Tarcza','Zbroja','Helm','Buty'],
};
export function drawPlan(f:Flags,previousKills:number,seed:number,id:DemonId){
  const pool=plans.map((_,i)=>i).filter(i=>tables[id].includes(plans[i].key)&&count(f,previousKills,i)<plans[i].parts.length);
  const fresh=pool.filter(i=>i+1!==(f.gryzelOstatni||f.gryzelPoprzedni));
  const choices=fresh.length?fresh:pool;
  return choices.length?choices[Math.floor(seed/4)%choices.length]:undefined;
}
export function remember(f:Flags,previousKills:number,i:number){
  if(i<0||i>=plans.length||!Number.isInteger(i))return;
  f[flag(i)]=count(f,previousKills,i)+1;
  f.gryzelOstatni=i+1;
}
export function blueprints(f:Flags,kills=0,lang:Lang='pl'){
  return plans.flatMap((p,i)=>{
    const n=count(f,kills,i);
    if(!n)return [];
    const known=p.parts.slice(0,n).map(part=>part[lang]);
    return [{title:p[lang],known,progress:n+'/'+p.parts.length,missing:p.parts.length-n,
      complete:n===p.parts.length,latest:(f.gryzelOstatni??1)===i+1?known[n-1]:undefined}];
  });
}
export function lastPlan(f:Flags,kills:number|undefined,lang:Lang){
  return blueprints(f,kills,lang).find(p=>p.latest);
}
