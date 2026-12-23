// Labels and icons of the map screen must never cover each other: `Zajete` remembers the taken rectangles, and
// `nazwyUlic` lays street names along their streets wherever there is still room.

export class Zajete {
  private pola: [number, number, number, number][] = [];
  wolne(x0: number, y0: number, x1: number, y1: number) {
    return !this.pola.some((p) => x0 < p[2] && x1 > p[0] && y0 < p[3] && y1 > p[1]);
  }
  dodaj(x0: number, y0: number, x1: number, y1: number) {
    this.pola.push([x0, y0, x1, y1]);
  }
  /** A box centred on a point; false (and nothing taken) when something is there already. */
  zajmij(x: number, y: number, w: number, h: number) {
    if (!this.wolne(x - w / 2, y - h / 2, x + w / 2, y + h / 2)) return false;
    this.dodaj(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
    return true;
  }
}

export interface Ulica { nazwa: string; pts: number[]; waga: number }

/** Joins a street's pieces end to end (OSM cuts a street at every crossing), so a name has room to lie on it. */
export function polaczOdcinki(kawalki: number[][], luz: number): number[][] {
  const lista = kawalki.map((p) => p.slice());
  const blisko = (ax: number, ay: number, bx: number, by: number) => Math.abs(ax - bx) <= luz && Math.abs(ay - by) <= luz;
  const odwroc = (p: number[]) => {
    const o: number[] = [];
    for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]);
    return o;
  };
  /** Straight on across the join: a dual carriageway's two sides or a side branch are not one line. */
  const prosto = (a: number[], b: number[]) => {
    const n = a.length;
    const k1 = Math.atan2(a[n - 1] - a[n - 3], a[n - 2] - a[n - 4]), k2 = Math.atan2(b[3] - b[1], b[2] - b[0]);
    return Math.cos(k1 - k2) > 0.7;
  };
  for (let i = 0; i < lista.length; i++) {
    for (let zmiana = true; zmiana;) {
      zmiana = false;
      for (let j = i + 1; j < lista.length; j++) {
        const q = lista[j];
        for (const a of [lista[i], odwroc(lista[i])]) {
          const n = a.length;
          const b = blisko(a[n - 2], a[n - 1], q[0], q[1]) ? q : blisko(a[n - 2], a[n - 1], q[q.length - 2], q[q.length - 1]) ? odwroc(q) : null;
          if (!b || !prosto(a, b)) continue;
          lista[i] = a.concat(b.slice(2));
          lista.splice(j, 1);
          zmiana = true;
          break;
        }
        if (zmiana) break;
      }
    }
  }
  return lista;
}

/** A name along the line from `od` (px): every letter's place and angle, or null when the street bends too much there. */
function ulozNapis(pts: number[], dl: number[], od: number, litery: number[], szer: number) {
  const punkt = (d: number) => {
    let i = 1;
    while (i < dl.length - 1 && dl[i] < d) i++;
    const f = (d - dl[i - 1]) / (dl[i] - dl[i - 1] || 1);
    return [pts[2 * i - 2] + (pts[2 * i] - pts[2 * i - 2]) * f, pts[2 * i - 1] + (pts[2 * i + 1] - pts[2 * i - 1]) * f] as const;
  };
  const [ax, ay] = punkt(od), [bx, by] = punkt(od + szer);
  const wstecz = bx < ax - 0.01 || (Math.abs(bx - ax) <= 0.01 && by > ay);
  const glowny = Math.atan2(by - ay, bx - ax);
  // Smoothed over a few letters: map corners would make the text jump.
  const zakres = Math.max(10, szer / 5);
  const out: { x: number; y: number; k: number }[] = [];
  let d = od;
  const kolejnosc = wstecz ? [...litery].reverse() : litery;
  for (const w of kolejnosc) {
    const s = d + w / 2;
    const [x0, y0] = punkt(Math.max(0, s - zakres)), [x1, y1] = punkt(Math.min(dl[dl.length - 1], s + zakres));
    let k = Math.atan2(y1 - y0, x1 - x0);
    if (Math.cos(k - glowny) < 0.82) return null;
    if (wstecz) k += Math.PI;
    out.push({ x: (punkt(s)[0] * 2 + x0 + x1) / 4, y: (punkt(s)[1] * 2 + y0 + y1) / 4, k });
    d += w;
  }
  return wstecz ? out.reverse() : out;
}

export interface StylNazw { kroj: (waga: number) => string; rozmiar: (waga: number) => number; kolor: string; obwodka: string; coIle: number }

/** Street names, the biggest streets first; `ulice` in canvas px, `widac` = is this point explored. Returns the names drawn. */
export function nazwyUlic(ctx: CanvasRenderingContext2D, W: number, H: number, ulice: Ulica[], zajete: Zajete, styl: StylNazw, widac: (x: number, y: number) => boolean): string[] {
  const narysowane: { nazwa: string; x: number; y: number }[] = [];
  const dlugosc = (p: number[]) => {
    const dl = [0];
    for (let i = 2; i < p.length; i += 2) dl.push(dl[dl.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
    return dl;
  };
  const kolejka = ulice.map((u) => ({ ...u, dl: dlugosc(u.pts) })).sort((a, b) => b.waga - a.waga || b.dl[b.dl.length - 1] - a.dl[a.dl.length - 1]);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const u of kolejka) {
    const h = styl.rozmiar(u.waga);
    ctx.font = styl.kroj(u.waga);
    const znaki = [...u.nazwa];
    const szerokosci = znaki.map((z) => ctx.measureText(z).width + h * 0.05);
    const szer = szerokosci.reduce((a, b) => a + b, 0);
    const razem = u.dl[u.dl.length - 1];
    if (razem < szer + h) continue;
    // From the middle of the street outwards.
    const krok = Math.max(12, h);
    const srodek = (razem - szer) / 2;
    for (let n = 0; n * krok <= srodek; n++) for (const strona of n ? [1, -1] : [1]) {
      const od = srodek + n * krok * strona;
      const lit = ulozNapis(u.pts, u.dl, od, szerokosci, szer);
      if (!lit) continue;
      const m = lit[lit.length >> 1];
      if (narysowane.some((q) => q.nazwa === u.nazwa && Math.hypot(q.x - m.x, q.y - m.y) < styl.coIle)) continue;
      const r = h * 0.55;
      if (!lit.every((p) => p.x > r && p.y > r && p.x < W - r && p.y < H - r && widac(p.x, p.y) && zajete.wolne(p.x - r, p.y - r, p.x + r, p.y + r))) continue;
      for (const warstwa of [0, 1]) lit.forEach((p, i) => {
        ctx.setTransform(Math.cos(p.k), Math.sin(p.k), -Math.sin(p.k), Math.cos(p.k), p.x, p.y);
        if (!warstwa) {
          ctx.strokeStyle = styl.obwodka;
          ctx.lineWidth = h * 0.3;
          ctx.strokeText(znaki[i], 0, 0);
        } else {
          ctx.fillStyle = styl.kolor;
          ctx.fillText(znaki[i], 0, 0);
        }
      });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const p of lit) zajete.dodaj(p.x - r, p.y - r, p.x + r, p.y + r);
      narysowane.push({ nazwa: u.nazwa, x: m.x, y: m.y });
    }
  }
  ctx.restore();
  return narysowane.map((q) => q.nazwa);
}
