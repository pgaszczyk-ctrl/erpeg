// The rows of docs/sql/party_ataki.sql made from the game's own files. WPISZ=1 node scripts/tests/party-ataki-dane.mjs writes them into the migration;
// party-ataki.mjs fails when they differ. Import `modul(file)` for the game's code without a browser.
import { stripTypeScriptTypes } from 'node:module';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
const root = path.resolve('work/ataki-modules'), seen = new Set();
function compile(file) {
  if (seen.has(file)) return; seen.add(file);
  // content/lowiska.ts asks whether the live fight is on; that one line would pull in the whole game.
  const js = stripTypeScriptTypes(readFileSync(file, 'utf8').replace("import { live } from '../walka/live';", 'const live = () => true;'), { mode: 'transform' }).replaceAll('import.meta.env.VITE_TEST', "'1'")
    .replace(/((?:from|import)\s*['"])(\.[^'"]+)(['"])/g, (_, a, b, c) => {
      const p = path.resolve(path.dirname(file), b), index = existsSync(path.join(p, 'index.ts'));
      compile(index ? path.join(p, 'index.ts') : p + '.ts'); return a + b + (index ? '/index.js' : '.js') + c;
    });
  const dest = path.join(root, path.relative(path.resolve('src'), file)).replace(/\.ts$/, '.js');
  mkdirSync(path.dirname(dest), { recursive: true }); writeFileSync(dest, js);
}
export async function modul(f) { compile(path.resolve('src', f + '.ts')); return import(path.join(root, f + '.js')); }

const { PRZEDMIOTY } = await modul('content/przedmioty'), { WALKA, WALKA_SPECJALNE: S } = await modul('content/walka');
const { specjalnyZEkwipunku } = await modul('content/umiejetnosci');
const { NIEPALNE, DREWNIANE, MAGIA_ZYWIOLOW: MAGIA } = await modul('content/magiaZywiolow');
// Bosses can't be stunned or thrown back (StworAI: profil `boss`). Read from the text: these files pull in the whole game.
const bossowie = [...readFileSync('src/content/lowiska.ts', 'utf8').matchAll(/if \((.*)\) return STWORY_AI\.boss/g)].flatMap((m) => [...m[1].matchAll(/'(\w+)'/g)].map((x) => x[1]));
if (!bossowie.length || /rodzaj: 'boss'/.test(readFileSync('src/content/bestiariusz.ts', 'utf8'))) throw Error('Review the list of bosses');
const q = (x) => x == null ? 'null' : typeof x === 'string' ? `'${x}'` : String(x);
const wiersz = (...x) => `    (${x.map(q).join(',')})`, M = 1.92;
const wys = 56 * 0.36 * 2 / 3; // `W` in src/skala.ts at the usual size of figures

/** Rows by section; the order and columns are the migration's. */
export function dane() {
  const wszyscy = 12, atak = (id, czesc, mult, melee, shot, hits, per, element, whole, kind, strong, stun, mark, crit, essence) =>
    wiersz(id, czesc, mult, melee, shot, hits, per, element, whole, kind, strong, stun, mark, crit, essence);
  const kolem = (id, x, o = {}) => atak(id, 0, x.mnoznik, x.zasieg, 0, o.hits ?? wszyscy, 1, o.element, !!o.whole, o.kind ?? '', true, o.stun ?? 0, o.mark, !!o.crit, !!o.essence);
  const strzal = (id, mult, shot, o = {}) => atak(id, o.czesc ?? 0, mult, o.melee ?? 0, shot, o.hits ?? 1, o.per ?? 1, o.element, !!o.whole, o.kind ?? '', o.strong ?? shot === 2, o.stun ?? 0, o.mark, !!o.crit, o.essence ?? true);
  const ataki = [
    kolem('mocny', { mnoznik: WALKA.mocnyMnoznikLive, zasieg: WALKA.zasiegMiecz }, { stun: WALKA.miecz.ogluszenieMs, mark: '💫' }),
    kolem('zamach', S.zamach), kolem('wir', S.wir, { crit: true }), kolem('seria', S.seria, { hits: S.seria.cele, essence: true }),
    kolem('tarcza', S.tarcza, { element: 'fizyczny', whole: true, kind: 'tepe', stun: S.tarcza.ogluszenieMs, mark: '💫' }),
    kolem('ziemia', S.ziemia, { element: 'fizyczny', kind: 'tepe', stun: S.ziemia.ogluszenieMs, mark: '💫' }),
    kolem('blask', S.blask, { element: 'swiatlo', kind: 'ostrze', stun: S.blask.oslepienieMs, mark: '☀' }),
    strzal('przebicie', WALKA.luk.mocnyMnoznik, 2, { hits: 1 + S.przebicie, crit: true }),
    strzal('salwa', S.salwa.mnoznik, 1, { hits: S.salwa.strzal, per: S.salwa.strzal + S.salwa.zlotyDodaje, crit: true }),
    strzal('belt', S.belt.mnoznik, 2, { stun: S.belt.ogluszenieMs, mark: '💫', crit: true }),
    kolem('parowy', S.parowy, { kind: 'strzala', stun: S.parowy.oszolomienieMs, mark: '💨' }), kolem('krag', S.krag, { kind: 'magia' }),
    strzal('mocny_czar', WALKA.mnoznikCzaru, 2),
    kolem('lodowa_fala', S.lodowaFala, { element: 'mroz', whole: true, kind: 'magia', stun: S.lodowaFala.zamrozenieMs, mark: '❄' }),
    strzal('wachlarz', S.kulaOgnia.bezposrednio, 1, { element: 'ogien', kind: 'magia' }),
    strzal('wachlarz', S.kulaOgnia.obszar, 1, { czesc: 1, melee: S.kulaOgnia.zasieg, hits: wszyscy, element: 'ogien', whole: true, kind: 'magia', strong: true, essence: false }),
    '    -- Cios łukiem albo różdżką z bliska: tempo zwykłego ataku.',
    strzal('kolba', WALKA.bliskiMnoznik, 0, { melee: 1, element: 'fizyczny', whole: true, kind: 'tepe', essence: false }),
  ];
  const bronie = PRZEDMIOTY.filter((p) => p.miejsce === 'bron').map((p) => {
    const rodzaj = p.rodzaj === 'magia' ? 'magia' : p.rodzaj === 'luk' ? 'luk' : 'miecz', L = p.lancuch;
    const special = p.specjalny ?? (p.oburacz ? (p.oburacz === 'lina' ? 'seria' : 'wir') : null);
    return wiersz(p.id, special, specjalnyZEkwipunku(rodzaj, null, p.id), L ? JSON.stringify({ magic: L.magia, jumps: L.skoki, mult: L.mnoznik, reach: +(L.zasiegW * wys / M).toFixed(2) }) : null, p.silaDodatkow ?? 1);
  });
  const slime = readFileSync('src/objects/Slime.ts', 'utf8');
  const skale = [...slime.matchAll(/^  (\w+): \{.*? hp: \d+,.*? scale: ([\d.]+), damage/gm)];
  const wrogowie = skale.map(([, kind, scale]) => {
    const boss = kind === 'smok' || kind === 'elzet' || bossowie.includes(kind);
    return wiersz(kind, +(kind === 'smok' ? 14 / M : 6 * scale / M).toFixed(3), boss ? 0 : +(50 * 0.3 / scale / M).toFixed(3), boss, NIEPALNE.includes(kind) ? 0 : DREWNIANE.includes(kind) ? MAGIA.ogien.drewnianeMnoznik : 1);
  });
  return { ataki, bronie, wrogowie };
}
export const PLIK = 'docs/sql/party_ataki.sql';
export function wstaw(sql) {
  for (const [nazwa, w] of Object.entries(dane())) {
    // A comment line carries no comma.
    const ost = w.length - 1, tekst = w.map((x, i) => x.startsWith('    --') || i === ost ? x : x + ',').join('\n');
    sql = sql.replace(new RegExp(`(-- BEGIN ${nazwa}\\n)[\\s\\S]*?(    -- END ${nazwa})`), (_, a, b) => a + tekst + '\n' + b);
  }
  return sql;
}
if (process.env.WPISZ) { writeFileSync(PLIK, wstaw(readFileSync(PLIK, 'utf8'))); console.log('rows written'); }
