// Kamień teleportacji bez przeglądarki (scripts/tests/teleport.ts, rolldown z node_modules), na próbkach mapy świata.
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(mkdtempSync(join(tmpdir(), 'teleport-')), 'test.mjs');
execFileSync('npx', ['rolldown', 'scripts/tests/teleport.ts', '--file', out, '--format', 'esm', '--platform', 'node'], { stdio: ['ignore', 'ignore', 'inherit'] });
// nazwa|współrzędne|najdalej km
const PROBKI = {
  szczecin: ['Bałtyk 60 km od brzegu|54.75, 15.6|75', 'Zalew Szczeciński, woda|53.78, 14.45|15', 'Szczecin, dom|53.4289, 14.5530|0.3', 'Jezioro Dąbie|53.45, 14.68|8'],
  krakow: ['Wisła pod Wawelem|50.0535, 19.9310|0.3', 'Sukiennice, środek budynku|50.0617, 19.9373|0.2', 'Rynek|50.0610, 19.9360|0.1'],
  zakopane: ['Morskie Oko, środek|49.1975, 20.0700|2', 'Giewont|49.2508, 19.9342|0.5'],
  singapur: ['Cieśnina Singapurska|1.22, 103.85|12'],
};
// SWIAT=1: the live world map instead of the samples.
const SWIAT = 'https://pub-e885d1b5314941a1bc22df18bed8e25d.r2.dev/world-20261103.pmtiles';
const swiat = [
  'Środek Atlantyku|30, -40|2500', 'Point Nemo|-48.8767, -123.3933|2800', 'Pacyfik przy linii zmiany daty|5, 179.9|1500', 'Bałtyk|54.75, 15.6|75',
  'Zalew Szczeciński|53.78, 14.45|8', 'Jezioro Wiktorii|-1.0, 33.0|60', 'Morskie Oko|49.1975, 20.0700|1', 'Wisła pod Wawelem|50.0535, 19.9310|0.3',
  'Sahara|23.5, 10.0|5', 'Grenlandia, lodowiec|72, -40|900', 'Antarktyda|-80, 0|3000', 'Biegun północny|90, 0|1200', 'Mount Everest|27.9881, 86.9250|10',
  'Nowy Jork, Central Park|40.7812, -73.9665|0.5', 'Tokio, wieżowiec|35.6896, 139.6921|0.3', 'Wenecja, laguna|45.42, 12.30|5', 'Sydney, zatoka|-33.8523, 151.2200|1', 'Maracaibo|10.65, -71.60|0.5',
];
if (process.env.SWIAT) { for (const k of Object.keys(PROBKI)) delete PROBKI[k]; PROBKI.swiat = swiat; }
let zle = 0;
await Promise.all(Object.entries(PROBKI).map(([p, punkty]) => new Promise(ok => execFile('node', [out, process.env.SWIAT ? SWIAT : `data/world-sample/${p}.pmtiles`, ...punkty], (e, o, s) => {
  console.log(`== ${p}\n${o}${e ? s.split('\n').filter(l => !/Warning|trace-warn/.test(l)).slice(0, 12).join('\n') : ''}`); if (e) zle++; ok();
}))));
process.exit(zle ? 1 : 0);
