// Świat bez szwów (src/map/sektory.ts, właściciel 23.12.2026): ten sam kawałek ziemi oglądany z dwóch sąsiednich
// map świata (próbka Krakowa, linie 50,05° N i 19,95° E) ma te same kratki, sklepy, scenki, zajęte domy, drzewa i mgłę,
// a wnętrze sektora zostaje co do piksela takie jak dotąd. Uruchom: node scripts/tests/sektory.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PX_PER_M as M, type CityMap } from '../../src/map/CityMap';
import { useWorldSource, worldMap } from '../../src/map/world';
import { bezMapy, kluczKratki, kratkaW, kratki, kto, mapaZKlucza, naTeMape, przenies, sektorW, sektoryW, wlasciciel, calyUWlasciciela } from '../../src/map/sektory';
import { worldMapId } from '../../src/map/worldRules';
import { rozstawDrzewa, type SektorDrzew } from '../../src/map/drzewa09';
import { PlanerScenek } from '../../src/scenki/plan';
import { Przejecia, ustawDzienPrzejec } from '../../src/przejete';

globalThis.fetch = (() => Promise.reject(new Error('offline'))) as typeof fetch;
const dane = readFileSync('data/world-sample/krakow.pmtiles');
useWorldSource({ getKey: () => 'k', getBytes: async (o: number, n: number) => ({ data: dane.buffer.slice(dane.byteOffset + o, dane.byteOffset + o + n) as ArrayBuffer }) });
const ok = (s: string) => console.log('OK ', s);
const mapa = (lat: number, lon: number) => { const c = worldMap(lat, lon); c.terrain = null as never; return c; };
const box = (c: CityMap, lat: number, lon: number, r: number) => { const p = c.fromLatLon(lat, lon); return { x0: p.x - r, y0: p.y - r, x1: p.x + r, y1: p.y + r }; };
const blisko = (A: CityMap, a: { x: number; y: number }, B: CityMap, b: { x: number; y: number }, m = 1) => {
  const p = A.toLatLon(a.x, a.y), q = B.fromLatLon(p.lat, p.lon);
  return Math.hypot(q.x - b.x, q.y - b.y) <= m * M;
};

// ---------------------------------------------------------------- kratki
for (const [lat, lon] of [[50.05, 19.935], [50.05, 19.95], [0.05, -0.05], [-33.95, 18.45], [64.15, -21.95]]) {
  const maps = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => { const [, a, o] = /w:(.*),(.*)/.exec(worldMapId(lat + j * 0.01, lon + i * 0.01))!; return mapa(+a, +o); });
  for (const K of [14, 60, 200 * M, 1000 * M, 3000 * M]) {
    const r = Math.max(400, K * 1.6);
    const klucze = maps.map((c) => { const b = box(c, lat, lon, r); return new Map(kratki(c, K, b.x0, b.y0, b.x1, b.y1).map((q) => [`${q.id}|${q.kx},${q.ky}`, q])); });
    // Brzeg ramki może wypaść o ułamek inaczej, więc porównujemy kratki, których środek leży wyraźnie w środku.
    for (const [i, c] of maps.entries()) for (const [k, q] of klucze[i]) {
      const s = { x: (q.cx + 0.5) * K, y: (q.cy + 0.5) * K }, b = box(c, lat, lon, r - K);
      if (Math.hypot(s.x - c.fromLatLon(lat, lon).x, s.y - c.fromLatLon(lat, lon).y) > K / 50 && K < 1000) assert.equal(worldMapId(c.toLatLon(s.x, s.y).lat, c.toLatLon(s.x, s.y).lon), q.id, 'kratka należy do sektora swojego środka');
      const w = kto(c, K, q.cx, q.cy);
      assert.deepEqual([w.id, w.kx, w.ky], [q.id, q.kx, q.ky]);
      assert.equal(mapaZKlucza(c, kluczKratki(c, q)), q.id);
      assert.equal(bezMapy(kluczKratki(c, q)), `${q.kx},${q.ky}`);
      if (s.x < b.x0 || s.x > b.x1 || s.y < b.y0 || s.y > b.y1) continue;
      for (const [j, d] of maps.entries()) {
        const u = klucze[j].get(k);
        assert(u, `kratka ${k} (K ${K}) znana z mapy ${c.id}, brak na ${d.id}`);
        assert(blisko(c, { x: q.cx * K, y: q.cy * K }, d, { x: u.cx * K, y: u.cy * K }, 0.01));
      }
    }
  }
}
{
  const c = mapa(50.1, 19.9), K = 200 * M, b = { x0: -3000, y0: -2500, x1: 2700, y1: 3100 }, stare: string[] = [];
  for (let x = Math.floor(b.x0 / K); x <= Math.floor(b.x1 / K); x++) for (let y = Math.floor(b.y0 / K); y <= Math.floor(b.y1 / K); y++) stare.push(`${x},${y}`);
  assert.deepEqual(kratki(c, K, b.x0, b.y0, b.x1, b.y1).map((q) => `${q.cx},${q.cy}`), stare);
  assert(kratki(c, K, b.x0, b.y0, b.x1, b.y1).every((q) => q.id === c.id && q.kx === q.cx && q.ky === q.cy));
  // Punkt: zawsze dokładnie jedna kratka, ta sama z obu map; przeliczenia w obie strony bez straty.
  const d = mapa(50.0, 19.9);
  for (let i = 0; i < 400; i++) {
    const p = c.fromLatLon(50.05 + Math.sin(i) * 0.004, 19.9 + Math.cos(i * 7) * 0.04), q = przenies(c.id, d.id, p)!, z = przenies(d.id, c.id, q)!;
    assert(Math.hypot(z.x - p.x, z.y - p.y) < 1e-6);
    assert.equal(kratkaW(c, K, p.x, p.y).id + kluczKratki(c, kratkaW(c, K, p.x, p.y)).split('|').pop(), kratkaW(d, K, q.x, q.y).id + kluczKratki(d, kratkaW(d, K, q.x, q.y)).split('|').pop());
    assert.equal(wlasciciel(c, p.x, p.y).id, sektorW(d, q.x, q.y)!.id);
  }
  assert.equal(naTeMape(c, 'lublin', { x: 1, y: 1 }), null);
  assert.equal(naTeMape(c, 'w:10.0000,10.0000', { x: 1, y: 1 }), null);
  const s = c.fromLatLon(50.05, 19.9);
  assert(calyUWlasciciela(c, K, -1, -1, 0, 0, 100) && !calyUWlasciciela(c, 1000 * M, Math.floor(s.x / 1000 / M), Math.floor((s.y - 900) / 1000 / M), s.x, s.y - 50, 100));
}
ok('kratki: ten sam właściciel i numery z każdej mapy, wnętrze sektora bez zmian');

// ---------------------------------------------------------------- treść po obu stronach dwóch linii
ustawDzienPrzejec('2026-12-23');
for (const [opis, lat, lon, a, b] of [['N–S (50,05°)', 50.05, 19.937, [50.1, 19.9], [50.0, 19.9]], ['W–E (19,95°)', 50.062, 19.95, [50.1, 19.9], [50.1, 20.0]]] as const) {
  const mapy = [mapa(a[0], a[1]), mapa(b[0], b[1])], R = 3300 * M;
  await Promise.all(mapy.map((c) => { const p = c.fromLatLon(lat, lon); return c.ensure(p.x, p.y, R); }));
  const [A, B] = mapy;
  // Miejsca: ten sam sklep ma ten sam identyfikator (dzienne limity, misje).
  const blok = (c: CityMap, r: number) => { const q = box(c, lat, lon, r); return (p: { x: number; y: number }) => p.x > q.x0 && p.x < q.x1 && p.y > q.y0 && p.y < q.y1; };
  const wA = blok(A, 1000 * M), idB = new Map(B.places.map((p) => [p.id, p]));
  const moje = A.places.filter((p) => wA(p.door));
  const te = moje.filter((p) => idB.get(p.id)?.name === p.name);
  // Dwa miejsca w jednym budynku: zostaje to, którego kafelek przyszedł pierwszy (jak dotąd), stąd pojedyncze różnice.
  assert(moje.length > 50 && te.length >= moje.length * 0.98, `miejsca ${te.length}/${moje.length}`);
  assert(moje.some((p) => p.id.startsWith(A.id)) && moje.some((p) => p.id.startsWith(B.id)));
  for (const p of moje) { const w = wlasciciel(A, ...(Object.values(p.building ? { x: p.door.x, y: p.door.y } : p.door) as [number, number])); assert(p.id.startsWith('w:') && w.id.startsWith('w:')); }

  // Scenki: id, rodzaj i miejsce.
  const sc = mapy.map((c) => new PlanerScenek(c).w(box(c, lat, lon, 1300 * M)));
  const naB = new Map(sc[1].map((s) => [s.id, s]));
  const wsp = sc[0].filter((s) => wA(s));
  const zgodne = wsp.filter((s) => { const u = naB.get(s.id); return u && u.typ === s.typ && blisko(A, s, B, u, 2); });
  if (process.env.DIAG) for (const s of sc[0]) { const u = naB.get(s.id); console.log(s.id, s.typ, wA(s), u?.typ, u && blisko(A, s, B, u, 2)); }
  assert(wsp.length > 5 && new Set(wsp.map((s) => s.id.split(':scenka')[0])).size >= 2, 'scenki po obu stronach linii');
  assert(zgodne.length >= wsp.length * 0.8, `scenki ${zgodne.length}/${wsp.length}`);

  // Zajęte domy.
  const zaj = mapy.map((c) => new Przejecia(c).policz(box(c, lat, lon, 1300 * M))); // (dalej kratki czekają na kafle z brzegu wczytanego terenu)
  const klucz = (z: { b: { id: number }; frakcja: string }) => `${z.b.id}:${z.frakcja}`;
  const [zA, zB] = zaj.map((l) => new Set(l.map(klucz)));
  const wsz = [...zA].filter((k) => zB.has(k)).length;
  if (process.env.DIAG) for (const z of zaj.flat()) console.log(klucz(z), zA.has(klucz(z)), zB.has(klucz(z)), Math.round(z.b.x0), Math.round(z.b.y0));
  assert(zA.size >= 2 && wsz === zA.size && wsz === zB.size, `zajęte ${wsz}/${zA.size}/${zB.size}`);

  // Drzewa: łąka z parkiem bez przeszkód, więc każde drzewo musi się zgodzić (co do zaokrąglenia do piksela).
  const G = 2;
  const las = mapy.map((c) => {
    const q = box(c, lat, lon, 260);
    const x0 = Math.floor(q.x0 * G), y0 = Math.floor(q.y0 * G), w = Math.ceil(q.x1 * G) - x0;
    const sek: SektorDrzew[] = sektoryW(c, { x0: q.x0 - 9, y0: q.y0 - 9, x1: q.x1 + 9, y1: q.y1 + 9 }).map((s) => ({ x0: s.x0 * G, y0: s.y0 * G, x1: s.x1 * G, y1: s.y1 * G, ax: s.ax, bx: s.bx * G, ay: s.ay, by: s.by * G }));
    assert(sek.length === 2);
    const cale = rozstawDrzewa(x0, y0, w, w, () => 'las_lisciasty', 'umiarkowany', () => true, undefined, sek);
    // Szwy kawałków: dwie połówki dają razem dokładnie to samo co całość.
    const pol = w >> 1, osobno = [rozstawDrzewa(x0, y0, pol, w, () => 'las_lisciasty', 'umiarkowany', () => true, undefined, sek), rozstawDrzewa(x0 + pol, y0, w - pol, w, () => 'las_lisciasty', 'umiarkowany', () => true, undefined, sek)].flat();
    assert.deepEqual(new Set(osobno.map((t) => `${t.x},${t.y},${t.g},${t.w}`)), new Set(cale.map((t) => `${t.x},${t.y},${t.g},${t.w}`)));
    return cale;
  });
  let trafione = 0, razem = 0;
  const srodek = box(A, lat, lon, 240);
  for (const t of las[0]) {
    const p = { x: t.x / G, y: t.y / G };
    if (p.x < srodek.x0 || p.x > srodek.x1 || p.y < srodek.y0 || p.y > srodek.y1) continue;
    razem++;
    if (las[1].some((u) => u.g === t.g && u.w === t.w && !!u.c === !!t.c && blisko(A, p, B, { x: u.x / G, y: u.y / G }, 0.6))) trafione++;
  }
  assert(razem > 200 && trafione >= razem - 2, `drzewa ${trafione}/${razem}`);
  ok(`${opis}: miejsca ${te.length}/${moje.length}, scenki ${zgodne.length}/${wsp.length}, zajęte domy ${wsz}/${zA.size}, drzewa ${trafione}/${razem}`);
}
{
  // Oddawanie terenu daleko z tyłu i powrót: ten sam świat, ta sama pamięć, żadnych podwójnych rzeczy.
  const gc = (globalThis as { gc?: () => void }).gc!;
  const c = mapa(50.1, 19.9), p = c.fromLatLon(50.06, 19.94), kafle = () => (c as unknown as { loadedTiles: Set<number> }).loadedTiles.size;
  const q = box(c, 50.06, 19.94, 900 * M);
  const stan = () => {
    const z = c.query(q);
    const s = (l: Iterable<{ id: number }>) => [...l].map((x) => x.id).sort((a, b) => a - b).join();
    return { a: s(z.areas), l: s(z.lines), b: s(z.buildings), p: c.places.length, n: c.posts.length, r: c.serviceSites.length, w: c.surfaceAt(p.x, p.y), adr: c.addressed().length };
  };
  gc();
  const przed = process.memoryUsage().heapUsed;
  await c.ensure(p.x, p.y, 2500 * M);
  const s0 = stan(), n0 = kafle();
  gc();
  const m0 = process.memoryUsage().heapUsed - przed;
  assert.equal(c.zwolnij(p.x, p.y, 7000 * M), 0, 'blisko nic nie znika');
  const trzymany = [...c.query(q).buildings][5];
  const d = { x: p.x + 14000 * M, y: p.y };
  await c.ensure(d.x, d.y, 1500 * M);
  assert(c.zwolnij(d.x, d.y, 7000 * M, (b) => b === trzymany) >= n0);
  gc();
  const m1 = process.memoryUsage().heapUsed - przed;
  const pusto = c.query(q);
  assert(pusto.lines.length === 0 || [...pusto.lines].every((l) => l.id < 0));
  assert([...pusto.buildings].includes(trzymany) && c.places.length === s0.p);
  assert(!c.ready(q) && c.isBlocked(p.x, p.y));
  await c.ensure(p.x, p.y, 2500 * M);
  assert.deepEqual(stan(), s0);
  assert([...c.query(q).buildings].includes(trzymany));
  ok(`teren z tyłu: ${Math.round(m0 / 1e6)} MB na ${n0} kafli → ${Math.round(m1 / 1e6)} MB po odejściu, po powrocie to samo`);
}
