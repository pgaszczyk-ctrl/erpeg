// Podgląd drzew dżungli (bez gry), kolumny = gatunki, wiersze = pokroje: node node_modules/rolldown/bin/cli.mjs scripts/podglad-dzungli.ts --file .cache/dzungla.mjs --format esm --platform node && node .cache/dzungla.mjs wynik.png [gatunki,po,przecinku] [pora]
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { drzewo } from '../src/gen/drzewa';
const out = process.argv[2];
const PORA = (process.argv[4] ?? 'lato') as 'lato';
const GAT = process.argv[3] ? process.argv[3].split(',') : ['kapok', 'tropikalne', 'figowiec', 'cekropia', 'lapacho', 'lapacho_rozowe', 'paprotnik', 'palma', 'akacja', 'krzak_banan', 'krzak_lisc', 'krzak_bambus'];
const POKROJE = [2, 5, 8];
const CW = 86, CH = 112, W = CW * GAT.length, H = CH * POKROJE.length;
const px = new Uint32Array(W * H).fill(0xff2f5a3c);
POKROJE.forEach((p, row) => GAT.forEach((g, i) => {
  const d = drzewo(g, 1000 + p * 77 + g.length * 13, undefined, PORA, p);
  const ox = i * CW + Math.floor((CW - d.korona.w) / 2), oy = row * CH + CH - d.korona.h;
  for (const L of [d.pien, d.korona]) for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
    const c = L.px[y * L.w + x], X = ox + x, Y = oy + y;
    if (c >>> 24 && X >= i * CW && X < (i + 1) * CW && Y >= row * CH) px[Y * W + X] = c;
  }
}));
const S = 2, w = W * S, h = H * S, raw = Buffer.alloc((w * 4 + 1) * h);
for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; for (let x = 0; x < w; x++) { const c = px[Math.floor(y / S) * W + Math.floor(x / S)], o = y * (w * 4 + 1) + 1 + x * 4; raw[o] = c & 255; raw[o + 1] = (c >>> 8) & 255; raw[o + 2] = (c >>> 16) & 255; raw[o + 3] = 255; } }
const crc = (b: Buffer) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
