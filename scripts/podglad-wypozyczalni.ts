// Plansza 12 wiat wypożyczalni z rowerem, hulajnogą, obsługą i słupem, bez gry:
// npx rolldown scripts/podglad-wypozyczalni.ts --file /tmp/w.mjs --format esm --platform node && node /tmp/w.mjs
//   → work/wypozyczalnie/plansza.png. OBROT=1..3 = widok po obrocie kamery, SNIEG=1, KAT=<stopnie osi>.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
(globalThis as { ImageData?: unknown }).ImageData ??= class { data: Uint8ClampedArray; constructor(public width: number, public height: number) { this.data = new Uint8ClampedArray(width * height * 4); } };
import { WARIANTY, MIEJSCA_WIATY, obrazyWiaty, obrazSlupa, SLUP, cienWiaty, obrazPodjazdu } from '../src/pojazdy/wiata';
import { mieszkaniec, WYSOKOSC_LUDZI } from '../src/chibi/strojeLudzi';
import { pozaPojazdu } from '../src/chibi/atlasPozy';
// @ts-ignore
import { renderuj } from '../src/chibi/rysownik';

const SL = (Number(process.env.SLUP ?? -1)) as 1 | -1, S = 3, KW = 190, KH = 168, KOL = 3, W = KW * KOL, H = KH * 4;
const q = Number(process.env.OBROT ?? 0), snieg = Number(process.env.SNIEG ?? 0), kat0 = (Number(process.env.KAT ?? 0) * Math.PI) / 180;
const out = new Uint8Array(W * S * H * S * 4);
const put = (x: number, y: number, r: number, g: number, b: number) => { if (x < 0 || y < 0 || x >= W * S || y >= H * S) return; const o = (y * W * S + x) * 4; out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = 255; };
const TLO: Record<string, [number, number, number]> = snieg ? { mrozny: [205, 214, 224], umiarkowany: [205, 214, 224], sloneczny: [205, 214, 224], tropikalny: [205, 214, 224] }
  : { mrozny: [118, 134, 84], umiarkowany: [128, 152, 84], sloneczny: [186, 168, 122], tropikalny: [112, 146, 72] };
/** Obraz (RGBA) z punktem (ox, oy) w miejscu (x, y) planszy w px świata; `sk` = px planszy na px obrazu. */
const naklej = (im: { width: number; height: number; data: ArrayLike<number> }, ox: number, oy: number, x: number, y: number, sk: number) => {
  for (let j = 0; j < im.height * sk; j++) for (let i = 0; i < im.width * sk; i++) {
    const o = (Math.floor(j / sk) * im.width + Math.floor(i / sk)) * 4;
    if (im.data[o + 3] > 100) put(Math.round((x) * S - ox * sk) + i, Math.round(y * S - oy * sk) + j, im.data[o], im.data[o + 1], im.data[o + 2]);
  }
};
const chibi = (o: Record<string, unknown>, yaw: number, HH: number, x: number, y: number) => {
  const r = renderuj(o, yaw, 0, HH);
  naklej({ width: r.w ?? r.W, height: r.h ?? r.H, data: r.px ?? r.data ?? r.rgba }, r.ox, r.oy, x, y, (WYSOKOSC_LUDZI / HH) * S);
};
WARIANTY.forEach((w, i) => {
  const kx = (i % KOL) * KW, ky = Math.floor(i / KOL) * KH, cx = kx + 104, cy = ky + 126, t = TLO[w.klimat];
  for (let y = ky * S; y < (ky + KH) * S; y++) for (let x = kx * S; x < (kx + KW) * S; x++) { const n = ((Math.floor(x / S) * 7 + Math.floor(y / S) * 13) % 11) < 2 ? 6 : 0; put(x, y, t[0] - n, t[1] - n, t[2] - n); }
  const kat = kat0 + (q * Math.PI) / 2, c = Math.cos(kat), s = Math.sin(kat);
  const na = ([u, v]: readonly [number, number] | readonly number[]) => [cx + u * c - v * s, cy + u * s + v * c] as const;
  const ci = cienWiaty(w, kat);
  for (let y = 0; y < ci.img.height; y++) for (let x = 0; x < ci.img.width; x++) if (ci.img.data[(y * ci.img.width + x) * 4 + 3]) for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) put((cx - ci.ox + x) * S + a, (cy - ci.oy + y) * S + b, t[0] * 0.62, t[1] * 0.64, t[2] * 0.74);
  const pj = obrazPodjazdu(w, kat, [30, 0], snieg);
  naklej(pj.img, pj.ox, pj.oy, cx, cy, S);
  const o = obrazyWiaty(w, kat, snieg);
  naklej(o.tyl.img, o.tyl.ox, o.tyl.oy, cx, cy, S);
  const rz: [number, () => void][] = [];
  const front = -kat;
  for (const [typ, m] of [['rower', MIEJSCA_WIATY.rower], ['hulajnoga', MIEJSCA_WIATY.hulajnoga]] as const) { const [x, y] = na(m); rz.push([y, () => chibi(pozaPojazdu(typ, undefined, 0, 0), front + 0.75, 36, x, y)]); }
  const st = mieszkaniec(i % 2 ? 'k' : 'm', 'dorosly', i % 5), [ax, ay] = na(MIEJSCA_WIATY.obsluga);
  rz.push([ay, () => chibi(st.o, front, st.H, ax, ay)]);
  for (const [, f] of rz.sort((a, b) => a[0] - b[0])) f();
  naklej(o.przod.img, o.przod.ox, o.przod.oy, cx, cy, S);
  const [sx, sy] = na([MIEJSCA_WIATY.slup[0] * SL, MIEJSCA_WIATY.slup[1]]);
  naklej(obrazSlupa(w, kat, Number(process.env.FAZA ?? 0.12), 10, 10 + i * 5, SL, snieg).img, SLUP.ox, SLUP.oy, sx, sy, S);
  // Bohater przed wiatą, dla skali.
  chibi(mieszkaniec('m', 'dorosly', 3).o, Math.PI, 24, cx - 18, cy + 32);
});
const WS = W * S, HS = H * S, raw = Buffer.alloc((WS * 4 + 1) * HS);
for (let y = 0; y < HS; y++) Buffer.from(out.buffer, y * WS * 4, WS * 4).copy(raw, y * (WS * 4 + 1) + 1);
const crc = (b: Buffer) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
const chunk = (n: string, d: Buffer) => { const l = Buffer.alloc(4), t = Buffer.concat([Buffer.from(n), d]), e = Buffer.alloc(4); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(t)); return Buffer.concat([l, t, e]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(WS, 0); ih.writeUInt32BE(HS, 4); ih[8] = 8; ih[9] = 6;
mkdirSync('work/wypozyczalnie', { recursive: true });
const plik = `work/wypozyczalnie/plansza${process.env.OBROT ? `-obrot${q}` : ''}${snieg ? '-snieg' : ''}${process.env.KAT ? `-kat${process.env.KAT}` : ''}${process.env.FAZA ? `-f${process.env.FAZA}` : ''}.png`;
writeFileSync(plik, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(plik);
