// Wypala duże cuda na mapę gry: node scripts/widoki/teren.mjs [id…]
import { writeFileSync } from 'node:fs';
import { PAS, zapiszCud } from '../../../src/gen/cudBin';
import { NA_MAPIE } from './budowle';
import { CUD, srodek } from './miejsca';
import { podstawa, rzut } from './rzut';
const M = 1.92, id = process.argv[2], t0 = Date.now(), md = NA_MAPIE[id](); md.cz = md.cz.filter((c) => !c.widok); const P = md.ppm ?? 3.84, r = rzut(md), H = Math.min(md.szczyt ?? 1e9, Math.max(...md.cz.map((c) => c.box[4])));
const J = P / 2, pas = (v: number) => Math.floor(v / 2 / PAS); let p0 = 1e9; for (const v of r.gdzie) if (v !== -32768) p0 = Math.min(p0, pas(v));
const pasy = new Uint8Array(r.o.w * r.o.h); for (let i = 0; i < pasy.length; i++) if (r.gdzie[i] !== -32768) pasy[i] = Math.min(255, pas(r.gdzie[i]) - p0 + 1);
// Siatka kolizji co 4 px mapy → prostokąty: najpierw w poziomie, potem jednakowe w pionie razem.
const kr = 4 / J, b = podstawa(md, kr), bloki: number[] = [], otw = new Map<string, number>();
for (let j = 0; j < b.h; j++) { const teraz = new Map<string, number>(); for (let i = 0; i < b.w; i++) if (b.t[j * b.w + i]) { let k = i; while (k + 1 < b.w && b.t[j * b.w + k + 1]) k++; const q = `${i}:${k}`, w = otw.get(q); if (w !== undefined) { bloki[w + 3] += 4; teraz.set(q, w); } else { teraz.set(q, bloki.length); bloki.push((b.x0 + i) * 4, (b.z0 + j) * 4, (b.x0 + k + 1) * 4, (b.z0 + j + 1) * 4); } i = k; } otw.clear(); for (const [q, w] of teraz) otw.set(q, w); }
const strefa = (md.strefa ?? []).map((g) => g.flatMap(([x, z]) => [Math.round(x * M * 10) / 10, Math.round(z * M * 10) / 10]));
// Otoczka: strefa albo to, co stoi na ziemi, odsunięta o 5 px.
const pt: [number, number][] = []; for (let i = 0; i < bloki.length; i += 4) pt.push([bloki[i], bloki[i + 1]], [bloki[i + 2], bloki[i + 1]], [bloki[i], bloki[i + 3]], [bloki[i + 2], bloki[i + 3]]); for (const s of strefa) for (let i = 0; i < s.length; i += 2) pt.push([s[i], s[i + 1]]);
pt.sort((a, c) => a[0] - c[0] || a[1] - c[1]); const pol = (L: [number, number][]) => { const o: [number, number][] = []; for (const p of L) { while (o.length > 1) { const [a, c] = o.slice(-2); if ((c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0]) <= 0) o.pop(); else break; } o.push(p); } o.pop(); return o; };
const ot = [...pol(pt), ...pol([...pt].reverse())], sx = ot.reduce((a, q) => a + q[0], 0) / ot.length, sy = ot.reduce((a, q) => a + q[1], 0) / ot.length, otoczka = ot.flatMap(([x, y]) => { const l = Math.hypot(x - sx, y - sy) || 1; return [Math.round(x + (x - sx) / l * 5), Math.round(y + (y - sy) / l * 5)]; });
let chmura: [number, number, number] | undefined; if (md.chmury) { let a = 1e9, c = -1e9; const y = md.chmury; for (let j = 0; j < r.o.h; j++) for (let i = 0; i < r.o.w; i++) if (r.gdzie[j * r.o.w + i] !== -32768 && Math.abs(r.gdzie[j * r.o.w + i] - (j + r.y0) - y * P) < 3) { a = Math.min(a, i + r.x0); c = Math.max(c, i + r.x0); } chmura = [Math.round((a + c) / 4 - 0.35 * 6 * J), Math.round(-(y + 6) * J), Math.round((c - a) / 2)]; }
const buf = zapiszCud({ opis: { x0: r.x0 / 2, y0: r.y0 / 2, cx0: r.cx0 / 2, cy0: r.cy0 / 2, cw: r.cw, ch: r.ch, pas0: p0, bloki, strefa, otoczka, chmura, wys: Math.round(H * J) }, o: r.o, pasy, cien: r.cien });
writeFileSync(`public/widoki/teren/${id}.bin`, buf);
// Miejsce do src/content/cudaWTerenie.json: granice podstawy i zastępowane obrysy (uproszczone, bez leżących w innych).
const uprosc = (P: number[], e: number): number[] => { const n = P.length / 2, zost = new Uint8Array(n); const dp = (a: number, c: number) => { let m = 0, k = -1; const x = P[2 * a], y = P[2 * a + 1], dx = P[2 * c] - x, dy = P[2 * c + 1] - y, L = Math.hypot(dx, dy); for (let i = a + 1; i < c; i++) { const d = L ? Math.abs((P[2 * i] - x) * dy - (P[2 * i + 1] - y) * dx) / L : Math.hypot(P[2 * i] - x, P[2 * i + 1] - y); if (d > m) { m = d; k = i; } } if (m > e) { zost[k] = 1; dp(a, k); dp(k, c); } }; zost[0] = zost[n - 1] = 1; dp(0, n - 1); return P.filter((_, i) => zost[i >> 1]).map(Math.round); };
const wsp = (a: number[], x: number, y: number) => { let w = false; for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) if (a[i + 1] > y !== a[j + 1] > y && x < (a[j] - a[i]) * (y - a[i + 1]) / (a[j + 1] - a[i + 1]) + a[i]) w = !w; return w; };
const U = strefa.map((q) => uprosc(q, 1.5)).filter((q) => q.length > 6), R = U.filter((q, i) => !U.some((z, k) => k !== i && q.every((_, j) => j & 1 || wsp(z, q[j], q[j + 1])) && (k < i || !z.every((_, j) => j & 1 || wsp(q, z[j], z[j + 1])))));
const X = otoczka.filter((_, i) => !(i & 1)), Y = otoczka.filter((_, i) => i & 1);
writeFileSync(`.cache/miejsce-${id}.json`, JSON.stringify({ ll: srodek(id), r: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], strefa: R, ...(CUD[id] ? { cud: CUD[id] } : {}) }));
console.log(id.padEnd(16), `${r.o.w}×${r.o.h}`, Math.round(buf.length / 1024), 'kB, pasów', pasy.reduce((a, q) => Math.max(a, q), 0), 'bloków', bloki.length / 4, Date.now() - t0, 'ms');
