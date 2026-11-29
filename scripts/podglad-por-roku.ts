// Podgląd drzew w porach roku (bez gry): node node_modules/rolldown/bin/cli.mjs scripts/podglad-por-roku.ts --file .cache/pory.mjs --format esm --platform node && node .cache/pory.mjs wynik.png
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { drzewo, type PoraDrzewa } from '../src/gen/drzewa';
import { osniezKorone } from '../src/gen/snieg';
const out = process.argv[2];
const GAT = ['dab', 'buk', 'lipa', 'brzoza', 'olcha', 'wierzba', 'jablon', 'grusza', 'sliwa', 'krzak', 'swierk', 'sosna'];
const PORY: [PoraDrzewa, number][] = [['wiosna', 0], ['lato', 0], ['jesien', 0], ['zima', 0], ['zima', 0.75], ['wiosna', 0.5]];
const CW = 64, CH = 76, W = CW * GAT.length, H = CH * PORY.length;
const px = new Uint32Array(W * H);
PORY.forEach(([p, sn], row) => {
  const tlo = sn ? 0xffe8eef6 : p === 'zima' ? 0xff5a6f72 : p === 'jesien' ? 0xff3e7f86 : 0xff3a8a5f;
  for (let y = 0; y < CH; y++) for (let x = 0; x < W; x++) px[(row * CH + y) * W + x] = tlo;
  GAT.forEach((g, i) => {
    const d = drzewo(g, 1000 + 3 * 77 + g.length * 13, undefined, p);
    const kor = { ...d.korona, px: d.korona.px.slice() };
    if (d.owoce && (p === 'lato' || p === 'jesien')) for (let k = 0; k < kor.px.length; k++) if (d.owoce.px[k] >>> 24) kor.px[k] = d.owoce.px[k];
    if (sn) osniezKorone(kor, sn, 0, p === 'zima' && !['swierk', 'sosna'].includes(g));
    const ox = i * CW + Math.floor((CW - kor.w) / 2), oy = row * CH + CH - kor.h;
    for (const L of [d.pien, kor]) for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const c = L.px[y * L.w + x]; if (!(c >>> 24)) continue;
      const X = ox + x, Y = oy + y; if (X >= i * CW && X < (i + 1) * CW && Y >= row * CH) px[Y * W + X] = c;
    }
  });
});
const S = 3, w = W * S, h = H * S, raw = Buffer.alloc((w * 4 + 1) * h);
for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; for (let x = 0; x < w; x++) { const c = px[Math.floor(y / S) * W + Math.floor(x / S)], o = y * (w * 4 + 1) + 1 + x * 4; raw[o] = c & 255; raw[o + 1] = (c >>> 8) & 255; raw[o + 2] = (c >>> 16) & 255; raw[o + 3] = 255; } }
const crc = (b: Buffer) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
