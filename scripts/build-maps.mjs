// Builds every game map: Lublin (public/map/lublin.json) and, when the
// region data is there (data/towns.json from scripts/fetch-towns.sh), a small
// map for each town by a railway station (public/map/towns/<id>.json), plus
// public/map/world.json: the towns, their stations and the train links the
// coachmen use. Each map is rebuilt only when its data or the script changed.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import {readSpans, regional} from './levels.mjs';
import { CityMap } from '../src/map/CityMap.ts';
import { odkrycia } from './tablice/odkrycia.mjs';
import { cpus } from 'node:os';

const run = (args) =>
  new Promise((ok, no) => {
    const p = spawn(process.execPath, ['scripts/build-map.mjs', ...args], { stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.on('close', (code) => (code === 0 ? ok(out) : no(new Error(`build-map ${args.join(' ')} failed (${code})`))));
  });

// Lublin: the whole map, then cut into an index and 1 km tiles for the game.
process.stdout.write(await run(['--out', '.cache/lublin-full.json']));
// Separate, unmerged architecture source for the anonymous /test2/ renderer.
await new Promise((ok, no) => {
  const p = spawn(process.execPath, ['scripts/architecture/build-data.mjs'], { stdio: 'inherit' });
  p.on('close', (code) => code === 0 ? ok() : no(new Error(`architecture data failed (${code})`)));
});
await new Promise((ok, no) => {
  const p = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', 'scripts/split-map.mjs'], { stdio: 'inherit' });
  p.on('close', (code) => (code === 0 ? ok() : no(new Error(`split-map failed (${code})`))));
});

await new Promise((ok, no) => {
  const p = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', 'scripts/architecture/build-locator.mjs'], { stdio: 'inherit' });
  p.on('close', code => code === 0 ? ok() : no(new Error(`Lublin locator failed (${code})`)));
});

mkdirSync('public/map', { recursive: true });
const levels=regional();
if (!existsSync('data/towns.json')) {
  writeFileSync('public/map/world.json', JSON.stringify({ lublin: [], towns: [], edges: [], levels }));
  console.log('towns: no region data yet (run the "Fetch Lublin map data" workflow)');
  process.exit(0);
}

const plan = JSON.parse(readFileSync('data/towns.json', 'utf8'));
const towns = plan.towns.filter((t) => existsSync(`data/towns/${t.id}.geojsonseq.gz`));
let next = 0;
let built = 0;
const worker = async () => {
  while (next < towns.length) {
    const t = towns[next++];
    const out = await run(['--src', `data/towns/${t.id}.geojsonseq.gz`, '--out', `public/map/towns/${t.id}.json`, '--bbox', t.bbox.join(',')]);
    if (!out.includes('up to date')) built++;
    const path = `public/map/towns/${t.id}.json`;
    const raw = JSON.parse(readFileSync(path,'utf8'));
    const entries = odkrycia(new CityMap({...raw,odkryciaPx:[]},t.id));
    const spans=readSpans(`data/towns/${t.id}.geojsonseq.gz`);
    if(JSON.stringify(raw.odkryciaPx)!==JSON.stringify(entries)||JSON.stringify(raw.spans)!==JSON.stringify(spans))
      writeFileSync(path,JSON.stringify({...raw,odkryciaPx:entries,spans}));
  }
};
// A full Lublin rebuild and concurrent test clients can share one machine.
const requested = Number(process.env.MAP_WORKERS);
const workers = Math.max(1, Math.min(cpus().length, Number.isSafeInteger(requested) && requested > 0 ? requested : Infinity));
await Promise.all(Array.from({ length: workers }, worker));
console.log(`towns: ${towns.length} town maps (${built} rebuilt)`);

const rail = existsSync('data/rail.json') ? JSON.parse(readFileSync('data/rail.json', 'utf8')) : { edges: [] };
writeFileSync('public/map/world.json', JSON.stringify({
  lublin: plan.lublin, levels,
  towns: towns.map(({ id, name, stations, bbox }) => ({ id, name, stations, bbox })),
  edges: rail.edges,
}));
