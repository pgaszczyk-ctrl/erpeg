// Ile trwa i ile daje jedna grupa na kolejnych poziomach. Te same wzory co w grze, bez ekranu i serwera.
//   node scripts/tests/balans-glebokosci.mjs          tabela dla kilku postaci i sprawdzenie, że głębiej się opłaca
// Uproszczenia: bohater bije bez przerwy, aż złapie zadyszkę, i unika części ciosów; bez mikstur, krytyków i ataków
// specjalnych. To miara do porównywania poziomów, a nie przewidywanie wyniku konkretnej walki.
import assert from 'node:assert/strict';
import { build } from 'rolldown';

export async function wczytaj() {
  const { output: [b] } = await build({
    input: 'src/ui/shopData.ts', platform: 'node', transform: { define: { 'import.meta.env.VITE_TEST': '"1"' } }, logLevel: 'silent',
    plugins: [{ name: 'dane', transform(src, id) {
      if (id.endsWith('/walka/live.ts')) return 'export const live = () => true;';
      if (id.endsWith('/shopData.ts')) return ['inventory', 'balans/grupy/index', 'balans/grupy/dane', 'balans/rozliczenie', 'content/trudnosc', 'content/lochy', 'content/walka',
        'content/zasoby', 'content/pancerz', 'content/historia', 'content/lowiska', 'content/stwory', 'content/sklepy', 'content/bron', 'content/przedmioty', 'content/progresja'].map((f) => `export * from '../${f}';`).join('\n');
    } }], write: false, output: { format: 'esm' },
  });
  return import('data:text/javascript;base64,' + Buffer.from(b.code).toString('base64'));
}

/** Postacie do porównań: poziom, wyszkolenie i sprzęt, jaki zwykle wtedy się nosi. */
export const POSTACIE = {
  'poz. 3, żelazny miecz': [3, 3, 'zelazny', null, ['skorzana_zbroja', null, 'skorzane_buty']],
  'poz. 6, stalowy miecz': [6, 5, 'stalowy', 'tarcza_drewniana', ['skorzana_zbroja_jakosc2', 'skorzany_helm', 'skorzane_buty']],
  'poz. 10, szabla': [10, 8, 'szabla_hartowana', 'tarcza_okuta', ['kolczuga', 'zelazny_helm', 'zelazne_buty']],
  'poz. 14, rycerski': [14, 11, 'rycerski', 'tarcza_okuta', ['kolczuga_jakosc2', 'zelazny_helm_jakosc2', 'zelazne_buty_jakosc2']],
  'poz. 20, karabela': [20, 14, 'karabela_damascenska', 'tarcza_okuta', ['kolczuga_jakosc4', 'helm_rogaty', 'zelazne_buty_jakosc4']],
  'poz. 5, wytrenowany z karabelą': [5, 14, 'karabela_damascenska', 'tarcza_okuta', ['kolczuga_jakosc4', 'helm_rogaty', 'zelazne_buty_jakosc4']],
};

export function bohater(r, [poziom, krzepa, bron, druga, [zbroja, helm, buty]]) {
  r.gear.equip = { bron, dystans: druga, zbroja, helm, buty, amulet: null, talizman: null, talizman2: null, talizman3: null };
  r.gear.skills = { miecz: r.pointsForLevel(krzepa), luk: 0, magia: 0 };
  r.gear.wear = {}; r.gear.imbue = {};
  r.ustawPoziomBroni(() => poziom); r.ustawPoziomPostaci(() => poziom);
  const cios = r.meleeDamage() * r.hitChance('miecz', false), przerwa = r.cooldown('miecz') / 1000;
  // Seria do zadyszki, potem 2 s przerwy; w następnych seriach wraca 35% staminy. Średnia z minuty.
  const pula = r.maxStaminy(poziom), koszt = r.ZASOBY.koszt.cios * r.kosztStroju();
  let t = 0, ciosy = 0, s = pula;
  while (t < 60) { const n = Math.ceil(s / koszt); ciosy += n; t += n * przerwa + (r.ZADYSZKA.stoiMs + r.ZADYSZKA.krokMs) / 1000; s = pula * r.ZADYSZKA.wraca; }
  return { poziom, cios, przerwa, dps: ciosy * cios / t, zycie: r.zyciePostaci(5, r.expNaPoziom(poziom)), pancerz: r.defense() };
}

const MOB = { bandyta: { hp: 20, exp: 15, cios: 1, zloto: 12.2 }, zombie: { hp: 13, exp: 6, cios: 1, zloto: 4 } };
const TRAFIA = 0.4; // część ciosów wroga, przed którą bohater nie uskoczy
function walka(h, r, hp, cios, tempo, odpoczynek, ile) {
  const s = hp * ile / h.dps, cykl = (750 + 320 + 1100 * odpoczynek) / 1000 / tempo;
  const naraz = Math.min(2.6, (ile + 1) / 2);
  return { s, rany: s * naraz * TRAFIA * r.poPancerzu(cios, h.pancerz) / cykl };
}

export function tabela(r) {
  const hpT = r.TRUDNOSCI[r.DOMYSLNA_TRUDNOSC].hpWrogow, wynik = [];
  for (const [nazwa, dane] of Object.entries(POSTACIE)) {
    const h = bohater(r, dane), wiersze = [];
    const dodaj = (gdzie, w, exp, zloto) => wiersze.push({ gdzie, 'walka s': +w.s.toFixed(1), 'życia ubywa %': Math.round(100 * w.rany / h.zycie),
      'EXP/min': Math.round(exp / (w.s + 12) * 60), 'złoto/min': Math.round(zloto / (w.s + 12) * 60) });
    const m = MOB.bandyta;
    dodaj('ulica (3)', walka(h, r, m.hp * hpT, m.cios, 1, 1, 3), 3 * r.expWalki(m.exp, h.poziom, 4), 3 * m.zloto);
    for (let p = 1; p <= 6; p++) {
      const b = r.balansPietra(p);
      dodaj('loch −' + p, walka(h, r, m.hp * hpT * b.hp, m.cios * b.obrazenia, 1, b.odpoczynek, 3), 3 * 1.25 * r.expWalki(r.expZaWrogaWLochu(m.exp, p), h.poziom, 8 + 3 * (p - 1)), 3 * m.zloto * (b.zloto ?? 1));
    }
    for (const f of [2, 3, 4, 5]) {
      const plan = r.planGrupy({ ziarno: 'b', gatunek: 'bandyta', fala: f }), n = plan.czlonkowie.length, w = { trudnosc: r.TRUDNOSCI[r.DOMYSLNA_TRUDNOSC], pogoda: 'czysto', gwiazdki: 1 };
      const par = plan.czlonkowie.map((c) => r.parametryCzlonka(c, m.hp, w)), sr = (k) => par.reduce((a, q) => a + q[k], 0) / n;
      const mn = r.nagrodaFali?.(f) ?? 1;
      dodaj(`fala ${f} (${n})`, walka(h, r, sr('hp'), m.cios * sr('power'), sr('tempo'), sr('odpoczynek'), n), n * r.expWalki(m.exp * mn, h.poziom, r.trudnoscFal[f]), n * m.zloto * mn);
    }
    wynik.push({ nazwa, h, wiersze });
  }
  return wynik;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = await wczytaj();
  // W drużynie serwer liczy cios według zapisu. Jego odświeżenie ma wywołać awans, nie każdy punkt.
  bohater(r, POSTACIE['poz. 3, żelazny miecz']);
  for (const skill of ['miecz', 'luk', 'magia']) {
    const przed = r.sprzetDoWalki(), prog = r.pointsForLevel(r.skillLevel(skill) + 1);
    r.gear.skills[skill] = prog - 1;
    assert.equal(r.sprzetDoWalki(), przed, 'bez awansu: ' + skill);
    r.gear.skills[skill] = prog;
    assert.notEqual(r.sprzetDoWalki(), przed, 'awans umiejętności: ' + skill);
  }
  const sprzet = r.sprzetDoWalki();
  r.ustawPoziomBroni(() => 4);
  assert.notEqual(r.sprzetDoWalki(), sprzet, 'awans postaci');

  for (const { nazwa, h, wiersze } of tabela(r)) {
    console.log(`\n${nazwa}: cios ${h.cios.toFixed(1)} co ${h.przerwa.toFixed(2)} s, ${h.dps.toFixed(0)}/s, życie ${h.zycie}, pancerz ${h.pancerz}`);
    console.table(wiersze);
    const p = wiersze.filter((w) => w.gdzie.startsWith('loch')), f = wiersze.filter((w) => w.gdzie.startsWith('fala'));
    for (const [co, lista] of [['lochy', p], ['fale', f]]) for (let i = 1; i < lista.length; i++) for (const k of ['EXP/min', 'złoto/min', 'życia ubywa %'])
      assert(lista[i][k] > lista[i - 1][k], `${nazwa}, ${co}: ${k} nie rośnie na „${lista[i].gdzie}”`);
    assert(p[3]['EXP/min'] > 2 * wiersze[0]['EXP/min'], nazwa + ': poziom −4 daje co najmniej dwa razy tyle co ulica');
  }
  // Drużyna: czas i EXP na osobę względem walki w pojedynkę, gdy wszyscy biją tak samo (docs/sql/party_sila_156.sql).
  const sql = (await import('node:fs')).readFileSync('docs/sql/party_sila_156.sql', 'utf8'), D = JSON.parse(/'DRUZYNA','(\{[\s\S]*?\})'\)/.exec(sql)[1]);
  console.table(D.hp.map((k, i) => ({ osób: i + 1, 'walka 30 s trwa': Math.round(30 * k / (i + 1)), 'EXP/min różne role': '×' + (1 + D.role[i]).toFixed(1) })));
  console.log('PASS głębiej zawsze groźniej i bardziej się opłaca');
}
