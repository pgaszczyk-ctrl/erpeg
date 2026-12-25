// Miejsca dla cudów stojących w świecie gry: na prawdziwej mapie (sieć), jak szuka ich wielkie-wodospady. Zob. teren.mjs.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ZIEMIA } from '../../src/map/flora';
import { CUDA } from '../../src/content/cudaSwiata';
import { W_TERENIE, glebokoscWTerenie, motywWTerenie } from '../../src/content/cudaWTerenie';
import { rysunekWTerenie } from './rysunek-terenu';
import { M, mapaSwiata } from '../tests/mapa-swiata';
ZIEMIA.zrodlo = async (k) => (existsSync(`public/ziemia/${k}.bin`) ? new Uint8Array(readFileSync(`public/ziemia/${k}.bin`)) : null);
const [cz, n, plik, tylko] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4], process.argv[5]?.split(',')];
const out: Record<string, unknown> = {};
for (const id of Object.keys(W_TERENIE).filter((i) => !tylko || tylko.includes(i)).filter((_, i) => i % n === cz)) {
  const q = W_TERENIE[id], c = CUDA.find((k) => k.id === id)!, [la, lo] = q.cel ?? [c.lat, c.lon], city = mapaSwiata(la, lo), p = city.fromLatLon(la, lo);
  await city.ensure(p.x, p.y, 420 * M);
  let w: number[] | null = null, opis = '';
  const probka = rysunekWTerenie(motywWTerenie(id), 60), bok = probka.w / probka.h;
  if (q.bud) {
    const bud = city.buildingsIn({ x0: p.x - q.bud * M, y0: p.y - q.bud * M, x1: p.x + q.bud * M, y1: p.y + q.bud * M }).filter((b) => Math.hypot((b.x0 + b.x1) / 2 - p.x, (b.y0 + b.y1) / 2 - p.y) < q.bud! * M && (b.x1 - b.x0) * (b.y1 - b.y0) > 60);
    if (bud.length) { const x0 = Math.min(...bud.map((b) => b.x0)), x1 = Math.max(...bud.map((b) => b.x1)), y1 = Math.max(...bud.map((b) => b.y1)), s = Math.round(Math.min(Math.max(x1 - x0, 60), 330, 300 * bok)), l = city.toLatLon((x0 + x1) / 2, y1); w = [l.lat, l.lon, s, Math.round(y1 - Math.min(...bud.map((b) => b.y0))), Math.round(x1 - x0)]; opis = `${bud.length} budynków, ${Math.round(x1 - x0)}×${Math.round(y1 - Math.min(...bud.map((b) => b.y0)))} px`; }
  }
  if (!w) {
    // Wolne miejsce najbliżej punktu, najchętniej na północ od niego: bohater przychodzi na punkt i patrzy w górę ekranu.
    const s = Math.min(q.szer ?? 120, 300 * bok), g = glebokoscWTerenie(id, s), hw = s * 0.46; let naj = 1e9;
    const zle = (x: number, y: number) => {
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 3; j++) {
        const a = x - hw + (2 * hw * i) / 8, b = y - g * j / 3, mokro = city.waterDepth(a, b, 0, true) > 0 || city.areaKindsAt(a, b).includes('water');
        if (city.buildingAt(a, b) || (q.woda ? !mokro : mokro)) return true;
      }
      const L = [...city.query({ x0: x - hw, y0: y - g, x1: x + hw, y1: y + 3 }).lines];
      return L.some((l) => !/^(path|steps|track|pedestrian)$/.test(l.kind) && l.pts.some((_, i) => i % 2 === 0 && l.pts[i] > x - hw && l.pts[i] < x + hw && l.pts[i + 1] > y - g && l.pts[i + 1] < y + 3));
    };
    for (let r = q.cel ? 0 : 12; r <= 260 * M && naj > 1e8; r += 8) for (let k = 0; k < 24; k++) {
      const a = k / 24 * 2 * Math.PI, x = p.x + Math.sin(a) * r, y = p.y - Math.cos(a) * r, kara = r * (1 + (1 - Math.cos(a)) * 0.25);
      if (kara < naj && !zle(x, y)) { naj = kara; const l = city.toLatLon(x, y); w = [l.lat, l.lon, Math.round(s)]; opis = `wolne ${Math.round(r / M)} m`; }
    }
  }
  if (w) out[id] = [+w[0].toFixed(6), +w[1].toFixed(6), ...w.slice(2)];
  console.log(id.padEnd(16), w ? `${w[2]} px, ${opis}` : 'BRAK MIEJSCA');
}
writeFileSync(plik, JSON.stringify(out));
