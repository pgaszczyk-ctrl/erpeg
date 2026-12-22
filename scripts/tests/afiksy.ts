// Propozycja przedmiotów magicznych (src/content/afiksy.ts) na prawdziwym katalogu i prawdziwych odpornościach.
import * as A from '../../src/content/afiksy';
import { PRZEDMIOTY } from '../../src/content/przedmioty';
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
      ok(!/undefined|null|—/.test(n.nazwa + (n.podpis ?? '')), `nazwa ${id}: ${n.nazwa}`);
      ok(A.opisCech(c, Z, j).length === A.KOLORY[A.kolorCech(c)].cech, `opis ${id}`);
    }
  }
}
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
  ok(w.every((x, i) => !i || (z ? x.obrazenia![0] >= w[i - 1].obrazenia![0] && x.obrazenia![1] > w[i - 1].obrazenia![1] : x.moc >= w[i - 1].moc)), `gwiazdki rosną: ${p.id}`);
}
console.log('Przedmioty bez wersji jakości dziś:', bezRodziny, '· rodziny z jakością:', new Set(magiczne.filter((x) => x.baza).map((x) => x.baza)).size);
ok(n('Żelazne buty', 'x~wiatr2.twardy1') === 'Twarde żelazne buty wiatru', 'liczba mnoga');

// 4. Podział obrażeń i opory.
const c = (id: string) => A.odczytajId(id)!.cechy;
ok(rowne(A.poOporach(10, c('x~mroz1')), 10) && rowne(A.poOporach(10, c('x~mroz2')), 13) && rowne(A.poOporach(10, c('x~mroz3')), 14), 'sumy 100/130/140%');
ok(rowne(A.poOporach(10, c('x~mroz1'), ODPORNOSCI.glut), 11.5), 'chochlik słaby na mróz');
ok(rowne(A.poOporach(10, c('x~mroz1'), ODPORNOSCI.zombie), 7), 'zombie niewrażliwy na mróz: zostaje część fizyczna');
ok(rowne(A.poOporach(10, c('x~magia2'), undefined, 'magia'), 13) && A.wklady(c('x~magia2'), 'magia').length === 1, 'różdżka zaklęć');
ok(rowne(A.poOporach(10, c('x~wampir1'), ODPORNOSCI.szkielet), 7.5), 'sam przedrostek nie zmienia żywiołu');

// 5. Wampirze: limit niezależny od tempa ciosów.
for (const [stopien, maks] of [[1, 20], [2, 24], [3, 30]] as const) {
  let od = 0, leczenia = 0;
  for (let t = 0; t < 60000; t += 173) { const nast = A.wysysanie(c(`x~wampir${stopien}`), t, od, 5); if (nast !== null) { od = nast; leczenia++; } }
  ok(leczenia <= maks && leczenia >= maks - 2, `leczenie na minutę: ${leczenia}/${maks}`);
}
ok(A.wysysanie(c('x~wampir1'), 9999, 0, 0) === null, 'pudło nie leczy');

// 6. Losowanie: rozkład kolorów, stopnie według poziomu, wynik zawsze poprawny.
const N = 60000;
for (const zr of Object.keys(A.SZANSE_KOLORU) as A.ZrodloLupu[]) {
  ok(rowne(A.SZANSE_KOLORU[zr].reduce((a, b) => a + b, 0), 100), `suma szans ${zr}`);
  const ile4 = [0, 0, 0, 0];
  for (let i = 0; i < N; i++) {
    const cc = A.losujCechy(item('stalowy'), zr, 6, los);
    ile4[A.KOLORY[A.kolorCech(cc)].cech]++;
    if (!A.odczytajId(A.kodujId('stalowy', cc))) ok(false, `niepoprawny los ${JSON.stringify(cc)}`);
  }
  ile4.forEach((x, i) => ok(Math.abs(x / N * 100 - A.SZANSE_KOLORU[zr][i]) < 1, `rozkład ${zr}[${i}] ${(x / N * 100).toFixed(1)}`));
}
for (const [poziom, maks] of [[1, 1], [2, 1], [3, 2], [5, 2], [6, 3], [20, 3]]) {
  let naj = 0;
  for (let i = 0; i < 3000; i++) { const x = A.cechyO('bron', 2, poziom, los); naj = Math.max(naj, x.przyrostek!.stopien, x.przedrostek!.stopien); }
  ok(naj === maks, `poziom ${poziom}: najwyższy stopień ${naj}`);
}
for (let i = 0; i < 5000; i++) ok(A.kolorCech(A.losujCechy(item('kolczuga'), 'ukryta', 6, los)) !== 'fioletowy', 'pancerz nie jest fioletowy');

// 7. Składanie wpisu nie rusza wspólnego katalogu.
const przed = JSON.stringify(item('zelazne_buty'));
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
