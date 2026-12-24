// Cuda świata: poprawność listy, a z argumentem k/n także prawdziwa mapa gry (część k z n). node scripts/tests/cuda-swiata.mjs
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { CUDA, RODZAJE_CUDOW, cudaPrzy, flagaCudu, ileCudow, odleglosc, zdobyty } from '../../src/content/cudaSwiata';
import { wMiejscuPamieci } from '../../src/content/miejscaPamieci';

assert.equal(new Set(CUDA.map((c) => c.id)).size, CUDA.length, 'id się nie powtarzają');
for (const c of CUDA) {
  assert(/^[a-z]+$/.test(c.id), c.id);
  assert(c.rodzaj in RODZAJE_CUDOW && /^[A-Z]{2}$/.test(c.kraj), c.id);
  assert(c.nazwa.pl && c.nazwa.en && c.opis.pl.endsWith('.') && c.opis.en.endsWith('.'), `${c.id}: teksty`);
  assert(Math.abs(c.lat) < 80 && Math.abs(c.lon) <= 180 && c.zasiegM >= 300 && c.zasiegM <= 10000, c.id);
  assert(!wMiejscuPamieci(c.lat, c.lon), `${c.id}: nie w miejscu pamięci`);
  assert(cudaPrzy(c.lat, c.lon).includes(c), c.id);
}
assert.deepEqual(cudaPrzy(51.2478, 22.5679), [], 'Lublin nie ma cudu przypadkiem');
assert(Math.abs(odleglosc(52.2297, 21.0122, 50.0647, 19.945) - 252000) < 2000);
assert(zdobyty({ [flagaCudu('angel')]: 5 }, 'angel') && !zdobyty({}, 'angel') && ileCudow({ [flagaCudu('angel')]: 5, 'cud:nieistnieje': 1 }) === 1);
const ile: Record<string, number> = {};
for (const c of CUDA) ile[c.rodzaj] = (ile[c.rodzaj] ?? 0) + 1;
if (!process.argv[2]) console.log(CUDA.length, 'cudów w', new Set(CUDA.map((c) => c.kraj)).size, 'krajach', ile);

if (process.env.SPIS && !process.argv[2]) {
  const kraje = new Intl.DisplayNames(['pl'], { type: 'region' });
  const md = [`# Cuda świata – ${CUDA.length} miejsc do zdobycia`, '',
    'Każde miejsce to osobne osiągnięcie: wystarczy dojść w jego pobliże, nagroda to 300 punktów doświadczenia. Spis powstaje z `src/content/cudaSwiata.ts` (`SPIS=1 node scripts/tests/cuda-swiata.mjs`), nie poprawiać go ręcznie.',
    'Kolumna „z ilu metrów” mówi, jak blisko trzeba podejść. Miejsca święte i zamknięte liczą się z punktu widokowego. Link pokazuje dokładny punkt.', ''];
  for (const [rodzaj, r] of Object.entries(RODZAJE_CUDOW)) {
    const l = CUDA.filter((c) => c.rodzaj === rodzaj);
    md.push(`## ${r.ikona} ${r.nazwa.pl} (${l.length})`, '', '| Miejsce | Kraj | Opis w grze | Z ilu metrów | Mapa |', '|---|---|---|---|---|',
      ...l.map((c) => `| ${c.nazwa.pl} | ${kraje.of(c.kraj)} | ${c.opis.pl} | ${c.zasiegM} | [punkt](https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lon}#map=14/${c.lat}/${c.lon}) |`), '');
  }
  writeFileSync('docs/cuda-swiata.md', md.join('\n'));
}

if (process.argv[2]) {
  const { mapaSwiata, M } = await import('./mapa-swiata');
  const { stanPrzy } = await import('../../src/teleport');
  const { kafelSwiata } = await import('../../src/map/world');
  const { krajWPunkcie } = await import('../../src/kraj');
  const [k, n] = process.argv[2].split('/').map(Number), tylko = process.argv[4]?.split(',');
  const prosto = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/ð/g, 'd').toLowerCase();
  const POMIN = /^(mount|lake|falls?|cave|caves|national|park|wodospad|wodospady|jezioro|jaskinia|jaskinie|kanion|canyon|gora|gory|valley|dolina|wawoz|gorge|the|las|forest|waterfalls?|beach|river|zamek|castle|stone|bridge|glacier|lodowiec|crater|krater|volcano|desert|wielki|great)$/;
  const out: object[] = [];
  const robione = CUDA.filter((c, i) => tylko ? tylko.includes(c.id) : i % n === k);
  for (const c of robione) {
    const r = Math.min(c.zasiegM, 1500), city = mapaSwiata(c.lat, c.lon), p = city.fromLatLon(c.lat, c.lon);
    try {
      await city.ensure(p.x, p.y, (r + 450) * M);
      const w = stanPrzy(city, p.x, p.y, r);
      const m = w ? Math.round(Math.hypot(w.x - p.x, w.y - p.y) / M) : null;
      const slowa = [...new Set(prosto(`${c.nazwa.pl} ${c.nazwa.en}`).split(/[^a-z0-9]+/).filter((s) => s.length > 3 && !POMIN.test(s)))];
      const nn = 2 ** 14, tx = Math.floor((c.lon + 180) / 360 * nn), ty = Math.floor((1 - Math.asinh(Math.tan(c.lat * Math.PI / 180)) / Math.PI) / 2 * nn);
      const nazwy: { d: number; n: string; t: boolean }[] = [];
      for (const [dx, dy] of [0, 1, -1].flatMap((a) => [0, 1, -1].map((b) => [a, b]))) {
        const v = await kafelSwiata(14, tx + dx, ty + dy);
        for (const l of ['pois', 'places', 'water', 'landuse', 'physical_line']) for (let i = 0; i < (v?.layers[l]?.length ?? 0); i++) {
          const f = v!.layers[l].feature(i), wszystkie = [f.properties['name:pl'], f.properties['name:en'], f.properties.name].filter(Boolean).map(String);
          if (!wszystkie.length) continue;
          const g = f.loadGeometry()[0][0], lo = (tx + dx + g.x / f.extent) / nn * 360 - 180, la = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + dy + g.y / f.extent) / nn))) * 180 / Math.PI;
          const t = prosto(wszystkie.join(' '));
          nazwy.push({ d: Math.round(odleglosc(c.lat, c.lon, la, lo)), n: `${wszystkie[0]}[${f.properties.kind}]`, t: slowa.some((s) => t.includes(s)) });
        }
      }
      nazwy.sort((a, b) => a.d - b.d);
      const traf = nazwy.find((x) => x.t);
      out.push({ id: c.id, stanieM: m, wys: w ? Math.round(city.terrain!.heightAt(w.x, w.y)) : null, kraj: krajWPunkcie(c.lat, c.lon), oczek: c.kraj, zasieg: c.zasiegM, traf: traf ? `${traf.d} m ${traf.n}` : null, obok: traf ? undefined : nazwy.slice(0, 6).map((x) => `${x.d} ${x.n}`) });
    } catch (e) { out.push({ id: c.id, blad: String(e) }); }
    writeFileSync(process.argv[3], JSON.stringify(out, null, 0));
  }
}
console.log('PASS');
