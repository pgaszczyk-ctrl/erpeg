// Wielkie wodospady: lista i rysunek, a z argumentem k/n miejsce na prawdziwej mapie gry (sieć). node scripts/tests/wielkie-wodospady.mjs
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { CUDA, odleglosc } from '../../src/content/cudaSwiata';
import { WIELKIE_WODOSPADY, opisRysunku, postaciWysokosci, stopaWodospadu, wymiaryWodospadu } from '../../src/content/wielkieWodospady';
import { KLATEK_WODY, rysujWodospad } from '../../src/gen/wodospad';
import records from '../../src/map/wodospady.json';

const lista = CUDA.filter((c) => c.rodzaj === 'wodospad');
assert.deepEqual(Object.keys(WIELKIE_WODOSPADY).sort(), lista.map((c) => c.id).sort(), 'każdy wodospad z listy cudów ma rysunek');
if (!process.argv[2]) {
  assert(postaciWysokosci(979) > 27 && postaciWysokosci(979) < 29);
  for (const id of ['angel', 'niagara', 'bangioc', 'kamienczyk']) {
    const o = opisRysunku(id), a = rysujWodospad(o), b = rysujWodospad(o);
    assert.deepEqual([...a.sciana.px.subarray(0, 90000)], [...b.sciana.px.subarray(0, 90000)], 'zawsze ten sam');
    assert.equal(a.woda.length, KLATEK_WODY);
    assert(a.sciana.w <= 2048 && a.sciana.h <= 2048, `${id}: mieści się w teksturze`);
    const mokre = a.woda.map((k) => k.px.reduce((n, c) => n + (c ? 1 : 0), 0));
    assert(Math.max(...mokre) / Math.min(...mokre) < 1.1, `${id}: klatki o podobnej ilości wody`);
  }
  const brak = lista.filter((c) => !stopaWodospadu(c.id)).map((c) => c.id);
  for (const c of lista) { const s = stopaWodospadu(c.id); if (s) assert(odleglosc(c.lat, c.lon, s[0], s[1]) <= c.zasiegM, `${c.id}: w zasięgu cudu`); }
  console.log(`PASS: ${lista.length} wodospadów, bez miejsca na mapie: ${brak.join(', ') || 'żaden'}`);
} else {
  const { mapaSwiata, M } = await import('./mapa-swiata');
  const { stanPrzy } = await import('../../src/teleport');
  const [k, n] = process.argv[2].split('/').map(Number), tylko = process.argv[4]?.split(',');
  const DROGI = new Set(['major', 'medium', 'minor', 'service', 'track', 'path', 'pedestrian', 'steps', 'rail', 'tram']);
  const out: object[] = [];
  for (const c of lista.filter((c, i) => (tylko ? tylko.includes(c.id) : i % n === k))) {
    try {
      const city = mapaSwiata(c.lat, c.lon), p0 = city.fromLatLon(c.lat, c.lon), R = Math.min(c.zasiegM, 1300);
      await city.ensure(p0.x, p0.y, (R + 350) * M);
      // Prawdziwy wodospad: najbliższy wpis z OSM/GeoNames, inaczej punkt cudu.
      let cel = p0, bd = 900;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const d = (records as unknown as Record<string, number[]>)[(Math.floor(c.lat) + i) * 360 + Math.floor(c.lon) + j] ?? [];
        for (let q = 0; q < d.length; q += 3) { const o = odleglosc(c.lat, c.lon, d[q], d[q + 1]); if (o < bd) { bd = o; cel = city.fromLatLon(d[q], d[q + 1]); } }
      }
      assert(stanPrzy(city, p0.x, p0.y, R), 'nie ma gdzie stanąć');
      // Zalew od każdego miejsca, z którego da się odejść dalej niż 400 m (dolina i płaskowyż bywają osobno): siatka 8 px.
      const K = 8, zas = (R + 250) * M, osiag = new Set<string>(), kol: [number, number][] = [];
      const zalej = (sx: number, sy: number) => {
        if (osiag.has(`${sx},${sy}`)) return;
        osiag.add(`${sx},${sy}`); let q = kol.push([sx, sy]) - 1;
        for (; q < kol.length && kol.length < 200000; q++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a: [number, number] = [kol[q][0] + dx, kol[q][1] + dy], kk = `${a}`;
          if (osiag.has(kk) || Math.hypot(a[0] * K - p0.x, a[1] * K - p0.y) > zas || !city.isFree(a[0] * K, a[1] * K, 5, 5)) continue;
          osiag.add(kk); kol.push(a);
        }
      };
      for (let y = -zas; y <= zas; y += 96) for (let x = -zas; x <= zas; x += 96) {
        const sx = Math.round((p0.x + x) / K), sy = Math.round((p0.y + y) / K);
        if (Math.hypot(x, y) < zas - 60 && !osiag.has(`${sx},${sy}`) && city.isFree(sx * K, sy * K, 5, 5) && city.reachesFar(sx * K, sy * K, 400)) zalej(sx, sy);
      }
      // Ściana stoi u stóp wodospadu, nie na górze: przy wysokich liczy się niska część okolicy.
      const wysW = (x: number, y: number) => city.terrain!.heightAt(x, y), wys = kol.filter((_, i) => i % 7 === 0).map((q) => wysW(q[0] * K, q[1] * K)).sort((x, y) => x - y);
      const nisko = wys[Math.floor(wys.length * 0.02)], wysoko = wys[Math.floor(wys.length * 0.98)];
      const prog = WIELKIE_WODOSPADY[c.id].m >= 100 && wysoko - nisko > 80 ? nisko + (wysoko - nisko) * 0.4 : Infinity;
      const w = wymiaryWodospadu(c.id), A = w.szer / 2;
      const dobre = (x: number, y: number) => {
        // Podstawa ściany i jeziorko: bez domów, dróg i ścieżek; przed nimi polana, do której bohater dojdzie.
        if (city.query({ x0: x - A, y0: y - 30, x1: x + A, y1: y + w.przodem }).buildings.length) return -1;
        for (let i = -4; i <= 4; i++) for (const dy of [-6, 3]) if (city.query({ x0: x + (i * A) / 4 - 12, y0: y + dy - 6, x1: x + (i * A) / 4 + 12, y1: y + dy + 6 }).lines.some((l) => DROGI.has(l.kind) && przecina(l.pts, x - A, x + A, y - 8, y + 5))) return -1;
        // Boki ściany wysuwają się do przodu po łuku (gen/wodospad.ts wysuniecie): pod nimi też żadnej drogi.
        for (const u of [0.45, 0.6, 0.75, 0.9]) for (const s of [-1, 1]) { const X = x + s * u * A, Y = y + w.kraw(u * A); if (city.query({ x0: X - 14, y0: Y - 14, x1: X + 14, y1: Y + 16 }).lines.some((l) => DROGI.has(l.kind) && przecina(l.pts, X - 12, X + 12, Y - 8, Y + 12))) return -1; }
        let widzi = 0;
        for (const [dx, dy] of [[0, 1], [-0.4, 1], [0.4, 1], [0, 1.5], [0, 2.2], [-0.25, 0.8], [0.25, 0.8]]) if (osiag.has(`${Math.round((x + dx * Math.min(A, 90)) / K)},${Math.round((y + dy * w.przodem) / K)}`)) widzi++;
        return widzi;
      };
      const wynik: { x: number; y: number; koszt: number; d: number; widzi: number }[] = [];
      // Druga i trzecia próba (gdy ciasno): bez progu wysokości, potem z węższym widokiem.
      for (const [minWidzi, granica] of [[3, prog], [3, Infinity], [1, Infinity]] as const) {
      if (wynik.length) break;
      let naj: { x: number; y: number; koszt: number; d: number; widzi: number } | null = null;
      for (let d = 0; d <= R * M; d += 7) {
        if (naj && d > naj.koszt) break;
        const ile = Math.max(1, Math.ceil((2 * Math.PI * d) / 14));
        for (let i = 0; i < ile; i++) {
          const x = Math.round(cel.x + Math.cos((i / ile) * 2 * Math.PI) * d), y = Math.round(cel.y + Math.sin((i / ile) * 2 * Math.PI) * d);
          const odCudu = Math.hypot(x - p0.x, y - p0.y);
          if (odCudu > (c.zasiegM - 60) * M) continue;
          const widzi = dobre(x, y);
          if (widzi < minWidzi || wysW(x, y + 20) > granica) continue;
          const koszt = d + (7 - widzi) * 14;
          if (!naj || koszt < naj.koszt) naj = { x, y, koszt, d: Math.round(d / M), widzi };
        }
      }
      if (naj) wynik.push(naj);
      }
      const naj = wynik[0];
      if (!naj) out.push({ id: c.id, brak: true, osiag: osiag.size });
      else { const ll = city.toLatLon(naj.x, naj.y); out.push({ id: c.id, stopa: [+ll.lat.toFixed(6), +ll.lon.toFixed(6)], odPrawdziwego: naj.d, wysStopy: Math.round(city.terrain!.heightAt(naj.x, naj.y + 20)), wysOkolicy: [Math.round(nisko), Math.round(wysoko)], widzi: naj.widzi, osiag: osiag.size }); }
    } catch (e) { out.push({ id: c.id, blad: String(e).slice(0, 200) }); }
    writeFileSync(process.argv[3], JSON.stringify(out));
  }
}
function przecina(pts: number[], x0: number, x1: number, y0: number, y1: number) {
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const n = Math.max(1, Math.ceil(Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]) / 3));
    for (let j = 0; j <= n; j++) { const x = pts[i] + ((pts[i + 2] - pts[i]) * j) / n, y = pts[i + 1] + ((pts[i + 3] - pts[i + 1]) * j) / n; if (x > x0 && x < x1 && y > y0 && y < y1) return true; }
  }
  return false;
}
