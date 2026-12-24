// Propozycja przedmiotów magicznych (src/content/afiksy.ts) na prawdziwym katalogu i prawdziwych odpornościach.
import * as A from '../../src/content/afiksy';
import { PRZEDMIOTY } from '../../src/content/przedmioty';
import * as K from '../../src/content/zaklecia';
import { OWOCE } from '../../src/content/sklepy';
import { bazaBroni } from '../../src/content/bron';
import { setLanguage } from '../../src/i18n';
import { ODPORNOSCI, type Zywiol } from '../../src/content/zywioly';

setLanguage('pl'); // Node zgłasza angielski, a odmiana dotyczy polskich nazw
let bledy = 0, ile = 0;
function ok(war: unknown, opis: string) { ile++; if (!war) { bledy++; console.log('✗', opis); } }
const rowne = (a: number, b: number) => Math.abs(a - b) < 1e-9;
let ziarno = 12345;
const los = () => { ziarno = (Math.imul(ziarno, 1664525) + 1013904223) >>> 0; return ziarno / 2 ** 32; };
const item = (id: string) => PRZEDMIOTY.find((p) => p.id === id)!;

// 1. Każdy przedmiot, który może być magiczny, ma znany rodzaj gramatyczny.
const magiczne = PRZEDMIOTY.filter((p) => A.grupaPrzedmiotu(p));
for (const p of magiczne) ok(A.rodzajNazwy(A.nazwaBezJakosci(p.nazwa)), `brak rodzaju gramatycznego: ${p.id} „${p.nazwa}”`);
for (const id of ['excalibur', 'swietlisty', 'gromowladny', 'mlot_burzowy', 'kilof', 'siekiera', 'szklany_miecz', 'miecz_rekruta', 'korona', 'paczek', 'kocie_oko'])
  ok(!A.grupaPrzedmiotu(item(id)), `${id} nie powinien losować cech`);

// 2. Wszystkie kombinacje: id tam i z powrotem, właściwy kolor, brak pustych nazw i opisów.
const Z = Object.fromEntries(['fizyczny', 'ogien', 'mroz', 'piorun', 'swiatlo', 'magia'].map((z) => [z, { nazwa: z }])) as Record<Zywiol, { nazwa: string }>;
const st = [1, 2, 3] as const, zbior = new Set<string>();
const tytuly = {pl:new Set<string>(),en:new Set<string>()};
const podpisane = {pl:new Set<string>(),en:new Set<string>()};
const licz = { bron: [0, 0, 0, 0], pancerz: [0, 0, 0, 0] };
for (const [g, przyr] of [['bron', A.PRZYROSTKI_ZYWIOLU], ['pancerz', A.PRZYROSTKI_PANCERZA]] as const) {
  const S = [undefined, ...Object.keys(przyr).flatMap((id) => st.map((stopien) => ({ id, stopien })))];
  const P = [undefined, ...Object.keys(A.PRZEDROSTKI).filter((k) => A.PRZEDROSTKI[k].grupa === g).flatMap((id) => st.map((stopien) => ({ id, stopien })))];
  for (const przyrostek of S) for (const przedrostek of P) for (const moc of [undefined, ...Object.keys(A.MOCE)]) {
    const c: A.Cechy = { ...(przyrostek && { przyrostek }), ...(przedrostek && { przedrostek }), ...(moc && { moc }) };
    const id = A.kodujId('stalowy', c), z = A.odczytajId(id);
    const zyw = przedrostek && A.PRZEDROSTKI[przedrostek.id].zywiol;
    const wolno = (!zyw || zyw === przyrostek?.id) && (!moc || (g === 'bron' && przyrostek && przedrostek));
    ok(!!z === !!wolno, `poprawność ${id}`);
    if (!z) continue;
    zbior.add(id);
    licz[g][A.KOLORY[A.kolorCech(c)].cech]++;
    ok(A.kodujId(z.baza, z.cechy) === id, `id tam i z powrotem ${id}`);
    for (const j of ['pl', 'en'] as const) {
      const n = A.nazwaMagiczna(j === 'pl' ? 'Stalowy miecz — solidny' : 'Steel sword', c, j);
      if(c.moc){
        tytuly[j].add(n.nazwa);
        podpisane[j].add(n.nazwa+' '+n.podpis);
      }
      ok(!/undefined|null|—/.test(n.nazwa + (n.podpis ?? '')), `nazwa ${id}: ${n.nazwa}`);
      ok(A.opisCech(c, Z, j).length === A.KOLORY[A.kolorCech(c)].cech, `opis ${id}`);
    }
  }
}
for(const j of ['pl','en'] as const){
  console.log(j, 'fioletowe miecze, tytuły, z podpisem', licz.bron[3],tytuly[j].size,podpisane[j].size);
  ok(podpisane[j].size===licz.bron[3], 'powtarzający się podpis '+j);
}
ok(A.opisCech({ przyrostek: { id: 'mroz', stopien: 1 } }, Z, 'pl', 'fizyczny', [10, 14])[0].endsWith('8–11 + ' + Z.mroz.nazwa + ' 2–3'), 'mróz z zakresem obrażeń');
for (const zle of ['stalowy~', 'stalowy~mroz4', 'stalowy~mroz1.mroz2', 'stalowy~xyz1', 'stalowy~lancuch', 'stalowy~wampir1.mroz1', 'stalowy~mroz1~mroz1', 'stalowy~constructor1', 'stalowy~pocalunek1', 'stalowy~mroz1.twardy1', '~mroz1'])
  ok(A.odczytajId(zle) === null, `złe id przyjęte: ${zle}`);
ok(A.odczytajId('stalowy_jakosc2')?.baza === 'stalowy_jakosc2', 'zwykłe id bez zmian');

// 3. Nazwy i odmiana z opisu właściciela.
const n = (b: string, id: string) => A.nazwaMagiczna(b, A.odczytajId(id)!.cechy).nazwa;
ok(n('Krótki miecz', 'x~mroz1') === 'Krótki miecz chłodu', 'chłodu');
ok(n('Krótki miecz', 'x~mroz2') === 'Krótki miecz mrozu', 'mrozu');
ok(n('Krótki miecz', 'x~mroz3') === 'Krótki miecz zamieci', 'zamieci');
ok(n('Krótki miecz', 'x~mroz2.wampir3') === 'Wampirzy krótki miecz mrozu', 'wampirzy');
ok(n('Szabla hartowana', 'x~ogien3.wampir3') === 'Wampirza szabla hartowana pożogi', 'rodzaj żeński');
ok(n('Krótki miecz', 'x~wampir1') === 'Spragniony krótki miecz' && n('Krótki miecz', 'x~wampir2') === 'Żarłoczny krótki miecz', 'stopnie przedrostka');
ok(n('Kolczuga', 'x~zycie3.kolczasty1') === 'Szorstka kolczuga żubra' && n('Skórzane buty', 'x~kolczasty1') === 'Szorstkie skórzane buty', 'odmiana -ki');
for (const j of ['pl', 'en'] as const) {
  const wszystkie = [...Object.values(A.PRZEDROSTKI), ...Object.values(A.PRZYROSTKI_PANCERZA)].flatMap((x) => x.nazwy.map((t) => t[j])).concat(Object.values(A.PRZYROSTKI_ZYWIOLU).flatMap((t) => t.map((x) => x[j])));
  ok(new Set(wszystkie).size === wszystkie.length, `każdy stopień ma osobną nazwę (${j})`);
  const teksty = JSON.stringify([A.PRZEDROSTKI, A.MOCE, A.IMIENNE]) + wszystkie.join() + (['zadrapanie', 'wysysanie'] as const).map((e) => A.opisEfektu(e, 1, j)).join();
  ok(!/krw[ai]|okrut|śmier|zabi|blood|bleed|slain|kill|cruel|doom/i.test(teksty), `łagodne słownictwo (${j})`);
}
ok(!!item('excalibur') && !!A.IMIENNE.excalibur, 'Excaliboo ma id Excalibura');
// Gwiazdki: każdy przedmiot, który może być magiczny, ma 5 wersji, a dzisiejsza sztuka zachowuje swoje liczby.
let bezRodziny = 0;
for (const p of magiczne.filter((x) => !x.baza)) {
  bezRodziny++;
  const z = p.miejsce === 'bron' ? bazaBroni(p) : undefined, w = A.wersjeJakosci(p, z), dzis = w[p.jakosc ?? 1];
  ok(w.length === 5 && (z ? dzis.obrazenia![0] === z[0] && dzis.obrazenia![1] === z[1] : dzis.moc === p.moc), `dzisiejsze liczby: ${p.id}`);
  ok(w.every((x, i) => !i || (z ? x.obrazenia![0] >= w[i - 1].obrazenia![0] && x.obrazenia![1] >= w[i - 1].obrazenia![1] : x.moc >= w[i - 1].moc)), `gwiazdki rosną: ${p.id}`);
}
console.log('Przedmioty bez wersji jakości dziś:', bezRodziny, '· rodziny z jakością:', new Set(magiczne.filter((x) => x.baza).map((x) => x.baza)).size);
ok(n('Żelazne buty', 'x~wiatr2.twardy1') === 'Twarde żelazne buty wiatru', 'liczba mnoga');

// 4. Podział obrażeń i opory.
const c = (id: string) => A.odczytajId(id)!.cechy;
ok(rowne(A.poOporach(10, c('x~mroz1')), 10) && rowne(A.poOporach(10, c('x~mroz2')), 10.5) && rowne(A.poOporach(10, c('x~mroz3')), 11), 'sumy 100/105/110%');
ok(rowne(A.poOporach(10, c('x~mroz1'), ODPORNOSCI.glut), 11), 'chochlik słaby na mróz');
ok(rowne(A.poOporach(10, c('x~mroz1'), ODPORNOSCI.zombie), 8), 'zombie niewrażliwy na mróz: zostaje część fizyczna');
ok(rowne(A.poOporach(10, c('x~magia2'), undefined, 'magia'), 10.5) && A.wklady(c('x~magia2'), 'magia').length === 1, 'różdżka zaklęć');
ok(rowne(A.poOporach(10, c('x~wampir1'), ODPORNOSCI.szkielet), 7.5), 'sam przedrostek nie zmienia żywiołu');
for (const [stopien, procent] of [[1,10],[2,15],[3,20]] as const) {
  const cecha = c('x~wampir' + stopien);
  let hp = 0;
  for (let i=0;i<100;i++) hp += A.wysysanie(cecha, 5, () => i/100);
  ok(hp === procent, 'szansa na trafienie');
  ok(A.wysysanie(cecha, 0, () => 0) === 0, 'brak obrażeń');
}


// 6. Siła: kolor daje przewagę, ale nie przepaść.
const wszystkieBroni = [...zbior].filter((id) => { const x = A.odczytajId(id)!.cechy; return !x.przedrostek || A.PRZEDROSTKI[x.przedrostek.id].grupa === 'bron'; }).filter((id) => { const x = A.odczytajId(id)!.cechy.przyrostek; return !x || x.id in A.PRZYROSTKI_ZYWIOLU; });
const naj: Record<string, number> = {};
for (const id of wszystkieBroni) { const x = c(id), k = A.kolorCech(x); naj[k] = Math.max(naj[k] ?? 0, A.szacunekSily(x)); }
console.log('Najsilniejsze cechy przeciw zwykłemu wrogowi:', Object.entries(naj).map(([k, v]) => `${k} +${Math.round((v - 1) * 100)}%`).join(' · '));
ok(naj.niebieski <= 1.101 && naj.zolty <= 1.18 && naj.fioletowy <= 1.28, 'limity siły kolorów');
for (const p of magiczne.filter((x) => x.miejsce === 'bron' && (!x.baza || x.baza === x.id))) {
  const w = A.wersjeJakosci(p, bazaBroni(p)).map((x) => (x.obrazenia![0] + x.obrazenia![1]) / 2);
  ok(w[4] > w[0] && w[4] / w[1] <= 1.25, `5★ do 2★: ${p.id} ${(w[4] / w[1]).toFixed(2)}`);
}

// 7. Losowanie: wzór właściciela, premia za poziom gracza, fiolet tylko z hersztów.
ok(rowne(A.szansaKoloru('zolty', 'zwykly', 3, 20), 1.5), 'właściciel: 3 gwiazdki i 20. poziom = 1,5%');
const naZabicie = (w: number, p: number) => A.SZANSA_SPRZETU[w - 1] / 100 * A.szansaKoloru('zolty', 'zwykly', w, p) / 100;
ok(Math.abs(1 / naZabicie(1, 2) - 100000) < 10000, `2. poziom: jeden żółty na ${Math.round(1 / naZabicie(1, 2))} pokonanych`);
const ZR = Object.keys(A.PREMIA_ZRODLA) as A.ZrodloLupu[], KOL = Object.keys(A.SZANSE_KOLORU) as (keyof typeof A.SZANSE_KOLORU)[];
for (const zr of ZR) for (let w = 1; w <= 5; w++) for (let p = 1; p <= 40; p++) {
  ok(KOL.reduce((a, k) => a + A.szansaKoloru(k, zr, w, p), 0) < 100, `suma szans ${zr} ${w} ${p}`);
  for (const k of KOL) {
    ok(A.szansaKoloru(k, zr, w, p + 1) >= A.szansaKoloru(k, zr, w, p) && (w === 5 || A.szansaKoloru(k, zr, w + 1, p) >= A.szansaKoloru(k, zr, w, p)), `szansa rośnie ${k} ${zr}`);
    ok((k !== 'fioletowy' && k !== 'zloty') || (zr === 'szef' && w >= 3) || A.szansaKoloru(k, zr, w, p) === 0, `${k} tylko z hersztów`);
  }
}
for (const g of A.SZANSE_GWIAZDEK) ok(rowne(g.reduce((a, b) => a + b, 0), 100), 'suma gwiazdek');
const N = 300000;
for (const [zr, w, p] of [['zwykly', 3, 20], ['szef', 5, 25], ['ukryta', 4, 10]] as const) {
  const ile: Record<string, number> = {};
  for (let i = 0; i < N; i++) { const k = A.losujKolor(zr, w, p, los); ile[k] = (ile[k] ?? 0) + 1; }
  for (const k of KOL) { const s = A.szansaKoloru(k, zr, w, p); ok(Math.abs((ile[k] ?? 0) / N * 100 - s) < 0.03 + 5 * Math.sqrt(s * 100 / N), `${k} ${zr}: ${((ile[k] ?? 0) / N * 100).toFixed(2)} zamiast ${s.toFixed(2)}`); }
}
for (const [wrog, maks] of [[0, 1], [1, 1], [2, 1], [3, 2], [4, 2], [5, 3], [6, 3]]) {
  let n3 = 0;
  for (let i = 0; i < 3000; i++) { const x = A.cechyO('bron', 2, wrog, los); n3 = Math.max(n3, x.przyrostek!.stopien, x.przedrostek!.stopien); }
  ok(n3 === maks, `wróg ${wrog}: najwyższy stopień ${n3}`);
}
for (let i = 0; i < 20000; i++) {
  const x = A.losujCechy(item(i % 2 ? 'kolczuga' : 'stalowy'), 'ukryta', 6, 25, los);
  ok(x === null || (A.odczytajId(A.kodujId('x', x)) && !(i % 2 && x.moc)), 'poprawny los');
}

// 7b. Numer sztuki i zaklęcia.
const nr1 = A.nowyNumer(new Set(), los), nr2 = A.nowyNumer(new Set([nr1]), los);
ok(nr1 !== nr2 && A.odczytajId(`stalowy#${nr1}`)?.nr === nr1 && A.kodujId('stalowy', c('x~mroz2'), nr1) === `stalowy~mroz2#${nr1}`, 'numer sztuki');
ok(A.odczytajId(`stalowy~mroz2#${nr1}`)?.cechy.przyrostek?.id === 'mroz' && A.bazaId(`stalowy_jakosc2~mroz2#${nr1}`) === 'stalowy_jakosc2' && A.bazaId(`stalowy#${nr1}`) === 'stalowy', 'baza z numerem');
for(const j of ['pl','en'] as const){
  console.log(j, 'fioletowe miecze, tytuły, z podpisem', licz.bron[3],tytuly[j].size,podpisane[j].size);
  ok(podpisane[j].size===licz.bron[3], 'powtarzający się podpis '+j);
}
for (const zle of ['stalowy#', 'stalowy#abc', 'stalowy#abcdef#abcdef', 'stalowy#abcdef~mroz1']) ok(A.odczytajId(zle) === null, `zły numer: ${zle}`);
const zak = (z: string, stopien: 1 | 2 | 3, ms: number = K.KOWAL.czasMs): K.Zaklety => ({ z, stopien, ms });
ok(Object.values(K.ZAKLECIA).every((z) => OWOCE[z.trofeum]), 'trofea istnieją w grze');
const w2 = K.wkladyZaklete(c('x~mroz1'), zak('ogien', 2));
ok(w2.length === 3 && rowne(w2[0].czesc, 0.6) && rowne(w2[1].czesc, 0.2) && rowne(w2[2].czesc, 0.2), 'miecz chłodu z płomieniem: 60/20/20');
for (const z of Object.keys(K.ZAKLECIA)) for (const q of [1, 2, 3] as const) for (const id of ['x', 'x~mroz3', 'x~ogien1.zwinny2']) {
  const suma = (l: { czesc: number }[]) => l.reduce((a, b) => a + b.czesc, 0);
  ok(rowne(suma(K.wkladyZaklete(c(id), zak(z, q))), suma(A.wklady(c(id)))), `zaklęcie nie dodaje obrażeń ${z}${q} ${id}`);
  ok(!/undefined/.test(K.opisZaklecia(zak(z, q), Z) + K.opisZaklecia(zak(z, q), Z, 'en')), `opis ${z}`);
}
ok(rowne(K.wkladyZaklete(c('x~mroz1'), zak('mroz', 1))[1].czesc, 0.35), 'ten sam żywioł łączy się w jeden wkład');
ok(K.uplywWalki(zak('mroz', 1, 5000), 500, false, true)!.ms === 5000 && K.uplywWalki(zak('mroz', 1, 5000), 500, true, false)!.ms === 5000, 'poza walką i w plecaku czas stoi');
ok(K.uplywWalki(zak('mroz', 1, 5000), 500, true, true)!.ms === 4500 && K.uplywWalki(zak('mroz', 1, 5000), 600000, true, true)!.ms === 4000 && K.uplywWalki(zak('mroz', 1, 300), 500, true, true) === null, 'upływ w walce');
ok(K.silniejsza('wysysanie', 20, 15) === 20 && K.silniejsza('tempo', 3, 5) === 5 && K.silniejsza('wysysanie', 0, 9) === 9, 'nie sumuje się');
ok(K.odczytajZaklecie({ z: 'constructor', stopien: 1, ms: 5 }) === null && K.odczytajZaklecie({ z: 'mroz', stopien: 4, ms: 5 }) === null && K.odczytajZaklecie({ z: 'mroz', stopien: 1, ms: 9e9 })!.ms === K.KOWAL.czasMs, 'zepsuty wpis zaklęcia');

// 7. Składanie wpisu nie rusza wspólnego katalogu.
const przed = JSON.stringify(item('zelazne_buty'));
ok(n('Rope Dart', 'x~wampir3') === 'Wampirzy grot na linie', 'polska nazwa grotu');
const fiolet = c('x~mroz3.wampir3.' + Object.keys(A.MOCE)[0]);
const podpis = A.nazwaMagiczna(item('stalowy').nazwa, fiolet).podpis;
ok(!!podpis && !!A.zlozPrzedmiot(item('stalowy'), fiolet).opis?.includes(podpis), 'wyróżnik fioletowego wariantu w opisie');
const buty = A.zlozPrzedmiot(item('zelazne_buty'), c('x~wiatr2.twardy3'));
ok(buty.id === 'zelazne_buty~wiatr2.twardy3' && buty.moc === item('zelazne_buty').moc + 3 && rowne(buty.bieg!, 0.03) && buty.baza === 'zelazne_buty', 'złożone buty');
ok(JSON.stringify(item('zelazne_buty')) === przed, 'katalog nietknięty');
ok(A.zlozPrzedmiot(item('stalowy'), c('x~mroz2.wampir1'), 'en', 'Steel sword').nazwa === 'Thirsty steel sword of Frost', 'nazwa angielska');
ok(A.zlozPrzedmiot(item('stalowy'), {}) === item('stalowy'), 'bez cech ten sam wpis');

// Liczby do dokumentu.
console.log('Kombinacje cech [0,1,2,3]:', JSON.stringify(licz), '· baz:', magiczne.length, magiczne.filter((p) => p.miejsce === 'bron').length, 'broni');
const wrogowie = Object.entries(ODPORNOSCI);
for (const [z, nazwy] of Object.entries(A.PRZYROSTKI_ZYWIOLU)) {
  const o = wrogowie.map(([, r]) => r![z as Zywiol] ?? 1);
  const x = st.map((s) => { const v = wrogowie.map(([, r]) => A.poOporach(1, c(`x~${z}${s}`), r) / (r!.fizyczny ?? 1)); return `${nazwy[s - 1].pl} ${Math.min(...v).toFixed(2)}–${Math.max(...v).toFixed(2)}`; });
  console.log(z.padEnd(8), `słabych ${o.filter((m) => m > 1).length}, odpornych ${o.filter((m) => m < 1).length} z ${o.length};`, x.join(' · '));
}
console.log(bledy ? `BŁĘDY: ${bledy} z ${ile}` : `OK: ${ile} sprawdzeń, ${zbior.size} poprawnych id`);
if (bledy) process.exit(1);
