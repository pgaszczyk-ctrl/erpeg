// Podgląd kostki wg klimatu, traktu poza zabudową i wysokiej trawy na łąkach (bez gry):
// node node_modules/rolldown/bin/cli.mjs scripts/podglad-drog.ts --file .cache/drogi.mjs --format esm --platform node && node .cache/drogi.mjs wynik.png
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { ziemia, RODZAJE, MARGINES } from '../src/map/ziemia09';
const out = process.argv[2] ?? 'drogi.png';
const KLIMATY = ['umiarkowany', 'polnoc', 'srodziemnomorski', 'balkany', 'suchy', 'azja', 'afryka', 'ameryka_lacinska'];
const ID = (r: string) => RODZAJE.indexOf(r as never);
// One chunk N×N: grass, a horizontal street (y 40–64), a vertical lane, a pavement; zabudowa from `m(x)`.
function kawalek(X0: number, Y0: number, N: number, klimat: string, m: (x: number) => number) {
  const S = N + 2 * MARGINES, ids = new Uint8Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = X0 - MARGINES + i, y = Y0 - MARGINES + j, ly = y - Y0, lx = x - X0;
    let r = 'trawa';
    if (ly >= 34 && ly < 64) r = 'bruk';
    else if (ly >= 64 && ly < 70 && m(x) > 0.6) r = 'chodnik';
    else if (lx % 300 >= 120 && lx % 300 < 134 && ly > 64) r = 'bruk';
    ids[j * S + i] = ID(r);
  }
  const b = 64, x0 = Math.floor((X0 - MARGINES) / b) * b - b, y0 = Math.floor((Y0 - MARGINES) / b) * b - b;
  const w = Math.ceil((S + 2 * b) / b) + 1, h = w, v = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) v[j * w + i] = Math.round(m(x0 + i * b) * 255);
  const z = { ids, S, X0, Y0, N, budynki: [], tory: [], perony: [], pola: [], miesiac: 7, zebrane: [], dojrzale: 0, sciete: [], noc: false, klimat, zabudowa: { x0, y0, b, w, h, v } };
  return ziemia(z as never).px;
}
const PW = 260, PH = 130, W = PW * 4, H = PH * 2 + 300;
const px = new Uint32Array(W * H);
KLIMATY.forEach((k, n) => {
  const X0 = 4000 + n * 1000, Y0 = 2000, N = 300;
  const p = kawalek(X0, Y0, N, k, () => 1);
  const ox = (n % 4) * PW, oy = Math.floor(n / 4) * PH;
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) px[(oy + j) * W + ox + i] = p[j * N + i];
});
// Town → open country along one long street (left: town, right: cart road and meadow).
{
  const N = W, X0 = 20000, Y0 = 6000;
  const p = kawalek(X0, Y0, N, 'umiarkowany', (x) => Math.max(0, Math.min(1, 1 - (x - X0 - 250) / 400)));
  for (let j = 0; j < 300; j++) for (let i = 0; i < W; i++) px[(2 * PH + j) * W + i] = p[j * N + i];
}
const S = 2, w = W * S, h = H * S, raw = Buffer.alloc((w * 4 + 1) * h);
for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; for (let x = 0; x < w; x++) { const c = px[Math.floor(y / S) * W + Math.floor(x / S)] || 0xff000000, o = y * (w * 4 + 1) + 1 + x * 4; raw[o] = c & 255; raw[o + 1] = (c >>> 8) & 255; raw[o + 2] = (c >>> 16) & 255; raw[o + 3] = 255; } }
const crc = (b: Buffer) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
