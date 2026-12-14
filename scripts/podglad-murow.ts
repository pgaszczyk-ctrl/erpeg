// Plansza murów fortów (krasnoludy, bandyci i propozycje regionów) – każdy jako mały ośmiokątny fort na ziemi,
// obok sylwetka wysokości bohatera. Bez gry: npx rolldown scripts/podglad-murow.ts --file /tmp/m.mjs --platform node
// && node /tmp/m.mjs → work/forty/mury-plansza.png (×3).
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { rysujMur } from '../src/siedliska/rysunki';
import { rysujMurRegionu, type StylMuru, type OdcinekMuru } from '../src/siedliska/muryRegionow';
import { wWielokacie } from '../src/siedliska/kolizje';

const STYLE: [StylMuru, string][] = [
  ['kamien', 'kamien (Europa: krasnoludy)'], ['bale', 'bale (Europa, Ameryka Pn.: bandyci)'],
  ['bambus', 'bambus (Chiny, Azja Pd.-Wsch.)'], ['japonski', 'japonski (Japonia, Korea)'],
  ['laterit', 'lateryt (Indie, Azja Pd.)'], ['adobe', 'suszona cegla (Bliski Wschod, Meksyk)'],
  ['glina', 'ubijana glina (Afryka)'], ['palmy', 'pnie palm (Brazylia, Amazonia)'],
];
const KOL = 4, KW = 230, KH = 200, S = 3;
const W = KOL * KW, H = Math.ceil(STYLE.length / KOL) * KH;
const px = new Uint32Array(W * H);
const rgb = (h: string) => { const v = parseInt(h.slice(1), 16); return (0xff << 24 | (v & 255) << 16 | ((v >> 8) & 255) << 8 | (v >> 16)) >>> 0; };
const TRAWA = [rgb('#7f9a52'), rgb('#86a158')], KLEP = [rgb('#a88c62'), rgb('#b09468')];

STYLE.forEach(([styl], i) => {
  const ox = (i % KOL) * KW, oy = Math.floor(i / KOL) * KH;
  const cx = KW / 2 + 6, cy = KH / 2 + 8, R = 62;
  const pts: number[] = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; pts.push(cx + Math.cos(a) * R * 1.25, cy + Math.sin(a) * R * 0.85); }
  for (let y = 0; y < KH; y++) for (let x = 0; x < KW; x++) {
    const w = wWielokacie(pts, x, y);
    px[(oy + y) * W + ox + x] = (w ? KLEP : TRAWA)[(x * 7 + y * 13) % 5 === 0 ? 1 : 0];
  }
  const odc: OdcinekMuru[] = [];
  let s = 0;
  for (let k = 0; k < 8; k++) {
    const ax = pts[k * 2], ay = pts[k * 2 + 1], bx = pts[((k + 1) % 8) * 2], by = pts[((k + 1) % 8) * 2 + 1];
    const L = Math.hypot(bx - ax, by - ay), mx = (ax + bx) / 2, my = (ay + by) / 2;
    const zew = wWielokacie(pts, mx - ((by - ay) / L) * 2, my + ((bx - ax) / L) * 2) ? -1 : 1;
    odc.push({ ax, ay, bx, by, s0: s, zew });
    s += L;
  }
  const r = styl === 'kamien' || styl === 'bale' ? rysujMur(odc, styl === 'kamien') : rysujMurRegionu(odc, styl);
  for (let y = 0; y < r.o.h; y++) for (let x = 0; x < r.o.w; x++) {
    const c = r.o.px[y * r.o.w + x];
    if (!(c >>> 24)) continue;
    const X = x - r.kx, Y = y - r.ky;
    if (X >= 0 && Y >= 0 && X < KW && Y < KH) px[(oy + Y) * W + ox + X] = c;
  }
  // Bohater (27 px) przed murem od południa: prosta ciemna sylwetka.
  const hx = Math.round(cx - 18), hy = Math.round(cy + R * 0.85 + 36);
  for (let z = 0; z < 27; z++) for (let d = -3; d <= 3; d++) {
    const szer = z > 20 ? 3 : 2;
    if (Math.abs(d) > szer) continue;
    const X = Math.round(hx + d + z * 0.0), Y = hy - z;
    if (Y >= 0 && Y < KH) px[(oy + Y) * W + ox + X] = z > 20 ? rgb('#e0b48a') : rgb('#3b4a6b');
  }
});

// PNG ×S
const WS = W * S, HS = H * S, raw = Buffer.alloc((WS * 4 + 1) * HS);
for (let y = 0; y < HS; y++) for (let x = 0; x < WS; x++) raw.writeUInt32LE(px[Math.floor(y / S) * W + Math.floor(x / S)], y * (WS * 4 + 1) + 1 + x * 4);
const crc = (b: Buffer) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(WS, 0); ih.writeUInt32BE(HS, 4); ih[8] = 8; ih[9] = 6;
mkdirSync('work/forty', { recursive: true });
writeFileSync('work/forty/mury-plansza.png', Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('work/forty/mury-plansza.png', WS, HS, STYLE.map(([, n]) => n).join(' | '));
