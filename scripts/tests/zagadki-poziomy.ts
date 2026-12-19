// Zagadki wg poziomu trudności (właściciel, 19 XII 2026): Rodzinny może mieć banały, Normalny = 12+ (klasy 4–8),
// Hardkor = liceum; od Normalnego żadnych gołych rachunków „Ile to jest 5 + 3?”.
// Uruchom: node scripts/tests/zagadki-poziomy.mjs
import { POZIOMY } from '../../src/content/zagadki';
import { QUIZY } from '../../src/content/quizy';
import { TRUDNOSCI } from '../../src/content/trudnosc';
import { levelForAge, najnizszyPoziom, poziomZagadki, rachunek } from '../../src/poziomZagadek';
import { zadanieLogiczne, golyRachunek } from '../../src/zagadkiLogiczne';
import { schoolQuiz, setServerQuizzes } from '../../src/quizzes';
import { rng } from '../../src/rng';

let bledy = 0;
const zle = (m: string) => { bledy++; if (bledy < 40) console.log('✗', m); };
const sprawdz = (ok: boolean, m: string) => { if (!ok) zle(m); };

const RODZINNY = TRUDNOSCI[0].wiek, NORMALNY = TRUDNOSCI[2].wiek, HARDKOR = TRUDNOSCI[4].wiek;
sprawdz(najnizszyPoziom(RODZINNY) === 0, 'Rodzinny: granica 0');
sprawdz(najnizszyPoziom(NORMALNY) === 2, `Normalny: granica 2 (jest ${najnizszyPoziom(NORMALNY)})`);
sprawdz(najnizszyPoziom(HARDKOR) === 3, 'Hardkor: granica 3');
for (const d of [-1, 0, 1]) {
  sprawdz(poziomZagadki(NORMALNY, d) >= 2, `Normalny, mądrala ${d}: poziom ≥ 2`);
  sprawdz(poziomZagadki(HARDKOR, d) === 3, `Hardkor, mądrala ${d}: poziom 3`);
  sprawdz(poziomZagadki(RODZINNY, d) <= 1, `Rodzinny, mądrala ${d}: poziom ≤ 1`);
}
sprawdz(levelForAge(RODZINNY) === 0, 'Rodzinny = maluch');

// Gołe działania z serwera rozpoznane, zwykłe pytania nie.
for (const q of ['Ile to jest 15 × 4?', 'Ile wynosi 45% z 120?', 'Ile to jest −3 + 8?', 'Ile wynosi 7! (silnia z 7)?', 'Oblicz: 12 · 3'])
  sprawdz(golyRachunek(q), `goły rachunek nierozpoznany: ${q}`);
for (const q of ['Ile wynosi pole kwadratu o boku 7 cm?', 'Ile wynosi suma kątów w trójkącie?', 'Ile to jest tuzin?', 'Ile województw ma Polska?'])
  sprawdz(!golyRachunek(q), `zwykłe pytanie wzięte za rachunek: ${q}`);

// Wymyślane zadania: 4 różne odpowiedzi, bez „undefined/NaN”, nigdy goły rachunek.
const pytania = new Set<string>();
for (const lv of [2, 3]) for (let i = 0; i < 4000; i++) {
  const z = zadanieLogiczne(lv, rng(i * 7919 + lv));
  const r2 = rachunek(lv, rng(i * 31 + lv));
  for (const q of [z, r2]) {
    const tekst = q.pytanie + ' ' + q.odpowiedzi.join(' | ');
    sprawdz(!/undefined|NaN|Infinity/.test(tekst), `zepsute zadanie: ${tekst}`);
    sprawdz(q.odpowiedzi.length >= 3 && new Set(q.odpowiedzi).size === q.odpowiedzi.length, `powtórzone odpowiedzi: ${tekst}`);
    sprawdz(!golyRachunek(q.pytanie) && !/^Ile to jest/.test(q.pytanie), `goły rachunek na poziomie ${lv}: ${q.pytanie}`);
  }
  pytania.add(z.pytanie);
}
sprawdz(pytania.size > 3000, `za mało różnych wymyślanych zadań: ${pytania.size}`);

// Wpisane zagadki: różne odpowiedzi, na poziomach 2–3 bez gołych działań.
for (const [lv, p] of POZIOMY.entries()) for (const z of p.zagadki) {
  sprawdz(new Set(z.odpowiedzi).size === z.odpowiedzi.length, `powtórzone odpowiedzi: ${z.pytanie}`);
  if (lv >= 2) sprawdz(!golyRachunek(z.pytanie), `goła zagadka: ${z.pytanie}`);
}
sprawdz(POZIOMY[2].zagadki.length >= 40 && POZIOMY[3].zagadki.length >= 40, 'za mało zagadek 12+/liceum');

// Szkoły: Normalny nigdy poniżej 2, Hardkor zawsze 3, gołe działania z serwera pominięte.
setServerQuizzes([
  [1, 2, 'matematyka', 'Ile to jest 13 × 12?', ['156', '146', '166', '136']],
  [2, 2, 'matematyka', 'Ile wynosi pole kwadratu o boku 7 cm?', ['49 cm²', '28 cm²', '14 cm²', '21 cm²']],
  [3, 0, 'matematyka', 'Ile to jest 5 + 3?', ['8', '7', '9', '6']],
]);
const lvl = new Map<string, number>();
for (const [lv, l] of QUIZY.entries()) for (const q of l) lvl.set(q.pytanie, lv);
const doPoziomu = (q: { pytanie: string; kategoria: string }) => lvl.get(q.pytanie);
for (const [nazwa, wiek, min] of [['Normalny', NORMALNY, 2], ['Hardkor', HARDKOR, 3]] as const) {
  for (const stars of [1, 2, 3]) for (let nth = 0; nth < 50; nth++) for (let dz = 0; dz < 6; dz++) {
    const q = schoolQuiz(`s${stars}`, `2026-12-${10 + dz}`, nth, wiek, 'PL', stars);
    sprawdz(!golyRachunek(q.pytanie), `${nazwa} ${stars}★: goły rachunek „${q.pytanie}”`);
    const l = doPoziomu(q);
    if (l !== undefined) sprawdz(l >= min, `${nazwa} ${stars}★: pytanie poziomu ${l} „${q.pytanie}”`);
  }
  // Zadania w misjach (bez gwiazdek).
  for (let nth = 0; nth < 30; nth++) {
    const q = schoolQuiz('etap:x', '2026-12-19', nth, wiek, 'PL');
    const l = doPoziomu(q);
    if (l !== undefined) sprawdz(l >= min, `${nazwa} misja: pytanie poziomu ${l}`);
    sprawdz(!golyRachunek(q.pytanie), `${nazwa} misja: goły rachunek „${q.pytanie}”`);
  }
}

// Kilka przykładów do obejrzenia.
for (const lv of [2, 3]) for (let i = 0; i < 6; i++) console.log(`  [${lv}]`, zadanieLogiczne(lv, rng(1000 + i * 17 + lv)).pytanie);
if (bledy) { console.log(`\n✗ ${bledy} błędów`); process.exit(1); }
console.log('\n✓ zagadki wg poziomów trudności w porządku');
