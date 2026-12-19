// EXP-LORE S02 • kontrola przypisania środowisk (bez sieci): node scripts/tests/srodowisko.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wybierzSerwer } from '../srodowisko.mjs';

const dzis = JSON.parse(readFileSync(new URL('../../config/srodowiska.json', import.meta.url)));
const P = { url: 'https://aaaaaaaaaaaaaaaaaaaa.supabase.co', klucz: 'sb_publishable_PRODPRODPROD1' };
const T = { url: 'https://bbbbbbbbbbbbbbbbbbbb.supabase.co', klucz: 'sb_publishable_TESTTESTTEST1' };
const osobno = { wspolnaBaza: false, prod: P, test: T };
const stop = (cfg, env, wzor) => assert.throws(() => wybierzSerwer(cfg, env), wzor);
let n = 0; const ok = (f) => { f(); n++; };

// Dzisiejsza konfiguracja: oba buildy działają (wspólna baza), wynik oznaczony.
ok(() => assert.equal(wybierzSerwer(dzis, {}).srodowisko, 'prod'));
ok(() => assert.equal(wybierzSerwer(dzis, { VITE_TEST: '1' }).srodowisko, 'test'));
ok(() => assert.equal(wybierzSerwer(dzis, {}).wspolnaBaza, true));
// Rozdzielone bazy: każdy build dostaje swoją.
ok(() => assert.equal(wybierzSerwer(osobno, {}).url, P.url));
ok(() => assert.equal(wybierzSerwer(osobno, { VITE_TEST: '1' }).url, T.url));
// Pomylenie środowisk zatrzymuje build.
ok(() => stop(osobno, { VITE_TEST: '1', VITE_SERWER_URL: P.url }, /TEST wskazuje bazę PROD/));
ok(() => stop(osobno, { VITE_SERWER_URL: T.url }, /PROD wskazuje bazę TEST/));
ok(() => stop(osobno, { VITE_TEST: '1', VITE_SRODOWISKO: 'prod' }, /VITE_SRODOWISKO=prod/));
ok(() => stop(osobno, { VITE_SRODOWISKO: 'test' }, /VITE_SRODOWISKO=test/));
ok(() => stop(osobno, { VITE_TEST: '1', VITE_SERWER_KLUCZ: P.klucz }, /nie jest przypisany/));
ok(() => stop({ ...osobno, test: P }, { VITE_TEST: '1' }, /ten sam projekt/));
ok(() => stop(osobno, { VITE_SERWER_URL: 'https://cccccccccccccccccccc.supabase.co' }, /nie jest przypisany/));
// Klucz sekretny nigdy do przeglądarki.
ok(() => stop({ ...osobno, prod: { ...P, klucz: 'sb_secret_abcdefghijklmnop' } }, {}, /publikowalny/));
ok(() => stop(osobno, { VITE_SERWER_KLUCZ: 'eyJhbGciOiJIUzI1NiJ9.service_role' }, /publikowalny/));
// Braki w konfiguracji.
ok(() => stop({ wspolnaBaza: false, prod: P }, {}, /'test'/));
ok(() => stop({ ...osobno, prod: { ...P, url: 'http://evil.example' } }, {}, /'prod'/));
console.log(`PASS: ${n} sprawdzeń przypisania środowisk`);
