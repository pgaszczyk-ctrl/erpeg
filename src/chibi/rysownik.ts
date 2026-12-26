// @ts-nocheck – port of the mock-up renderer (claude.ai artifact „Ludziki chibi”); typed wrapper in chibi/typy.ts.
// Rysownik ludzików-chibi: małe bryły 3D (SDF) śledzone promieniem piksel po pikselu,
// tony światła z północnego zachodu, obrys #1e1a24 – jak bryły generatora świata.
import { TWARZE, numerTwarzy, numerZarostu } from './twarze.ts';
import { WOZ, pyskKonia, skrec } from './zaprzeg.ts';
import { promienieRoweru, wKuli, wokolOdcinka } from './promienieRoweru.ts';
import { uniesienieRowerzysty, przechylRoweru, chwytRoweru, pojazd, przesuniecie, krokWTyl } from './pojazd.ts';
const INK = [0x1e, 0x1a, 0x24];
const E = 32 * Math.PI / 180; // kamera 32° z góry

const L = nrm([-0.5, 0.62, 0.6]);
function nrm(v) { const d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; }
const hexc = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// ---------- kolory: rampa 4 tonów (cienie chłodniejsze, światła cieplejsze) ----------
function rgb2hsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function hsl2rgb([h, s, l]) { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }
function przesun(h, dh, ds, dl) { const [a, b, c] = rgb2hsl(h); let hh = a + dh; hh -= Math.floor(hh); return hsl2rgb([hh, Math.max(0, Math.min(1, b + ds)), Math.max(0.02, Math.min(0.97, c + dl))]); }
const rampy = {};
function rampa(hex) {
  if (rampy[hex]) return rampy[hex];
  const c = hexc(hex); const [h] = rgb2hsl(c);
  const kuNieb = h > 0.08 && h < 0.6 ? 0.03 : -0.03; // cień w stronę fioletu
  return rampy[hex] = [przesun(c, kuNieb, -0.02, -0.19), przesun(c, kuNieb / 2, -0.01, -0.085), c, przesun(c, -kuNieb / 2, -0.02, 0.09)];
}

// ---------- prymitywy SDF ----------
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const sph = (c, r) => wKuli(c,r,p => len3(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r);
const elip = (c, rr) => wKuli(c,Math.max(...rr),p => { const x = (p[0] - c[0]) / rr[0], y = (p[1] - c[1]) / rr[1], z = (p[2] - c[2]) / rr[2]; const k = Math.sqrt(x * x + y * y + z * z); return (k - 1) * Math.min(rr[0], rr[1], rr[2]); });
const kaps = (a,b,r) => {
  // The axis is constant over thousands of ray samples of this frame.
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=dx*dx+dy*dy+dz*dz;
  if (!len) return sph(a,r);
  return wokolOdcinka(a,b,r,p=>{
    const x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2];
    const h=Math.max(0,Math.min(1,(x*dx+y*dy+z*dz)/len));
    return len3(x-dx*h,y-dy*h,z-dz*h)-r;
  });
};
const rbox = (c, hs, r, rotZ = 0) => { const cs = Math.cos(rotZ), sn = Math.sin(rotZ); return wKuli(c,Math.hypot(...hs),p => {
  let x = p[0] - c[0], y = p[1] - c[1]; const z = p[2] - c[2]; if (rotZ) { const xx = cs * x + sn * y; y = -sn * x + cs * y; x = xx; }
  const qx = Math.abs(x) - hs[0] + r, qy = Math.abs(y) - hs[1] + r, qz = Math.abs(z) - hs[2] + r;
  return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; }); };
const cyl = (c, r, h) => wKuli(c,Math.hypot(r,h),p => { const d = Math.hypot(p[0] - c[0], p[2] - c[2]) - r, e = Math.abs(p[1] - c[1]) - h; return Math.min(Math.max(d, e), 0) + Math.hypot(Math.max(d, 0), Math.max(e, 0)); });
const torusX = (c, R, r) => wKuli(c,R+r,p => { const q = Math.hypot(p[1] - c[1], p[2] - c[2]) - R; return Math.hypot(q, p[0] - c[0]) - r; });
// zwężający się walec od a (promień ra) do b (rb): rogi, czubki kapeluszy, kryształy (przybliżone SDF, wystarcza w tej skali)
const stozek = (a, b, ra, rb) => wokolOdcinka(a,b,Math.max(ra,rb),p => { const pa = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const h = Math.max(0, Math.min(1, (pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2])));
  return (len3(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - (ra + (rb - ra) * h)) * 0.9; });
const lancuch = (add, pts, r0, r1, mat, ext) => { for (let i = 0; i + 1 < pts.length; i++) add(stozek(pts[i], pts[i + 1], r0 + (r1 - r0) * i / (pts.length - 1), r0 + (r1 - r0) * (i + 1) / (pts.length - 1)), mat, ext); };
const ciemniej = (hex, dl = -0.14) => { const c = przesun(hexc(hex), 0, 0, dl); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };


// pozy ataków: kierunek ręki od barku (jednostkowy) i kierunek broni
const n3 = v => { const d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; };
export function pozaReki(pz, sx, ty) {
  const bark = [sx * 2.8, ty + 1.6, 0];
  let dir, w;
  if (pz.typ === 'gest') {
    const [x, y, z] = sx === 1 ? pz.prawa : pz.lewa;
    return { dlon: [x, ty + y, z], w: [0, 1, 0] };
  }
  if (pz.typ === 'lina') {
    const a = pz.a;
    const bok = pz.bok || 0, wys = pz.wys || 0;
    return { dlon: sx === 1 ? [3.7 - 2.4 * a + bok, ty + .45 + wys, 1 + 4 * a]
      : [-3.6 - .85 * a, ty - .4 - .3 * wys, 1.5 - 3 * a + bok], w: [0, 0, 1] };
  }
  if (pz.typ === 'zamach') { if (sx !== 1) return { dlon: [-3.2, ty - 0.6, 0.8] }; dir = n3([Math.cos(pz.a), -0.12, Math.sin(pz.a)]); w = dir; }
  else if (pz.typ === 'ostrze') {
    if (sx !== 1) return { dlon: [-3.1, ty + pz.h * 0.48 - 0.75, 0.8 - Math.sin(pz.a) * 1.18] };
    const poziom = Math.cos(pz.h);
    w = n3([Math.sin(pz.a) * poziom, Math.sin(pz.h), Math.cos(pz.a) * poziom]);
    const d = 3.05 * pz.wysuniecie;
    return { dlon: [bark[0] * 0.64 + w[0] * d, bark[1] + w[1] * d - 0.65, w[2] * d], w };
  }
  else if (pz.typ === 'cios') { if (sx !== 1) return { dlon: [-3.3, ty - 0.4, 1.0] }; dir = n3([0.9, Math.cos(pz.a), Math.sin(pz.a)]); w = n3([0.45, Math.cos(pz.a), Math.sin(pz.a)]); }
  else if (pz.typ === 'czar') {
    const u = pz.a; // 0 = zamach w górę, 1 = pchnięcie do przodu
    dir = n3([sx * (1.0 - 0.6 * u), 0.9 - 0.75 * u, 0.2 + 0.95 * u]);
    w = n3([0.05, 1 - 0.55 * u, 0.15 + 0.85 * u]);
  } else if (pz.typ === 'gotow') { // postawa bojowa: broń w górę, ręce przed sobą
    dir = sx === 1 ? n3([0.55, -0.25, 0.8]) : n3([-0.6, -0.3, 0.75]);
    w = n3([0.25, 0.85, 0.45]);
  } else if (pz.typ === 'cel-czar') {
    const u = pz.a;
    return { dlon: [sx * (3.4 - u * 0.6), ty - 1 + u * 2.4, 1 + u * 2],
      w: n3([0, 1 - u * 0.65, 0.15 + u * 0.85]) };
  } else if (pz.typ === 'luk') { // lewa trzyma łuk, prawa naciąga cięciwę
    const u = pz.uniesienie ?? 1, naciag = pz.a;
    if (sx === -1) return {
      dlon: [-3.35, ty - 0.9 + u * 2.05, 0.9 + u * 2.9],
      w: n3([0, 1, 0.7 * (1 - u)])
    };
    return { dlon: [-1.6 + 1.6 * naciag, ty - 0.8 + u * 2 + 1.4 * naciag, 1.3 + u * 4.1 - 4.2 * naciag - 2.45 * (pz.odrzut || 0)],
      w: [0, 0, 1] };
  } else return null;
  return { dlon: [bark[0] + dir[0] * 2.7, bark[1] + dir[1] * 2.7, bark[2] + dir[2] * 2.7], w };
}
function kula(pz, ty = 6.2) { const r = pozaReki(pz, 1, ty); const d = r.dlon, w = r.w; return [d[0] + w[0] * 4.7, d[1] + w[1] * 4.7, d[2] + w[2] * 4.7]; }
function czubek(pz, ty = 6.2) { const r = pozaReki(pz, 1, ty); const d = r.dlon, w = r.w; return [d[0] + w[0] * 7.2, d[1] + w[1] * 7.2, d[2] + w[2] * 7.2]; }

// Lift the back of the skull and the edge of the hair together. Bound the
// correction so distant samples do not skip the surface during ray marching.
function podciecieKarku(z) {
  const d = Math.min(3.75, Math.max(0, -z-1));
  return .12*d*d;
}

const PROFIL_NPC = { policzki:1, dol:3.98, broda:.9, skos:.68, luk:.84, nos:.30 };

// Keep the spherical crown at the existing eye and helmet anchors. Below the
// cheeks, round the meeting of the jaw and the underside of the chin (profile B).
function glowaChibi(hc, hr, twarz) {
  const gladkieMax = (a, b) => {
    const r = twarz.luk;
    const d = Math.max(0, r - Math.abs(a-b));
    return Math.max(a,b) + d*d/(4*r);
  };
  return wKuli(hc, hr+1.1, p => {
    const y = p[1]-hc[1], z = p[2];
    if (y >= .5) return len3(p[0],y,z) - hr;
    // Keep the eye line and helmet rim fixed. Only taper or fill the lower cheeks.
    const wp = Math.min(1,Math.max(0, -y*.52));
    const x = Math.abs(p[0]) / (1 + (twarz.policzki-1)*wp);
    const broda = .39 * Math.min(1, Math.max(0, (-y-1.28)*.39));
    const czaszka = len3(x,y,z > 0 ? Math.max(0,z-broda) : z) - hr;
    const tyl = Math.max(-hr, Math.min(0,z));
    const spod = (.51*Math.max(0,3.04-Math.max(z,0)) + .072*tyl*(4.2+tyl) + podciecieKarku(tyl) - twarz.dol - y)*.82;
    const szczeka = (twarz.skos*(x-twarz.broda) - twarz.dol - y)*.78;
    const policzek = (x - 5.34 - .5*y)*.89;
    return gladkieMax(gladkieMax(czaszka,policzek),gladkieMax(spod,szczeka));
  });
}

// Hairstyles from the look editor (content/wygladPostaci.ts FryzuraChibi): simple shapes that read at 20 px.
function fryzuraChibi(f, add, hairCut, hy, hr, id, ruch, helm, grzywka = 0, detal = false) {
  if (helm) {
    // Cut even thick locks along the sloping lower edge, keeping their ends outside the shell.
    const dodaj = add, czaszka = helm === 'czaszka';
    const brzeg = hy + (czaszka ? 1.65 : hr * .48);
    add = (pole, mat, cechy) => dodaj(wKuli(pole.srodek, pole.promien, p =>
      Math.max(pole(p), .8 * (p[1] - brzeg + Math.min(5.3, Math.max(0, -p[2])) * (czaszka ? .72 : .5)))), mat, cechy);
  }
  const wlos = (a, b, r, koniec = .12) => add(stozek(a, b, r, koniec), 'wlosy');
  const warkocz = (sx, dl, r, ramie = false) => {
    const x = sx * (ramie ? 4.65 : 5.42), z = sx ? (ramie ? 2.45 : 1.15) : -4.8;
    const pkt = i => [x + ruch * i / 5 + (i % 2 ? .32 : -.32) * r, hy - dl * i / 5, z + (ramie ? .3 : -.16) * i];
    for (let i = 0; i < 5; i++) wlos(pkt(i), pkt(i + 1), r * (1.2 - .09 * i), r * (.92 - .08 * i));
    add(sph(pkt(5), .79 * r), 'mosiadz');
    wlos(pkt(5), [x + ruch * 1.5, hy - dl - 1.9, pkt(5)[2]], .65 * r);
  };
  if (f === 'dlugie' || f === 'bob') {
    const dl = f === 'dlugie' ? 8.3 : 4.15;
    for (let i = -2; i <= 2; i++) {
      const z = -4.35 + i * i * .56;
      const koniec = [i * 2.36 + ruch, hy - dl + Math.abs(i) * .48, z - .9 - Math.abs(ruch)];
      wlos([i * 1.93, hy + .1, z], koniec, 1.86, 1.18);
      wlos(koniec, [koniec[0] + ruch, koniec[1] - (i % 2 ? 1.2 : 2.2), koniec[2] + .55], 1.2);
    }
    for (const sx of [-1, 1]) wlos([sx * 4.3, hy + .8, 1.6], [sx * 5 + ruch, hy - dl + .75, 2.4], 1.27);
  }
  if (f === 'warkocz') {
    const sx = id === 'warkocz_dlugi' ? 0 : id === 'warkocz_bok' ? 1 : -1;
    warkocz(sx, sx === 1 ? 6.1 : 8.35, 1.28, sx !== 0);
  }
  if (f === 'warkocze') for (const sx of [-1, 1]) warkocz(sx, 7.85, id === 'warkoczyki_cienkie' ? .74 : 1.1);
  if (f === 'kucyk') {
    const wys = id === 'kitka' || helm ? -.95 : 2.65;
    add(sph([0, hy + wys, -4.95], 1.14), 'mosiadz');
    lancuch(add, [[0, hy + wys, -5.35], [ruch, hy + wys - 1.2, -7.3], [ruch * 2, hy - 6, -6.7], [ruch * 2 + 1, hy - 7.55, -7.7]], 1.65, .25, 'wlosy');
  }
  if (helm) {
    // The helmet covers the crown only. Keep the chosen cut and colour below the rim.
    // Long strands, ponytails and braids above already reach the shoulders.
    const krotko = f === 'jez' || f === 'irokez' || id === 'podgolone';
    const loki = f === 'afro';
    const luzne = f === 'dlugie' || f === 'bob';
    const dl = krotko ? .45 : loki ? 2.15 : id === 'rozczochrane' ? 1.65 : 1.05;
    const tyl = elip([0, hy-.3, -.48], [5.36, 5.18, 5.25]);
    add(wKuli(tyl.srodek, tyl.promien, p => {
      const y = p[1] - hy, z = p[2];
      const linia = -dl - .55 + Math.min(0,z) * .38 + podciecieKarku(z) + .22 * Math.cos(2.6*p[0]);
      return Math.max(tyl(p), y - 1.94, linia-y, z-1.6);
    }), 'wlosy', { pasma: detal, hy });
    for (const sx of [-1,1]) {
      const bok = id === 'rozczochrane' && sx < 0 ? .55 : 0;
      wlos([sx*4.29, hy+1.23, 2.05], [sx*(4.87+bok), hy-dl, 2.34], 1.01, krotko ? .25 : .42);
      if (loki) {
        for (let i=0;i<3;i++) add(sph([sx*(5.03-.17*i), hy+.55-i*.99, 1.25-i*1.95], 1.18), 'wlosy');
      } else if (!krotko && !luzne) {
        wlos([sx*4.8, hy+.85, -1.24], [sx*5.25+ruch*.25, hy-1.2-dl, -1.94], .93, .2);
      }
    }
    if (f === 'kok' || f === 'koczki') {
      // Gather the bun low on the nape instead of pushing it through the dome.
      for (const sx of f === 'kok' ? [0] : [-1,1])
        add(sph([sx*3.65, hy-2.25, sx ? -4.13 : -5.42], sx ? 1.58 : 2), 'wlosy');
    }
    return;
  }

  // Nierówna linia nad czołem i pasma z przedziałkiem, także w widoku od tyłu.
  const krotkie = f === 'jez' || f === 'irokez' || id === 'podgolone';
  const loki = f === 'afro';
  const promien = hr + (krotkie ? (detal ? .36 : .17) : loki ? 1.1 : .53);
  const bryla = detal && krotkie
    ? rbox([0, hy+.5, -.34], [promien, promien*.95, promien], promien-.81)
    : elip([0, hy+.46, -.48], [promien, promien*.96, promien]);
  const czepek = hairCut(bryla, krotkie ? -.08 : -.4);
  add(p => czepek(p) + (loki ? .38 * Math.sin(2 * p[0]) * Math.cos(2 * p[1]) * Math.sin(2 * p[2])
    : detal ? 0 : .16 * Math.cos(p[0] * 3 + p[2] * .46)), 'wlosy',
    { pasma: detal && !loki && !krotkie, hy });
  if (loki) return;
  if (f === 'irokez') {
    for (let i = 0; i < 5; i++) {
      const z = 2.6 - i * 1.32;
      wlos([0, hy + 4, z], [0, hy + 7.6 - Math.abs(i - 1.5) * .5, z - .85], 1.08, id === 'irokez_krecony' ? .8 : .08);
    }
    return;
  }
  if (id === 'warkoczyki_przy_skorze') {
    for (let i = -2; i <= 2; i++) add(elip([i * 1.5, hy + 3.2 - i * i * .22, -.8], [.68, 2.9, 4.1]), 'wlosy');
  }
  if (f === 'jez') {
    if (detal && id === 'jez') {
      for (let i=-1; i<=1; i++) wlos([i*2,hy+4.4,.15], [i*2.35+.9,hy+6.03-i*i*.55,.72],1.05,.14);
    }
    return;
  }
  if (detal && id !== 'korona_warkocz') {
    // Swept volume and separate tips break up the round scalp in profile and from behind.
    const zwrot = f === 'warkocz' || id === 'kitka' ? 1 : -1;
    const spiety = f === 'kok' || f === 'koczki' || f === 'kucyk';
    const bok = spiety ? 6.02 : 6.3;
    if (f === 'krotkie' && id !== 'rozczochrane') {
      if (id === 'przedzialek_srodek') {
        for (const sx of [-1,1]) wlos([sx*1.1,hy+4.35,1.05], [sx*4.44,hy+5.68,-.46],1.55,.29);
      } else {
        wlos([.4,hy+4.4,1.6], [-2.65,hy+7.28,-.89],1.98,.25);
        wlos([-.85,hy+4.27,.64], [-5.1,hy+4.25,-1.34],1.53,.28);
      }
    } else if (f === 'kucyk' || f === 'warkocz' || f === 'warkocze') {
      wlos([-.41*zwrot,hy+4.4,1.6], [zwrot*3.48,hy+6.65,-.89],1.96,.29);
      wlos([zwrot*.85,hy+4.27,.64], [zwrot*4.89,hy+4.29,-1.34],1.51,.25);
    } else if (f === 'bob' || f === 'dlugie') {
      const bokGrzywki = id === 'prosta_grzywka' ? 1 : -1;
      wlos([bokGrzywki*1.18,hy+4.66,.47], [bokGrzywki*4.7,hy+4.14,-1.1],1.77,.67);
    }
    if (!krotkie) {
      wlos([zwrot*3.7,hy+2.35,1.55], [zwrot*bok+grzywka*.32,hy+.16,2.1],1.45,.21);
      wlos([-zwrot*3.9,hy+1.6,.24], [-zwrot*(bok-.42),hy-1.42,-.8],1.27,.20);
    }
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.66, bok = Math.abs(i);
    const skos = id === 'przedzialek_srodek' ? Math.sign(i) * 1.55 : id === 'prosta_grzywka' ? 0 : -1.05;
    const dl = id === 'prosta_grzywka' ? 1.24 : 1.96 - .46 * bok + .44 * (i % 2);
    wlos([x, hy + 3.78 - .24 * bok, 2.83 - .47 * bok], [x + skos + grzywka * .32, hy + dl + (detal ? 1.16 : 0), 5.26 - .36 * bok * bok], 1.28, .24);
    if (id === 'rozczochrane') wlos([x, hy + 4 - .42 * bok, -.3], [x + 1.75, hy + 6.95 - .56 * bok, .3], 1.23);
  }
  if (id === 'korona_warkocz') {
    for (let i = -3; i < 3; i++) {
      const punkt = n => [5.3 * Math.sin(n * .51), hy + 2.65 + n % 2 * .3, 4.55 * Math.cos(n * .51)];
      wlos(punkt(i), punkt(i + 1), .92, .68);
    }
  } else if (f === 'kok') add(elip([0, hy + hr + .42, -2.35], [2.4, 1.85, 2.1]), 'wlosy');
  else if (f === 'koczki') for (const sx of [-1, 1]) add(sph([sx * 4.15, hy + 4.7, -1.1], 1.86), 'wlosy');
}

// ---------- model postaci ----------
// jednostki: piksele świata przy wysokości 20; y w górę, z do patrzącego, postać patrzy w +z
// Obie dłonie na tej samej osi modelu. Pozycja w marszu zależy od bryły i kroku.
export const CHWYTY = {
  wielki_miecz: { os: [.58, .77, .44], rozstaw: 2.15, x: 1.15, y: -.58 },
  topor: { os: [.85, .42, .43], rozstaw: 3.75, wysokosc: 3.55, koniec: 8.5, x: .15, y: -.48 },
  buzdygan: { os: [.78, .54, .52], rozstaw: 4.1, wysokosc: 2.45, koniec: 7.8, x: .45, y: -.22 },
  mlot: { os: [.74, .57, .51], rozstaw: 4.65, wysokosc: 3.4, koniec: 7.6, x: .52, y: -.18 },
};

export function chwytOburacz(o, ty, sx) {
  const typ = o.eq?.bron?.ksztalt;
  const chwyt = CHWYTY[typ];
  if (!chwyt) return null;
  const p = o.poza;
  const ruch = p?.typ === 'ostrze';
  let w = ruch ? [Math.sin(p.a) * Math.cos(p.h), Math.sin(p.h), Math.cos(p.a) * Math.cos(p.h)]
    : n3([chwyt.os[0], chwyt.os[1] + o.kolysanie * .12, chwyt.os[2]]);
  const srodek = ruch ? [w[0] * 1.85, ty + w[1] * 1.55, 2.65 + p.wysuniecie]
    : [chwyt.x, ty + chwyt.y, 3.05 + o.kolysanie * .35];
  if (p?.przejscie < 1) {
    // Blend the shared grip before separating the hands to keep them on the haft.
    const t = p.przejscie;
    w = n3(w.map((v,i) => chwyt.os[i]*(1-t)+v*t));
    const spoczynek = [chwyt.x, ty + chwyt.y, 3.05];
    for (let i=0;i<3;i++) srodek[i] = spoczynek[i]*(1-t)+srodek[i]*t;
  }
  if (p?.kontakt && chwyt.wysokosc) {
    // At contact the whole figure leans forward. Put the visible lower edge at y=0 after that transform.
    const kat = o.pochyl || 0;
    srodek[1] = (chwyt.wysokosc + srodek[2] * Math.sin(kat)) / Math.cos(kat);
  }
  return { dlon: srodek.map((v, i) => v + sx * w[i] * chwyt.rozstaw / 2), w };
}

// Trail points use the same hand, pitch and equipment length as the sprite.
// The outer edge extends a little past the tip to stay legible at map zoom.
export function punktyCiecia(bron, ruch, pchniecie) {
  const duzy = bron?.ksztalt === 'wielki_miecz';
  const poza = { typ: 'ostrze', ...ruch };
  const { dlon, w } = duzy ? chwytOburacz({eq:{bron}, poza}, 6.2, 1) : pozaReki(poza, 1, 6.2);
  const c = Math.cos(ruch.pochyl), s = Math.sin(ruch.pochyl);
  const odleglosc = duzy ? 11 : .9 + (bron?.ksztalt === 'szabla' ? 5.6 : 6.3) * (bron?.dl || 1);
  function punkt(d) {
    const y = dlon[1] + w[1]*d, z = dlon[2] + w[2]*d;
    return [dlon[0] + w[0]*d, c*y - s*z, s*y + c*z + ruch.wypad];
  }
  const przod = pchniecie ? (ruch.wysuniecie - 1) * 6 : 0;
  return { koniec: punkt(odleglosc + 2.45 + przod), srodek: punkt(odleglosc * .54 + przod) };
}

// Same projection before the worker has produced the contact frame.
export function rzutKontaktu(o, yaw, H) {
  const typ = o.eq?.bron?.ksztalt;
  if (!o.poza?.kontakt || !CHWYTY[typ]?.wysokosc) return;
  const { dlon: d } = chwytOburacz(o, 6.2, 1);
  const z = d[1] * Math.sin(o.pochyl) + d[2] * Math.cos(o.pochyl) + CHWYTY[typ].koniec - .65;
  return { x: H / 20 * z * Math.sin(yaw), y: H / 20 * z * Math.cos(yaw) * Math.sin(E) };
}

function model(o, faza) {
  const A = o.styl === 'A';
  const npc = o.rolaNPC;
  const czesci = [];
  const add = (sdf, mat, ext) => czesci.push(Object.assign({ sdf, mat }, ext || {}));
  const sw = Math.sin(faza * Math.PI * 2), chod = o.chod || o.bieg ? 1 : 0, bieg = o.bieg ? 1 : 0;
  const oddech = o.oddechMenu || o.oddech ? (1 - Math.cos(faza * Math.PI * 2)) * 0.5 : 0;
  const bok = o.krokBok || 0, tyl = o.krokTyl ? -0.7 : 1;
  const eq = o.eq || {};
  const dwie = !!CHWYTY[eq.bron?.ksztalt] || ['luk','kusza','lina'].includes(eq.bron?.ksztalt)
    || (eq.bron?.ksztalt === 'karabin' && (!eq.druga || eq.druga.ksztalt === 'kolczan'));
  // Brace only on planted feet. Keep the walking cycle, rolls and authored crouches intact.
  const garda = A && (dwie || o.oburacz) && !chod && !o.jazda && !o.biwak && !o.przewrot && !o.przysiad;
  const przysiad = o.przysiad || (garda ? .36 : 0);
  // The foot is planted at full stride, then clears the floor as it passes the other boot.
  const przejscie = chod ? Math.cos(faza * Math.PI * 2) : 0;
  const marsz = chod && o.cyklModelu && !o.poza && !o.przewrot && !bok && !o.krokTyl;
  const u = marsz ? Math.asin(sw) / (2 * Math.PI) : 0;
  // The supporting boot travels backwards at ground speed around mid-stance.
  // Ease the approach to each extreme so the knee can flex before toe-off.
  const podp = bieg ? .105 : .085;
  const odcinek = Math.abs(u) - podp;
  const wybieg = marsz ? (bieg ? 3.48 : 2.92) - podp * o.cyklModelu : 0;
  const krok = marsz ? odcinek <= 0 ? u * o.cyklModelu :
    Math.sign(u) * (podp * o.cyklModelu + wybieg * Math.tanh(odcinek * o.cyklModelu / wybieg)) : 0;
  const ciezar = marsz ? Math.sin(4 * Math.PI * faza) * (bieg ? .27 : .19) : 0;
  const jazda = o.jazda;
  const bob = jazda ? (1-jazda.zejscie)*(jazda.typ==='rower'?uniesienieRowerzysty(jazda,sw):3.18+.15*sw) : -1.65 * przysiad + (chod ? (1 - sw * sw) * (bieg ? 1.24 : .7) - .28 + ciezar : -.46 * oddech) - (o.przycup ? .7 : 0);
  const nogaL = marsz ? krok : chod ? sw * (bok ? (bieg ? .9 : .63) : bieg ? 2.85 : 1.92) * tyl : 0, nogaP = -nogaL;
  const uniesienie = marsz ? (bieg ? 2.12 : 1.4) : (bieg ? 1.85 : 1.1);
  const podL = Math.max(0, przejscie) * uniesienie, podP = Math.max(0, -przejscie) * uniesienie;
  const skret = chod && !o.poza ? sw * (bieg ? 0.84 : 0.54) : 0;
  const opoznienieDodatkow = chod ? Math.sin((faza - 0.15) * 2 * Math.PI) * (bieg ? 0.85 : 0.42) : 0;
  const falowanie = marsz ? Math.sin(2 * Math.PI * (faza - .27)) * (bieg ? 1.05 : .72) : 0;
  o.kolysanie = opoznienieDodatkow;
  const k = o.kolory;
  const kd = Object.assign({}, o.kolDod || {}, koloryEkwipunku(eq));
  const hy = (A ? 12.65 : 12.3) + bob * (jazda ? 1 : .86) + (chod ? 0.13 * Math.sin(4 * Math.PI * faza) : 0), hr = A ? 5.0 : 4.7; // głowa
  const ty = 6.2 + bob;

  const ster = jazda && pojazd(add,jazda,ty,kd,{kaps,sph,rbox,torusX,elip,cyl},eq.buty);
  if (jazda?.pusty) return {czesci,k,A,hy,hr,ty,kolory:kd};
  // buty i nogi
  if (!jazda)
  for (const [strona, krok, dy] of [[-1.55, nogaL, podL], [1.55, nogaP, podP]]) {
    // A planted lunge must not overpower the alternating stride of a moving swordsman.
    const str = Math.sign(strona);
    const dz = krok - (garda ? str * .55 : 0) + (strona < 0 ? 1 : -0.5) * (o.wykrok || 0) * (chod && o.poza?.typ === 'ostrze' ? .45 : 1.85);
    const rozstaw = garda ? .64 : CHWYTY[eq.bron?.ksztalt] ? .5 : o.poza?.typ === 'luk' && !chod ? .28 : 0;
    const sx = strona + str * (.9 * przysiad + rozstaw) + bok * sw * (strona * bok > 0 ? 1.2 : .45);
    if (A) {
      add(rbox([sx, 0.95 + dy, 0.35 + dz], o.detalBohatera ? [1.44, 1.04, 1.83] : [1.25, 0.95, 1.6], 0.75), 'buty', { podeszwa: dy });
      const kostka = [sx, 2.0 + dy, dz * 0.6], biodro = [garda ? strona : sx * 0.9, 4.3 + bob, 0];
      if (oddech || chod || przysiad) {
        const zgiecie = garda ? .38 * (1 + oddech) : .72 * oddech;
        const kolano = [
          sx + (garda ? str * .12 : 0),
          3.1 + bob * .45 + dy * .55,
          dz * .45 + zgiecie + dy * .8 + (1.3 + dz * .45) * przysiad + (chod ? .25 : 0),
        ];
        add(kaps(kostka, kolano, 1.15), 'spodnie');
        add(kaps(kolano, biodro, 1.15), 'spodnie');
      } else add(kaps(kostka, biodro, 1.15), 'spodnie');
      if (eq.buty?.cholewa) add(kaps([sx, 1.6 + dy, dz * 0.7], [sx * 0.95, 3.0 + dy * 0.6 + bob * 0.5, dz * 0.4], 1.3), 'buty', { fasety: true });
      if (eq.buty?.skrzydelka) add(elip([sx * 2.4, 1.9 + dy, dz - 0.3], [0.35, 0.75, 1.1]), 'eqBuz');
    } else {
      add(rbox([sx, 0.95 + dy, 0.3 + dz], [1.35, 0.95, 1.55], 0.3), 'buty');
      add(rbox([sx * 0.92, 3.1 + dy * 0.5 + bob * 0.5, dz * 0.5], [1.25, 1.35, 1.2], 0.3), 'spodnie');
    }
  }
  // tułów (z paskiem i guzikami jako wzór)
  const tulow = A ? elip([0, ty, 0], [2.8 + 0.10 * oddech, 2.5, 2.1 + 0.14 * oddech]) : rbox([0, ty, 0], [2.7, 2.3, 1.9], 0.55);
  const zb = eq.zbroja, matTulow = zb ? 'eqZ' : o.plaszcz ? 'plaszcz' : 'mundur';
  add(tulow, matTulow, { wzor: 'tulow', ty, kolczuga: zb?.ksztalt === 'kolczuga' });
  if (zb?.ksztalt === 'zebra') {
    // Kościane łuki zawijają się na boki. Z tyłu widać grzbiet, z przodu mostek.
    const mostek = kaps([0, ty - 1.15, 2], [0, ty + 1.35, 2], .47);
    const zebra = [-.85, .32, 1.49].map(y => kaps([0, ty + y, 1.93], [2.36, ty + y - .42, 1.36], .39));
    add(p => {
      const q = [Math.abs(p[0]), p[1], Math.abs(p[2])];
      return Math.min(mostek(q), zebra[0](q), zebra[1](q), zebra[2](q));
    }, 'eqZ2');
    for (const sx of [-1, 1]) add(elip([sx * 3.08, ty + 1.42, 0], [1.48, 1.05, 1.56]), 'eqZ2', { fasety: true });
  }
  if (zb?.ksztalt === 'skora') {
    for (const sx of [-1, 1]) add(kaps([sx * 1.65, ty + 1.75, 1.28], [sx, ty - .66, 1.9], .38), 'eqZ2');
  }
  if (zb?.ksztalt === 'kolczuga') {
    for (const sx of [-1, 1]) add(elip([sx * 2.95, ty + 1.55, .35], [1.45, 1.1, 1.56]), 'eqZ2', { fasety: true });
  }
  if (zb?.ksztalt === 'plyta') {
    // Zbroja płytowa: napierśnik z granią i złotą lamówką, dwustopniowe naramienniki, fartuch z płyt.
    add(elip([0, ty + .35, .5], [2.75, 2.25, 2.05]), 'eqZ', { fasety: true });
    add(kaps([0, ty + 1.9, 2.25], [0, ty - .9, 2.6], .3), 'eqZ2');
    for (const sx of [-1, 1]) {
      add(elip([sx * 3.15, ty + 1.75, .1], [1.85, 1.3, 1.9]), 'eqZ', { fasety: true });
      add(elip([sx * 3.45, ty + .85, .1], [1.5, .75, 1.65]), 'eqZ2', { fasety: true });
      add(rbox([sx * 1.6, ty - 2.35, .75], [1.2, 1.05, 1.5], .35), 'eqZ', { fasety: true });
    }
  }
  if (zb?.ksztalt === 'szata') add(A ? elip([0, ty - 2.2, 0], [3.3, 1.8, 2.5]) : rbox([0, ty - 2.2, 0], [3.2, 1.4, 2.3], 0.4), 'eqZ', { wzor: 'pola' });
  if (o.dol) add(A ? elip([0, ty - 1.9, 0], [3.4, 1.4, 2.4]) : rbox([0, ty - 1.9, 0], [3.3, 1.1, 2.2], 0.4), o.plaszcz ? 'plaszcz' : 'mundur', { wzor: 'pola' });
  // ręce
  // Kufer: zgięty łokieć, jednoręczny miecz ukośnie przed tułowiem.
  const mieczKufra = o.portret && o.calyStroj && !o.poza && eq.bron?.ksztalt === 'miecz';
  // Keep the clean walking pose for cuts that arrive before the full attack sprite.
  const warstwa = o.warstwaBroni && !o.przewrot && !o.biwak && !o.portret
    && (!chod || Number.isInteger(faza*4));
  const lewaRuchoma = dwie || eq.druga?.typ === 'bron' || eq.druga?.ksztalt === 'kula';
  const ramiona = [];
  const osloniety = o.detalBohatera && !o.portret && (o.tarcza || ['tarcza_okragla', 'tarcza_herbowa'].includes(eq.druga?.ksztalt));
  const rekaL = chod ? -sw * (bieg ? 2.85 : 1.95) * tyl : 0, rekaP = -rekaL;
  for (const [sx, dz, bron] of [[-1, rekaL, false], [1, rekaP, true]]) {
    const startReki = czesci.length;
    const bark = [sx * 2.8, ty + 1.6 + sx * skret * .26, sx * skret];
    let dlon = bron && o.bron ? [sx * 3.6, ty - 1.0, 1.2] : [sx * 3.6, ty - 1.4, dz];
    if (chod) {
      const n = bron && o.bron ? .48 : 1;
      dlon[2] = (bron && o.bron ? 1.1 : .45) + n * dz;
      dlon[1] += n * (Math.abs(dz) * .32 + Math.max(0, dz) * .22 + bieg * .36);
      dlon[0] += sx * Math.abs(skret) * .42;
    }
    const pz = bron && mieczKufra
      ? { dlon: [3.4, ty - 1.6, 2.55], w: n3([-.84, .5, .36]) }
      : chwytOburacz(o, ty, sx) ?? (o.poza ? pozaReki(o.poza, sx, ty) : null);
    if (o.biwak) {
      const { ogien, reka, zdejmij, rozwin, bok } = o.biwak;
      const siega = sx > 0 ? ogien : rozwin;
      dlon = [sx*(3.6+2.2*siega+1.6*reka-2*bok), ty-1.4-1.3*siega+reka*(7+3*zdejmij), 1+4*siega+2*bok];
    }
    if (ster) {
      const t = jazda.zejscie;
      const chwyt = chwytRoweru(jazda,sx,ster);
      dlon = dlon.map((v,i)=>chwyt[i]*(1-t)+v*t);
    }
    if (o.przewrot) dlon = [sx * 2.4, ty + .35, 3.2];
    if (pz && o.poza?.przejscie < 1 && !CHWYTY[eq.bron?.ksztalt]) {
      const t = o.poza.przejscie;
      const miecz = bron && eq.bron?.ksztalt === 'miecz';
      const od = miecz ? [3.4, ty - 1.6, 2.55] : dlon;
      pz.dlon = pz.dlon.map((v,i) => od[i]*(1-t)+v*t);
      if (bron && pz.w) {
        const os = miecz ? [-.84,.5,.36] : eq.bron?.ksztalt === 'siekiera' ? [.73,-.52,.51] : null;
        if (os) pz.w = n3(pz.w.map((v,i) => os[i]*(1-t)+v*t));
      }
    }
    // In the trunk the dart stays attached, there is no projectile layer.
    if (bron && pz && o.portret && o.poza?.typ === 'lina')
      pz.w = n3([.5-.6*o.poza.a, -.8+o.poza.a, .3+o.poza.a]);
    if (pz) { dlon = pz.dlon; if (sx === 1) o._w = pz.w; else o._lewa = pz.dlon; }
    if (o.detalBohatera && !pz && !o.przewrot && !o.biwak && (bron ? eq.bron : eq.druga)?.ksztalt === 'pistolet') {
      dlon = [sx*3.4,ty-.26+sx*.17, (bron ? 4.12 : 3.25)+dz*.14];
    }
    if (bron && osloniety && chod && !pz && ['miecz','szabla'].includes(eq.bron?.ksztalt)) {
      // Carry clear of the rim. A sideways blade projects into the torso in profile.
      dlon[2] = 2.72 + dz*.18;
      o._w = n3([.52, -.08, .87]);
    }
    if (!bron && osloniety) {
      // Carry the shield ahead of the chest even at the rear of the stride.
      // Brace the elbow during a cut instead of swinging the shield through the body.
      dlon = [-3.45, ty - .58 + Math.abs(dz)*.12, 3.82 + (pz ? .18 : dz*.13)];
    }
    if (A) {
      const rekaMat = zb && zb.ksztalt !== 'skora' ? 'eqZ' : 'mundur';
      const lokiec = [(bark[0] + dlon[0]) / 2 + sx * .24, (bark[1] + dlon[1]) / 2 - .18,
        (bark[2] + dlon[2]) / 2 - (chod && !pz ? .55 + bieg * .48 : .22)];
      if (CHWYTY[eq.bron?.ksztalt] || (bron && mieczKufra)) { lokiec[0] += sx * .72; lokiec[1] -= .85; }
      add(kaps(bark, lokiec, npc ? 1.24 : 1.06), rekaMat);
      if (npc && (o.mankiet || o.podwiniete)) {
        const brzeg = lokiec.map((v,i) => v + .26 * (dlon[i]-v));
        add(kaps(lokiec, brzeg, 1.14), npc === 'straz' || o.mankiet ? 'mosiadz' : 'biel');
      }
      add(kaps(lokiec, dlon, 0.87), o.mankiet ? 'pas' : o.podwiniete && rekaMat === 'mundur' ? 'skora' : rekaMat);
      add(sph(dlon, o.detalBohatera || npc ? 1.12 : 0.95), 'skora');
    } else {
      add(rbox([(bark[0] + dlon[0]) / 2, (bark[1] + dlon[1]) / 2 + 0.3, (bark[2] + dlon[2]) / 2], [0.9, 1.6, 0.9], 0.25, sx * 0.12), 'mundur');
      add(rbox(dlon, [0.95, 0.95, 0.95], 0.35), 'skora');
    }
    if (warstwa && (bron || lewaRuchoma)) {
      ramiona.push(bark);
      for (let i=startReki; i<czesci.length; i++) czesci[i].ruchoma = true;
    }
    if (sx === 1) o._dlon = dlon; else o._dlonL = dlon;
  }
  // głowa
  // Anchor the neck to the torso before applying the independent head turn.
  if (A) {
    kd.szyja = '#' + przesun(hexc(kd.skora || k.skora || '#f1c7a5'),-.008,-.02,-.092).map(v=>v.toString(16).padStart(2,'0')).join('');
    add(stozek([0,ty+1.23,-.19],[0,hy-1.55,.18],1.67,1.43),'szyja');
  }
  const rysy = A && o.twarzId !== undefined;
  const twarz = rysy ? TWARZE[o.plec === 'k' ? 'k' : 'm'][numerTwarzy(o.twarzId)] : PROFIL_NPC;
  const zarost = rysy ? numerZarostu(o.plec ?? 'm', o.zarost) : 0;
  const mina = rysy && !o.spi ? o.mina ?? (o.poza?.typ === 'ostrze' ? 'zlosc' : '') : '';
  const poczatekGlowy = czesci.length;
  const hc = [0, hy, 0];
  if (A) {
    add(glowaChibi(hc, hr, twarz), 'skora', { glowa: hc, hr });
    // The bandit's face wrap covers the tip of the nose.
    if (npc !== 'bandyta') {
      if (twarz.grzbiet)
        add(stozek([0,hy+.14,4.90],[0,hy-.78,5.13],.13,.28),'skora');
      add(elip([0,hy+(twarz.nosY ?? -.66),twarz.nosZ ?? 5.09],[twarz.nos,.33,twarz.nos+.02]), 'skora');
    }
  } else add(rbox(hc, [hr, hr * 0.92, hr * 0.92], 1.5), 'skora', { glowa: hc, hr });
  if (A) { add(sph([-hr * 0.98, hy - 0.4, 0], 0.8), 'skora'); add(sph([hr * 0.98, hy - 0.4, 0], 0.8), 'skora'); }
  // włosy
  const detalWlosow = o.detalBohatera || (npc && !o.helm && !eq.helm) || (o.portret && !!o.fryzId);
  const hairCut = (base, niz) => wKuli(base.srodek, base.promien, p => {
    const z = p[2];
    const linia = z > 0 ? -.05*hr + z*(detalWlosow ? .66 : .55)
      : niz*hr + z*.15 + (A ? podciecieKarku(z+.5)*.82 - .05*Math.min(3,Math.max(0,-z))**2 : 0);
    return Math.max(base(p), (linia - (p[1]-hy))*.8);
  });
  const kryjeWlosy = o.biwak?.zdejmij > .2 ? false : eq.helm ? (eq.helm.ksztalt === 'czaszka' || eq.helm.ksztalt === 'kopula' || eq.helm.ksztalt === 'skorzany') : (o.helm && o.helmTyp !== 'kaszkiet');
  if (npc === 'bandyta') {
    // An open hood with a high face wrap. Leave an eye slit even at H=20.
    const kaptur = elip([0,hy+.6,-.87], [6.05,5.94,5.67]);
    add(p => Math.max(kaptur(p), p[2]-1.45-.14*Math.abs(p[0])-.48*(p[1]-hy)), 'kaptur');
    add(stozek([0,hy+4,-2],[-2,hy+4.9,-6.5],2.42,.4),'kaptur');
    add(elip([0,hy-2.55,2.4],[4.86,1.98,2.85]),'szal');
    add(stozek([-3,hy-3,-2],[-7+opoznienieDodatkow,hy-2,-4],1.27,.33),'szal');
    kd.kaptur = '#393140'; kd.szal = '#bd3525';
  } else if (A && o.fryz) fryzuraChibi(o.fryz, add, hairCut, hy, hr, o.fryzId ?? (npc ? o.fryz : undefined), marsz ? falowanie : opoznienieDodatkow, kryjeWlosy && (eq.helm?.ksztalt || 'kopula'), falowanie, detalWlosow);
  else if (!kryjeWlosy) {
    if (A) {
      add(hairCut(sph([0, hy + 0.5, -0.35], hr + 0.5), -0.35), 'wlosy');
      // grzywka – kilka kosmyków
      add(elip([-1.4, hy + hr * 0.62, hr * 0.62], [2.2, 1.1, 1.2]), 'wlosy');
      add(elip([1.6, hy + hr * 0.68, hr * 0.5], [1.8, 1.0, 1.2]), 'wlosy');
      if (o.plec === 'k') {
        add(kaps([-hr * 0.82, hy - 0.5, -0.8], [-hr * 0.9, hy - 4.3, -0.4], 0.95), 'wlosy', { warkocz: 1 });
        add(sph([-hr * 0.9, hy - 4.6, -0.4], 0.75), 'mosiadz');
        add(elip([0, hy - 1.6, -hr * 0.85], [hr * 0.85, 2.2, 1.4]), 'wlosy');
      }
    } else {
      add(rbox([0, hy + hr * 0.7, -0.3], [hr + 0.35, hr * 0.3, hr + 0.15], 0.6), 'wlosy');
      add(rbox([0, hy + 0.2, -hr * 0.62], [hr + 0.35, hr * 0.7, hr * 0.5], 0.6), 'wlosy');
      if (!o.helm) for (const [x, z, r] of [[-2.2, 1.8, -0.5], [0.4, 2.6, 0.2], [2.4, 1.4, 0.55], [-0.5, -1.5, -0.2], [1.8, -1.2, 0.4]])
        add(rbox([x, hy + hr + 0.2, z], [1.2, 0.8, 1.1], 0.2, r), 'wlosy');
      add(rbox([-1.0, hy + hr * 0.45, hr * 0.78], [1.7, 0.9, 0.5], 0.2, -0.35), 'wlosy');
      add(rbox([1.6, hy + hr * 0.5, hr * 0.75], [1.2, 0.8, 0.5], 0.2, 0.3), 'wlosy');
      if (o.plec === 'k') { add(rbox([-hr - 0.2, hy - 2.5, -0.6], [0.9, 2.6, 0.9], 0.35), 'wlosy'); add(rbox([-hr - 0.2, hy - 5.2, -0.6], [0.7, 0.5, 0.7], 0.2), 'mosiadz'); }
    }
  }
  // The hero's beard follows head rotation. Leave the mouth and nose clear at all angles.
  if (zarost === 2) {
    add(elip([0,hy-3.66,3.12],[3.27,2.1,1.53]),'wlosy');
    add(elip([0,hy-4.65,3.55],[2.12,1.45,1.32]),'wlosy');
    for (const side of [-1,1]) {
      // Two tapered halves start under the nose, curving back toward the cheeks.
      add(stozek([side*.29,hy-1.10,4.96],[side*.97,hy-1.18,4.87],.27,.365),'wlosy');
      add(stozek([side*.97,hy-1.18,4.87],[side*2.08,hy-1.88,4.31],.365,.21),'wlosy');
      add(elip([side*2.39,hy-3.02,2.85],[1.35,1.81,1.28]),'wlosy');
      add(elip([side*1.35,hy-4.55,3.65],[1.18,1.28,1.06]),'wlosy');
    }
  }
  // Broda (krasnoludy z fortów, etap 6): gęsta, szeroka pod twarzą, z wąsem; kolor włosów, mosiężna obrączka na końcu.
  if (o.broda) {
    add(elip([0, hy - hr * 0.62, hr * 0.5], [hr * 0.78, hr * 0.62, hr * 0.5]), 'wlosy');
    add(elip([0, hy - hr * 1.15, hr * 0.42], [hr * 0.42, hr * 0.42, hr * 0.38]), 'wlosy');
    add(elip([-hr * 0.32, hy - hr * 0.18, hr * 0.86], [hr * 0.34, 0.45, 0.42]), 'wlosy');
    add(elip([hr * 0.32, hy - hr * 0.18, hr * 0.86], [hr * 0.34, 0.45, 0.42]), 'wlosy');
    if (o.broda === 2) add(cyl([0, hy - hr * 1.32, hr * 0.42], 0.6, 0.35), 'mosiadz');
  }
  // Kajmani pysk (forty Brazylii, Kajmanie Bractwo): wydłużona górna szczęka z nozdrzami, ciemniejsza dolna, zęby po bokach;
  // ogon od bioder i grzebień łusek wzdłuż karku, pleców i ogona (kolor `pletwa`).
  if (o.pysk) {
    add(elip([0, hy - 1.6, 4.4], [2.7, 1.35, 3.2]), 'skora');
    add(elip([0, hy - 2.9, 4.0], [2.3, 0.8, 2.9]), 'pletwa');
    for (const sx of [-1, 1]) for (const z of [3.9, 5.1, 6.2]) add(sph([sx * (2.35 - (z - 3.9) * 0.18), hy - 2.25, z], 0.36), 'biel');
    for (const sx of [-1, 1]) add(sph([sx * 0.7, hy - 0.45, 7.2], 0.32), 'oko');
  }
  if (o.ogon) {
    add(kaps([0, 4.2, -1.6], [0, 2.0, -5.0], 1.15), 'skora');
    add(kaps([0, 2.0, -5.0], [0.3, 1.0, -7.8], 0.6), 'skora');
    for (const [y, z, yy, zz] of [[hy + 1.4, -hr * 0.85, hy + 1.6, -hr * 0.85 - 1.2], [hy - 1.4, -hr * 0.9, hy - 1.3, -hr * 0.9 - 1.1],
      [8.6, -2.2, 8.8, -3.3], [6.8, -2.3, 7.0, -3.4], [3.6, -3.2, 4.3, -3.9], [2.4, -5.0, 3.1, -5.5]] as number[][])
      add(stozek([0, y, z], [0, yy, zz], 0.6, 0.1), 'pletwa');
  }
  if (npc === 'handel') {
    // Linen apron and a projecting coin pouch.
    add(rbox([0,ty-.75,2.03],[2.25,2.57,.48],.32),'fartuch');
    add(elip([2.37,ty-1.6,2.1],[1.36,1.5,1.01]),'pas');
    add(sph([2.37,ty-.79,2.92],.62),'mosiadz');
    kd.fartuch = '#d5b17b';
  }
  if (npc === 'herszt' || npc === 'handel') {
    add(cyl([0,hy+2.36,-.16],5.49,.54),npc === 'herszt' ? 'mosiadz' : 'pas');
    if (npc === 'herszt') {
      add(stozek([-4,hy+2.9,1],[-6.94,hy+6.6,-1],1.13,.26),'szal');
      kd.szal = '#d44a2d';
    }
  }
  // ---- warstwy ekwipunku ----
  const poczatekHelmu = czesci.length;
  if (eq.helm) helmEq(add, eq.helm, hy, hr);
  else if (o.helm) {
    if (o.helmTyp === 'kaszkiet') { // czapka z daszkiem jak u strażnika (wzór 1)
      if (A) {
        add(elip([0, hy + hr * 0.7, -0.2], [hr * 1.02, hr * 0.5, hr * 1.02]), 'czapka', { wzor: 'czapka', cy: hy + hr * 0.5 });
        add(elip([0, hy + hr * 0.42, hr * 0.85], [hr * 0.75, 0.35, 1.5]), 'czapkaCiemna');
        add(sph([0, hy + hr * 0.85, hr * 0.9], 0.6), 'mosiadz');
      } else {
        add(rbox([0, hy + hr * 0.72, -0.2], [hr + 0.3, hr * 0.3, hr + 0.3], 0.6), 'czapka', { wzor: 'czapka', cy: hy + hr * 0.5 });
        add(rbox([0, hy + hr * 0.38, hr * 0.95], [hr * 0.8, 0.3, 1.3], 0.15), 'czapkaCiemna');
      }
    } else { // hełm-kopuła z mosiężnym pasem (wzór 2)
      if (A) {
        const hc2 = [0, hy + 0.3, -0.2];
        add(p => Math.max(sph(hc2, hr * 1.1)(p), (hy + hr * 0.48 - p[1] - Math.max(0, -p[2]) * 0.5) * 0.9), 'helm', { wzor: 'pasHelmu' });
        add(cyl([0, hy + hr * 0.48, -0.2], hr * 1.13, 0.4), 'helm');
      } else {
        add(rbox([0, hy + hr * 0.78, -0.15], [hr + 0.45, hr * 0.5, hr + 0.4], 1.4), 'helm', { wzor: 'pasHelmu', fasety: true });
        add(rbox([0, hy + hr * 0.36, -0.15], [hr + 0.65, 0.45, hr + 0.6], 0.2), 'helm', { fasety: true });
      }
    }
  }
  if (o.biwak?.zdejmij) {
    const t = o.biwak.zdejmij;
    for (const cz of czesci.slice(poczatekHelmu)) {
      const sdf = cz.sdf;
      cz.sdf = p => sdf([p[0] - 6*t*t, p[1] - 5*Math.sin(t*2), p[2] - 3*t]);
    }
  }
  if (skret && !o.glowaSkret) o.glowaSkret = -skret * .11;
  // Position the skull just forward of the spine. Hair, headgear and eyes
  // share this transform. Directions such as the eye normal only rotate.
  const przod = A ? .85 : 0;
  if (przod || o.glowaSkret) {
    const cos = Math.cos(o.glowaSkret || 0), sin = Math.sin(o.glowaSkret || 0);
    // Distance and material lookups consume this coordinate immediately.
    const lokalny = [0,0,0];
    const odwrotGlowy = p => {
      const z = p[2]-przod;
      lokalny[0] = cos*p[0] - sin*z;
      lokalny[1] = p[1];
      lokalny[2] = sin*p[0] + cos*z;
      return lokalny;
    };
    const obrotGlowy = (p, kierunek = false) => [cos*p[0] + sin*p[2], p[1], -sin*p[0] + cos*p[2] + (kierunek ? 0 : przod)];
    for (const cz of czesci.slice(poczatekGlowy)) {
      const pole = cz.sdf;
      const lokalne = p => pole(odwrotGlowy(p));
      cz.sdf = pole.srodek ? wKuli(obrotGlowy(pole.srodek),pole.promien,lokalne) : lokalne;
      cz.odwrotGlowy = odwrotGlowy;
      if (cz.glowa) cz.obrotGlowy = obrotGlowy;
    }
  }
  if (o.peleryna) add(A ? elip([0, ty + 1.9, -0.1], [3.9, 1.5, 2.9]) : rbox([0, ty + 1.8, -0.1], [3.8, 1.2, 2.7], 0.5), o.peleryna, { wzor: o.peleryna === 'lisc' ? 'liscie' : 'zapinka' });
  if (o.rekrut && !zb) {
    // Folded red kerchief, brass pin and loose ends trailing behind the collar.
    add(A ? elip([0,ty+1.51,.15],[2.94,.76,2.29]) : elip([0,ty+1.6,.24],[3.17,.87,2.52]),'szal');
    add(kaps([-1.85,ty+1.58,1.76],[-.65,ty+.54,2.04],.54),'szal');
    add(sph([1.66,ty+1.37,2.01],.48),'mosiadz');
    const wiatr = jazda ? 3.1*(1-jazda.zejscie)*(1-jazda.podpora) : (chod ? 1.5 + bieg * 1.6 : 0) + opoznienieDodatkow;
    add(kaps([-1.8,ty+1.7,-1.7],[-3.4+opoznienieDodatkow+falowanie,ty-1.6+wiatr*.69+falowanie*.55,-3.2-wiatr-(marsz ? 1.45 : 0)],o.detalBohatera ? 1.02 : .76),'szal');
    add(kaps([-1.8,ty+1.66,-1.78],[-2.2+falowanie*.62,ty-2.24+wiatr*.55-falowanie*.43,-2.8-wiatr],.6),'szal');
    add(rbox([-2.48,ty-.9,.41],[.86,1,1.2],.32),'pas');
    add(sph([-2.71,ty-.73,1.58],.29),'mosiadz');
  }
  if (o.szal) add(A ? elip([0, ty + 2.4, 0.1], [2.8, 0.9, 2.4]) : rbox([0, ty + 2.4, 0.1], [2.7, 0.7, 2.3], 0.35), 'szal');
  if (zb?.ksztalt === 'plaszcz' || zb?.ksztalt === 'plyta') plaszczEq(add, ty, o, faza);
  if (o.naramiennik || zb?.naramiennik) add(A ? elip([3.3, ty + 2.0, 0], [1.6, 1.0, 1.6]) : rbox([3.3, ty + 1.9, 0], [1.5, 0.8, 1.5], 0.3), 'mosiadz', { fasety: !A });
  if (o.kaptur) add(A ? elip([0, hy - 2.2, -hr * 0.8], [hr * 0.9, 2.0, 1.6]) : rbox([0, hy - 2.2, -hr * 0.8], [hr * 0.85, 1.7, 1.4], 0.5), o.kaptur);
  const startDrugiej = czesci.length;
  if (osloniety) {
    // Rotate the face outwards around the grip. Both profiles show the rim and boss.
    const [x,y,z] = o._dlonL, c = [x-.62,y+.2,z+.96];
    const tarcza = (sdf, mat, ext) => add(p => {
      const dx = p[0]-c[0], dz = p[2]-c[2];
      return sdf([c[0]+.707107*(dx+dz),p[1],c[2]+.707107*(dz-dx)]);
    }, mat, ext);
    drugaEq(tarcza, eq.druga ?? {ksztalt:'tarcza_okragla'}, o, ty, c);
    if (!eq.druga) Object.assign(kd, {eqD:k.stal ?? '#a9b1bd', eqDc:'#737f98', eqD2:'#d0a548', eqDz:'#ffe09a'});
  }
  else if (eq.druga) drugaEq(add, eq.druga, o, ty);
  else if (o.tarcza) {
    const c = [-4.6, ty - 0.2, 1.3];
    if (A) { add(elip(c, [2.1, 2.5, 0.45]), 'mosiadz'); add(elip([c[0], c[1], c[2] + 0.35], [1.7, 2.1, 0.3]), 'stal', { wzor: 'szachy', cc: c }); }
    else { add(rbox(c, [2.0, 2.4, 0.35], 0.4), 'mosiadz'); add(rbox([c[0], c[1], c[2] + 0.3], [1.6, 2.0, 0.25], 0.3), 'stal', { wzor: 'szachy', cc: c }); }
  }
  const d = o._dlon;
  if (warstwa && lewaRuchoma && eq.druga?.ksztalt !== 'kolczan')
    for (let i=startDrugiej; i<czesci.length; i++) czesci[i].ruchoma = true;
  const startBroni = czesci.length;
  const eb = eq.bron, ks = eb?.ksztalt;
  let ostrze;
  if (ks === 'pistolet' && o.poza?.typ === 'luk') bronEq(add, eb, d, [0,0,1], ty);
  else if (eb && o.poza && o.poza.typ === 'luk' && o._lewa && ks !== 'luk') bronStrzelecka(add, eb, o._lewa, d);
  else if (eb && !(o.poza && o.poza.typ === 'luk' && o._lewa)) ostrze = bronEq(add, eb, d, o._w, ty, false, mieczKufra ? Math.PI / 2 : o.poza?.roll, o.portret);
  else if (o.poza && o.poza.typ === 'luk' && o._lewa) {
    const dl = eb?.dl || 1, mb = eb ? 'eqB' : 'drewno';
    const u = o.poza.uniesienie ?? 1;
    const h = o._lewa, P = f => [h[0] - Math.sin(f) * 7.0 * 0.6 * dl, h[1] + Math.sin(f) * 7.0 * 0.8 * dl, h[2] + (Math.cos(f) - 1) * 2.6 + 0.4 + (1 - u) * Math.sin(f) * 2.1];
    for (let i = 0; i < 8; i++) { const f0 = -1.2 + i * 0.3, f1 = f0 + 0.3; add(kaps(P(f0), P(f1), 0.42), mb, { cienka: 1 }); }
    if (eb?.zdobienie) add(sph(h, 0.55), 'eqBz');
    const g = P(1.2), dd = P(-1.2), r = d; // cięciwa do prawej dłoni
    add(kaps(g, r, 0.14), 'cieciwa', { cienka: 1 }); add(kaps(dd, r, 0.14), 'cieciwa', { cienka: 1 });
    if (!o.poza.puszczona && u >= 0.55) { const czub = [h[0], h[1], h[2] + 2.8]; add(kaps(r, czub, 0.24), 'drewno', { cienka: 1 }); add(sph(czub, 0.4), 'stal');
      add(kaps(r, [r[0], r[1], r[2] + 1.0], 0.42), 'biel', { cienka: 1 }); }
  } else if (o._w && (o.bron === 'miecz' || o.bron === 'szabla')) {
    const w = o._w, pt = (k) => [d[0] + w[0] * k, d[1] + w[1] * k, d[2] + w[2] * k];
    let pr = Math.abs(w[1]) < 0.95 ? n3([w[2], 0, -w[0]]) : [1, 0, 0];
    const g = pt(0.6);
    add(kaps(pt(-0.9), pt(0.4), 0.38), 'drewno');
    add(kaps([g[0] - pr[0] * 1.2, g[1] - pr[1] * 1.2, g[2] - pr[2] * 1.2], [g[0] + pr[0] * 1.2, g[1] + pr[1] * 1.2, g[2] + pr[2] * 1.2], 0.36), 'mosiadz');
    const koniec = pt(7.2);
    add(kaps(pt(0.9), koniec, 0.42), 'stal', { cienka: 1 });
    add(sph(pt(-1.05), 0.45), 'mosiadz');
    ostrze = { koniec, srodek: pt(4.6) };
  } else if (o._w && (o.bron === 'kostur' || o.bron === 'pierscien' || o.bron === 'galaz')) {
    const w = o._w, pt = (k) => [d[0] + w[0] * k, d[1] + w[1] * k, d[2] + w[2] * k];
    add(kaps(pt(-4.5), pt(3.6), 0.48), 'drewno', { cienka: 1 });
    add(sph(pt(4.7), 1.3), 'mosiadz');
  } else if (npc && (o.bron === 'miecz' || o.bron === 'szabla')) {
    // Rest the blade outside the head silhouette. Keep attack transforms intact.
    const luk = o.bron === 'szabla';
    const pt = a => [d[0] + a * 5.7, d[1] + a * (luk ? 1.2 + 2.8*a : 1.45), d[2] + a * 3.6];
    add(kaps(pt(-.23),pt(.22),.46),'drewno');
    const g = pt(.17);
    add(kaps([g[0]-.52,g[1]+1.21,g[2]],[g[0]+.52,g[1]-1.21,g[2]],.42),'mosiadz',{cienka:1});
    add(stozek(pt(.22),pt(.7),.67,.57),'stal',{cienka:1});
    add(stozek(pt(.7),pt(1.09),.57,.14),'stal',{cienka:1});
    kd.stal = '#cadfe7';
  } else if (o.bron === 'miecz') {
    add(rbox([d[0], d[1] + 0.2, d[2]], [0.35, 0.9, 0.35], 0.1), 'drewno');
    add(rbox([d[0], d[1] + 1.25, d[2]], [1.2, 0.3, 0.4], 0.15), 'mosiadz');
    add(rbox([d[0], d[1] + 4.3, d[2]], [0.45, 2.9, 0.18], 0.1), 'stal', { cienka: 1 });
    add(sph([d[0], d[1] - 0.85, d[2]], 0.45), 'mosiadz');
  } else if (o.bron === 'szabla') {
    for (let i = 0; i < 6; i++) { const a = i / 5; add(kaps([d[0] + a * a * 1.6, d[1] + 1 + a * 5.2, d[2]], [d[0] + (a + .2) * (a + .2) * 1.6, d[1] + 1 + (a + .2) * 5.2, d[2]], 0.38 - a * 0.1), 'stal', { cienka: 1 }); }
    add(rbox([d[0], d[1] + 0.9, d[2]], [1.0, 0.3, 0.4], 0.15), 'mosiadz');
  } else if (o.bron === 'luk') {
    const cx = d[0] - 1.9, cy = d[1];
    for (let i = 0; i < 8; i++) { const a0 = -1.25 + i * 2.5 / 8, a1 = a0 + 2.5 / 8;
      add(kaps([cx + Math.cos(a0) * 1.9, cy + Math.sin(a0) * 5.2, d[2]], [cx + Math.cos(a1) * 1.9, cy + Math.sin(a1) * 5.2, d[2]], 0.42), 'drewno', { cienka: 1 }); }
    add(kaps([cx + Math.cos(-1.25) * 1.9, cy - Math.sin(1.25) * 5.2, d[2]], [cx + Math.cos(1.25) * 1.9, cy + Math.sin(1.25) * 5.2, d[2]], 0.13), 'cieciwa', { cienka: 1 });
  } else if (o.bron === 'kostur' || o.bron === 'pierscien' || o.bron === 'galaz') {
    add(kaps([d[0], 0.6, d[2]], [d[0], ty + 6.5, d[2]], 0.48), 'drewno', { cienka: 1 });
    if (o.bron === 'kostur') add(sph([d[0], ty + 7.4, d[2]], 1.25), 'mosiadz', { fasety: !A });
    if (o.bron === 'pierscien') add(torusX([d[0], ty + 7.7, d[2]], 1.2, 0.42), 'mosiadz');
    if (o.bron === 'galaz') { add(kaps([d[0], ty + 4.8, d[2]], [d[0] - 1.6, ty + 6.4, d[2]], 0.35), 'drewno');
      add(elip([d[0] - 2.3, ty + 7.1, d[2]], [1.2, 0.7, 0.5]), 'lisc'); add(elip([d[0] + 0.9, ty + 7.4, d[2]], [1.2, 0.7, 0.5]), 'lisc'); }
  }
  if (o.pas) czesci[czesci.findIndex(c => c.wzor === 'tulow')].skos = 1;
  if (warstwa) for (let i=startBroni; i<czesci.length; i++) czesci[i].ruchoma = true;
  if (rysy) {
    if (zarost === 1) {
      const skora = hexc(k.skora);
      const cien = w => '#' + hexc(k.wlosy).map((v,i)=>Math.round(v*w+skora[i]*(1-w)).toString(16).padStart(2,'0')).join('');
      kd.zarost = cien(.44);
      kd.zarostCien = cien(.62);
    }
    kd.brwi = '#' + hexc(k.wlosy || '#553522').map(v=>Math.round(v*.54).toString(16).padStart(2,'0')).join('');
    kd.piegi = '#' + hexc(k.skora).map(v=>Math.round(v*.69).toString(16).padStart(2,'0')).join('');
  }
  return { czesci, k, A, hy, hr, ty, ramiona, ostrze,
    zarost, rysy: rysy ? twarz : undefined, mina, portret: o.portret, oczyX: rysy ? twarz.oczy : undefined, lina: ks === 'lina' ? d : undefined, kolory: kd, kolorOczu: o.kolorOczu, usta: o.portret ? { y: -.33, w: .136, h: .04, usmiech: .45 } : o.oddechMenu ? { y: -0.43, w: 0.12, h: 0.035 + 0.045 * oddech } : o.ustaD, bezRumiencow: o.bezRumiencow };
}

// ---------- ekwipunek z opisu (content/naPostaci.ts): każdy przedmiot ze swoim kształtem i kolorami ----------
function koloryEkwipunku(eq) {
  const kd = {};
  const h = eq.helm;
  if (h) { kd.eqH = h.kolor; kd.eqH2 = h.kolor2 || ciemniej(h.kolor, -0.16); kd.eqHz = h.zdobienie || ciemniej(h.kolor, -0.22); kd.eqRog = h.rogi || '#ece4d4'; kd.eqPio = h.pioro || '#efe3c8'; }
  const b = eq.bron;
  if (b) { kd.eqB = b.kolor; kd.eqB2 = b.kolor2 || '#7b4a2b'; kd.eqBz = b.zdobienie || kd.eqB2; kd.eqBk = b.krysztal || '#9fd0ff'; }
  const d = eq.druga;
  if (d?.typ === 'bron') { kd.eqL = d.kolor; kd.eqL2 = d.kolor2 || '#7b4a2b'; kd.eqLz = d.zdobienie || kd.eqL2; kd.eqLk = d.krysztal || '#9fd0ff'; }
  else if (d) { kd.eqD = d.kolor; kd.eqD2 = d.kolor2 || ciemniej(d.kolor); kd.eqDz = d.zdobienie || kd.eqD2; kd.eqDc = ciemniej(d.kolor, -0.1); kd.eqStrz = d.strzaly || '#efe3c8'; }
  const z = eq.zbroja;
  if (z) { kd.eqZ = z.ksztalt === 'plaszcz' ? (z.kolor2 || '#3a2a3a') : z.kolor; kd.eqZ2 = z.ksztalt === 'plyta' ? z.zdobienie || ZLOTO_LAMOWKI : z.kolor2 || ciemniej(z.kolor); kd.eqP = z.ksztalt === 'plyta' ? z.kolor2 || '#a82430' : z.kolor; kd.eqPz = z.zdobienie || '#d0a548'; }
  const u = eq.buty;
  if (u) { kd.buty = u.kolor; kd.eqBuz = u.skrzydelka || '#efe3c8'; }
  return kd;
}

function helmEq(add, h, hy, hr) {
  const k = h.ksztalt || 'kopula';
  if (k === 'czaszka') {
    const skorupa = sph([0, hy + .68, -.3], hr * 1.14);
    add(p => Math.max(skorupa(p), hy + 1.65 - p[1] - Math.max(0, -p[2]) * .72), 'eqH', { fasety: true });
    add(elip([0, hy + 3.42, hr * .81], [3.65, 2.14, 1.48]), 'eqH');
    for (const sx of [-1, 1]) {
      add(elip([sx * 1.72, hy + 3.55, hr * 1.04], [1.03, .97, .44]), 'eqH2');
      add(stozek([sx * 4.56, hy + 2.27, 1.86], [sx * 4.64, hy - .82, 2.13], 1.04, .5), 'eqH');
      for (const x of [.44, 1.36]) add(kaps([sx*x, hy + 2.32, hr], [sx*x, hy + 1.28, hr], .39), 'eqH');
    }
    add(stozek([0, hy + 2.46, hr * 1.075], [0, hy + 3.17, hr * 1.08], .44, .1), 'eqH2');
  } else if (k === 'kopula' || k === 'skorzany') {
    const hc2 = [0, hy + 0.3, -0.2];
    add(p => Math.max(sph(hc2, hr * 1.1)(p), (hy + hr * 0.48 - p[1] - Math.max(0, -p[2]) * 0.5) * 0.9), 'eqH', { wzor: k === 'kopula' ? 'pasHelmuEq' : 'szwyEq', fasety: k === 'kopula' });
    add(cyl([0, hy + hr * 0.48, -0.2], hr * 1.13, 0.4), 'eqHz');
    if (h.nosal) add(kaps([0, hy + hr * 0.45, hr * 1.12], [0, hy - 0.4, hr * 1.06], 0.4), 'eqH');
    if (h.rogi) for (const sx of [-1, 1])
      lancuch(add, [[sx * hr * 0.9, hy + hr * 0.62, -0.3], [sx * (hr + 1.4), hy + hr * 0.85, -0.4], [sx * (hr + 2.4), hy + hr + 0.8, -0.5], [sx * (hr + 2.7), hy + hr + 2.9, -0.4]], 1.05, 0.25, 'eqRog');
  } else if (k === 'kaszkiet') {
    add(elip([0, hy + hr * 0.7, -0.2], [hr * 1.02, hr * 0.5, hr * 1.02]), 'eqH', { wzor: 'czapkaEq', cy: hy + hr * 0.5 });
    add(elip([0, hy + hr * 0.42, hr * 0.85], [hr * 0.75, 0.35, 1.5]), 'eqH2');
  } else if (k === 'spiczasta') {
    add(elip([0, hy + hr * 0.52, 0], [hr * 1.5, 0.45, hr * 1.5]), 'eqH');
    add(cyl([0, hy + hr * 0.68, 0], hr * 0.98, 0.4), 'eqHz');
    lancuch(add, [[0, hy + hr * 0.6, 0], [0, hy + hr + 1.8, -0.4], [0, hy + hr + 3.9, -1.3], [0.3, hy + hr + 5.0, -3.0]], hr * 0.97, 0.3, 'eqH');
  } else if (k === 'kapelusz') {
    add(elip([0, hy + hr * 0.5, 0.3], [hr * 1.25, 0.4, hr * 1.35]), 'eqH');
    add(cyl([0, hy + hr * 0.62, 0], hr * 0.92, 0.35), 'eqHz');
    lancuch(add, [[0, hy + hr * 0.6, 0.6], [0, hy + hr + 0.8, -0.4], [0, hy + hr + 1.9, -2.6]], hr * 0.9, 0.4, 'eqH');
    if (h.pioro) lancuch(add, [[hr * 0.8, hy + hr * 0.75, -0.6], [hr * 1.05, hy + hr + 1.6, -1.8], [hr * 0.9, hy + hr + 3.4, -3.4]], 0.6, 0.15, 'eqPio');
  } else if (k === 'korona') {
    const cy = hy + hr * 0.82, R = hr * 0.82;
    add(p => Math.max(Math.abs(Math.hypot(p[0], p[2] + 0.1) - R) - 0.45, Math.abs(p[1] - cy) - 0.8), 'eqH', { wzor: 'klejnotyEq', cy });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.26, x = Math.sin(a) * R, z = Math.cos(a) * R - 0.1;
      add(stozek([x, cy + 0.6, z], [x, cy + 2.0, z], 0.55, 0.2), 'eqH'); add(sph([x, cy + 2.15, z], 0.35), 'eqH'); }
  } else if (k === 'kowbojski') {
    // Kapelusz z Doliny (Parowi Rabusie): rondo trochę szersze od głowy, podwinięte po bokach, wgnieciona główka z opaską.
    const ry = hy + hr * 0.52;
    add(elip([0, ry, 0.25], [hr * 1.18, 0.32, hr * 1.12]), 'eqH');
    add(elip([hr * 1.02, ry + 0.35, 0.2], [0.38, 0.4, hr * 0.8]), 'eqH');
    add(elip([-hr * 1.02, ry + 0.35, 0.2], [0.38, 0.4, hr * 0.8]), 'eqH');
    add(p => Math.max(cyl([0, ry + 1.0, -0.05], hr * 0.7, 0.95)(p), -(Math.abs(p[0]) * 0.5 + 0.3 - (p[1] - (ry + 1.85)))), 'eqH');
    add(cyl([0, ry + 0.38, -0.05], hr * 0.73, 0.28), 'eqHz');
  } else if (k === 'cylinder') {
    add(elip([0, hy + hr * 0.55, 0], [hr * 1.3, 0.4, hr * 1.3]), 'eqH');
    add(cyl([0, hy + hr + 0.2, -0.1], hr * 0.72, 2.2), 'eqH', { wzor: 'pasCylEq', cy: hy + hr - 2.0 });
    add(cyl([0, hy + hr + 2.45, -0.1], hr * 0.66, 0.3), 'eqH2');
  }
}

// The moving part of the silhouette follows the local animation plane, including during a spin.
export function osRuchu(w, roll) {
  const x = n3([w[2], 0, -w[0]]), y = [w[1] * x[2], Math.hypot(w[0], w[2]), -w[1] * x[0]];
  return x.map((v, i) => v * Math.cos(roll) + y[i] * Math.sin(roll));
}

function bronEq(add, b, d, w, ty, lewa = false, roll, portret = false) {
  const M = lewa ? { B: 'eqL', B2: 'eqL2', Bz: 'eqLz', Bk: 'eqLk' } : { B: 'eqB', B2: 'eqB2', Bz: 'eqBz', Bk: 'eqBk' }, sx = lewa ? -1 : 1;
  const ks = b.ksztalt, dl = b.dl || 1, sz = b.szer || 1, sw = b.poswiata ? { swieci: b.poswiata } : {};
  // Spoczynek: wielka głowa chibi zasłania wszystko, co stoi pionowo przy dłoni – broń opuszczona na bok,
  // kostur obok dłoni i wyższy od głowy, różdżka wysunięta skośnie.
  const idle = !w;
  if (!w) {
    if (ks === 'kostur' || ks === 'galaz') w = n3([.22 * sx, 1, .05]);
    else if (ks === 'miecz') w = n3([.9 * sx, -.48, .42]);
    else if (ks === 'siekiera') w = n3([.73 * sx, -.52, .51]);
    else if (ks === 'szabla') w = n3([.8 * sx, -.25, .65]);
    else if (ks === 'pistolet') w = n3([.36 * sx, -.21, 1]);
    else if (ks === 'karabin' || ks === 'kusza') w = n3([.5 * sx, -.32, 1]);
    else if (ks === 'rozdzka') w = n3([0.45 * sx, 1, 0.1]);
    else w = n3([0.5 * sx, -0.8, 0.3]);
  }
  const pt = k => [d[0] + w[0] * k, d[1] + w[1] * k, d[2] + w[2] * k];
  const os = roll !== undefined ? osRuchu(w, roll) : CHWYTY[ks] ? n3([w[1] + w[2], -w[0], -w[0]])
    : Math.abs(w[1]) < 0.95 ? n3([w[2], 0, -w[0]]) : [1, 0, 0];
  // Turn the axe head around the haft while carrying it. A swing supplies its
  // own wrist roll, including the edge-down ground contact of a heavy blow.
  const pr = (ks === 'topor' && roll === undefined) || (ks === 'siekiera' && idle) ? os.map(v => -v) : os;
  const bok = (q, s) => [q[0] + pr[0] * s, q[1] + pr[1] * s, q[2] + pr[2] * s];
  if (CHWYTY[ks]) {
    const dol = -CHWYTY[ks].rozstaw - .85;
    add(kaps(pt(dol), pt(.95), .46), M.B2);
    add(sph(pt(dol), .66), M.Bz);
    // Signed distances in the moving frame. u runs along the model, v follows the animation, t is depth.
    const normal = [w[1]*pr[2] - w[2]*pr[1], w[2]*pr[0] - w[0]*pr[2], w[0]*pr[1] - w[1]*pr[0]];
    const bryla = (c, sdf) => q => {
      const x = q[0] - c[0], y = q[1] - c[1], z = q[2] - c[2];
      return sdf(x*w[0] + y*w[1] + z*w[2], x*pr[0] + y*pr[1] + z*pr[2],
        Math.abs(x*normal[0] + y*normal[1] + z*normal[2]));
    };
    if (ks === 'wielki_miecz') {
      add(kaps(bok(pt(1), -2.1), bok(pt(1), 2.1), .44), M.Bz);
      add(bryla(pt(1.25), (u, v, t) => Math.max(-u, u-9.75, t-.44,
        Math.abs(v) + t*.68 - Math.min(1.28 - u*.046, (9.75-u)*.55)) * .72),
        M.B, { fasety: true, cienka: 1 });
      add(sph(pt(1.1), .78), M.Bz);
      return { koniec: pt(11), srodek: pt(6) };
    }
    const koniec = CHWYTY[ks].koniec;
    add(kaps(pt(.7), pt(koniec), .5), M.B2);
    add(kaps(pt(koniec - 2.4), pt(koniec - 1.8), .7), M.Bz);
    const c = pt(koniec - .65), h = CHWYTY[ks].wysokosc;
    if (ks === 'buzdygan') {
      // Sześć piór obraca się razem z osią obu dłoni.
      add(kaps(pt(koniec - 2), pt(koniec + 1.2), .9), M.Bz);
      // Symetria co 60° pozwala liczyć odległość tylko do najbliższego pióra.
      add(bryla(c, (u, v, t) => {
        const x = Math.abs(v), r = .5 * x + .8660254 * t;
        const bok = r > x ? Math.abs(.8660254 * x - .5 * t) : t;
        return Math.max(bok - .39, Math.max(r, x) + Math.abs(u) * .85 - h, Math.abs(u) - 1.65) * .74;
      }), M.B, { fasety: true });
    } else if (ks === 'mlot') {
      // Flat end plates and contrasting recessed bands remain readable at sprite size.
      const blok = (u, t, r) => Math.max(Math.abs(u)-r, t-r, (Math.abs(u)+t-r*1.65)*.707);
      add(bryla(c, (u,v,t) => Math.max(blok(u,t,1.42), Math.abs(v)-2.4)), M.B);
      add(bryla(c, (u,v,t) => Math.max(blok(u,t,1.86), 2.35-Math.abs(v), Math.abs(v)-h)), M.Bz, sw);
      if (b.krysztal) {
        add(bryla(c, (u,v,t) => (Math.abs(u) + Math.abs(v) + t * .6 - 2.45) * .6), M.Bk, sw);
        for (const sign of [-1, 1]) add(stozek(bok(c, sign*1.6), bok(pt(koniec+1.86), sign*2.35), .81, .12), M.Bz);
      } else add(bryla(c, (u,v,t) => Math.max(blok(u,t,1.57), Math.abs(v)-.39)), M.Bz);
    } else {
      add(stozek(bok(c, -1.32), c, .46, .96), M.Bz);
      // One flared crescent, wide in profile and thin on edge.
      const polac = (u,v,t) => Math.max(-v, (Math.abs(u) - .81 - v*.71)*.81, t + v*.175 - .94);
      add(bryla(c, (u,v,t) => Math.max(polac(u,v,t), v - h + .72) * .85), M.Bz);
      add(bryla(c, (u,v,t) => Math.max(polac(u,v,t), h-.78-v, v-h+u*u*.058) * .82), M.B, { cienka: 1 });
    }
    return { koniec: bok(c, h), srodek: c };
  } else if (ks === 'lina') {
    add(torusX(d, 1.5, .42), M.B2);
    if (idle || portret) {
      add(kaps(d, pt(2.4), .33), M.B2);
      add(sph(pt(2.25), .62), M.Bz);
      if (b.kamien) {
        add(sph(pt(3.35), 1.42), M.B, { fasety: true });
        add(kaps(bok(pt(3.35), -1.32), bok(pt(3.35), 1.32), .3), M.B2);
      } else add(stozek(pt(2.6), pt(4.7), .68, .06), M.B);
    }
  } else if (ks === 'miecz' || ks === 'szabla') {
    add(kaps(pt(-0.9), pt(0.4), 0.38), M.B2);
    const g = pt(0.6), j = 1.2 * Math.min(1.25, sz);
    add(kaps(bok(g, -j), bok(g, j), 0.36), M.Bz);
    const krzywizna = a => ks === 'miecz' ? pt(0.9 + a * 6.3 * dl) : bok(pt(0.9 + a * 5.6 * dl), a * a * 1.6);
    const koniec = krzywizna(1);
    if (ks === 'miecz') add(kaps(pt(0.9), koniec, 0.42 * sz), M.B, Object.assign({ cienka: 1 }, sw));
    else for (let i = 0; i < 5; i++) {
      add(kaps(krzywizna(i / 5), krzywizna((i + 1) / 5), 0.42 - i * 0.024), M.B, Object.assign({ cienka: 1 }, sw));
    }
    add(sph(pt(-1.05), 0.45), M.Bz);
    if (!idle) return { koniec, srodek: krzywizna(0.64) };
  } else if (ks === 'kostur' || ks === 'rozdzka' || ks === 'galaz') {
    const krotka = ks === 'rozdzka';
    const k0 = idle ? (krotka ? -1.3 : -(d[1] - 0.6)) : (krotka ? -1.2 : -4.5);
    const k1 = idle ? (krotka ? 4.4 : ty + 9.0 - d[1]) : (krotka ? 3.2 : 3.6);
    add(kaps(pt(k0), pt(k1), krotka ? 0.4 : 0.48), M.B, { cienka: 1 });
    if (b.kolor2 && !krotka) add(kaps(pt(-1.4), pt(1.0), 0.6), M.B2);
    if (ks === 'galaz') {
      add(kaps(pt(k1 - 1.7), bok(pt(k1 - 0.1), -1.6), 0.35), M.B);
      add(elip(bok(pt(k1 + 0.5), -2.3), [1.2, 0.7, 0.5]), 'lisc'); add(elip(bok(pt(k1 + 0.9), 0.9), [1.2, 0.7, 0.5]), 'lisc');
    } else if (b.krysztal) {
      if (b.zdobienie) add(sph(pt(k1 - 0.2), 0.62), M.Bz);
      if (!krotka) for (const s of [-1, 1]) add(stozek(bok(pt(k1 - 0.2), s * 0.5), bok(pt(k1 + 1.6), s * 1.25), 0.38, 0.2), M.B);
      const r = krotka ? 0.75 : 1.05;
      add(stozek(pt(k1 + 0.1), pt(k1 + 1.4), r * 0.45, r), M.Bk, Object.assign({ fasety: true }, sw));
      add(stozek(pt(k1 + 1.4), pt(k1 + (krotka ? 2.6 : 3.2)), r, 0.15), M.Bk, Object.assign({ fasety: true }, sw));
    } else add(sph(pt(k1 + 1.1), 1.25), M.Bz, Object.assign({ fasety: true }, sw));
  } else if (ks === 'siekiera' || ks === 'kilof') {
    const k1 = 5.5;
    add(kaps(pt(-1.2), pt(k1), 0.36), M.B2, { cienka: 1 });
    if (ks === 'siekiera') add(stozek(bok(pt(k1 - 0.6), 0.3), bok(pt(k1 - 0.9), 2.4), 0.55, 1.35), M.B, { fasety: true });
    else lancuch(add, [bok(pt(k1 - 1.0), -2.8), bok(pt(k1 - 0.1), -1.3), pt(k1 + 0.2), bok(pt(k1 - 0.1), 1.3), bok(pt(k1 - 1.0), 2.8)], 0.5, 0.25, M.B);
  } else if (ks === 'luk') {
    const cx = d[0] - 1.9 * sx, cy = d[1], R = 5.2 * dl;
    for (let i = 0; i < 8; i++) { const a0 = -1.25 + i * 2.5 / 8, a1 = a0 + 2.5 / 8;
      add(kaps([cx + sx * Math.cos(a0) * 1.9, cy + Math.sin(a0) * R, d[2]], [cx + sx * Math.cos(a1) * 1.9, cy + Math.sin(a1) * R, d[2]], 0.42), M.B, { cienka: 1 }); }
    add(kaps([cx + sx * Math.cos(-1.25) * 1.9, cy - Math.sin(1.25) * R, d[2]], [cx + sx * Math.cos(1.25) * 1.9, cy + Math.sin(1.25) * R, d[2]], 0.13), 'cieciwa', { cienka: 1 });
    if (b.zdobienie) add(sph([cx + 1.9 * sx, cy, d[2]], 0.5), M.Bz);
  } else if (ks === 'kusza' || ks === 'karabin') {
    add(kaps(pt(-1.0), pt(ks === 'kusza' ? 3.8 : 3.0), 0.5), M.B2, { cienka: 1 });
    if (ks === 'karabin') add(kaps(pt(3.0), pt(7.4), 0.32), M.B, { cienka: 1 });
    else { add(kaps(pt(3.8), pt(5.2), 0.35), M.B); add(kaps(bok(pt(4.6), -2.3), bok(pt(4.6), 2.3), 0.33), M.B, { cienka: 1 }); }
  } else if (ks === 'pistolet') {
    add(kaps(pt(-0.5), pt(0.8), 0.45), M.B2); add(kaps(pt(0.6), pt(2.6), 0.42), M.B, { fasety: true });
  }
}

/** Kusza, pistolet, karabin w pozie strzału (lewa ręka z przodu, prawa przy kolbie). */
function bronStrzelecka(add, b, h, r) {
  const ks = b.ksztalt;
  if (ks === 'pistolet') { add(kaps([h[0], h[1] - 0.3, h[2]], [h[0], h[1] + 0.2, h[2] + 2.2], 0.45), 'eqB', { fasety: true }); return; }
  add(kaps(r, h, 0.5), 'eqB2', { cienka: 1 });
  add(kaps(h, [h[0], h[1], h[2] + (ks === 'karabin' ? 3.4 : 1.6)], 0.33), 'eqB', { cienka: 1 });
  if (ks === 'kusza') add(kaps([h[0] - 2.3, h[1], h[2] + 1.2], [h[0] + 2.3, h[1], h[2] + 1.2], 0.33), 'eqB', { cienka: 1 });
}

function drugaEq(add, dd, o, ty, uchwyt) {
  const ks = dd.ksztalt, sw = dd.poswiata ? { swieci: dd.poswiata } : {};
  // druga broń jednoręczna (1.072): w lewej dłoni, odbicie lustrzane pozy prawej
  if (dd.typ === 'bron') { const L = o._lewa || o._dlonL; if (L) bronEq(add, dd, L, undefined, ty, true); return; }
  if (ks === 'tarcza_okragla' || ks === 'tarcza_herbowa') {
    const c = uchwyt ?? [-4.6, ty - 0.2, 1.3], okr = ks === 'tarcza_okragla';
    const ksz = (cc, rr) => { const e = elip(cc, rr); return okr ? e : p => Math.max(e(p), p[1] - (cc[1] + rr[1] * 0.55)); };
    const R = uchwyt ? [2.5, okr ? 2.75 : 3.25, .53] : [2.1, okr ? 2.5 : 3, .45];
    add(ksz(c, R), 'eqD2');
    add(ksz([c[0], c[1] + (okr ? 0 : -0.15), c[2] + 0.35], [R[0] - 0.4, R[1] - 0.45, 0.3]), 'eqD', { wzor: 'deskiEq', cc: c });
    add(sph([c[0], c[1] - (okr ? 0 : 0.3), c[2] + 0.75], uchwyt ? .78 : .6), 'eqDz', { fasety: true });
    return;
  }
  if (ks === 'kolczan') {
    const a = [-1.4, ty - 2.0, -2.75], b = [1.5 + (o.kolysanie || 0), ty + 3.0, -2.75];
    add(kaps(a, b, 1.05), 'eqD', { wzor: 'kolczanEq', a, b });
    const os = n3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    for (const [dx, dz] of [[-0.5, 0.2], [0.3, -0.3], [0.7, 0.4]]) {
      const s0 = [b[0] + dx, b[1] - 0.4, b[2] + dz], s1 = [s0[0] + os[0] * 2.4, s0[1] + os[1] * 2.4, s0[2] + os[2] * 2.4];
      add(kaps(s0, s1, 0.18), 'drewno', { cienka: 1 }); add(elip(s1, [0.45, 0.7, 0.3]), 'eqStrz');
    }
    return;
  }
  const L = o._lewa || o._dlonL;
  if (!L) return;
  if (ks === 'kula') {
    const c = [L[0], L[1] + 1.35, L[2] + 0.3];
    add(sph(c, 1.3), 'eqD', Object.assign({ wzor: 'polyskKuli', cc: c }, sw));
    add(cyl([L[0], L[1] + 0.15, L[2] + 0.3], 0.75, 0.25), 'eqD2');
  } else if (ks === 'ksiega') {
    const c = [L[0] - 0.4, L[1] + 0.9, L[2] + 1.3];
    add(rbox(c, [1.15, 1.5, 0.5], 0.2), 'eqD', { wzor: 'ksiegaEq', cc: c });
  }
}

const ZLOTO_LAMOWKI = '#d6a93c';
// Peleryna (właściciel, 25.12.2026: „pelerynę trzeba dodać jako zbroję, z falowaniem”): płat materiału zaczepiony na
// karku. `opor` odchyla go w tył (chód, bieg, jazda), a fala biegnie od karku do rąbka, z najmocniejszym wahaniem przy
// samym dole. Fazę bierze z kroku albo oddechu, więc nie dokłada ani jednej klatki do marszu, biegu i postoju.
function ruchPeleryny(o, faza) {
  if (o.portret && !o.poza) return { opor: .1, fala: .55, faza: .15 };
  if (o.biwak || o.przewrot) return { opor: .12, fala: .3, faza: 0 };
  if (o.jazda) return { opor: .14 + .82 * (1 - o.jazda.zejscie) * (1 - (o.jazda.podpora || 0)), fala: 1, faza };
  if (o.opad !== undefined) return { opor: o.opad, fala: .7, faza: o.opad };
  if (o.bieg) return { opor: .86, fala: 1.5, faza };
  if (o.chod) return { opor: o.krokTyl ? .05 : .5, fala: 1.2, faza };
  // Cios, strzał i czar: materiał idzie za ruchem ręki, bez osobnych klatek.
  if (o.poza) return { opor: .26 + .1 * Math.max(0, o.wypad || 0), fala: .8, faza: (o.poza.a ?? 0) * .31 + (faza || 0) + (o.unos || 0) * .16 };
  return { opor: .13 + .03 * (o.unos || 0), fala: .62, faza: faza + (o.unos || 0) * .16 };
}

function plaszczEq(add, ty, o, faza) {
  const r = ruchPeleryny(o, faza), dl = ty + 2.15, gora = [0, ty + 3.05, -2.3];
  const cs = Math.cos(r.opor), sn = Math.sin(r.opor), f = 2 * Math.PI * r.faza;
  const plat = rbox([0, -dl / 2, 0], [3.35, dl / 2, .42], .4);
  // Punkt w układzie materiału: t = 0 przy karku, 1 przy rąbku.
  const naPlat = p => {
    const y0 = p[1] - gora[1], z0 = p[2] - gora[2];
    const y = cs * y0 + sn * z0, z = cs * z0 - sn * y0;
    const t = Math.max(0, Math.min(1.15, -y / dl)), a = r.fala * t * (.35 + .65 * t);
    const wzdluz = Math.sin(f - 5.2 * t) * 1.15, faldy = Math.sin(p[0] * 1.25 + f * 1 + t * 1.6) * .42;
    const bok = Math.sin(f - 3.4 * t + .9) * .75 * a;
    return [(p[0] - bok) / (1 + .72 * t), y, z + a * (wzdluz + faldy + .75) + (r.opor < .3 ? .9 : .3) * t, t];
  };
  // Daleko od materiału wystarcza odległość od kuli, która go obejmuje (promień nie liczy wtedy fali).
  const kula = [0, gora[1] - cs * dl / 2, gora[2] - sn * dl / 2 - .6], R = dl / 2 + 4.6;
  add(p => {
    const d = Math.hypot(p[0] - kula[0], p[1] - kula[1], p[2] - kula[2]) - R;
    return d > .5 ? d : plat(naPlat(p)) * .92;
  }, 'eqP', { wzor: 'plaszczEq', naPlat });
  add(elip([0, ty + 2.45, -.45], [3.45, 1.05, 2.5]), 'eqP');
  add(sph([0, ty + 2.5, 1.95], .52), 'eqPz');
}

const KOLOR_MAT = k => ({
  skora: k.skora, wlosy: k.wlosy, mundur: k.mundur, spodnie: k.spodnie, buty: '#6e4124', pas: '#5b3620', mosiadz: '#d0a548',
  stal: '#a9b1bd', drewno: '#7b4a2b', cieciwa: '#e9dcc0', czapka: k.czapka || '#303868', czapkaCiemna: '#20264a', helm: k.helm || '#3c4a7c',
  plaszcz: k.plaszcz || '#8c3c2a', szal: k.szal || '#2c3566', lisc: '#5f913c', niebieska: '#3a53b5', zielony: '#2f7376',
  oko: '#2b1b16', biel: '#fff6e0', rumieniec: '#e98d78', usta: '#a85a4a', stalCiemna: '#3c4a7c', liscCiemny: '#3a2a1a', kaptur: '#4a3a30', pletwa: '#2f8a7a'
});

// ---------- render ----------
// zwraca {w, h, px: Uint8ClampedArray, ox, oy} – stopy w (ox, oy)
function renderuj(o, yaw, faza, H) {
  if (o.jazda) o = { ...o, bron: undefined, tarcza: false, oburacz: undefined, warstwaBroni: undefined,
    eq: { ...o.eq, bron: undefined, druga: undefined } };
  if (o.biwak) {
    const zdjety = o.biwak.zdejmij === 1;
    o = { ...o, ...o.biwak, bron: undefined, tarcza: false, helm: !zdjety && o.helm,
      eq: { ...o.eq, bron: undefined, druga: undefined, helm: zdjety ? undefined : o.eq?.helm } };
  }
  // Fold the knees and arms around the torso, then roll the model around the hips.
  // Keep the original outfit intact for the next frame and stow long equipment while tucked.
  if (o.przewrot) {
    const kat = .35 + 2 * Math.PI * faza, pivot = 7.5;
    o = { ...o, bron: undefined, tarcza: false, eq: { ...o.eq, bron: undefined, druga: undefined },
      przysiad: 1, przycup: 1, pochyl: kat, sy: .8,
      unos: pivot * (1 - .8 * Math.cos(kat)), wypad: -pivot * Math.sin(kat) };
  }
  const e = o.portret ? .21 : E;
  const B = [0,Math.sin(e),Math.cos(e)], U = [0,Math.cos(e),-Math.sin(e)];
  const s = H / 20;
  // Leave room for tall gear and for boots/weapon glow beyond the foot anchor.
  const margines = !o.stwor && H > 20 ? 4 : 0;
  // A lowered blade and its glow can extend several pixels below the feet.
  // Stworzy i małe postacie też: stopy wysunięte ku kamerze rzutują się pod punkt stóp – bez zapasu ucinało nogi.
  const dol = o.jazda ? Math.ceil(H*.55) : o.detalBohatera ? 15 : margines ? 10 : Math.ceil(H * 0.3);
  const zap = o.stwor === 'zaprzeg';
  const W = o.jazda?.zejscie ? Math.ceil(H*2.15)+4 : zap ? Math.ceil(H * 3.6) + 4 : Math.ceil(H * 1.7) + 4 + 2 * margines, HH = zap ? Math.ceil(H * 3.0) + 4 : Math.ceil(H * 1.4) + 4 + margines + dol;
  const ox = W / 2, oy = zap ? HH - Math.ceil(H * 1.0) - 3 : HH - 3 - dol;
  const m = zap ? modelZaprzegu(Object.assign({}, o), faza) : o.stwor ? modelStwora(Object.assign({}, o), faza) : model(Object.assign({}, o), faza);
  const kol = Object.assign(KOLOR_MAT(m.k), m.kolory || {});
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const loc = (w) => [cy * w[0] - sy * w[2], w[1], sy * w[0] + cy * w[2]];
  let bryly = m.czesci;
  const sdf = p => { let best = 1e9, idx = -1; for (let i = 0; i < bryly.length; i++) { const d = bryly[i].sdf(p); if (d < best) { best = d; idx = i; } } return [best, idx]; };
  // całe ciało: uniesienie (skok), spłaszczenie przy lądowaniu, pochylenie w biegu, przechył przy uniku
  const un = o.unos || 0, sy0 = o.sy || 1, pch = o.pochyl || 0, prz = o.jazda?.luk ? przechylRoweru(o.jazda.luk) : o.przechyl || ((!o.stwor && !o.poza && (o.chod || o.bieg)) ? Math.cos(faza*2*Math.PI) * (o.bieg ? -.048 : -.034) : 0);
  const cp = Math.cos(pch), sp = Math.sin(pch), cr = Math.cos(prz), sr = Math.sin(prz);
  const wyp = o.wypad || 0;
  const tylJazdy = o.jazda ? krokWTyl(o.jazda) : 0;
  const bokJazdy = o.jazda ? przesuniecie(o.jazda) : 0;
  const T = (q) => { let x = q[0]-bokJazdy, y = (q[1] - un) / sy0, z = q[2] - wyp + tylJazdy;
    if (pch) { const yy = y * cp + z * sp; z = -y * sp + z * cp; y = yy; }
    if (prz) { const xx = x * cr + y * sr; y = -x * sr + y * cr; x = xx; }
    return [x, y, z]; };
  const dist = q => sdf(T(q))[0];
  // The hero has 1.5× as many texels per axis. Four sub-rays give the same
  // sampling density as the old nine. Reuse the centre ray on solid interiors.
  const detal = o.detalBohatera;
  // Share the G05 light and sampling pass but keep species-specific eye stamps.
  const wyrazisty = detal || !!o.rolaNPC;
  const N = o.portret ? 1 : wyrazisty ? 2 : 3; // próbki na piksel w osi
  const dw = [-B[0], -B[1], -B[2]];
  const promien = (X, Y) => {
    const R0 = zap ? 80 : 40;
    const o0 = [X + Y * U[0] + R0 * B[0], Y * U[1] + R0 * B[1], Y * U[2] + R0 * B[2]];
    let t = 0;
    for (let i = 0; i < (zap ? 260 : 90) && t < R0 * 2; i++) {
      const q = loc([o0[0] + dw[0] * t, o0[1] + dw[1] * t, o0[2] + dw[2] * t]);
      const p = T(q);
      const [d, idx] = sdf(p);
      if (d < 0.015) return { p, q, idx, t };
      t += Math.max(d * 0.75, 0.01);
    }
    return null;
  };
  const pojazdZPostacia = o.jazda && !o.portret && !o.jazda.pusty && !pch && sy0===1;
  // Rotating the full outfit uses the same component bounds, at one sample per portrait pixel.
  const kufer = o.portret && o.calyStroj && sy0===1;
  const probkiOsi = kufer ? 1 : 2;
  const szybki = pojazdZPostacia || kufer ? promienieRoweru(bryly,W,HH,ox,oy,s,([x,y,z])=>
    T(loc([x,y*U[1]+z*B[1],y*U[2]+z*B[2]])), probkiOsi) : null;
  // przebieg zgrubny: jeden promień na piksel; pełne próbkowanie tylko przy sylwetce
  const zgrub = new Uint8Array(W * HH);
  const trafienia = wyrazisty ? new Array(W * HH) : null;
  if (!o.portret && !szybki)
  for (let py = 0; py < HH; py++) for (let px = 0; px < W; px++) {
    const hit = promien((px + 0.5 - ox) / s, (oy - py - 0.5) / s);
    if (wyrazisty) trafienia[py * W + px] = hit;
    zgrub[py * W + px] = hit ? 1 : 0;
  }
  const buf = new Array(W * HH);
  for (let py = 0; py < HH; py++) for (let px = 0; px < W; px++) {
    let blisko = !!o.portret || !!szybki;
    for (let dy = -1; dy <= 1 && !blisko; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = px + dx, yy = py + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < HH && zgrub[yy * W + xx]) { blisko = true; break; } }
    if (!blisko) { buf[py * W + px] = null; continue; }
    if(o.portret && !o.calyStroj && (Math.abs(px-ox)>H*.55 || py>oy+10 || py<oy-H*1.14)) continue;
    const i = py * W + px;
    const srodek = wyrazisty && zgrub[i] && zgrub[i-1] && zgrub[i+1] && zgrub[i-W] && zgrub[i+W];
    const probki = srodek ? [trafienia[i]] : [];
    if (szybki) {
      for (let a=0;a<probkiOsi;a++) for (let b=0;b<probkiOsi;b++) {
        const hit=szybki(px*probkiOsi+a,py*probkiOsi+b);
        if(hit) probki.push(hit);
      }
    } else if (!srodek) for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const hit = promien((px + (a + 0.5) / N - ox) / s, (oy - (py + (b + 0.5) / N)) / s);
      if (hit) probki.push(hit);
    }
    // cienkie rzeczy (ostrza, drzewca, cięciwy) zostają linią 1 px, nawet gdy pokrywają tylko część piksela
    if (probki.length < (o.portret || srodek ? 1 : wyrazisty ? 2 : 4) && !(probki.length >= (wyrazisty ? 1 : 2) && probki.some(h => m.czesci[h.idx].cienka))) { buf[py * W + px] = null; continue; }
    // materiał większościowy (oczy i drobiazgi mają pierwszeństwo)
    const ile = {};
    const mats = probki.map(h => material(h, m));
    mats.forEach(x => ile[x] = (ile[x] || 0) + 1);
    let mat = null;
    for (const pr of ['oko', 'biel', 'cieciwa', 'usta', 'eqHz', 'eqBz', 'eqLz', 'eqDz', 'eqPz']) if ((ile[pr] || 0) >= 2) { mat = pr; break; }
    const cienka = probki.some(h => m.czesci[h.idx].cienka);
    if (!mat) mat = Object.keys(ile).sort((a, b) => ile[b] - ile[a])[0];
    // normalna uśredniona z próbek tego materiału
    let n = [0, 0, 0], tt = 0, cnt = 0, czesc = -1;
    probki.forEach((h, i) => { if (mats[i] !== mat) return; const e = 0.02, p = h.q;
      if(szybki){
        const f=bryly[h.idx].sdf, l=h.p;
        const g=[0,0,0];
        for(let k=0;k<3;k++){
          const v=l[k];
          l[k]=v+e;const a=f(l);l[k]=v-e;g[k]=a-f(l);l[k]=v;
        }
        const gn=nrm(g);
        // Transform the surface normal with the same lean as the portrait.
        const gy = gn[1]*cp-gn[2]*sp;
        n[0]+=gn[0]*cr-gy*sr; n[1]+=gn[0]*sr+gy*cr; n[2]+=gn[1]*sp+gn[2]*cp;
        tt+=h.t;cnt++;czesc=h.idx;
        return;
      }
      const g = [dist([p[0] + e, p[1], p[2]]) - dist([p[0] - e, p[1], p[2]]), dist([p[0], p[1] + e, p[2]]) - dist([p[0], p[1] - e, p[2]]), dist([p[0], p[1], p[2] + e]) - dist([p[0], p[1], p[2] - e])];
      const gn = nrm(g); n[0] += gn[0]; n[1] += gn[1]; n[2] += gn[2]; tt += h.t; cnt++; czesc = h.idx; });
    n = nrm(n);
    const cz = m.czesci[czesc] || {};
    if (!m.A || cz.fasety) n = fasetuj(n);
    // normalna w świecie (obrót odwrotny do loc)
    const nw = [cy * n[0] + sy * n[2], n[1], -sy * n[0] + cy * n[2]];
    const ndl = nw[0] * L[0] + nw[1] * L[1] + nw[2] * L[2];
    let ton = ndl < -0.15 ? 0 : ndl < 0.3 ? 1 : ndl < 0.72 ? 2 : 3;
    if (!m.A && ton === 1 && ndl > 0.1) ton = 2; // klocek: mniej tonów
    if (wyrazisty) {
      // Strands rotate with the scalp. The broad bands stay continuous during a turn.
      const hit = probki.find(h => h.idx === czesc);
      const pt = cz.odwrotGlowy ? cz.odwrotGlowy(hit.p) : hit.p;
      if (cz.pasma) {
        const [x,y,z] = pt, h = y - cz.hy;
        const pasmo = Math.sin(2.42*x + .45*z - .12*h + .038*h*h);
        ton = ndl < -.06 ? 0 : ndl < .28 ? 1 : ndl < .80 ? 2 : 3;
        if (pasmo < -.72 && h < 5.3) ton = Math.max(0,ton-1);
        if (h < -1.6) ton = Math.max(0,ton-1);
      }
      if (detal && (mat === 'eqDz' || mat === 'eqD2') && o.eq?.druga?.ksztalt?.startsWith('tarcza')) ton = Math.min(3,ton+1);
      if (cz.podeszwa !== undefined && pt[1] < cz.podeszwa + .44) ton = 0;
      if (mat === 'szal') ton = Math.max(1,ton);
    }
    buf[py * W + px] = { mat, ton, t: tt / cnt, czesc, n: nw };
  }
  // kolory + obrys
  const px = new Uint8ClampedArray(W * HH * 4);
  const put = (i, c, a = 255) => { px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = a; };
  for (let i = 0; i < W * HH; i++) {
    const b = buf[i]; if (!b) continue;
    const hex = kol[b.mat] || '#ff00ff';
    let c = rampa(hex)[b.ton];
    if (wyrazisty) {
      const wyzej = buf[i-W];
      const cien = (b.mat === 'skora' && wyzej?.mat === 'wlosy') ||
        (['mundur','eqZ','spodnie'].includes(b.mat) && ['wlosy','skora','pas','szal','mundur'].includes(wyzej?.mat) && wyzej.mat !== b.mat);
      if (cien) c = rampa(hex)[Math.max(0,b.ton-1)];
      else if (b.mat === 'wlosy' && b.ton >= 2)
        c = przesun(c,.009,.045,b.ton === 3 ? .076 : .044);
      else if (b.mat === 'szal') c = przesun(c,-.008,.19,.075);
      else if (b.mat === 'buty' || b.mat === 'spodnie' || b.mat === 'mundur')
        c = przesun(c,0,.065,b.ton >= 2 ? .085 : .028);
      else if (b.mat === 'eqB' && b.ton >= 2) c = przesun(c,0,.04,.095);
    }
    if(o.portret && b.mat==='wlosy' && b.ton===3 && buf[i-W]?.ton===2) c=przesun(c,0,.03,.095);
    if(o.portret && b.mat==='skora' && buf[i-W]?.mat==='wlosy') c=rampa(hex)[Math.max(0,b.ton-1)];
    if(o.portret && b.mat==='rumieniec') c=przesun(hexc(kol.skora),-.032,.08,-.095);
    if (o.rolaNPC && b.ton >= 2 && ['stal','mosiadz','rog','futroJasne','futro','czapka'].includes(b.mat))
      c = przesun(c,0,.06,b.ton === 3 ? .11 : .04);
    if (b.mat === 'oko' || b.mat === 'biel' || b.mat === 'usta') c = hexc(hex);
    if (o.biwak?.blask) {
      const f = o.biwak.blask * Math.max(0, Math.min(1, .6 + (i % W - ox)/24));
      c = [Math.min(255,c[0]+55*f), Math.min(255,c[1]+20*f), c[2]*(1-.23*f)];
    }
    put(i, c);
  }
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, b = buf[i];
    const sas = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx < 0 || yy < 0 || xx >= W || yy >= HH ? null : buf[yy * W + xx]; });
    if (!b) { if (sas.some(Boolean)) put(i, wyrazisty ? [22,14,32] : INK); continue; }
    // linia wewnętrzna: sąsiad wyraźnie bliżej oka
    const skok = sas.some(q => q && q.t < b.t - (o.rolaNPC ? 3.2 : 2.2) && q.czesc !== b.czesc);
    if (skok) { const c = rampa(kol[b.mat] || '#888')[0]; put(i, [Math.round((c[0] + INK[0] * 2) / 3), Math.round((c[1] + INK[1] * 2) / 3), Math.round((c[2] + INK[2] * 2) / 3)]); }
  }
  // Poświata: przedmioty, które świecą (ostrze, kryształ, kula), dostają jasny obrys i miękką aureolę 2 px.
  const swieci = new Array(W * HH);
  let jestPoswiata = false;
  for (let i = 0; i < W * HH; i++) { const b = buf[i]; const c = b && m.czesci[b.czesc]?.swieci; if (c) { swieci[i] = c; jestPoswiata = true; } }
  if (jestPoswiata) for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (buf[i]) continue;
    let d = 9, c = null;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= HH) continue; const s2 = swieci[yy * W + xx]; if (!s2) continue;
      const dd = Math.max(Math.abs(dx), Math.abs(dy)); if (dd < d) { d = dd; c = s2; } }
    if (!c) continue;
    const g = hexc(c);
    if (px[i * 4 + 3] === 255) { if (d === 1) put(i, [Math.round((INK[0] + g[0]) / 2), Math.round((INK[1] + g[1]) / 2), Math.round((INK[2] + g[2]) / 2)]); }
    else put(i, g, 120);
  }
  const odwT = (v, kier) => { let x = v[0], y = v[1], z = v[2];
      if (prz) { const xx = x * cr - y * sr; y = x * sr + y * cr; x = xx; }
      if (pch) { const yy = y * cp - z * sp; z = y * sp + z * cp; y = yy; }
      if (!kier) { x += bokJazdy; y = y * sy0 + un; z += wyp - tylJazdy; } return [x, y, z]; };
  // Oczy: dwa czyste piksele 1×2 tam, gdzie oko wypada na twarzy (próbkowanie dawało plamy i nierówne oczy);
  // tylko gdy ta strona twarzy patrzy w oko kamery i piksel należy do głowy (nie zasłania go hełm ani włosy).
  const gi = m.czesci.findIndex(c => c.glowa);
  if (gi >= 0) {
    const hc = m.czesci[gi].glowa, r = m.czesci[gi].hr;
    for (const sx of [-1, 1]) {
      const ex = sx * (m.oczyX ?? 0.36), ey = m.oczyY ?? -0.02, ez = Math.sqrt(Math.max(0.05, 1 - ex * ex - ey * ey));
      const glowa = m.czesci[gi].obrotGlowy;
      const oko = [hc[0] + ex * r, hc[1] + ey * r, hc[2] + ez * r], normalna = [ex, ey, ez];
      const q = odwT(glowa ? glowa(oko) : oko), nq = odwT(glowa ? glowa(normalna, true) : normalna, true);
      const w0 = cy * q[0] + sy * q[2], w2 = -sy * q[0] + cy * q[2];
      const nw2 = -sy * nq[0] + cy * nq[2];
      if (nq[1] * B[1] + nw2 * B[2] < 0.12) continue;
      const ex0 = Math.floor(ox + w0 * s), ey0 = Math.floor(oy - (q[1] * U[1] + w2 * U[2]) * s);
      const wys = o.spi ? 1 : o.portret ? (o.mrug ? 1 : m.rysy?.wysokosc ?? 5) : detal ? 3 : m.oczyWys ?? 2, szer = o.spi ? 2 : o.portret ? 3 : detal ? 2 : m.oczySzer ?? 1, twarz = m.twarz || ['skora', 'rumieniec'];
      // Resolve the nearest visible cheek pixel instead of losing an eye under the fringe.
      let dolOka = ey0;
      if (o.rolaNPC && !o.stwor && !o.portret) {
        const twarzTu = y => {
          const b = buf[y*W+ex0];
          return b?.czesc === gi && twarz.includes(b.mat);
        };
        if (!twarzTu(ey0-1) && twarzTu(ey0+1)) dolOka++;
        else if (!twarzTu(ey0) && twarzTu(ey0-1)) dolOka--;
      }
      for (let dy = 0; dy < wys; dy++) for (let dx = 0; dx < szer; dx++) {
        const xx = ex0 + (sx < 0 ? -dx : dx), yy = dolOka - (wys - 1) + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= HH) continue;
        const b = buf[yy * W + xx];
        if (!b || b.czesc !== gi || !twarz.includes(b.mat)) continue;
        if (o.portret && !o.mrug && dx === 2 && dy === 0) continue;
        put(yy * W + xx, ((o.portret && !o.mrug && dx === 1 && dy === 1) || (detal && !o.spi && dx === 0 && dy === 0)) ? [255,238,200] : hexc(m.kolorOczu || kol.oko));
      }
    }
  }
  const rzutOstrza = v => {
    const [x, y, z] = odwT(v, false);
    const w0 = cy * x + sy * z, w2 = -sy * x + cy * z;
    return { x: s * w0, y: -s * (y * U[1] + w2 * U[2]), z: y * B[1] + w2 * B[2] };
  };
  const ostrze = m.ostrze ? { kontakt: !!o.poza?.kontakt, koniec: rzutOstrza(m.ostrze.koniec), srodek: rzutOstrza(m.ostrze.srodek) } : undefined;
  // The civilian image follows terrain, clipping, alpha and fog as a unit.
  // Slime actors already own a shadow.
  if (!o.cienStwora && (o.rolaNPC === 'cywil' || o.rolaNPC === 'handel' || o.rolaNPC === 'straz')) {
    for (let y=oy-Math.ceil(1.7*s); y<=oy+Math.ceil(2.6*s); y++) {
      for (let x=Math.floor(ox-7*s); x<=ox+7*s; x++) {
        const i=y*W+x;
        if (px[i*4+3]) continue;
        const r=((x+.5-ox)/(6.9*s))**2 + ((y+.5-oy-.64*s)/(2.03*s))**2;
        if (r<1) put(i,[24,15,38],r<.36 ? 181 : 133);
      }
    }
  }
  // Anchor the roll silhouette to the contact shadow once per cached frame.
  let grunt = oy;
  if (o.przewrot) {
    for (let i = W * HH - 1; i >= 0; i--) {
      if (px[i * 4 + 3] >= 128) { grunt = Math.floor(i / W) + 1; break; }
    }
  }
  // Trace only the pixels hidden by the resting arm and weapon, once per cached step.
  // The byte depth buffer lets a moving blade pass behind the head or shield.
  let baza;
  if (m.ramiona?.length) {
    const tlo = px.slice(), z = new Uint8Array(W*HH);
    bryly = m.czesci.filter(c => !c.ruchoma);
    for (let i=0; i<buf.length; i++) {
      const b = buf[i];
      if (!b) continue;
      if (!m.czesci[b.czesc].ruchoma) { z[i] = Math.round((56-b.t)*6); continue; }
      const h = promien((i%W+.5-ox)/s, (oy-Math.floor(i/W)-.5)/s);
      if (h) {
        z[i] = Math.round((56-h.t)*6);
        tlo.set(rampa(kol[bryly[h.idx].mat] ?? '#53412c')[1], i*4);
      } else tlo.fill(0,i*4,i*4+4);
    }
    for (let i=W; i<buf.length-W; i++) {
      if (z[i]) continue;
      if (z[i-1] || z[i+1] || z[i-W] || z[i+W]) tlo.set([22,14,32,255],i*4);
      else tlo.fill(0,i*4,i*4+4);
    }
    baza = { tlo, z, bron:o.warstwaBroni, barki:m.ramiona.map(rzutOstrza), ty:m.ty };
  }
  return { w: W, h: HH, px, ox, oy: grunt, ...(baza && {baza}), ostrze, lina: m.lina ? rzutOstrza(m.lina) : undefined };
}

// fasety „low-poly”: normalna przyciągnięta do 8 kierunków × 4 pochyleń
function fasetuj(n) {
  const az = Math.atan2(n[0], n[2]), el = Math.asin(Math.max(-1, Math.min(1, n[1])));
  const azq = Math.round(az / (Math.PI / 4)) * (Math.PI / 4);
  const elq = Math.round(el / (Math.PI / 6)) * (Math.PI / 6);
  return [Math.cos(elq) * Math.sin(azq), Math.sin(elq), Math.cos(elq) * Math.cos(azq)];
}

function material(h, m) {
  const cz = m.czesci[h.idx], p = cz.odwrotGlowy ? cz.odwrotGlowy(h.p) : h.p;
  if (cz.glowa) { // twarz: oczy, odblask, rumieńce, usta
    const q = [p[0] - cz.glowa[0], p[1] - cz.glowa[1], p[2] - cz.glowa[2]], r = cz.hr;
    if (q[2] > 0) {
      const ex = q[0] / r, ey = q[1] / r;
      if (m.zarost) {
        const ax = Math.abs(ex);
        // Follow the jaw up to the sideburns. A narrow, curved opening keeps the lips visible.
        const edge = (m.zarost === 1 ? -.56 : -.49) + .36*ax*ax + .12*Math.min(1, ax*3);
        if (ey < edge && q[2] > .62 && (ax > .24 || ey < -.47 + ax*.2)) {
          if (m.zarost === 2) return 'wlosy';
          const grain = (Math.floor(ex*17) + 3*Math.floor(ey*18)) & 3;
          return grain ? 'zarost' : 'zarostCien';
        }
      }
      if (m.rysy && (m.portret || m.mina)) {
        const ax = Math.abs(ex), styl = m.rysy.brwi;
        const skupienie = m.mina === 'zlosc', wesoly = m.mina === 'usmiech';
        const od = ax - m.rysy.oczy - .055;
        if (Math.abs(od)<.13 && (styl || skupienie)) {
          const luk = (styl === 1 ? .35 - 1.65*od*od : .33 + od*.055)
            + (skupienie ? od*.24 - .032 : wesoly ? .022 : 0);
          if (Math.abs(ey-luk)<.03) return 'brwi';
        }
        if (styl === 1 && ((ax-.54)**2 + (ey+.24)**2 < .0019 || (ax-.68)**2 + (ey+.30)**2 < .0017 ||
            (ax-.59)**2 + (ey+.365)**2 < .0017)) return 'piegi';
        if (wesoly || skupienie) {
          const krzywa = wesoly ? -.343 + 1.66*ax*ax : -.337;
          if (ax < (wesoly ? .167 : .122) && Math.abs(ey-krzywa)<.033) return 'usta';
          if (ax < .2 && ey < -.2) return 'skora';
        }
      }
      const wysokoscUst = m.usta?.h ?? 0.07;
      if (m.usta && Math.abs(ex) < m.usta.w && ey < m.usta.y + wysokoscUst && ey > m.usta.y - wysokoscUst + Math.abs(ex) * (m.usta.usmiech || 0)) return 'usta';
      if (m.A && !m.bezRumiencow && Math.abs(ex) > 0.48 && Math.abs(ex) < 0.72 && ey < -0.22 && ey > -0.42) return 'rumieniec';
    }
  }
  if (cz.wzor === 'tulow') {
    const y = p[1] - cz.ty;
    if (cz.skos && Math.abs(p[0] * 0.8 + y - 0.3) < 0.75 && p[2] > -3) return 'pas';
    if (y > -1.55 && y < -0.65) return Math.abs(p[0]) < 0.7 && p[2] > 0 ? 'mosiadz' : 'pas';
    if (m.A && p[2] > 1.5 && Math.abs(p[0] - 0.9) < 0.35 && (Math.abs(y - 0.6) < 0.35 || Math.abs(y - 1.7) < 0.35)) return 'mosiadz';
    if (p[1] > cz.ty + 2.1 && Math.abs(p[0]) < 1.6 && p[2] > 0.4) return 'mosiadz'; // stójka
    if (cz.kolczuga && Math.floor((p[1] - cz.ty) * 1.25 + 20) % 2) return 'eqZ2'; // rzędy kółek kolczugi
  }
  if (cz.wzor === 'deski' && Math.abs(((p[1] + 20) % 1.0) - 0.5) < 0.1) return 'deskaCiemna';
  if (cz.wzor === 'beczka' && (Math.abs(p[1] - cz.by - 1.1) < 0.22 || Math.abs(p[1] - cz.by + 1.1) < 0.22)) return 'zelazoCiemne';
  if (cz.wzor === 'czapka' && p[1] < cz.cy + 0.9 && p[1] > cz.cy - 0.1) return 'mosiadz';
  if (cz.wzor === 'brzuch' && p[1] < cz.by - 1.2) return 'futroJasne';
  if (cz.wzor === 'brzuchImp' && p[2] > 1.2 && Math.abs(p[0]) < 2.0) return 'brzuch';
  if (cz.wzor === 'zebra' && (Math.abs(p[0]) < 0.45 ? false : Math.abs(Math.sin((p[1] - cz.ty) * 1.9)) < 0.5)) return 'koscCiemna';
  if (cz.wzor === 'korzenie' && Math.abs(Math.sin(Math.atan2(p[0], p[2]) * 6)) < 0.25) return 'liscCiemny';
  if (cz.wzor === 'kwiatki' && Math.abs(Math.sin(p[0] * 3.1) * Math.sin(p[1] * 2.7) * Math.sin(p[2] * 2.3)) > 0.82) return 'kwiat';
  if (cz.wzor === 'szata' && p[1] < cz.ty) return 'szataCiemna';
  if (cz.wzor === 'ziemia' && Math.sin(p[0] * 2.3 + p[2] * 1.7) * Math.sin(p[1] * 2.9 - p[2]) > 0.45) return 'bloto';
  if (cz.wzor === 'grudki' && Math.sin(p[0] * 3.1) * Math.sin(p[2] * 2.7 + p[1]) > 0.55) return 'bloto';
  if (cz.wzor === 'sloje' && Math.floor(Math.hypot(p[0] - cz.cc[0], p[2] - cz.cc[2]) * 1.6) % 2) return 'slojCiemny';
  if (cz.wzor === 'kora' && Math.abs(Math.sin(Math.atan2(p[0], p[2]) * 7 + p[1] * 0.3)) < 0.22) return 'koraCiemna';
  if (cz.wzor === 'plamki' && Math.sin(p[0] * 2.1 + p[2] * 1.3) * Math.sin(p[1] * 2.7 - p[0]) > 0.6) return 'plamka';
  if (cz.wzor === 'karby' && Math.abs(Math.sin(p[2] * 2.2)) < 0.22) return 'pancerzCiemny';
  if (cz.wzor === 'pregi' && Math.abs(Math.sin(p[2] * 1.6 + Math.abs(p[0]) * 0.4)) > 0.82) return 'futroCiemne';
  if (cz.wzor === 'supel' && Math.abs(Math.sin(Math.atan2(p[0], p[2]) * 5 + p[1] * 2)) < 0.3) return 'ogonCiemny';
  if (cz.wzor === 'krzyz' && p[1] > cz.cc[1] && (Math.abs(p[0]) < 0.6 || Math.abs(p[2] - cz.cc[2] - 0.6) < 0.5)) return 'plama';
  if (cz.wzor === 'wlokna' && Math.abs(Math.sin((p[0] * 0.8 + p[1] * 1.3 + p[2] * 0.4) * 2.2)) < 0.3) return 'welnaCiemna';
  if (cz.wzor === 'polysk' && p[1] > cz.glowa[1] + 2.2 && p[0] < -1 && p[0] > -3.2 && p[2] > 0) return 'blysk';
  if (cz.wzor === 'nity' && p[2] > 1.6 && (Math.abs(p[1] - cz.ty - 1.8) < 0.35 || Math.abs(p[1] - cz.ty + 1.8) < 0.35) && Math.abs(((p[0] + 10) % 1.6) - 0.8) < 0.35) return 'zelazo';
  if (cz.wzor === 'pasHelmu' && Math.abs(p[0]) < 0.75 && p[1] > m.hy + 0.3) return 'mosiadz';
  if (cz.wzor === 'pasHelmuEq' && Math.abs(p[0]) < 0.75 && p[1] > m.hy + 0.3) return 'eqHz';
  if (cz.wzor === 'szwyEq' && Math.abs(p[0]) < 0.45 && p[1] > m.hy + 0.3) return 'eqHz';
  if (cz.wzor === 'czapkaEq' && p[1] < cz.cy + 0.9 && p[1] > cz.cy - 0.1) return 'eqHz';
  if (cz.wzor === 'pasCylEq' && p[1] < cz.cy + 0.9) return 'eqHz';
  if (cz.wzor === 'klejnotyEq' && p[2] > 0 && Math.abs(p[1] - cz.cy) < 0.4 && Math.abs(Math.sin(Math.atan2(p[0], p[2]) * 3)) < 0.3) return 'eqHz';
  if (cz.wzor === 'deskiEq' && Math.floor((p[0] - cz.cc[0] + 10) / 1.2) % 2) return 'eqDc';
  if (cz.wzor === 'polyskKuli' && p[0] - cz.cc[0] < -0.35 && p[1] - cz.cc[1] > 0.35) return 'biel';
  if (cz.wzor === 'ksiegaEq') { const x = p[0] - cz.cc[0], y = p[1] - cz.cc[1], z = p[2] - cz.cc[2];
    if (Math.abs(y) > 1.15 && Math.abs(x) > 0.8) return 'eqDz';
    if (x > 0.95 && Math.abs(z) < 0.4) return 'eqD2';
    if (z > 0.3 && Math.abs(y) < 0.45 && Math.abs(x) < 0.45) return 'eqDz'; }
  if (cz.wzor === 'kolczanEq') { const a = cz.a, b = cz.b, ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const t = ((p[0] - a[0]) * ba[0] + (p[1] - a[1]) * ba[1] + (p[2] - a[2]) * ba[2]) / (ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2]);
    if (t > 0.84 || t < 0.1 || Math.abs(t - 0.5) < 0.06) return 'eqD2'; }
  if (cz.wzor === 'plaszczEq' && cz.naPlat(p)[3] > .9) return 'eqPz';
  if (cz.wzor === 'zapinka' && Math.abs(p[0]) < 0.6 && p[2] > 1.5) return 'mosiadz';
  if (cz.wzor === 'szachy') { const x = p[0] - cz.cc[0], y = p[1] - cz.cc[1]; if ((x < 0) !== (y > 0)) return 'stalCiemna'; }
  if (cz.wzor === 'liscie') { const a = Math.atan2(p[0], p[2]); if (Math.sin(a * 7) > 0.5 && p[1] < m.ty + 1.6) return 'lisc'; }
  return cz.mat;
}


// ---------- stwory (te same bryły, ten sam aparat co bohater) ----------
// jednostki jak u bohatera: ~20 = wysokość „nominalna” postaci; render skaluje przez H.
function modelStwora(o, faza) {
  const czesci = [];
  const add = (sdf, mat, ext) => czesci.push(Object.assign({ sdf, mat }, ext || {}));
  const chod = o.chod ? 1 : 0, sw = Math.sin(faza * Math.PI * 2), cw = Math.cos(faza * Math.PI * 2);
  const zam = o.poza === 'zamach', cios = o.poza === 'cios';
  const g = o.stwor;
  let hy = 12, hr = 4.5, ty = 6, extra = {};
  if (g === 'wilk' || g === 'warg') {
    const w = g === 'warg', siersc = !!o.rolaNPC;
    const bob = chod ? Math.abs(cw) * 0.5 : 0;
    const by = 7.2 + bob;
    add(elip([0, by, -0.5], [w ? 3.6 : 3.1, w ? 3.3 : 2.9, 6.4]), 'futro', { wzor: 'brzuch', by });
    add(elip([0, by + 1.6, 4.4], [w ? 3.3 : 2.8, w ? 3.4 : 3.1, 3.2]), 'futro');
    const hz = 8.3 + (cios ? 1.2 : 0), hyy = by + 4.0 - (zam ? 1.2 : 0);
    hy = hyy; hr = w ? 3.8 : 3.3;
    const hc = [0, hyy, hz];
    add(sph(hc, hr), 'futro', { glowa: hc, hr });
    if (siersc) for (const sx of [-1,1]) {
      add(stozek([sx*1.7,hyy+.4,hz],[sx*(hr+1.25),hyy-1.42,hz-1.32],1.81,.22),'futroJasne');
      add(stozek([sx*2,hyy+hr*.62,hz-.7],[sx*2.9,hyy+hr+1.89,hz-1.35],1.32,.15),'futroCiemne');
    }
    add(elip([0, hyy - 1.0, hz + 3.0], siersc ? [2,1.54,2.6] : [1.7, 1.4, 2.6]), 'pysk');
    add(sph([0, hyy - 0.3, hz + 5.3], siersc ? 1.03 : 0.75), 'nos');
    if (cios || w) add(elip([0, hyy - 2.4, hz + 2.6], [1.4, 0.6, 2.2]), 'pysk');  // dolna szczęka (otwarta przy ciosie)
    if (!siersc) for (const sx of [-1, 1]) add(elip([sx * 1.9, hyy + hr * 0.95, hz - 0.6], [0.9, 1.8, 0.6]), 'futroCiemne');
    if (w) for (let i = 0; i < 5; i++) add(elip([0, by + 3.0 - i * 0.2, 3 - i * 2.2], [0.5, 1.4 - i * 0.12, 0.8]), 'futroCiemne');
    // Śnieżny wilk (etap 3b): ciemniejsze łaty na jasnym futrze – ruch widać na śniegu.
    if (o.snieg) for (const [x, y, z, r] of [[1.6, by + 1.8, 0.6, 1.4], [-1.8, by + 1.2, -2.6, 1.3], [0.6, by + 2.4, -4.4, 1.1], [-0.8, by + 2.6, 3.0, 1.0]]) add(elip([x, y, z], [r, r * 0.8, r * 1.2]), 'futroCiemne');
    for (const [sx, sz, f] of [[-1, 4, 0], [1, 4, 0.5], [-1, -4.5, 0.5], [1, -4.5, 0]]) {
      const s2 = chod ? Math.sin((faza + f) * Math.PI * 2) : 0, lift = chod ? Math.max(0, s2) * 1.2 : 0;
      const kroki = cios ? (sz > 0 ? 2.5 : -2.5) : zam ? (sz > 0 ? -0.8 : 0.8) : s2 * 2.2;
      add(kaps([sx * 1.9, by - 1.5, sz], [sx * 1.9, 1.0 + lift, sz + kroki], w ? 1.15 : 0.95), 'futro');
      if (siersc) {
        add(elip([sx*1.9,.94+lift,sz+kroki+.62],[1.14,.96,1.54]),'futroJasne');
        if (sz < 0) add(elip([sx*1.98,by-1.25,sz+kroki*.33],[1.48,2.62,1.9]),'futro');
      } else add(sph([sx * 1.9, 0.9 + lift, sz + kroki + 0.4], w ? 1.15 : 1.0), 'futroJasne');
    }
    const wag = chod ? sw * 1.2 : zam ? 2 : 0;
    add(kaps([0, by + 1.2, -6.2], [wag, by + 3.2, -10], 1.1), 'futro');
    add(sph([wag, by + 3.4, -10.4], 1.1), 'futroJasne');
    // A dog (townsfolk's pet): the wolf's body in a black-and-white coat, kind dark eyes.
    if (o.pies) extra = { kolory: { futro: '#2a2628', futroCiemne: '#16141a', futroJasne: '#f2ece0', pysk: '#efe8dc', nos: '#1e1a24' },
      kolorOczu: '#2b1b16', oczyX: 0.42, oczyY: 0.18, twarz: ['futro'], oczyWys: 1, oczySzer: 1 };
    else if (o.snieg) extra = { kolory: { futro: '#e8eef4', futroCiemne: '#8a98ac', futroJasne: '#ffffff', pysk: '#d8e0e8', nos: '#2a2430' },
      kolorOczu: '#7ad0ff', oczyX: 0.42, oczyY: 0.18, twarz: ['futro'], oczyWys: 1, oczySzer: 1 };
    else extra = { kolory: w ? { futro: '#5a4234', futroCiemne: '#2e2420', futroJasne: '#8a7058', pysk: '#7a604a', nos: '#1e1a24' } : { futro: '#8b8d96', futroCiemne: '#53525c', futroJasne: '#d4cfc6', pysk: '#c9c2b6', nos: '#2a2430' },
      kolorOczu: w ? '#ff4a3a' : '#ffd34a', oczyX: 0.42, oczyY: 0.18, twarz: ['futro'], oczyWys: 1, oczySzer: w ? 2 : 1 };
  } else if (g === 'chochlik') {
    const bob = chod ? Math.abs(cw) * 0.7 : 0;
    ty = 5.5 + bob; hy = 11.8 + bob - (zam ? 0.6 : 0); hr = 4.7;
    add(elip([0, ty, 0], [3.3, 3.5, 2.9]), 'skora', { wzor: 'brzuchImp', ty });
    const hc = [0, hy, 0.5 + (cios ? 0.8 : 0)];
    add(sph(hc, hr), 'skora', { glowa: hc, hr });
    for (const sx of [-1, 1]) {
      if (o.rolaNPC) {
        add(stozek([sx*2.42,hy+3.1,.2],[sx*4.66,hy+6.8,-.4],1.52,.38),'rog');
        add(stozek([sx*4.1,hy+.23,0],[sx*7.38,hy+1.9,-.85],1.48,.33),'skoraCiemna');
      } else {
        add(kaps([sx * 2.3, hy + 3.4, 0.2], [sx * 3.6, hy + 6.4, -0.8], 0.75), 'rog');
        add(elip([sx * 5.2, hy + 0.6, 0], [1.9, 0.75, 0.55]), 'skora');
      }
      const krok = chod ? sw * sx * (o.rolaNPC ? 2 : 1.4) : 0;
      const podnies = o.rolaNPC && chod ? Math.max(0,cw*sx)*1.3 : 0;
      add(kaps([sx * 1.6, ty - 2.5, 0], [sx * 1.7, 1.0 + (o.rolaNPC ? podnies : Math.max(0, sw * sx) * 0.8), krok], 0.95), 'skoraCiemna');
      add(elip([sx * 1.7, 0.8 + podnies, krok + 0.6], o.rolaNPC ? [1.26,.86,1.62] : [1.0, 0.8, 1.4]), 'skoraCiemna');
      const rp = zam ? [sx * 3.4, ty + 4.5, -0.5] : cios ? [sx * 2.4, ty + 0.8, 4.2] : [sx * 3.8, ty - 1.2, chod ? -sw * sx * 1.2 : 0.6];
      add(kaps([sx * 2.8, ty + 1.6, 0], rp, 0.7), 'skora');
      add(sph(rp, 0.85), 'skoraCiemna');
    }
    const t = chod ? sw : 0;
    add(kaps([0, ty - 1.6, -2.6], [t * 1.5, ty - 0.6, -5.2], 0.45), 'skoraCiemna');
    add(kaps([t * 1.5, ty - 0.6, -5.2], [t * 2.2, ty + 1.6, -6.0], 0.4), 'skoraCiemna');
    add(elip([t * 2.3, ty + 2.2, -6.1], [0.9, 0.9, 0.4]), 'skoraCiemna');
    // Licho (legenda, etap 4): to samo chude ciałko, ale szare i obdarte, z jednym wielkim okiem pośrodku.
    if (o.licho) {
      for (const [x, y, z] of [[1.8, ty - 1.4, 2.2], [-2.0, ty - 0.6, 2.0], [0.6, ty - 2.6, -2.2]]) add(elip([x, y, z], [1.0, 0.7, 0.4]), 'lachman');
      extra = { kolory: { skora: '#8a8a8e', skoraCiemna: '#4e4c54', brzuch: '#a8a6aa', rog: '#3a3640', lachman: '#5a4a3a' }, kolorOczu: '#e8302a', oczyX: 0, oczyY: 0.08, oczySzer: 3, oczyWys: 3,
        usta: { y: -0.42, w: 0.3, usmiech: 0.3 }, twarz: ['skora'] };
    } else
    extra = { kolory: { skora: '#d9643c', skoraCiemna: '#9c3a2a', brzuch: '#f2a46c', rog: '#efe3c8' }, kolorOczu: '#ffe04a', oczyX: 0.34, oczyY: 0.02, oczySzer: 2,
      usta: { y: -0.42, w: 0.3, usmiech: -0.35 }, twarz: ['skora'] };
  } else if (g === 'szkielet') {
    const bob = chod ? Math.abs(cw) * 0.4 : 0;
    ty = 6.6 + bob; hy = 12.6 + bob; hr = 4.2;
    const nl = chod ? sw * 1.4 : 0;
    for (const [sx, dz] of [[-1, nl], [1, -nl]]) {
      add(kaps([sx * 1.4, ty - 2.4, 0], [sx * 1.5, 1.0 + Math.max(0, sx * sw) * 0.7, dz], 0.8), 'kosc');
      add(elip([sx * 1.5, 0.7, dz + 0.5], [0.9, 0.6, 1.3]), 'kosc');
      const rp = zam ? [sx * 2.6, ty + 5.5, -0.6] : cios ? [sx * 1.8, ty + 0.5, 4.4] : [sx * 3.2, ty - 2.2, chod ? -dz : 0.5];
      add(kaps([sx * 2.5, ty + 2, 0], rp, 0.72), 'kosc');
      add(sph(rp, 0.85), 'kosc');
    }
    add(kaps([0, ty - 2.6, -0.3], [0, ty + 2.6, -0.3], 0.55), 'kosc');
    add(elip([0, ty + 0.9, 0.2], [2.5, 2.2, 1.7]), 'kosc', { wzor: 'zebra', ty });
    add(elip([0, ty - 2.6, 0], [2.0, 0.9, 1.2]), 'kosc');
    const hc = [0, hy, 0.3 + (cios ? 0.6 : 0)];
    add(sph(hc, hr), 'kosc', { glowa: hc, hr });
    add(elip([0, hy - hr * 0.85, 1.2], [hr * 0.6, 1.0, hr * 0.55]), 'kosc');
    if (o.bron) { const d = zam ? [2.6, ty + 5.5, -0.6] : cios ? [1.8, ty + 0.5, 4.4] : [3.2, ty - 2.2, 0.5];
      add(kaps(d, [d[0] + 0.4, d[1] + 5.5, d[2] + (cios ? 2.5 : 0)], 0.38), 'rdza', { cienka: 1 }); add(kaps([d[0] - 1, d[1] + 0.6, d[2]], [d[0] + 1, d[1] + 0.6, d[2]], 0.3), 'rdza'); }
    extra = { kolory: { kosc: '#e6dfc8', koscCiemna: '#5e5648', rdza: '#8a5a3a' }, kolorOczu: '#1e1a24', oczyX: 0.34, oczyY: 0.0, oczySzer: 2, oczyWys: 2, twarz: ['kosc'],
      usta: { y: -0.5, w: 0.22 }, bezRumiencow: true };
  } else if (g === 'driada') {
    const bob = chod ? Math.abs(cw) * 0.4 : 0;
    ty = 6.6 + bob; hy = 12.6 + bob; hr = 4.3;
    add(elip([0, 2.6 + bob * 0.5, 0], [3.3, 2.9, 3.0]), 'kora', { wzor: 'korzenie' });
    add(elip([0, ty, 0], [2.4, 2.8, 2.0]), 'kora');
    for (const sx of [-1, 1]) {
      const rp = zam ? [sx * 3.0, ty + 5.5, 0.4] : cios ? [sx * 1.8, ty + 1.6, 4.8] : [sx * 3.8, ty - 1.6, chod ? -sw * sx * 1.2 : 0.8];
      add(kaps([sx * 2.1, ty + 1.8, 0], rp, 0.5), 'kora');
      add(kaps(rp, [rp[0] + sx * 0.8, rp[1] + 1.4, rp[2] + 0.6], 0.3), 'kora');
      add(elip([rp[0] + sx, rp[1] + 1.9, rp[2]], [0.8, 0.5, 0.4]), 'lisc');
    }
    const hc = [0, hy, 0.3];
    add(sph(hc, hr), 'skora', { glowa: hc, hr });
    for (const [x, y, z, r] of [[0, 2.8, -0.6, 3.6], [-3.0, 1.6, -0.8, 2.7], [3.0, 1.8, -0.6, 2.7], [-2.2, 3.6, 1.3, 2.2], [2.0, 3.8, 1.0, 2.3], [0, 0.8, -3.2, 3.2], [-3.4, -1.4, -1.8, 2.2], [3.4, -1.2, -1.8, 2.2]])
      add(sph([x, hy + y, z], r), 'lisc', { wzor: 'kwiatki' });
    extra = { kolory: { skora: '#b6cc7a', kora: '#7a5230', lisc: '#5f913c', kwiat: '#f08ab8' }, kolorOczu: '#2a3a1a', oczyX: 0.33, oczyY: -0.1, twarz: ['skora'] };
    if (o.starsza) {
      // Starsza driada (etap 3a): korona z rozgałęzionych gałązek (jak poroże) i kostur z bursztynem; jesienne liście.
      for (const sx of [-1, 1]) {
        add(kaps([sx * 1.6, hy + 3.4, -0.4], [sx * 3.2, hy + 7.4, -0.8], 0.4), 'kora');
        add(kaps([sx * 2.6, hy + 6.0, -0.7], [sx * 4.6, hy + 7.0, -0.2], 0.3), 'kora');
        add(kaps([sx * 3.2, hy + 7.4, -0.8], [sx * 2.6, hy + 9.0, -1.0], 0.28), 'kora');
      }
      const rk = zam ? [3.0, ty + 5.5, 0.4] : cios ? [1.8, ty + 1.6, 4.8] : [3.8, ty - 1.6, 0.8];
      add(kaps([rk[0] + 0.4, 0.4, rk[2]], [rk[0] + 0.4, rk[1] + 7.0, rk[2]], 0.38), 'kora', { cienka: 1 });
      add(sph([rk[0] + 0.4, rk[1] + 7.6, rk[2]], 0.9), 'bursztyn', { swieci: '#ffc860' });
      extra = { ...extra, kolory: { skora: '#c8c47a', kora: '#5e4028', lisc: '#c87a2a', kwiat: '#f2d24a', bursztyn: '#f2a63a' } };
    }
  } else if (g === 'upior') {
    // duszek z prześcieradła: biała kopułka, falisty dół w „językach”, czarne owalne oczy i „o” zamiast ust
    const fl = 2.0 + Math.sin(faza * Math.PI * 2) * 0.6 + (zam ? 0.8 : 0);
    hy = 12.5 + fl; hr = 5.2; ty = hy - 4;
    const hc = [0, hy, cios ? 1.2 : 0];
    const cialo = p => Math.min(sph(hc, hr)(p), rbox([0, hy - 5.8, hc[2] - 0.1], [hr * 1.05, 6.4, hr * 0.98], 3.2)(p), elip([0, fl + 1.2, hc[2] - 0.1], [hr * 1.18, 1.6, hr * 1.08])(p));
    const fala = p => { const a = Math.atan2(p[0], p[2] - hc[2]); return fl + 2.2 - 2.6 * Math.abs(Math.cos(a * 2.5)); };
    add(p => Math.max(cialo(p), (fala(p) - p[1]) * 0.8), 'szata', { glowa: hc, hr, wzor: 'szata', ty: fl + 2.2 });
    for (const sx of [-1, 1]) {
      const rp = zam ? [sx * 5.6, hy - 1.2, 0.2] : cios ? [sx * 3.4, hy - 3.6, 4.2] : [sx * 5.6, hy - 4.6 + (sx * Math.sin(faza * Math.PI * 2)) * 0.6, 0.4];
      add(elip(rp, [1.5, 1.1, 1.1]), 'szata');
    }
    // Szronowy upiór (fala C): ten sam duszek w lodowobłękitnej szacie, sople przy rękach, jasne oczy.
    if (o.szron) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) add(stozek([sx * (4.6 + i * 0.6), hy - 5.8 + (zam ? 4.4 : 0), 0.4], [sx * (4.6 + i * 0.6), hy - 7.8 + (zam ? 4.4 : 0) - i * 0.3, 0.4], 0.35, 0.04), 'sopel');
    extra = { kolory: o.szron ? { szata: '#d4eaf8', szataCiemna: '#7ea4c4', usta: '#1e2a40', sopel: '#ffffff' } : { szata: '#f2f0f8', szataCiemna: '#c9c4dc', usta: '#1e1a24' },
      kolorOczu: o.szron ? '#2a6a9a' : '#1e1a24', oczyX: 0.32, oczyY: 0.06, oczySzer: 2, oczyWys: 4,
      twarz: ['szata'], usta: { y: -0.4, w: 0.13 } };
  } else if (g === 'blob') {
    const sq = chod ? Math.abs(sw) : 0;
    const sy = 1 - sq * 0.18 + (zam ? -0.15 : cios ? 0.2 : 0), sx = 1 + sq * 0.15 + (zam ? 0.12 : 0);
    hy = 5.5 * sy; hr = 5;
    const hc = [0, 4.8 * sy, cios ? 1.2 : 0];
    add(elip(hc, [5.2 * sx, 4.8 * sy, 5.0 * sx]), 'woda', { glowa: hc, hr: 5, wzor: 'polysk' });
    add(sph([0, 9.4 * sy, -0.5], 1.6 * sx), 'woda');
    extra = { kolory: { woda: '#4ea4ea', blysk: '#e6f8ff' }, kolorOczu: '#1e2a40', oczyX: 0.3, oczyY: 0.18, twarz: ['woda'] };
  } else if (g === 'koziol') {
    const bob = chod ? Math.abs(cw) * 0.5 : 0;
    ty = 7 + bob; hy = 13.5 + bob - (zam ? 0.8 : 0); hr = 3.6;
    const nl = chod ? sw * 1.5 : 0;
    for (const [sx, dz] of [[-1, nl], [1, -nl]]) {
      add(kaps([sx * 1.8, ty - 2.6, 0], [sx * 2.0, 3.0, dz - 0.8], 1.2), 'mosiadz');
      add(kaps([sx * 2.0, 3.0, dz - 0.8], [sx * 2.0, 0.9 + Math.max(0, sx * sw) * 0.7, dz + 0.4], 0.95), 'zelazo');
      add(rbox([sx * 2.0, 0.6, dz + 0.6], [1.0, 0.6, 1.2], 0.3), 'kopyto');
      const rp = zam ? [sx * 3.6, ty + 5.5, -0.5] : cios ? [sx * 2.4, ty + 1, 5] : [sx * 4.4, ty - 1.4, chod ? -dz : 0.6];
      add(kaps([sx * 3.4, ty + 2.3, 0], rp, 1.15), 'mosiadz');
      add(sph(rp, 1.25), 'zelazo');
    }
    add(rbox([0, ty, 0], [3.4, 3.0, 2.4], 1.2), 'mosiadz', { wzor: 'nity', ty });
    add(cyl([0, ty + 0.3, -2.8], 1.0, 2.2), 'miedz');
    add(kaps([0, ty + 2.6, -3.0], [0, ty + 5.4, -3.2], 0.5), 'miedz');
    const hc = [0, hy, 1.4 + (cios ? 1.2 : 0)];
    add(elip(hc, [hr, hr * 1.05, hr * 1.25]), 'mosiadz', { glowa: hc, hr });
    add(elip([0, hy - 1.6, hc[2] + 3.4], [1.9, 1.7, 2.4]), 'mosiadz');
    add(elip([0, hy - 3.8, hc[2] + 3.2], [0.9, 1.6, 0.8]), 'zelazo');
    for (const sx of [-1, 1]) {
      let prev = [sx * 2.0, hy + 2.4, hc[2] - 0.6];
      for (let i = 1; i <= 6; i++) { const a = i * 0.75; const pt = [sx * (2.0 + Math.sin(a) * 2.6 + i * 0.35), hy + 2.4 + Math.cos(a) * 1.8 - i * 0.3, hc[2] - 0.6 - Math.sin(a * 0.5) * 3.4];
        add(kaps(prev, pt, 0.95 - i * 0.08), 'rog'); prev = pt; }
      add(elip([sx * 4.2, hy + 0.4, hc[2] - 0.6], [1.6, 0.6, 0.9]), 'mosiadz');
    }
    extra = { kolory: { mosiadz: '#c9993a', zelazo: '#5a5a66', kopyto: '#2e2a30', miedz: '#b8643a', rog: '#e8dcc0' }, kolorOczu: '#ff3a2a', oczyX: 0.46, oczyY: 0.05, oczySzer: 2, oczyWys: 1, twarz: ['mosiadz'] };
  } else if (g === 'szczur') {
    // Szczur kanałowy (atlas s. 4): niski, długi ogon (czytelna sylwetka), różowe uszy i ogon, czerwone oczka.
    const bob = chod ? Math.abs(cw) * 0.4 : 0;
    const by = 4.0 + bob;
    add(elip([0, by, -1], [2.7, 2.5, 5.0]), 'futro', { wzor: 'brzuch', by });
    hy = by + 1.0 - (zam ? 0.6 : 0); hr = 2.4;
    const hc = [0, hy, 4.4 + (cios ? 1.4 : 0)];
    add(sph(hc, hr), 'futro', { glowa: hc, hr });
    add(elip([0, hy - 0.6, hc[2] + 2.4], [1.1, 1.0, 2.0]), 'pysk');
    add(sph([0, hy - 0.5, hc[2] + 4.3], 0.55), 'nos');
    if (cios) for (const sx of [-1, 1]) add(rbox([sx * 0.35, hy - 1.6, hc[2] + 3.4], [0.3, 0.6, 0.25], 0.1), 'zab');
    for (const sx of [-1, 1]) add(elip([sx * 1.7, hy + 2.0, hc[2] - 0.6], [1.1, 1.2, 0.4]), 'ucho');
    for (const [sx, sz, f] of [[-1, 2.6, 0], [1, 2.6, 0.5], [-1, -3.8, 0.5], [1, -3.8, 0]]) {
      const s2 = chod ? Math.sin((faza + f) * Math.PI * 2) : 0, lift = chod ? Math.max(0, s2) * 0.8 : 0;
      add(kaps([sx * 1.7, by - 1.2, sz], [sx * 1.9, 0.6 + lift, sz + s2 * 1.4 + (cios && sz > 0 ? 1.4 : 0)], 0.6), 'futroCiemne');
    }
    const wag = chod ? sw * 1.6 : zam ? 1.8 : 0.6;
    let prev = [0, by - 0.4, -5.6];
    for (let i = 1; i <= 6; i++) { const t = i / 6; const pt = [wag * Math.sin(t * 2.2) * 1.6, by - 0.4 - t * (by - 1.2), -5.6 - t * 8.4];
      add(kaps(prev, pt, 0.5 - t * 0.2), 'ogon'); prev = pt; }
    extra = { kolory: { futro: '#6e6660', futroCiemne: '#45403c', futroJasne: '#a8a098', pysk: '#8a807a', nos: '#e89a9a', ucho: '#e8a8a0', ogon: '#d8968e', zab: '#f6f0dc' },
      kolorOczu: '#ff5a4a', oczyX: 0.42, oczyY: 0.2, twarz: ['futro'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'krol') {
    // Szczurzy Król (worek pkt 11, lista A): kilka szczurów splątanych ogonami w jeden kłąb, toczy się; mosiężna koronka.
    const obrot = chod ? faza * Math.PI / 2 : 0, ile = o.ile ?? 4;
    add(elip([0, 3.4, 0], [3.0, 2.4, 3.0]), 'ogon', { wzor: 'supel' });
    for (let i = 0; i < ile; i++) {
      const a = obrot + (i * Math.PI * 2) / ile, ca = Math.cos(a), sa = Math.sin(a);
      add(sph([sa * 3.4, 3.6, ca * 3.4], 2.5), 'futro');
      const hc2 = [sa * 5.6, 3.8 + (cios && i === 0 ? 0.8 : 0), ca * 5.6];
      add(sph(hc2, 1.8), 'futro', i === 0 ? { glowa: hc2, hr: 1.8 } : {});
      add(sph([sa * 7.2, 3.4, ca * 7.2], 0.9), 'pysk');
      add(sph([sa * 7.9, 3.4, ca * 7.9], 0.45), 'nos');
      for (const sx of [-1, 1]) add(elip([sa * 5.2 + ca * sx * 1.3, 5.4, ca * 5.2 - sa * sx * 1.3], [0.8, 0.9, 0.8]), 'ucho');
    }
    hy = 3.8; hr = 1.8;
    add(cyl([0, 6.6 + (zam ? 0.6 : 0), 0], 1.5, 0.55), 'mosiadz');
    for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; add(kaps([Math.sin(a) * 1.4, 7.0, Math.cos(a) * 1.4], [Math.sin(a) * 1.5, 8.3, Math.cos(a) * 1.5], 0.32), 'mosiadz'); }
    extra = { kolory: { futro: '#5e5650', futroCiemne: '#3e3834', futroJasne: '#98908a', pysk: '#7a706a', nos: '#e89a9a', ucho: '#e8a8a0', ogon: '#d8968e', ogonCiemny: '#a86a64', mosiadz: '#d8a83a' },
      kolorOczu: '#ff5a4a', oczyX: 0.4, oczyY: 0.2, twarz: ['futro'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'kopacz') {
    // Kopacz (atlas s. 4): ryjący stwór o futrze oblepionym ziemią, szeroki ryj i dwie wielkie łapy.
    // Stary kopacz (o.stary) dostaje mosiężny hełm górnika z lampką – inny rekwizyt elity.
    const bob = chod ? Math.abs(cw) * 0.5 : 0;
    ty = 5.6 + bob;
    add(elip([0, ty, -0.6], [4.2, 4.4, 4.6]), 'futro', { wzor: 'ziemia' });
    hy = ty + 0.6 - (zam ? 0.8 : 0); hr = 2.8;
    const hc = [0, hy, 3.4 + (cios ? 1.2 : 0)];
    add(sph(hc, hr), 'futro', { glowa: hc, hr, wzor: 'ziemia' });
    add(elip([0, hy - 0.9, hc[2] + 2.6], [2.0, 1.3, 1.5]), 'ryj');
    add(sph([0, hy - 0.8, hc[2] + 3.9], 0.7), 'nos');
    for (const sx of [-1, 1]) {
      const lp = zam ? [sx * 3.4, ty + 3.6, 3.0] : cios ? [sx * 2.4, ty - 1.2, 7.2] : [sx * 3.6, 1.6 + (chod ? Math.max(0, sx * sw) * 0.8 : 0), 4.2 + (chod ? sx * sw * 1.2 : 0)];
      add(kaps([sx * 3.0, ty - 0.5, 2.2], lp, 1.0), 'futro');
      add(elip(lp, [1.7, 0.75, 1.6]), 'lapa');
      for (const dx of [-0.9, 0, 0.9]) add(kaps([lp[0] + dx, lp[1], lp[2] + 1.2], [lp[0] + dx * 1.2, lp[1] - 0.3, lp[2] + 2.3], 0.32), 'pazur');
      add(elip([sx * 2.2, 0.8, -3.6], [1.1, 0.6, 1.3]), 'lapa');
    }
    if (o.stary) {
      add(elip([0, hy + 2.2, hc[2] - 0.2], [2.6, 1.3, 2.6]), 'mosiadz');
      add(cyl([0, hy + 2.4, hc[2] + 2.2], 0.8, 0.6), 'mosiadz');
      add(sph([0, hy + 2.4, hc[2] + 2.9], 0.7), 'lampa', { swieci: '#ffd870' });
    }
    extra = { kolory: { futro: '#5a4436', futroCiemne: '#3a2c24', futroJasne: '#7a5e48', bloto: '#7a5a3a', ryj: '#e8a090', nos: '#c86a6a', lapa: '#e0a08c', pazur: '#f0e8d0', mosiadz: '#c9993a', lampa: '#fff0b0' },
      kolorOczu: '#1e1a24', oczyX: 0.4, oczyY: 0.16, twarz: ['futro', 'bloto'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'kopiec') {
    // Mimikra starego kopacza: kopiec świeżej ziemi z kamykami i kępkami trawy. Zdradza go detal: dwa pazury
    // wystające z przodu i kopiec, który oddycha (krok spoczynku StworyChibi unosi go o włos).
    add(elip([0, 2.2, 0], [6.4, 3.4, 6.0]), 'ziemia', { wzor: 'grudki' });
    add(elip([0, 4.6, -0.6], [3.4, 2.0, 3.2]), 'ziemia', { wzor: 'grudki' });
    for (const [x, z, r] of [[-3.6, 2.6, 0.8], [2.8, 3.4, 0.6], [4.6, -1.6, 0.7], [-1.2, -4.2, 0.6]]) add(sph([x, 1.4, z], r), 'kamien');
    for (const [x, z] of [[-2, -2], [1.6, 0.6], [3.2, -3]]) for (const d of [-0.4, 0.4]) add(kaps([x, 3.6, z], [x + d, 5.4, z + d * 0.5], 0.22), 'trawa', { cienka: 1 });
    for (const dx of [-0.7, 0.7]) add(kaps([dx, 1.0, 5.4], [dx * 1.2, 0.6, 6.6], 0.3), 'pazur');
    hy = 4; hr = 3; ty = 2;
    extra = { kolory: { ziemia: '#6a4e36', bloto: '#4e3826', kamien: '#9a948a', trawa: '#6a8a3a', pazur: '#f0e8d0' } };
  } else if (g === 'kominiarz') {
    // Kominiarz (fala A): sadzowy stworek z kominów – okrągły, czarny od sadzy, cylinder kominiarski i miotełka,
    // ciepłe pomarańczowe oczy. Rzuca (poza 'zamach' = ręka do tyłu, 'cios' = wyrzut).
    const bob = chod ? Math.abs(cw) * 0.6 : 0;
    ty = 4.6 + bob; hy = 10.2 + bob - (zam ? 0.5 : 0); hr = 4.1;
    add(elip([0, ty, 0], [3.2, 3.4, 2.8]), 'sadza', { wzor: 'grudki' });
    const hc = [0, hy, 0.4];
    add(sph(hc, hr), 'sadza', { glowa: hc, hr });
    add(cyl([0, hy + hr + 1.4, 0.2], 2.0, 1.6), 'kapelusz');
    add(cyl([0, hy + hr - 0.1, 0.2], 3.1, 0.25), 'kapelusz');
    add(cyl([0, hy + hr + 0.4, 0.2], 2.08, 0.35), 'mosiadz');
    for (const sx of [-1, 1]) {
      const reka = sx > 0 ? (zam ? [2.4, ty + 4.2, -2.4] : cios ? [2.2, ty + 3.0, 4.0] : [3.6, ty - 0.6, 0.8]) : [-3.6, ty - 0.4, 0.6];
      add(kaps([sx * 2.6, ty + 1.2, 0], reka, 0.75), 'sadza');
      add(sph(reka, 0.9), 'sadzaJasna');
    }
    add(kaps([-3.8, ty - 0.2, 0.6], [-4.6, ty + 6.2, 0.2], 0.28), 'drewno');
    add(elip([-4.7, ty + 7.0, 0.2], [0.9, 1.2, 0.9]), 'szczotka');
    for (const sx of [-1, 1]) add(elip([sx * 1.6, 1.0 + (chod ? Math.max(0, sx * sw) * 0.7 : 0), 0.6], [1.0, 0.8, 1.3]), 'sadzaJasna');
    extra = { kolory: { sadza: '#45404c', sadzaJasna: '#6a6272', bloto: '#2a2630', kapelusz: '#141218', mosiadz: '#c9993a', drewno: '#8a6a4a', szczotka: '#3a3438' },
      kolorOczu: '#ffb03a', oczyX: 0.36, oczyY: 0.1, twarz: ['sadza'], oczyWys: 2, oczySzer: 1 };
  } else if (g === 'rdzawiec') {
    // Rdzawiec (fala A): mały żuk o rdzawym pancerzyku, sześć cienkich nóżek i czułki; rój z garaży.
    const by = 2.2 + (chod ? Math.abs(cw) * 0.3 : 0);
    hy = by + 0.6; hr = 1.6;
    add(elip([0, by + 0.4, -0.6], [2.6, 1.9, 3.3]), 'rdza', { wzor: 'grudki' });
    add(elip([0, by + 1.5, -0.6], [0.25, 0.3, 3.0]), 'rdzaCiemna');
    const hc = [0, hy, 2.8 + (cios ? 1.0 : 0)];
    add(sph(hc, hr), 'rdzaCiemna', { glowa: hc, hr });
    for (const sx of [-1, 1]) {
      add(kaps([sx * 0.6, hy + 1.0, hc[2] + 0.6], [sx * 1.6, hy + 2.8, hc[2] + 2.0], 0.2), 'noga', { cienka: 1 });
      for (let i = 0; i < 3; i++) {
        const z = 1.2 - i * 1.6, f = chod ? Math.sin((faza + i * 0.33 + (sx > 0 ? 0.5 : 0)) * Math.PI * 2) : 0;
        add(kaps([sx * 1.8, by, z], [sx * 3.4, 0.3 + Math.max(0, f) * 0.6, z + f * 0.6], 0.3), 'noga');
      }
    }
    extra = { kolory: { rdza: '#a8582a', bloto: '#d8843a', rdzaCiemna: '#5e2e16', noga: '#3e2418' },
      kolorOczu: '#ffd34a', oczyX: 0.4, oczyY: 0.1, twarz: ['rdzaCiemna'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'zuk') {
    // Zębatkowy żuk (fala A): mechaniczny chrząszcz z kradzionego ciepłego metalu – mosiężna kopuła z nitami, zębatka
    // na grzbiecie i kluczyk do nakręcania; elita (o.elita) – Nakręcany Taran: czerwone pasy, róg-taran, wielki kluczyk.
    // Pancerz (o.zwiniety): zwinięty w kulę z zębatek.
    const el = !!o.elita;
    if (o.zwiniety) {
      ty = 4.2; hy = 4.6; hr = 4;
      add(sph([0, 4.4, 0], 4.4), 'mosiadz', { wzor: 'grudki' });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; add(rbox([Math.cos(a) * 4.5, 4.4 + Math.sin(a) * 4.5, 0], [0.6, 0.6, 1.2], 0.2, a), 'zelazo'); }
      add(cyl([0, 8.9, 0], 1.8, 0.35), 'zelazo');
      add(kaps([0, 8.8, -0.6], [0, 10.4, -0.8], 0.3), 'mosiadz');
      extra = { kolory: { mosiadz: '#c99a3a', bloto: '#8a6a2a', zelazo: '#4a4650', farba: '#b83a2a' } };
    } else {
      const bob = chod ? Math.abs(cw) * 0.3 : 0;
      const by = 3.8 + bob;
      add(elip([0, by + 0.8, -0.6], [3.8, 3.0, 4.8]), 'mosiadz', { wzor: 'grudki' });
      if (el) for (const sx of [-1, 1]) add(elip([sx * 1.4, by + 2.4, -0.6], [0.45, 1.2, 4.2]), 'farba');
      add(cyl([0, by + 3.9, -1.2], 1.9, 0.32), 'zelazo');
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; add(sph([Math.cos(a) * 2.0, by + 3.9, -1.2 + Math.sin(a) * 2.0], 0.45), 'zelazo'); }
      const kz = -4.8 - (el ? 1 : 0), kh = el ? 1.6 : 1.1;
      add(kaps([0, by + 1.8, kz + 0.6], [0, by + 2.6, kz - 0.8], 0.35), 'mosiadz');
      add(torusX([0, by + 2.8 + kh, kz - 1.0], kh, 0.35), 'mosiadz');
      hy = by + 0.6 - (zam ? 0.8 : 0); hr = 2.0;
      const hc = [0, hy, 4.0 + (cios ? 1.4 : 0)];
      add(sph(hc, hr), 'zelazo', { glowa: hc, hr });
      if (el) add(stozek([0, hy + 0.4, hc[2] + 1.4], [0, hy + 1.2, hc[2] + 4.2], 1.0, 0.25), 'mosiadz');
      for (const sx of [-1, 1]) {
        add(kaps([sx * 0.9, hy - 1.0, hc[2] + 1.4], [sx * 1.2, hy - 1.6 - (cios ? 0.6 : 0), hc[2] + 2.6], 0.35), 'zelazo');
        for (let i = 0; i < 3; i++) {
          const z = 2.0 - i * 2.4, f = chod ? Math.sin((faza + i * 0.33 + (sx > 0 ? 0.5 : 0)) * Math.PI * 2) : 0;
          add(kaps([sx * 2.8, by - 0.2, z], [sx * 4.6, by + 1.2, z + f * 0.8], 0.42), 'zelazo');
          add(kaps([sx * 4.6, by + 1.2, z + f * 0.8], [sx * 5.0, 0.3 + Math.max(0, f) * 0.7, z + f * 1.2], 0.36), 'zelazo');
        }
      }
      extra = { kolory: { mosiadz: '#c99a3a', bloto: '#9a7428', zelazo: '#4a4650', farba: '#b83a2a' },
        kolorOczu: '#ff4a3a', oczyX: 0.38, oczyY: 0.12, twarz: ['zelazo'], oczyWys: 1, oczySzer: 1 };
    }
  } else if (g === 'gacek') {
    // Gacek strychowy (fala A): nietoperz w locie – małe futrzane ciało nad ziemią, wielkie uszy, skrzydła z błony.
    const trzep = Math.sin((faza + (chod ? 0 : 0.25)) * Math.PI * 2);
    const by = 9.2 + trzep * 0.6 - (cios ? 2.5 : 0);
    hy = by + 1.6; hr = 1.9;
    add(elip([0, by, -0.3], [1.6, 2.0, 1.6]), 'futro');
    const hc = [0, hy, 0.8];
    add(sph(hc, hr), 'futro', { glowa: hc, hr });
    for (const sx of [-1, 1]) {
      add(stozek([sx * 1.0, hy + 1.2, 0.8], [sx * 1.9, hy + 3.6, 0.6], 0.8, 0.2), 'ucho');
      const ty2 = by + 0.6 + trzep * 2.2 * (zam ? 1.4 : 1), kx = sx * 3.6, ex = sx * 7.0;
      add(kaps([sx * 1.2, by + 0.6, 0], [kx, ty2 + 0.8, -0.3], 0.3), 'kosc');
      add(kaps([kx, ty2 + 0.8, -0.3], [ex, ty2 - 0.4, -0.6], 0.25), 'kosc');
      add(elip([sx * 3.9, ty2 - 0.4, -0.6], [3.0, 1.3, 0.25]), 'blona');
      add(elip([sx * 5.6, ty2 - 0.9, -0.7], [1.6, 1.3, 0.25]), 'blona');
    }
    for (const sx of [-0.6, 0.6]) add(kaps([sx, hy - 1.4, hc[2] + 1.4], [sx, hy - 2.0, hc[2] + 1.5], 0.18), 'kly');
    add(elip([0, 0.3, 0], [1.6, 0.25, 1.4]), 'cien');
    extra = { kolory: { futro: '#5a4a44', ucho: '#8a6a62', blona: '#3e2e2e', kosc: '#2a2022', kly: '#f2ead0', cien: '#1e1a24' },
      kolorOczu: '#ff6a4a', oczyX: 0.36, oczyY: 0.1, twarz: ['futro'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'kot') {
    // Dachowiec (fala A): zdziczały kot – pręgowany, spiczaste uszy, ogon w górę, żółtozielone oczy.
    const bob = chod ? Math.abs(cw) * 0.4 : 0;
    const by = 4.6 + bob - (zam ? 1.0 : 0);
    add(elip([0, by, -0.4], [2.3, 2.2, 4.4]), 'futro', { wzor: 'pregi' });
    const hc = [0, by + 2.4 - (zam ? 0.6 : 0), 4.0 + (cios ? 1.4 : 0)];
    hy = hc[1]; hr = 2.6;
    add(sph(hc, hr), 'futro', { glowa: hc, hr });
    add(elip([0, hy - 0.8, hc[2] + 1.8], [1.3, 0.9, 1.0]), 'pysk');
    add(sph([0, hy - 0.4, hc[2] + 2.7], 0.4), 'nos');
    for (const sx of [-1, 1]) add(stozek([sx * 1.4, hy + 1.6, hc[2] - 0.2], [sx * 1.9, hy + 3.6, hc[2] - 0.4], 0.9, 0.15), 'futro');
    for (const [sx, sz, f] of [[-1, 2.6, 0], [1, 2.6, 0.5], [-1, -3, 0.5], [1, -3, 0]]) {
      const s2 = chod ? Math.sin((faza + f) * Math.PI * 2) : 0, lift = chod ? Math.max(0, s2) * 0.9 : 0;
      const kr = cios ? (sz > 0 ? 2.2 : -2.0) : s2 * 1.6;
      add(kaps([sx * 1.3, by - 1.0, sz], [sx * 1.3, 0.8 + lift, sz + kr], 0.7), 'futro');
      add(sph([sx * 1.3, 0.7 + lift, sz + kr + 0.3], 0.75), 'futroJasne');
    }
    const wag = chod ? sw * 0.8 : 0.6;
    lancuch(add, [[0, by + 0.6, -4.2], [wag, by + 3.0, -5.6], [wag * 1.4, by + 5.6, -5.0], [wag * 1.6, by + 6.8, -3.8]], 0.7, 0.45, 'futro', {});
    extra = { kolory: { futro: '#8a7a6a', futroCiemne: '#4a3e34', futroJasne: '#d8ccb8', pysk: '#e8dccc', nos: '#d87a7a' },
      kolorOczu: '#c8e04a', oczyX: 0.4, oczyY: 0.18, twarz: ['futro'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'golem') {
    // Rurowy golem (fala A): kocioł-tułów z miedzi, ręce i nogi z mosiężnych rur z kolankami, kółko zaworu na piersi,
    // dwa kominki na barkach, głowa jak kopułka z wizjerem. Zamach – obie ręce w górę.
    const bob = chod ? Math.abs(cw) * 0.5 : 0;
    ty = 9.0 + bob;
    add(cyl([0, ty, 0], 4.0, 3.6), 'miedz', { wzor: 'grudki' });
    add(cyl([0, ty + 2.6, 0], 4.15, 0.35), 'mosiadz');
    add(cyl([0, ty - 2.6, 0], 4.15, 0.35), 'mosiadz');
    add(torusX([0, ty + 0.2, 4.1], 1.3, 0.3), 'czerwien');
    add(sph([0, ty + 0.2, 4.1], 0.45), 'mosiadz');
    hy = ty + 5.6 - (zam ? 0.4 : 0); hr = 2.6;
    const hc = [0, hy, 0.4];
    add(sph(hc, hr), 'zelazo', { glowa: hc, hr });
    add(elip([0, hy, hc[2] + 2.2], [1.8, 0.7, 0.6]), 'wizjer', { swieci: '#ffc860' });
    for (const sx of [-1, 1]) {
      add(cyl([sx * 3.0, ty + 4.4, -1.2], 0.7, 1.4), 'zelazo');
      const lok = zam ? [sx * 5.4, ty + 6.0, 0.4] : cios ? [sx * 4.4, ty + 1.2, 4.8] : [sx * 5.4, ty + 0.4, 0.6];
      const dlo = zam ? [sx * 4.4, ty + 9.2, 1.2] : cios ? [sx * 2.2, ty - 0.6, 7.6] : [sx * 5.6, ty - 3.6, 1.2];
      add(kaps([sx * 4.0, ty + 2.4, 0], lok, 0.9), 'mosiadz');
      add(sph(lok, 1.2), 'zelazo');
      add(kaps(lok, dlo, 0.85), 'mosiadz');
      add(sph(dlo, 1.4), 'zelazo');
      const krok = chod ? sx * sw * 1.6 : 0;
      add(kaps([sx * 2.0, ty - 3.4, 0], [sx * 2.4, 3.0, krok * 0.5], 1.0), 'mosiadz');
      add(sph([sx * 2.4, 3.0, krok * 0.5], 1.2), 'zelazo');
      add(kaps([sx * 2.4, 3.0, krok * 0.5], [sx * 2.6, 0.8, krok + 0.8], 0.9), 'mosiadz');
      add(elip([sx * 2.6, 0.7, krok + 1.4], [1.4, 0.7, 2.0]), 'zelazo');
    }
    extra = { kolory: { miedz: '#b8683a', bloto: '#8a4a26', mosiadz: '#d8a83a', zelazo: '#4a4650', czerwien: '#b83a2a', wizjer: '#ffd890' } };
  } else if (g === 'skrzynia') {
    // Skrzyniak (fala A): drewniana skrzynia okuta mosiądzem. Zamknięta (o.zamknieta, mimikra) – jeden ząb w szparze
    // wieka. Przebudzona – wieko uniesione, rząd zębów, żółte oczy w środku i krótkie nóżki.
    const zamkn = !!o.zamknieta;
    const bob = chod ? Math.abs(cw) * 0.6 : 0;
    const by = (zamkn ? 3.2 : 4.2) + bob;
    ty = by; hy = by + 3; hr = 3;
    add(rbox([0, by, 0], [4.4, 2.6, 3.0], 0.3), 'drewno', { wzor: 'deski' });
    for (const sx of [-1, 1]) add(rbox([sx * 3.2, by, 0], [0.4, 2.7, 3.1], 0.1), 'mosiadz');
    const otw = zamkn ? 0 : zam ? 1.0 : cios ? 2.6 : 1.6 + (chod ? Math.abs(sw) * 0.5 : 0);
    // Wieko: zamknięte leży płasko; otwarte stoi pionowo przy tylnej krawędzi (zawiasy z tyłu).
    if (zamkn) {
      add(rbox([0, by + 2.9, 0], [4.5, 1.0, 3.1], 0.35), 'drewno', { wzor: 'deski' });
      for (const sx of [-1, 1]) add(rbox([sx * 3.2, by + 2.9, 0], [0.4, 1.05, 3.2], 0.1), 'mosiadz');
    } else {
      const wh = 1.6 + otw * 0.5;
      add(rbox([0, by + 2.6 + wh, -2.7 - otw * 0.2], [4.5, wh, 0.55], 0.3), 'drewno', { wzor: 'deski' });
      for (const sx of [-1, 1]) add(rbox([sx * 3.2, by + 2.6 + wh, -2.7 - otw * 0.2], [0.4, wh + 0.05, 0.6], 0.1), 'mosiadz');
    }
    add(rbox([0, by + 1.8, 3.05], [0.6, 0.7, 0.15], 0.1), 'mosiadz');
    if (zamkn) add(stozek([1.4, by + 2.6, 3.0], [1.5, by + 1.6, 3.1], 0.35, 0.05), 'zab');
    else {
      add(rbox([0, by + 2.6, 0.4], [3.6, 0.5, 2.4], 0.2), 'paszcza');
      for (let i = -3; i <= 3; i++) add(stozek([i * 1.1, by + 2.3, 2.9], [i * 1.1, by + 3.3, 2.9], 0.4, 0.05), 'zab');
      for (let i = -2; i <= 2; i++) add(stozek([i * 1.2 + 0.5, by + 2.9, -2.1], [i * 1.2 + 0.5, by + 3.9, -2.0], 0.4, 0.05), 'zab');
      add(elip([0, by + 2.5, 1.6], [1.4, 0.4, 1.6]), 'jezyk');
      for (const sx of [-1, 1]) for (const sz of [-1.8, 1.8]) {
        const f = chod ? Math.sin((faza + (sx * sz > 0 ? 0 : 0.5)) * Math.PI * 2) : 0;
        add(kaps([sx * 3.2, by - 2.2, sz], [sx * 3.6, 0.5 + Math.max(0, f) * 0.6, sz + f * 0.8], 0.7), 'noga');
      }
    }
    extra = { kolory: { drewno: '#8a5a32', deskaCiemna: '#5e3a20', mosiadz: '#c9993a', zab: '#f2ead0', paszcza: '#2a141a', jezyk: '#c84a5a', noga: '#5e3a20' },
      kolorOczu: '#ffd34a', oczyX: 0.3, oczyY: -0.05, twarz: zamkn ? [] : ['paszcza'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'pajak') {
    // Pająk piwniczny (atlas s. 4): osiem nóg, niski środek ciężkości. Duża tkaczka (o.tkaczka) – rudy krzyż na odwłoku i kądziołki.
    const tk = !!o.tkaczka;
    const by = 3.8 + (chod ? Math.abs(cw) * 0.3 : 0);
    hy = by + 0.4 + (zam ? 1.2 : 0); hr = 2.1;
    const hc = [0, hy, 2.0 + (cios ? 1.2 : 0)];
    add(sph(hc, hr), 'cialo', { glowa: hc, hr });
    add(elip([0, by + 0.6 + (zam ? 0.6 : 0), -2.6], [2.9, 2.4, 3.3]), 'odwlok', tk ? { wzor: 'krzyz', cc: [0, by + 0.9, -2.6] } : {});
    if (tk) add(kaps([0, by + 0.4, -6.0], [0, by - 0.4, -6.8], 0.5), 'cialo');
    for (const sx of [-1, 1]) add(kaps([sx * 0.6, hy - 1.2, hc[2] + 1.6], [sx * 0.5, hy - 2.4 - (cios ? -0.6 : 0), hc[2] + 2.4], 0.38), 'kly');
    for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) {
      const z0 = 2.4 - i * 1.4, faz = chod ? Math.sin((faza + (i % 2) * 0.5 + (sx > 0 ? 0.25 : 0)) * Math.PI * 2) : 0;
      const przod = i === 0 && (zam || cios);
      // Nogi rozstawione też wzdłuż ciała (z), żeby z boku było widać kolana nad grzbietem i stopy z przodu i z tyłu.
      // Nogi wachlarzem (jak u prawdziwego pająka): przednie do przodu, tylne do tyłu – z boku też widać rozstaw.
      const th = (1.5 - i) * 0.62, cx = Math.cos(th), cz = Math.sin(th);
      const knee = przod ? [sx * 3.0, hy + 4.4, z0 + 2.4] : [sx * 4.4 * cx, by + 3.4 + Math.max(0, faz) * 0.8, -0.6 + 4.4 * cz];
      const foot = przod ? [sx * 2.6, cios ? by - 1.0 : hy + 3.2, z0 + (cios ? 5.6 : 3.4)] : [sx * 7.4 * cx, 0.4 + Math.max(0, faz) * 0.9, -0.6 + 7.8 * cz + faz * 0.8];
      add(kaps([sx * 1.2 * cx, by + 0.4, -0.6 + 1.2 * cz], knee, 0.5), 'noga');
      add(kaps(knee, foot, 0.42), 'noga');
    }
    extra = { kolory: tk ? { cialo: '#4a2e3a', odwlok: '#5a3646', plama: '#e08a3a', noga: '#6a4050', kly: '#e0d0b0' } : { cialo: '#3a3040', odwlok: '#4a3a52', plama: '#7a6a82', noga: '#5a5064', kly: '#d8c8b0' },
      kolorOczu: '#ff4a3a', oczyX: 0.3, oczyY: 0.3, twarz: ['cialo'], oczyWys: 1, oczySzer: 2 };
  } else if (g === 'przedziuch') {
    // Przędziuch („Bez pająków”): puszysty kłębek włóczki na krótkich nóżkach, guzikowe oczy, luźna nitka;
    // wielki (o.tkaczka) ma wbite dwa mosiężne druty. Ta sama rola co pająk.
    const tk = !!o.tkaczka, bob = chod ? Math.abs(cw) * 0.5 : 0;
    hy = 5.2 + bob - (zam ? 0.4 : 0); hr = 4.4;
    const hc = [0, hy, cios ? 1.0 : 0];
    add(sph(hc, hr), 'welna', { glowa: hc, hr, wzor: 'wlokna' });
    for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) {
      const z0 = 1.8 - i * 1.8, faz = chod ? Math.sin((faza + (i % 2) * 0.5 + (sx > 0 ? 0.25 : 0)) * Math.PI * 2) : 0;
      add(kaps([sx * 2.8, hy - 2.6, z0], [sx * 4.0, 0.7 + Math.max(0, faz) * 0.8, z0 + faz], 0.75), 'welnaCiemna');
    }
    const w2 = chod ? sw : 0.4;
    add(kaps([0, hy - 1.0, -hr + 0.2], [w2 * 1.4, 1.0, -hr - 2.8], 0.28), 'welna', { cienka: 1 });
    if (tk) for (const sx of [-1, 1]) { add(kaps([sx * 1.0, hy + 2.6, -0.4], [sx * 3.6, hy + 6.4, -1.2], 0.3), 'drut'); add(sph([sx * 3.7, hy + 6.6, -1.2], 0.5), 'drut'); }
    extra = { kolory: tk ? { welna: '#e8b84a', welnaCiemna: '#b8862a', drut: '#c9c4bc' } : { welna: '#e07a8a', welnaCiemna: '#b04a5a', drut: '#c9993a' },
      kolorOczu: '#1e1a24', oczyX: 0.34, oczyY: 0.12, twarz: ['welna', 'welnaCiemna'], oczyWys: 2, oczySzer: 2, usta: { y: -0.35, w: 0.16 } };
  } else if (g === 'niedzwiedz') {
    // Niedźwiedź (etap 3a): ciężki czworonóg z garbem nad barkami, okrągłe uszy, krótki pysk; zamach = staje na tylnych łapach
    // z uniesionymi przednimi (zapowiedź szerokiego ciosu). Stary: siwy pysk i bark, blizna.
    const st = !!o.stary, wst = zam ? 1 : 0, bob = chod ? Math.abs(cw) * 0.5 : 0;
    const by = 7.4 + bob;
    add(elip([0, by + wst * 2.2, -0.8 - wst * 1.2], [4.3, 3.9, 6.0]), 'futro', { wzor: 'brzuch', by: by + wst * 2.2 });
    add(elip([0, by + 2.0 + wst * 5.2, 3.0 - wst * 1.8], [4.1, 3.7, 3.5]), 'futro');
    const hc = [0, by + 3.4 + wst * 7.0, 6.4 + (cios ? 1.6 : 0) - wst * 2.2];
    hy = hc[1]; hr = 3.5;
    add(sph(hc, hr), 'futro', { glowa: hc, hr });
    add(elip([0, hy - 1.0, hc[2] + 2.7], [1.8, 1.5, 1.9]), 'pysk');
    add(sph([0, hy - 0.3, hc[2] + 4.4], 0.85), 'nos');
    if (cios || zam) add(elip([0, hy - 2.4, hc[2] + 2.4], [1.5, 0.6, 1.6]), 'pysk');
    for (const sx of [-1, 1]) { add(sph([sx * 2.5, hy + 2.7, hc[2] - 0.6], 1.15), 'futro'); add(sph([sx * 2.5, hy + 2.7, hc[2] - 0.2], 0.6), 'futroCiemne'); }
    for (const [sx, sz, f] of [[-1, 3.4, 0], [1, 3.4, 0.5], [-1, -4.4, 0.5], [1, -4.4, 0]]) {
      const s2 = chod ? Math.sin((faza + f) * Math.PI * 2) : 0, lift = chod ? Math.max(0, s2) * 1.1 : 0;
      if (wst && sz > 0) {
        const lap = [sx * 3.4, by + 9.5, 6.0];
        add(kaps([sx * 2.6, by + 5.0, 3.6], lap, 1.45), 'futro');
        add(sph(lap, 1.55), 'futroCiemne');
        for (const k of [-0.6, 0, 0.6]) add(kaps([lap[0] + k, lap[1] + 1.2, lap[2] + 0.6], [lap[0] + k * 1.2, lap[1] + 2.0, lap[2] + 1.0], 0.28), 'pazur');
        continue;
      }
      const kr = cios ? (sz > 0 ? 2.6 : -2.2) : s2 * 2.0;
      add(kaps([sx * 2.6, by - 1.4, sz], [sx * 2.6, 1.2 + lift, sz + kr], 1.5), 'futro');
      add(elip([sx * 2.6, 0.9 + lift, sz + kr + 0.6], [1.6, 1.0, 2.0]), 'futroCiemne');
      for (const k of [-0.7, 0, 0.7]) add(kaps([sx * 2.6 + k, 0.7 + lift, sz + kr + 2.2], [sx * 2.6 + k, 0.4 + lift, sz + kr + 2.9], 0.25), 'pazur');
    }
    add(sph([0, by + 1.0 + wst * 1.4, -6.6], 1.0), 'futro');
    extra = { kolory: st ? { futro: '#5e5048', futroCiemne: '#3a302a', futroJasne: '#a89c8e', pysk: '#c8bcae', nos: '#1e1a24', pazur: '#ece4d4' }
      : { futro: '#6e4a2c', futroCiemne: '#40281a', futroJasne: '#9e7a52', pysk: '#b08a60', nos: '#1e1a24', pazur: '#ece4d4' },
      kolorOczu: '#1e1a24', oczyX: 0.4, oczyY: 0.18, twarz: ['futro'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'dzik') {
    // Dzik (etap 3a): krępy, szczecina na grzbiecie, różowy ryj i białe szable; zamach = łeb nisko, kopie w ziemi.
    const bob = chod ? Math.abs(cw) * 0.5 : 0;
    const by = 5.0 + bob;
    add(elip([0, by, -0.6], [2.8, 2.7, 4.9]), 'futro', { wzor: 'brzuch', by });
    add(elip([0, by + 1.2, 2.2], [2.8, 2.9, 3.0]), 'futro');
    for (let i = 0; i < 6; i++) add(elip([0, by + 3.0 - i * 0.18, 3.0 - i * 1.4], [0.45, 1.0 - i * 0.06, 0.75]), 'szczecina');
    const hc = [0, by + 0.4 - (zam ? 1.6 : 0), 5.3 + (cios ? 1.4 : 0)];
    hy = hc[1]; hr = 2.6;
    add(sph(hc, hr), 'futro', { glowa: hc, hr });
    add(elip([0, hy - 0.9, hc[2] + 2.0], [1.4, 1.3, 1.7]), 'futro');
    add(elip([0, hy - 1.0, hc[2] + 3.6], [1.15, 1.0, 0.4]), 'ryj');
    for (const sx of [-1, 1]) {
      add(kaps([sx * 0.9, hy - 1.6, hc[2] + 2.6], [sx * 1.4, hy - 0.2, hc[2] + 3.4], 0.26), 'kiel');
      add(stozek([sx * 1.5, hy + 1.6, hc[2] - 0.6], [sx * 2.2, hy + 3.2, hc[2] - 1.0], 0.8, 0.15), 'futroCiemne');
    }
    for (const [sx, sz, f] of [[-1, 2.8, 0], [1, 2.8, 0.5], [-1, -3.4, 0.5], [1, -3.4, 0]]) {
      const s2 = chod ? Math.sin((faza + f) * Math.PI * 2) : 0, lift = chod ? Math.max(0, s2) * 0.9 : 0;
      const kr = cios ? (sz > 0 ? 2.0 : -1.8) : zam && sz > 0 ? Math.sin(faza * Math.PI * 4) * 1.4 : s2 * 1.6;
      add(kaps([sx * 1.7, by - 1.2, sz], [sx * 1.7, 0.8 + lift, sz + kr], 0.75), 'futro');
      add(sph([sx * 1.7, 0.6 + lift, sz + kr + 0.3], 0.7), 'kopyto');
    }
    if (zam) for (let i = 0; i < 4; i++) add(sph([Math.sin(i * 2.1) * 2.2, 0.6 + (i % 2) * 0.6, 8.2 + Math.cos(i * 1.7)], 0.5), 'ziemia');
    add(kaps([0, by + 0.6, -5.4], [chod ? sw * 0.6 : 0, by + 1.4, -6.6], 0.3), 'futroCiemne', { cienka: 1 });
    extra = { kolory: { futro: '#5a4232', futroCiemne: '#2e2218', futroJasne: '#7a5e44', szczecina: '#2a1e16', ryj: '#c88a7a', kiel: '#f2ead8', kopyto: '#1e1a24', ziemia: '#6a4e36' },
      kolorOczu: '#1e1a24', oczyX: 0.42, oczyY: 0.15, twarz: ['futro'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'debowiec') {
    // Dębowiec (etap 3a, poprawka właściciela: „ma być drzewem z koroną liści, nie tłustym pniakiem”): smukły pień
    // zwężający się ku górze, korzenie-nogi, twarz wyżłobiona w korze, rozłożyste konary niosące szeroką koronę liści,
    // dwie gałęzie-ręce z listkami. Zamach = prawa gałąź wysoko ponad koronę. Stary: szara kora, mech, huba, rzadsza korona.
    const st = !!o.stary, bob = chod ? Math.abs(cw) * 0.3 : 0;
    ty = 6.4 + bob;
    const top = ty + 6.2;
    add(stozek([0, 1.2 + bob, 0], [0, top, -0.2], 2.1, 1.3), 'kora', { wzor: 'kora' });
    for (const [sx, sz] of [[-1, 0.6], [1, 0.6], [0, -1.2]]) {
      const krok = chod ? sw * (sx || 1) * 1.4 : 0, lift = chod ? Math.max(0, sw * (sx || -1)) * 0.8 : 0;
      add(kaps([sx * 1.0, 2.6 + bob, sz * 0.6], [sx * 2.8, 0.6 + lift, sz * 1.8 + krok], 0.75), 'kora');
      add(kaps([sx * 2.8, 0.6 + lift, sz * 1.8 + krok], [sx * 3.6, 0.3 + lift, sz * 2.4 + krok + 0.8], 0.4), 'koraCiemna');
    }
    const hc = [0, ty + 1.6, 0.9 + (cios ? 0.6 : 0)];
    hy = hc[1]; hr = 1.9;
    add(sph(hc, hr), 'kora', { glowa: hc, hr });
    // konary w koronę
    for (const [kx, ky, kz] of [[-2.6, 3.0, -0.4], [2.6, 3.2, -0.2], [0.4, 3.8, -1.6], [-0.6, 3.6, 1.2]]) add(kaps([0, top - 1.2, -0.2], [kx, top + ky, kz], 0.45), 'kora');
    const kor = st ? 0.85 : 1;
    for (const [x, y, z, r] of [[0, 5.2, -0.6, 3.4], [-3.4, 4.0, -0.6, 2.7], [3.4, 4.2, -0.4, 2.7], [-1.8, 6.4, 0.8, 2.4], [2.0, 6.4, 0.6, 2.4],
      [0, 3.6, 2.0, 2.3], [-2.6, 3.0, 1.6, 2.0], [2.6, 3.2, 1.8, 2.0], [0, 4.4, -3.0, 2.8], [0, 7.4, -0.8, 2.0]])
      add(sph([x * kor, top + y, z * kor], r * kor), 'lisc', { wzor: 'kwiatki' });
    // ręce-gałęzie z palcami i listkami
    for (const sx of [-1, 1]) {
      const prawa = sx > 0;
      const rp = prawa && zam ? [6.6, top + 1.2, 1.6] : prawa && cios ? [2.4, ty + 0.6, 6.4] : [sx * 4.6, ty - 1.4, chod ? -sw * sx : 1.2];
      const p0 = [sx * 1.4, ty + 2.6, 0.2];
      add(kaps(p0, rp, prawa ? 0.7 : 0.55), 'kora');
      for (const k of [-0.7, 0.7]) add(kaps(rp, [rp[0] + sx * 0.6 + k * 0.4, rp[1] + (prawa && zam ? 1.3 : -0.9), rp[2] + 0.9 + k], 0.25), 'koraCiemna');
      add(sph([rp[0] + sx * 0.3, rp[1] + (prawa && zam ? 1.0 : 0.6), rp[2] + 0.4], 1.1), 'lisc');
    }
    if (st) {
      for (const [x, y, z] of [[1.4, ty - 1.4, 1.6], [-1.2, ty + 3.4, 1.3], [0.4, 2.8, 2.0]]) add(elip([x, y, z], [0.9, 0.5, 0.5]), 'mech');
      add(elip([-1.9, ty - 0.2, 0.8], [0.8, 0.3, 0.8]), 'huba');
    }
    extra = { kolory: st ? { kora: '#7a7066', koraCiemna: '#4a423a', lisc: '#5a7a34', liscCiemny: '#2e4a1e', kwiat: '#c8a85a', mech: '#7a9a4a', huba: '#d8b07a' }
      : { kora: '#6e4e30', koraCiemna: '#3e2a1a', lisc: '#4f8a34', liscCiemny: '#2f5a22', kwiat: '#a8d04a', mech: '#7a9a4a', huba: '#d8b07a' },
      kolorOczu: '#e8c040', oczyX: 0.36, oczyY: 0.05, twarz: ['kora'], oczySzer: 1, oczyWys: 2, usta: { y: -0.5, w: 0.32, usmiech: 0.35, h: 0.08 } };
  } else if (g === 'pniak') {
    // Pniak (poprawka właściciela: „mały wkurzony stump – ścięte drzewo chodzące na korzeniach”): niski gruby pieniek ze ściętym
    // wierzchem (słoje), ze złymi oczami i ściągniętymi brwiami w korze, tupta na korzeniach; jeden pęd z dwoma listkami na czubku.
    const bob = chod ? Math.abs(cw) * 0.6 : 0, skok = zam ? 0.8 : 0;
    const by = 3.8 + bob + skok, H = 2.3;
    add(cyl([0, by, 0], 2.6, H), 'kora', { wzor: 'kora' });
    add(cyl([0, by + H, 0], 2.45, 0.18), 'drewno', { wzor: 'sloje', cc: [0, by + H, 0] });
    const hc = [0, by + 0.2, 1.0 + (cios ? 0.8 : 0)];
    hy = hc[1]; hr = 2.0;
    add(sph(hc, hr), 'kora', { glowa: hc, hr });
    // brwi ściągnięte w „V” – wkurzony
    for (const sx of [-1, 1]) add(kaps([sx * 1.25, hy + 1.05, hc[2] + 1.65], [sx * 0.35, hy + 0.55, hc[2] + 1.95], 0.22), 'koraCiemna');
    // korzenie-nogi i dwa krótkie korzenie-ręce
    for (const [sx, sz, f] of [[-1, 1.2, 0], [1, 1.2, 0.5], [-1, -1.2, 0.5], [1, -1.2, 0]]) {
      const s2 = chod ? Math.sin((faza + f) * Math.PI * 2) : 0, lift = chod ? Math.max(0, s2) * 0.8 : 0;
      add(kaps([sx * 1.6, by - H + 0.4, sz], [sx * 2.8, 0.5 + lift, sz * 1.5 + s2 * 1.2], 0.5), 'kora');
      add(kaps([sx * 2.8, 0.5 + lift, sz * 1.5 + s2 * 1.2], [sx * 3.3, 0.25 + lift, sz * 1.7 + s2 * 1.2 + 0.7], 0.3), 'koraCiemna');
    }
    for (const sx of [-1, 1]) {
      const rp = zam ? [sx * 2.6, by + H + 1.8, 0.4] : cios ? [sx * 1.4, by, 4.4] : [sx * 3.6, by + 0.4, 0.6];
      add(kaps([sx * 2.2, by + 0.6, 0], rp, 0.4), 'kora');
    }
    add(kaps([0.8, by + H, -0.6], [1.2, by + H + 2.0, -0.8], 0.18), 'pęd');
    add(elip([1.7, by + H + 2.1, -0.8], [0.7, 0.3, 0.45]), 'lisc');
    add(elip([0.7, by + H + 2.3, -0.7], [0.6, 0.28, 0.4]), 'lisc');
    extra = { kolory: { kora: '#6a4a2e', koraCiemna: '#2e1e14', drewno: '#d8b47a', slojCiemny: '#a8804a', lisc: '#6aa83a', 'pęd': '#5a7a2a' },
      kolorOczu: '#ff6a2a', oczyX: 0.34, oczyY: 0.08, twarz: ['kora'], oczySzer: 1, oczyWys: 1, usta: { y: -0.45, w: 0.28, usmiech: 0.5, h: 0.08 } };
  } else if (g === 'bagniak') {
    // Bagniak (etap 3a): przysadzisty żabo-stwór z bagna – oliwkowa skóra w plamy, szeroka paszcza, oczy na czubku;
    // szeroki: większy, z liściem grzybieni na głowie i brodawkami. Zamach = przysiad przed skokiem.
    const sz = !!o.szeroki, k = sz ? 1.25 : 1, bob = chod ? Math.abs(cw) * 0.7 : 0;
    const by = 3.4 * k + bob - (zam ? 0.9 : 0);
    const hc = [0, by + 0.6, 0.6 + (cios ? 1.4 : 0)];
    hy = hc[1]; hr = 3.6 * k;
    add(elip(hc, [hr * 1.15, hr * 0.85, hr]), 'skora', { glowa: hc, hr, wzor: 'plamki' });
    add(elip([0, by - 0.9 * k, hc[2] + 0.8], [hr * 0.9, hr * 0.45, hr * 0.8]), 'brzuch');
    for (const sx of [-1, 1]) {
      add(sph([sx * 1.7 * k, hy + hr * 0.7, hc[2] + 0.6], 1.15 * k), 'skora');
      add(elip([sx * 2.9 * k, 1.3 * k, -1.2], [1.4 * k, 1.2 * k, 2.3 * k]), 'skoraCiemna');
      add(elip([sx * 3.2 * k, 0.35, 0.8], [1.3 * k, 0.3, 1.6 * k]), 'pletwa');
      const ar = cios ? [sx * 1.8 * k, by, hc[2] + hr + 1.2] : [sx * 2.4 * k, 0.6, 2.8 * k];
      add(kaps([sx * 2.2 * k, by, 1.0], ar, 0.55 * k), 'skoraCiemna');
      add(elip([ar[0], 0.35, ar[2] + 0.4], [0.9 * k, 0.25, 0.9 * k]), 'pletwa');
    }
    if (sz) {
      add(cyl([0.4, hy + hr * 0.82, -0.4], 2.0, 0.12), 'lisc');
      for (let i = 0; i < 5; i++) add(sph([Math.sin(i * 2.3) * hr * 0.7, hy + 0.6 + Math.cos(i * 1.7), Math.cos(i * 2.3) * hr * 0.6], 0.45), 'skoraCiemna');
    }
    extra = { kolory: { skora: '#6a8a3a', skoraCiemna: '#4a6228', plamka: '#38501c', brzuch: '#c8c88a', pletwa: '#5a7a2e', lisc: '#4f8f3c', usta: '#3a1a1a' },
      kolorOczu: '#e8d040', oczyX: 0.3, oczyY: 0.38, twarz: ['skora', 'plamka'], oczyWys: 2, oczySzer: 2, usta: { y: -0.22, w: 0.58, usmiech: -0.12, h: 0.06 } };
  } else if (g === 'szczypiec') {
    // Piaskowy szczypiec (etap 3a): płaski karbowany pancerz koloru piasku, sześć nóżek, dwie duże szczypce z przodu,
    // oczy na słupkach. Duży: kolce na grzbiecie. Zwinięty (Pancerz): szczypce złożone przed pyskiem.
    const du = !!o.duzy, k = du ? 1.25 : 1, bob = chod ? Math.abs(cw) * 0.3 : 0;
    const by = 2.6 * k + bob;
    add(elip([0, by, -0.4], [3.8 * k, 1.9 * k, 3.2 * k]), 'pancerz', { wzor: 'karby' });
    const hc = [0, by + 0.3, 2.2 * k];
    hy = hc[1]; hr = 1.8 * k;
    add(sph(hc, hr), 'pancerz', { glowa: hc, hr });
    for (const sx of [-1, 1]) {
      add(kaps([sx * 0.7, by + 1.2, 2.6 * k], [sx * 0.9, by + 2.8 * k, 3.0 * k], 0.22), 'noga');
      add(sph([sx * 0.9, by + 2.9 * k, 3.0 * k], 0.45), 'oko');
      for (let i = 0; i < 3; i++) {
        const z0 = 0.8 - i * 1.6, f = chod ? Math.sin((faza + i * 0.33 + (sx > 0 ? 0.5 : 0)) * Math.PI * 2) : 0;
        const kn = [sx * 4.6 * k, by + 1.0 + Math.max(0, f) * 0.6, z0 * k];
        add(kaps([sx * 2.8 * k, by, z0 * k], kn, 0.38), 'noga');
        add(kaps(kn, [sx * 5.6 * k, 0.3, (z0 + f * 0.6) * k], 0.3), 'noga');
      }
      const zw = !!o.zwiniety;
      const el = zw ? [sx * 1.6 * k, by + 1.0, 4.0 * k] : [sx * 3.6 * k, by + 0.6 + (zam ? 2.6 : 0), (4.0 + (cios ? 2.2 : 0)) * k];
      add(kaps([sx * 2.4 * k, by, 2.0 * k], el, 0.55 * k), 'noga');
      const cl = zw ? [-sx * 0.2, by + 1.4, 4.9 * k] : [el[0], el[1] + 0.2, el[2] + 1.8 * k];
      add(elip(cl, [1.2 * k, 0.9 * k, 1.6 * k]), 'szczypce');
      add(kaps([cl[0] + sx * 0.5, cl[1] + 0.5, cl[2] + 0.8 * k], [cl[0] + sx * 0.2, cl[1] + (cios ? 1.6 : 0.7), cl[2] + 2.2 * k], 0.35 * k), 'szczypce');
    }
    if (du) for (let i = 0; i < 4; i++) add(stozek([((i % 2) ? 1 : -1) * 1.2 * k, by + 1.4 * k, (0.8 - i * 1.0) * k], [((i % 2) ? 1 : -1) * 1.4 * k, by + 3.0 * k, (0.6 - i * 1.0) * k], 0.5, 0.05), 'kolec');
    extra = { kolory: o.krab ? { pancerz: '#c8502a', pancerzCiemny: '#8a2a1a', szczypce: '#e86a3a', noga: '#a8442a', oko: '#1e1a24', kolec: '#6a2a1a' }
        : { pancerz: '#c89a5a', pancerzCiemny: '#8a6234', szczypce: '#d8803a', noga: '#a87844', oko: '#1e1a24', kolec: '#6a4a2a' },
      kolorOczu: '#1e1a24', oczyX: 0.3, oczyY: 0.1, twarz: ['pancerz'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'gekon') {
    // Gekon cierniowy (fala B): niski jaszczur w kolorze ciepłego kamienia, rząd kolców na grzbiecie, długi ogon.
    // Zamach = kolce stają dęba (dłuższe, jaśniejsze), cios = wyskok z wyciągniętym łbem.
    const bob = chod ? Math.abs(cw) * 0.3 : 0;
    const by = 2.4 + bob - (zam ? 0.4 : 0);
    add(elip([0, by, -0.4], [2.2, 1.5, 4.2]), 'luska', { wzor: 'plamki' });
    const hc = [0, by + 0.6, 4.0 + (cios ? 1.8 : 0)];
    hy = hc[1]; hr = 1.9;
    add(sph(hc, hr), 'luska', { glowa: hc, hr });
    add(elip([0, hy - 0.5, hc[2] + 1.5], [1.4, 0.8, 1.2]), 'luska');
    const dl = zam ? 2.2 : 1.1;
    for (let i = 0; i < 6; i++) { const z = 2.6 - i * 1.3; add(stozek([0, by + 1.2, z], [0, by + 1.2 + dl - i * 0.08, z - 0.4], 0.45, 0.05), zam ? 'kolecJasny' : 'kolec'); }
    for (const [sx, sz, f] of [[-1, 2.2, 0], [1, 2.2, 0.5], [-1, -2.6, 0.5], [1, -2.6, 0]]) {
      const s2 = chod ? Math.sin((faza + f) * Math.PI * 2) : 0, kr = cios ? (sz > 0 ? 1.6 : -1.4) : s2 * 1.4;
      const kol = [sx * 3.0, by + 0.6, sz + kr * 0.5];
      add(kaps([sx * 1.6, by - 0.2, sz], kol, 0.5), 'luska');
      add(kaps(kol, [sx * 3.6, 0.3, sz + kr], 0.42), 'luska');
      add(sph([sx * 3.8, 0.3, sz + kr + 0.3], 0.55), 'luskaJasna');
    }
    const t = chod ? sw * 1.4 : zam ? 1.8 : 0.4;
    lancuch(add, [[0, by, -4.2], [t * 0.6, by - 0.4, -6.4], [t, 0.8, -8.4], [t * 1.3, 0.5, -10.0]], 0.9, 0.25, 'luska', {});
    // Trzcinowy łowca (fala C) = ten sam niski jaszczur, ale ciemnozielony, z długim płaskim pyskiem (szczęka otwiera się przy ciosie).
    if (o.lowca) {
      add(elip([0, hy - 0.6, hc[2] + 2.6], [1.2, 0.55, 2.2]), 'luska');
      if (cios || zam) add(elip([0, hy - 1.3, hc[2] + 2.4], [1.1, 0.35, 2.0]), 'paszcza');
    }
    extra = { kolory: o.lowca ? { luska: '#4e6a3a', luskaJasna: '#8aa262', plamka: '#2e4426', kolec: '#3e5430', kolecJasny: '#7a9a50', paszcza: '#e8c8a8' }
        : { luska: '#b08a5a', luskaJasna: '#d8b884', plamka: '#7a5a3a', kolec: '#e8dcb8', kolecJasny: '#fff0c0' },
      kolorOczu: o.lowca ? '#e8c040' : '#ff8a2a', oczyX: 0.44, oczyY: 0.15, twarz: ['luska'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'jezozwierz') {
    // Jeżozwierz kolczasty (fala B): okrągłe ciało pod płaszczem długich kolców w czarno-białe pasy, mały pyszczek.
    // Zamach = kolce stroszą się (dłuższe, rozchylone), cios = szarża z łbem nisko.
    const bob = chod ? Math.abs(cw) * 0.35 : 0;
    const by = 3.4 + bob;
    add(elip([0, by, -0.4], [3.0, 2.8, 3.8]), 'futro');
    const hc = [0, by - 0.4 - (cios ? 0.6 : 0), 3.6 + (cios ? 0.8 : 0)];
    hy = hc[1]; hr = 1.9;
    add(sph(hc, hr), 'futro', { glowa: hc, hr });
    add(elip([0, hy - 0.5, hc[2] + 1.4], [0.9, 0.7, 0.9]), 'pysk');
    add(sph([0, hy - 0.3, hc[2] + 2.2], 0.35), 'nos');
    const L = zam ? 4.2 : 2.6;
    for (let i = 0; i < 22; i++) {
      const u = i / 22, a = u * Math.PI * 2 * 3.7, el = 0.35 + 0.6 * ((i * 7) % 11) / 11;
      const n = [Math.cos(a) * Math.cos(el) * 0.9, Math.sin(el), Math.sin(a) * Math.cos(el) * 0.7 - 0.35];
      const nl = Math.hypot(n[0], n[1], n[2]), d = [n[0] / nl, n[1] / nl, n[2] / nl - (zam ? 0 : 0.35)];
      const b = [d[0] * 2.4, by + d[1] * 2.2, -0.6 + d[2] * 3.0];
      add(stozek(b, [b[0] + d[0] * L, b[1] + d[1] * L, b[2] + d[2] * L], 0.32, 0.04), i % 2 ? 'kolec' : 'kolecCiemny', { cienka: 1 });
    }
    for (const [sx, sz, f] of [[-1, 2.0, 0], [1, 2.0, 0.5], [-1, -2.4, 0.5], [1, -2.4, 0]]) {
      const s2 = chod ? Math.sin((faza + f) * Math.PI * 2) : 0;
      add(kaps([sx * 1.6, by - 1.4, sz], [sx * 1.7, 0.6 + Math.max(0, s2) * 0.6, sz + s2 * 1.2], 0.6), 'futroCiemne');
    }
    extra = { kolory: { futro: '#4a3a30', futroCiemne: '#2a2018', pysk: '#7a6050', nos: '#1e1a24', kolec: '#f2ead8', kolecCiemny: '#2a2422' },
      kolorOczu: '#1e1a24', oczyX: 0.4, oczyY: 0.15, twarz: ['futro'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'kamiennik' || g === 'glaz') {
    // Kamiennik (fala B): bryła z głazów, ramiona z kamieni, bursztynowe szczeliny oczu, mech na barkach.
    // Głaz = mimikra: sam omszały kamień, z którego sypią się drobne kamyki (zdradza go tylko jedna jasna szczelina).
    const glaz = g === 'glaz';
    const bob = chod ? Math.abs(cw) * 0.3 : 0;
    if (glaz) {
      add(elip([0, 3.4, 0], [5.4, 3.6, 4.8]), 'kamien', { wzor: 'plamki' });
      add(elip([-1.2, 6.2, -0.4], [3.0, 1.8, 2.8]), 'kamien', { wzor: 'plamki' });
      add(elip([0.8, 6.4, 0.4], [2.0, 0.7, 1.8]), 'mech');
      add(elip([0.6, 3.6, 4.4], [1.4, 0.18, 0.3]), 'zar');
      for (const [x, z] of [[4.6, 2.4], [-4.2, 3.0], [2.2, -4.2]]) add(sph([x, 0.6, z], 0.6), 'kamienCiemny');
      hy = 4; hr = 3; ty = 2;
    } else {
      ty = 5.6 + bob;
      add(elip([0, ty, 0], [4.2, 4.0, 3.4]), 'kamien', { wzor: 'plamki' });
      const hc = [0, ty + 4.2 - (zam ? 0.4 : 0), 0.8 + (cios ? 0.8 : 0)];
      hy = hc[1]; hr = 2.6;
      add(rbox(hc, [2.4, 2.0, 2.2], 0.9), 'kamien', { glowa: hc, hr });
      for (const sx of [-1, 1]) {
        add(elip([sx * 3.6, ty + 2.6, -0.2], [1.8, 1.4, 1.6]), 'kamien');
        add(elip([sx * 3.4, ty + 3.8, -0.4], [1.4, 0.5, 1.2]), 'mech');
        const rp = zam ? [sx * 2.8, ty + 8.4, 0.6] : cios ? [sx * 1.8, ty + 0.4, 5.0] : [sx * 5.2, ty - 1.4, chod ? -sw * sx * 1.2 : 0.8];
        const mid = [(sx * 3.8 + rp[0]) / 2 + sx * 0.6, (ty + 2.4 + rp[1]) / 2, (rp[2] - 0.2) / 2];
        add(sph(mid, 1.2), 'kamienCiemny');
        add(sph(rp, 1.6), 'kamien');
        const krok = chod ? sw * sx * 1.2 : 0;
        add(elip([sx * 1.8, 1.4 + Math.max(0, sw * sx) * 0.6, krok], [1.4, 1.4, 1.6]), 'kamienCiemny');
      }
      if (zam) for (let i = 0; i < 4; i++) add(sph([Math.sin(i * 2.3) * 2.6, ty + 9.6 - i * 1.4, 1.2 + Math.cos(i * 1.9)], 0.35), 'kamienCiemny');
      add(elip([0, ty + 0.4, 3.3], [1.6, 0.22, 0.3]), 'zar');
      extra = { oczyX: 0.4, oczyY: 0.05, twarz: ['kamien'], oczySzer: 2, oczyWys: 1, kolorOczu: '#ffb43a' };
    }
    extra = Object.assign({ kolory: { kamien: '#8e8a82', kamienCiemny: '#5e5a54', plamka: '#6e6a62', mech: '#6a8a3a', zar: '#ffb43a' } }, extra);
  } else if (g === 'owca') {
    // Neutral flock. The wool silhouette is built from overlapping locks.
    const by=5.1+(chod?.45*Math.abs(cw):0), nibble=o.pasie||0;
    add(elip([0,by,-.5],[3.3,3.1,4.7]),'welna');
    for(let i=0;i<5;i++)for(const sx of [-1,1]){
      const z=2.8-i*1.53;
      add(sph([sx*2.15,by+.6+.23*Math.cos(i),z],1.45),'welna');
      add(sph([sx*1.12,by+2.3,z],1.38),'welna');
    }
    const hc=[o.spojrzenie||0,by+2.45-nibble*5.2,4.15+nibble*.85];
    hy=hc[1];hr=2.31;
    add(kaps([0,by,2.4],hc,1.8),'welna');
    add(sph(hc,hr),'pysk',{glowa:hc,hr});
    add(elip([hc[0],hy-.78,hc[2]+1.5],[1.45,1.2,1.25]),'nos');
    for(const sx of [-1,1]){
      add(elip([hc[0]+sx*2.52,hy+.58,hc[2]],[1.22,.68,.74]),'pysk');
      add(sph([hc[0]+sx*.93,hy+1.85,hc[2]+.32],1.2),'welna');
      add(sph([hc[0]+sx,hy+.15,hc[2]+2.02],.46),'oko');
    }
    add(sph([hc[0],hy+2,hc[2]+.7],1.32),'welna');
    add(sph([0,by+.1,-5],1.04),'welna');
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const a=chod?Math.sin((faza+(sx*sz>0?.5:0))*Math.PI*2):0;
      const foot=[sx*1.6,.62+Math.max(0,a),sz*2.55+a*1.38];
      add(kaps([sx*1.6,by-1,sz*2.55],foot,.72),'pysk');
      add(sph(foot,.8),'kopyto');
    }
    extra={kolory:{welna:'#fff1d2',pysk:'#614942',nos:'#927269',kopyto:'#28202b',oko:'#1e1821'},twarz:[],bezRumiencow:true};
  } else if (g === 'kozica') {
    // Kozica skalna (fala B): smukłe ciało, cienkie nogi, krótkie haczykowate rogi, ciemny pas przez pysk.
    // Zamach = łeb nisko, przednia noga tupie; cios = wyskok do przodu.
    const bob = chod ? Math.abs(cw) * 0.5 : 0;
    const by = 6.2 + bob;
    add(elip([0, by, -0.4], [2.2, 2.2, 4.2]), 'futro', { wzor: 'brzuch', by });
    const hc = [o.spojrzenie || 0, by + 3.0 - (zam ? 2.4 : 0) - (o.pasie || 0)*6.8, 4.2 + (cios ? 1.6 : 0) + (o.pasie || 0)];
    hy = hc[1]; hr = 1.9;
    add(kaps([0, by + 1.0, 3.0], hc, 1.0), 'futro');
    add(sph(hc, hr), 'futro', { glowa: hc, hr });
    add(elip([hc[0], hy - 0.6, hc[2] + 1.4], [0.9, 0.9, 1.3]), 'pysk');
    for (const sx of [-1, 1]) {
      lancuch(add, [[hc[0] + sx * 0.7, hy + 1.6, hc[2] - 0.2], [hc[0] + sx * 0.8, hy + 3.2, hc[2] - 0.4], [hc[0] + sx * 0.8, hy + 3.8, hc[2] - 1.4]], 0.36, 0.18, 'rog', { cienka: 1 });
      add(elip([hc[0] + sx * 1.6, hy + 1.0, hc[2] - 0.6], [0.8, 0.4, 0.3]), 'futroJasne');
      add(elip([hc[0] + sx * 0.9, hy - 0.2, hc[2] + 1.1], [0.25, 0.8, 0.9]), 'futroCiemne');
    }
    for (const [sx, sz, f] of [[-1, 2.8, 0], [1, 2.8, 0.5], [-1, -3.2, 0.5], [1, -3.2, 0]]) {
      const s2 = chod ? Math.sin((faza + f) * Math.PI * 2) : 0, lift = chod ? Math.max(0, s2) * 1.0 : (zam && sx > 0 && sz > 0 ? Math.max(0, Math.sin(faza * Math.PI * 4)) * 1.6 : 0);
      const kr = cios ? (sz > 0 ? 2.2 : -2.0) : s2 * 1.8;
      add(kaps([sx * 1.2, by - 1.2, sz], [sx * 1.2, 0.7 + lift, sz + kr], 0.5), 'futro');
      add(sph([sx * 1.2, 0.5 + lift, sz + kr + 0.2], 0.5), 'kopyto');
    }
    add(elip([0, by + 0.6, -4.4], [0.6, 0.7, 0.7]), 'futroCiemne');
    for (let i = 0; i < 4; i++) add(elip([0, by + 2.0, 2.0 - i * 1.6], [0.35, 0.3, 0.9]), 'futroCiemne');
    extra = { kolory: { futro: '#a8825a', futroCiemne: '#3a2a20', futroJasne: '#e8d8b8', pysk: '#e8dcc4', rog: '#2a2220', kopyto: '#1e1a24' },
      kolorOczu: '#1e1a24', oczyX: 0.42, oczyY: 0.2, twarz: ['futro'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'szpon') {
    // Szpon stepowy (fala B): wielki biegający ptak-drapieżnik – mocne nogi z pazurami, haczykowaty dziób, grzebień piór.
    // Zamach = przysiad z łbem przy ziemi (zaraz skoczy z boku), cios = dziób do przodu.
    const bob = chod ? Math.abs(cw) * 0.6 : 0;
    const by = 6.6 + bob - (zam ? 1.4 : 0);
    add(elip([0, by, -0.6], [2.8, 2.8, 3.8]), 'piora', { wzor: 'pregi' });
    const hc = [0, by + 4.2 - (zam ? 2.6 : 0), 3.0 + (cios ? 2.6 : 0) + (zam ? 1.2 : 0)];
    hy = hc[1]; hr = 2.1;
    add(kaps([0, by + 1.2, 1.8], hc, 1.1), 'piora');
    add(sph(hc, hr), 'piora', { glowa: hc, hr });
    add(stozek([0, hy - 0.2, hc[2] + 1.2], [0, hy - 1.0, hc[2] + 3.6], 0.95, 0.15), 'dziob');
    add(kaps([0, hy - 0.8, hc[2] + 3.4], [0, hy - 1.6, hc[2] + 3.0], 0.25), 'dziob');
    for (let i = 0; i < 3; i++) add(stozek([0, hy + 1.4, hc[2] - 0.6 - i * 0.6], [0, hy + 3.2 - i * 0.4, hc[2] - 1.6 - i * 0.8], 0.4, 0.05), 'pioraJasne');
    for (const sx of [-1, 1]) {
      add(elip([sx * 2.4, by + 0.4, -0.6], [0.7, 1.8, 2.8]), 'pioraCiemne');
      const s2 = chod ? sw * sx : 0, lift = chod ? Math.max(0, s2) * 1.4 : 0;
      const kol = [sx * 1.4, by - 2.6, -0.4 + s2 * 1.2];
      add(kaps([sx * 1.2, by - 1.4, -0.4], kol, 0.75), 'piora');
      const st = [sx * 1.4, 0.4 + lift, 0.4 + s2 * 2.0];
      add(kaps(kol, st, 0.4), 'noga');
      for (const d of [-0.5, 0, 0.5]) add(kaps(st, [st[0] + d, 0.2, st[2] + 1.4], 0.2), 'pazur');
    }
    for (const d of [-0.8, 0, 0.8]) add(kaps([d * 0.6, by + 0.6, -4.0], [d * 1.4, by + 1.4, -7.2], 0.5), 'pioraCiemne');
    extra = { kolory: { piora: '#9a7a54', pioraCiemne: '#5a4430', pioraJasne: '#d8b46a', futroCiemne: '#5a4430', dziob: '#e8c86a', noga: '#c8a040', pazur: '#2a2220' },
      kolorOczu: '#ffcf2a', oczyX: 0.46, oczyY: 0.2, twarz: ['piora'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'malpa') {
    // Małpolud (dżungla, 24.12.2026): wielka małpa podparta na długich rękach – potężny bark, krótkie nogi, jasny pysk,
    // przepaska z liści i kość albo maczuga w prawej łapie. Miotacz trzyma kokos; zamach = łapa wysoko nad głową.
    // Stary: srebrny grzbiet, korona z liści i piór, naszyjnik z kłów.
    const st = !!o.stary, rz = !!o.miotacz, bob = chod ? Math.abs(cw) * 0.5 : 0;
    ty = 6.6 + bob;
    add(elip([0, ty + 0.9, 0.4], [st ? 4.7 : 4.0, 3.5, 3.1]), 'futro');
    add(elip([0, ty - 2.0, -0.5], [3.1, 2.6, 2.6]), 'futro');
    add(elip([0, ty + 0.5, 2.3], [2.5, 2.4, 1.4]), 'skora');
    if (st) add(elip([0, ty + 1.8, -1.5], [3.7, 2.7, 1.8]), 'futroJasne');
    const hc = [0, ty + 4.9 - (zam ? 0.5 : 0), 1.9 + (cios ? 0.9 : 0)];
    hy = hc[1]; hr = 3.0;
    add(sph(hc, hr), 'futro', { glowa: hc, hr });
    add(elip([0, hy + 1.9, hc[2] - 0.6], [1.7, 1.7, 2.1]), 'futro');
    add(elip([0, hy + 0.35, hc[2] + 1.5], [2.3, 1.4, 1.5]), 'skora');
    add(elip([0, hy - 1.25, hc[2] + 2.0], [2.0, 1.3, 1.75]), 'skora');
    if (zam || cios) add(elip([0, hy - 1.5, hc[2] + 3.35], [1.1, 0.55, 0.5]), 'paszcza');
    for (const sx of [-1, 1]) add(sph([sx * 3.0, hy + 0.1, hc[2] - 0.2], 0.95), 'skora');
    for (const sx of [-1, 1]) {
      const krok = chod ? sw * sx * 1.8 : 0, lift = chod ? Math.max(0, cw * sx) : 0;
      add(kaps([sx * 1.9, ty - 3.0, -0.6], [sx * 2.3, 1.2 + lift, krok - 0.4], 1.25), 'futro');
      add(elip([sx * 2.4, 0.75 + lift, krok + 0.5], [1.3, 0.75, 1.8]), 'skora');
      const bark = [sx * (st ? 4.3 : 3.7), ty + 2.4, 0.6];
      const prawa = sx > 0;
      const dlon = prawa && zam ? [sx * 4.2, ty + 9.0, 0.6] : prawa && cios ? [sx * 2.6, ty + 0.2, 6.6]
        : [sx * 5.2, 1.6 + (chod ? Math.max(0, -cw * sx) * 0.9 : 0), 2.4 - krok * 1.3];
      const lok = [(bark[0] + dlon[0]) / 2 + sx * 1.3, (bark[1] + dlon[1]) / 2 + 0.3, (bark[2] + dlon[2]) / 2 - 0.5];
      add(sph(bark, 1.75), 'futro');
      add(kaps(bark, lok, 1.35), 'futro');
      add(kaps(lok, dlon, 1.15), 'futro');
      add(sph(dlon, 1.15), 'skora');
      if (prawa && rz) add(sph([dlon[0], dlon[1] + (zam ? 1.6 : 0.4), dlon[2] + 1.2], 1.55), 'kokos');
      else if (prawa) {
        const k = zam ? [dlon[0] - 1.6, dlon[1] + 5.6, dlon[2] - 2.6] : cios ? [dlon[0] - 0.6, dlon[1] + 0.4, dlon[2] + 6.4] : [dlon[0] + 1.4, dlon[1] + 6.4, dlon[2] + 1.0];
        add(stozek(dlon, k, 0.5, 1.35), 'drewno');
        add(sph(k, 1.35), 'drewno');
      }
    }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; add(stozek([Math.sin(a) * 2.9, ty - 2.2, Math.cos(a) * 2.4 - 0.4], [Math.sin(a) * 3.4, ty - 4.9, Math.cos(a) * 2.9 - 0.4], 0.8, 0.15), i % 2 ? 'lisc' : 'liscCiemny'); }
    if (st) {
      for (let i = -3; i <= 3; i++) add(stozek([i * 0.85, hy + 2.9 - Math.abs(i) * 0.4, hc[2] + 0.2], [i * 1.6, hy + 6.2 - Math.abs(i) * 0.55, hc[2] - 0.5], 0.6, 0.12), i % 2 ? 'pioro' : 'lisc');
      for (let i = -2; i <= 2; i++) add(stozek([i * 1.1, ty + 2.4 - Math.abs(i) * -0.25, 3.5 - Math.abs(i) * 0.35], [i * 1.15, ty + 1.1, 3.8 - Math.abs(i) * 0.35], 0.38, 0.06), 'kiel');
    }
    extra = { kolory: Object.assign({ paszcza: '#5a1e1e', drewno: '#8a6236', kokos: '#5a3a22', lisc: '#4f9a3a', liscCiemny: '#2c6a30', pioro: '#e0523a', kiel: '#f2ead8' },
      st ? { futro: '#3e3632', futroCiemne: '#241e1c', futroJasne: '#b4b4b8', skora: '#8a7468' } : rz ? { futro: '#7a5630', futroCiemne: '#4a321c', futroJasne: '#a67c4c', skora: '#d8b48a' } : { futro: '#a2532a', futroCiemne: '#6a3018', futroJasne: '#c87c46', skora: '#dcb890' }),
      kolorOczu: st ? '#ffb02a' : '#1e1a24', oczyX: 0.32, oczyY: 0.14, twarz: ['skora', 'futro'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'chupacabra') {
    // Chupacabra (legenda Ameryk, 24.12.2026): chudy, bezwłosy drapieżnik o szarozielonej skórze, z grzebieniem kolców
    // przez cały grzbiet, wielkimi czerwonymi oczami i dwoma kłami. Tylne nogi długie jak u kangura.
    // Zamach = przypada do ziemi, kolce stają dęba; cios = długi skok z otwartą paszczą.
    const st = !!o.stary, bob = chod ? Math.abs(cw) * 0.7 : 0, by = 5.6 + bob - (zam ? 1.5 : 0);
    add(elip([0, by - 0.2, -1.6], [2.2, 2.3, 3.1]), 'skora', { wzor: 'plamki' });
    add(elip([0, by + 0.9, 1.3], [2.0, 2.0, 2.5]), 'skora', { wzor: 'plamki' });
    const hc = [0, by + 3.2 - (zam ? 1.6 : 0), 3.7 + (cios ? 2.2 : 0)];
    hy = hc[1]; hr = 2.5;
    add(kaps([0, by + 1.4, 2.4], hc, 1.3), 'skora');
    add(sph(hc, hr), 'skora', { glowa: hc, hr });
    add(elip([0, hy - 0.8, hc[2] + 2.0], [1.3, 1.0, 1.9]), 'skora');
    add(sph([0, hy - 0.4, hc[2] + 3.7], 0.42), 'skoraCiemna');
    if (cios || zam) add(elip([0, hy - 2.0, hc[2] + 1.9], [1.1, 0.4, 1.7]), 'paszcza');
    for (const sx of [-1, 1]) {
      add(stozek([sx * 0.75, hy - 1.3, hc[2] + 3.0], [sx * 0.8, hy - 3.0, hc[2] + 3.1], 0.36, 0.06), 'kiel');
      add(stozek([sx * 1.6, hy + 1.5, hc[2] - 0.6], [sx * 3.2, hy + 4.2, hc[2] - 1.6], 1.0, 0.12), 'skoraCiemna');
      // tylna noga: udo, golenie, długa stopa; przednia krótka z pazurami
      const s2 = chod ? sw * sx : 0, tz = -2.6 + (cios ? -2.4 : 0);
      const kol = [sx * 2.6, by - 1.4, tz + 1.8 + s2], piet = [sx * 2.5, 1.7 + Math.max(0, s2), tz - 1.0 + s2 * 1.8];
      add(kaps([sx * 1.9, by - 0.4, -2.2], kol, 1.25), 'skora');
      add(kaps(kol, piet, 0.65), 'skora');
      add(kaps(piet, [sx * 2.6, 0.5 + Math.max(0, s2), piet[2] + 2.4], 0.55), 'skoraCiemna');
      const lap = cios ? [sx * 1.9, by - 0.6, 6.4] : [sx * 1.9, 0.7 + (chod ? Math.max(0, -s2) : 0), 3.2 - s2 * 1.6];
      add(kaps([sx * 1.7, by + 0.6, 2.0], lap, 0.55), 'skora');
      for (const d of [-0.45, 0.45]) add(kaps(lap, [lap[0] + d, lap[1] - 0.3, lap[2] + 1.2], 0.2), 'pazur');
    }
    const L = (zam ? 3.4 : 2.0) * (st ? 1.3 : 1);
    for (let i = 0; i < 8; i++) { const z = 3.4 - i * 1.05, y = by + 2.9 - Math.max(0, i - 2) * 0.28 + (i < 2 ? 0.7 : 0); add(stozek([0, y - 0.6, z], [0, y + L * (1 - Math.abs(i - 3) * 0.09), z - 1.1], 0.5, 0.05), i % 2 ? 'kolec' : 'kolecJasny'); }
    const og = chod ? sw * 1.2 : 0.6;
    lancuch(add, [[0, by - 0.4, -4.4], [og * 0.5, by + 0.2, -6.6], [og, by + 1.4, -8.6]], 0.75, 0.2, 'skora', {});
    extra = { kolory: st ? { skora: '#5c5a6a', skoraCiemna: '#36343f', plamka: '#46445a', kolec: '#2a2832', kolecJasny: '#c84a3a', kiel: '#f6f0e0', paszcza: '#7a1e22', pazur: '#e8e0d0' }
      : { skora: '#7d8a6a', skoraCiemna: '#4a5540', plamka: '#5e6a50', kolec: '#33392c', kolecJasny: '#a8b088', kiel: '#f6f0e0', paszcza: '#7a1e22', pazur: '#e8e0d0' },
      kolorOczu: '#ff2e20', oczyX: 0.46, oczyY: 0.2, twarz: ['skora'], oczyWys: st ? 2 : 1, oczySzer: 2 };
  } else if (g === 'sep') {
    // Sęp szaropióry (fala B): w locie – szaroczarne skrzydła z jasnymi lotkami, łysa różowa głowa i biała kryza.
    // Zamach = skrzydła wysoko (zawisa), cios = nurkuje nisko z dziobem w dół.
    const trzep = Math.sin((faza + (chod ? 0 : 0.25)) * Math.PI * 2) * (zam ? 0.4 : 1);
    const by = 9.6 + trzep * 0.5 - (cios ? 4.5 : 0);
    add(elip([0, by, -0.4], [2.0, 1.9, 3.0]), 'piora');
    const hc = [0, by + 1.4 - (cios ? 1.0 : 0), 2.8 + (cios ? 0.8 : 0)];
    hy = hc[1]; hr = 1.4;
    add(elip([0, by + 0.8, 1.6], [1.8, 1.0, 1.2]), 'kryza');
    add(sph(hc, hr), 'glowaSepa', { glowa: hc, hr });
    add(stozek([0, hy - 0.1, hc[2] + 0.9], [0, hy - 1.0 - (cios ? 0.6 : 0), hc[2] + 2.6], 0.6, 0.12), 'dziob');
    for (const sx of [-1, 1]) {
      const ty2 = by + 0.4 + trzep * 2.6 + (zam ? 2.6 : 0), kx = sx * 4.2, ex = sx * 8.4;
      add(elip([sx * 3.2, ty2, -0.4], [3.2, 0.5, 2.0]), 'piora');
      add(elip([sx * 6.4, ty2 - 0.4, -0.8], [2.6, 0.4, 1.7]), 'pioraJasne');
      for (let i = 0; i < 4; i++) add(kaps([kx + sx * 1.6, ty2 - 0.4, -1.4 - i * 0.2], [ex + sx * 0.4, ty2 - 0.8 - i * 0.2, -1.2 + i * 0.5], 0.28), 'pioraCiemne', { cienka: 1 });
    }
    add(elip([0, by - 0.2, -3.8], [1.4, 0.4, 1.6]), 'pioraCiemne');
    add(elip([0, 0.3, 0], [2.2, 0.25, 1.8]), 'cien');
    extra = { kolory: { piora: '#5a5654', pioraJasne: '#a8a4a0', pioraCiemne: '#2a2626', kryza: '#f2eee6', glowaSepa: '#d89a8a', dziob: '#e8d8b0', cien: '#1e1a24' },
      kolorOczu: '#2a1a14', oczyX: 0.4, oczyY: 0.1, twarz: ['glowaSepa'], oczyWys: 1, oczySzer: 1 };
  }
  if (g === 'waz') {
    // Wąż pnączowy (fala C): długie zielone ciało w splotach na ziemi, łeb uniesiony; jasny brzuch, wzór jak pnącze.
    // Zamach = łeb wysoko, kołysze się jak gałąź; cios = rzut łbem prosto przed siebie.
    const fale = (z) => Math.sin(z * 0.9 + faza * Math.PI * 2 * (chod ? 1 : 0.3)) * 1.6;
    const pts = [];
    for (let i = 0; i < 8; i++) { const z = -7 + i * 1.3; pts.push([fale(z), 0.9, z]); }
    lancuch(add, pts, 0.55, 1.15, 'luska', { wzor: 'plamki' });
    const szyja = pts[pts.length - 1];
    const kol = zam ? Math.sin(faza * Math.PI * 4) * 1.4 : 0;
    const hc = cios ? [0, 2.4, 6.2] : zam ? [kol, 6.2, 2.4] : [szyja[0] * 0.5, 3.6, 3.4];
    lancuch(add, [szyja, [hc[0] * 0.7, (szyja[1] + hc[1]) / 2 + 0.6, (szyja[2] + hc[2]) / 2], hc], 1.1, 0.9, 'luska', {});
    hy = hc[1]; hr = 1.5;
    add(elip(hc, [1.4, 1.1, 1.7]), 'luska', { glowa: hc, hr });
    add(elip([hc[0], hc[1] - 0.3, hc[2] + 1.2], [1.0, 0.6, 1.0]), 'luskaJasna');
    if (cios) add(kaps([hc[0], hc[1] - 0.4, hc[2] + 2.0], [hc[0], hc[1] - 0.4, hc[2] + 3.0], 0.12), 'jezyk', { cienka: 1 });
    // liść na ogonie – „pnącze”
    add(elip([pts[0][0], 1.2, -7.8], [1.0, 0.3, 0.7]), 'lisc');
    extra = { kolory: { luska: '#4a8a3a', luskaJasna: '#c8d890', plamka: '#2a5a26', jezyk: '#d8304a', lisc: '#6ab04a' },
      kolorOczu: '#f0d040', oczyX: 0.38, oczyY: 0.2, twarz: ['luska'], oczyWys: 1, oczySzer: 1 };
  } else if (g === 'goracznik') {
    // Gorącznik (fala C): mały krępy stworek z ciemnego, popękanego kamienia, z pęknięć bije pomarańczowe ciepło.
    // Zamach = unosi łapy, a między nimi rośnie kula ciepła; cios = pchnięcie łap do przodu.
    const bob = chod ? Math.abs(cw) * 0.5 : 0;
    ty = 4.6 + bob; hy = 9.2 + bob; hr = 3.8;
    add(elip([0, ty, 0], [3.6, 3.4, 3.2]), 'kamien', { wzor: 'plamki' });
    const hc = [0, hy, 0.6];
    add(sph(hc, hr), 'kamien', { glowa: hc, hr, wzor: 'plamki' });
    // Pęknięcia z żarem dookoła (widać je z każdej strony).
    for (let i = 0; i < 9; i++) {
      const k = i * 0.7 + 0.3, yy = i < 5 ? ty - 1.6 + (i % 3) * 1.4 : hy - 1.2 + (i % 2) * 2.0, R = i < 5 ? 3.5 : hr * 0.95;
      add(elip([Math.cos(k) * R, yy, Math.sin(k) * R], [0.9, 0.3, 0.9]), 'zar', { swieci: '#ff9a30' });
    }
    for (const sx of [-1, 1]) {
      const krok = chod ? sw * sx * 1.2 : 0;
      add(kaps([sx * 1.6, ty - 2.2, 0], [sx * 1.8, 0.8, krok], 0.95), 'kamienCiemny');
      const rp = zam ? [sx * 1.4, hy + 1.2, 3.4] : cios ? [sx * 1.6, ty + 1.2, 5.0] : [sx * 3.6, ty - 0.8, 0.8];
      add(kaps([sx * 2.8, ty + 1.2, 0], rp, 0.8), 'kamien');
      add(sph(rp, 0.9), 'kamienCiemny');
    }
    if (zam || cios) { const R = zam ? 1.6 + (0.5 + 0.5 * Math.sin(faza * Math.PI * 2)) * 1.0 : 1.2; add(sph([0, zam ? hy + 1.4 : ty + 1.4, zam ? 4.2 : 6.4], R), 'kula', { swieci: '#ffb040' }); }
    extra = { kolory: { kamien: '#6a5a52', kamienCiemny: '#3e3430', plamka: '#4e423c', zar: '#ffa040', kula: '#ffc850' },
      kolorOczu: '#ffd060', oczyX: 0.34, oczyY: 0.08, twarz: ['kamien'], oczyWys: 2, oczySzer: 1 };
  }
  return Object.assign({ czesci, k: {}, A: true, hy, hr, ty, bezRumiencow: g !== 'driada' && g !== 'chochlik' && g !== 'przedziuch' }, extra);
}


// ---------- zaprzęg: koń + wóz na obrotowej przedniej osi (właściciel 6.12.2026) ----------
// Przód i koń obracają się wokół tej samej osi (WOZ.przod).
const MASCI = {
  brazowy: { siersc: '#7a4a2a', grzywa: '#2e1e16', chrapy: '#5a3420' },
  czarny: { siersc: '#34303a', grzywa: '#16141a', chrapy: '#24202a' },
  szary: { siersc: '#a29d94', grzywa: '#e2ded6', chrapy: '#7a7470' },
  kasztan: { siersc: '#9a5428', grzywa: '#d8b07a', chrapy: '#6a3a1e' },
};
// Grupy mają własne granice. Promień poza grupą nie liczy każdej szprychy,
// sprzączki ani pasma grzywy. Każdy punkt przeliczamy na układ konia tylko raz.
function modelZaprzegu(o, faza) {
  const czesci = [], a = o.skret || 0, c = Math.cos(a), s = Math.sin(a);
  let ostatni;
  const lokalny = [0,0,0];
  const obroc = p => {
    if (p!==ostatni) {
      const z = p[2]-WOZ.przod;
      lokalny[0]=c*p[0]-s*z;
      lokalny[1]=p[1];
      lokalny[2]=WOZ.przod+s*p[0]+c*z;
      ostatni=p;
    }
    return lokalny;
  };
  const grupa = (skreca, min, max) => {
    const warstwy = new Map();
    let punkt, bliskosc;
    return (fn, mat, ext) => {
      const key = mat + (ext?.wzor || '');
      if (warstwy.has(key)) { warstwy.get(key).push(fn); return; }
      const bryly = [fn];
      warstwy.set(key,bryly);
      const sdf = q => {
        const p = skreca && a ? obroc(q) : q;
        if (punkt!==q) {
          punkt=q;
          bliskosc=Math.max(min[0]-p[0],p[0]-max[0],min[1]-p[1],p[1]-max[1],min[2]-p[2],p[2]-max[2]);
        }
        if (bliskosc > .15) return bliskosc;
        let d = bryly[0](p);
        for (let i=1;i<bryly.length;i++) d = Math.min(d,bryly[i](p));
        return d;
      };
      czesci.push({sdf, mat, ...ext});
    };
  };
  const w = grupa(false,[-5.3,4,-22.6],[5.3,14,0]);
  // Skrzynia na ramie, ciemne słupki, mosiężne okucia i kozioł.
  w(rbox([0,7.15,-11.6],[4.65,.55,10.6],.25),'deska');
  w(rbox([0,10.6,-3.3],[4,.65,1.7],.4),'skoraWozu');
  w(rbox([0,11.5,-4.75],[4,1.4,.42],.24),'skoraWozu');
  for (const z of [-21.8,-1.4]) w(rbox([0,8.9,z],[4.6,1.65,.4],.16),'deska',{wzor:'deski'});
  for (const s of [-1,1]) {
    const x = s*4.4;
    w(rbox([s*2.7,5.75,-13.1],[.55,1.15,7.6],.18),'deskaCiemna');
    w(rbox([x,8.9,-11.6],[.38,1.65,10.6],.2),'deska',{wzor:'deski'});
    w(kaps([x,10.55,-21.9],[x,10.55,-1.4],.36),'mosiadz');
    for (const z of [-21.4,-12,-2.1]) {
      w(rbox([x,8.9,z],[.62,1.85,.48],.2),'deskaCiemna');
      w(sph([s*4.85,10.25,z],.41),'mosiadz');
    }
  }
  if (o.ladunek==='beczki') {
    for (const [x,z] of [[-2,-8],[2,-8],[-2,-13],[2,-13],[0,-18]]) {
      w(cyl([x,10.25,z],1.96,2.55),'beczka',{wzor:'beczka',by:10.25});
      w(cyl([x,12.85,z],1.6,.12),'beczkaCiemna');
    }
  } else if (o.ladunek==='worki') {
    for (const [x,z,y] of [[-2,-8,9],[2,-8,9],[-2,-13,9],[2,-13,9],[-2,-18,9],[2,-18,9],[0,-11,11.2],[0,-16,11.2]]) {
      w(elip([x,y,z],[2,1.7,2.8]),'worek');
      w(sph([x,y+1.6,z+.7],.52),'sznur');
    }
  }
  // Woźnica siedzi na koźle. Wspólny bufor głębokości z koniem, ładunkiem i burtami.
  const ruchWozu = o.krokKonia ? .19*Math.sin(faza*4*Math.PI) : 0;
  const z = WOZ.koziol, hy = WOZ.glowa+ruchWozu;
  const d = grupa(false,[-5,6,z-5],[5,25,z+6]);
  d(rbox([0,13.3,z],[2.25,2.25,1.65],1),'surdut');
  d(elip([0,15.4+ruchWozu,z],[2.69,.86,2.14]),'chusta');
  const twarz = [0,hy,z+.35];
  d(sph(twarz,3.54),'skora');
  d(elip([0,hy+.29,z-1.08],[3.64,3.46,2.98]),'baki');
  d(elip([0,hy-1.47,z+3.46],[1.84,.48,.52]),'baki');
  d(cyl([0,hy+1.94,z],4.21,.38),'rondo');
  d(cyl([0,hy+3.04,z],3.23,1.28),'surdut');
  d(cyl([0,hy+2.67,z],3.3,.38),'mosiadz');
  d(cyl([0,hy+4.16,z],3.36,.27),'rondo');
  for (const b of [-1,1]) {
    d(elip([b*1.62,hy-.46,z+3.46],[.43,.68,.48]),'oko');
    d(sph([b*1.22,hy+2.85,z+3.03],1.06),'mosiadz');
    d(sph([b*1.22,hy+2.85,z+3.47],.76),'szklo');
    d(kaps([b*1.22,12.12,z],[b*1.46,11.8,z+3.53],.96),'spodnieWozu');
    d(kaps([b*1.46,11.55,z+3.52],[b*1.5,8.35,z+3.67],.88),'rondo');
    d(rbox([b*1.5,7.99,z+4.17],[.94,.76,1.43],.5),'rondo');
    d(kaps([b*2.15,14.4,z],[b*2.47,13.2,z+2.8],1.03),'surdut');
    d(sph([b*2.36,13.3,z+3.7],.89),'rekawice');
    const cel=skrec(b*3.4,16.3,a);
    const wodze=grupa(false,[-21,10,-1],[21,15,19]);
    const luk=[(b*2.36+cel.x)*.5,11.86,(z+3.7+cel.z)*.5];
    wodze(kaps([b*2.36,13.3,z+3.7],luk,.22),'uprzaz');
    wodze(kaps(luk,[cel.x,13,cel.z],.22),'uprzaz');
  }
  // Towar jest przypięty do skrzyni wozu, niezależnie od kąta przedniej osi.
  const tyl=grupa(false,[-5.5,7,-22],[5.5,23,-6]);
  if (o.ladunek==='paczki') {
    for (const [x,y,z,sx,sy,sz,mat] of [
      [0,10.6,-17.5,3.8,2.86,3.53,'skrzynka'],
      [0,10.6,-10.05,3.76,2.86,3.45,'pakunek'],
      [-1.12,15.2,-16.3,2.54,1.8,2.48,'pakunek'],
      [1.32,14.85,-10.64,2.18,1.42,2.48,'poczta'],
    ]) {
      tyl(rbox([x,y,z],[sx,sy,sz],.33),mat);
      const pas=mat==='skrzynka'?'deskaCiemna':'tasma';
      for(const b of [-1,1])tyl(rbox([x,y,z+b*sz*.64],[sx+.13,sy+.14,.3],.1),pas);
      tyl(rbox([x,y,z],[.34,sy+.15,sz+.14],.13),pas);
      if(mat!=='skrzynka')tyl(rbox([x+sx*.52,y+sy+.1,z],[.66,.08,.91],.04),'etykieta');
    }
  } else if (o.ladunek==='maszyna') {
    tyl(rbox([0,10.1,-14.5],[3.68,2.5,6.45],.55),'rondo');
    tyl(rbox([0,13.33,-15.87],[3.14,3.25,4.14],1),'kociol');
    tyl(cyl([0,14.83,-9.6],1.87,2.6),'miedzWozu');
    tyl(cyl([0,17.42,-9.6],2.21,.45),'mosiadz');
    tyl(cyl([0,17.92,-9.6],1.45,.14),'rondo');
    for (const b of [-1,1]) {
      const x=b*3.68;
      tyl(torusX([x,14.35,-15.87],3.02,.66),'mosiadz');
      tyl(sph([x+b*.2,14.35,-15.87],1.18),'miedzWozu');
      for (let j=0;j<8;j++){
        const dy=Math.sin(j*Math.PI/4), dz=Math.cos(j*Math.PI/4);
        tyl(sph([x,14.35+dy*4.16,-15.87+dz*4.16],.79),'mosiadz');
        if(j%2===0)tyl(kaps([x,14.35,-15.87],[x,14.35+dy*3,-15.87+dz*3],.34),'mosiadz');
      }
    }
  } else if (o.ladunek==='pasazerowie') {
    // Dwie ławki i podróżni po przeciwnych stronach przejścia.
    for(const b of [-1,1]) {
      const z=b<0?-10.42:-17.87, x=b*1.14, y=16.09+b*.46+ruchWozu;
      tyl(rbox([0,9.64,z],[3.87,.56,1.88],.19),'deskaCiemna');
      tyl(elip([x,12,z],[2.1,2.45,1.96]),b<0?'poczta':'kociol');
      tyl(elip([x,13.95,z],[2.25,.78,2.19]),b<0?'tasma':'chusta');
      tyl(sph([x,y,z],3.06),'cera');
      tyl(elip([x-b*1.16,y+.47,z],[2.42,3.18,3.25]),b<0?'baki':'blond');
      for(const e of [-1,1]) {
        tyl(sph([x+b*2.81,y-.4,z+e*1.17],.41),'oko');
        tyl(sph([x+b*1.63,11.59,z+e*1.59],.7),'cera');
      }
      if(b<0){
        tyl(elip([x,y+2,z],[3.31,1.79,3.41]),'poczta');
        tyl(sph([x,y+3.63,z],.88),'tasma');
      }else tyl(sph([x-b*2.73,y+1.6,z],1.54),'blond');
    }
  }
  // Rozstaw i promienie mierzone do zewnętrznej powierzchni obręczy.
  for (const przod of [false,true]) {
    const z = przod ? WOZ.przod : WOZ.tyl, R = przod ? WOZ.male : WOZ.duze;
    const os = grupa(przod,[-7,-.1,z-R],[7,7,z+R]);
    os(kaps([-WOZ.rozstaw,R,z],[WOZ.rozstaw,R,z],.56),'zelazoCiemne');
    if (przod) os(cyl([0,5,z],1.85,1.7),'zelazoCiemne');
    for (const s of [-1,1]) {
      const x = s*WOZ.rozstaw, r = R-.56;
      const kolo = grupa(przod,[x-1.6,-.1,z-R-.1],[x+1.6,2*R+.1,z+R+.1]);
      kolo(torusX([x,R,z],r,.56),'zelazo');
      // Droga każdego koła oddzielnie. Postój nie korzysta z zegara animacji.
      const kat = -(o.drogiKol?.[(przod?2:0)+(s>0?1:0)] ?? 0)/R;
      for (let i=0;i<3;i++) {
        const t = kat+i*Math.PI/3, dy = Math.sin(t)*r, dz = Math.cos(t)*r;
        kolo(kaps([x,R+dy,z+dz],[x,R-dy,z-dz],.34),'szprycha',{cienka:1});
      }
      kolo(sph([x+s*.42,R,z],.91),'mosiadz');
    }
  }
  const dyszel = grupa(true,[-5.6,2,-5],[5.6,14,18]);
  for (const s of [-1,1]) {
    const x = s*4.6;
    dyszel(kaps([x,3.3,-4],[x,5.5,.8],.53),'drewno');
    dyszel(kaps([x,5.5,.8],[x,12.2,16.3],.47),'drewno');
    dyszel(kaps([x,5.5,.8],[x,11,16.3],.29),'uprzaz');
    dyszel(kaps([x,12.2,16.3],[s*3.1,13,16.3],.45),'zelazo');
    dyszel(sph([x,12.2,16.3],.68),'mosiadz');
  }
  dyszel(kaps([-4.6,5.5,.8],[4.6,5.5,.8],.49),'drewno');

  // Rytm czterotaktowego stępa. W podporze kopyto cofa się w układzie konia
  // dokładnie o przebytą drogę. W spoczynku pracuje tylko wybrana noga.
  const ruch = o.krokKonia || 0, f = faza*2*Math.PI;
  const L = (o.leb || 0) + (ruch ? .065*Math.sin(2*f) : 0);
  const balans = (o.unies || 0)*(o.noga%2 ? -1 : 1);
  const b = ruch ? .33*Math.cos(f) : balans*.52;
  const dy = ruch ? .28*Math.sin(2*f) : -.36*Math.abs(balans);
  const tu = grupa(true,[-5.5,6,1],[5.5,18.3,20]);
  tu(elip([b,11.95+dy,10.5],[3.78,4.14,8.3]),'siersc');
  tu(elip([b,12.4+dy,WOZ.zad],[3.96,3.98,4.1]),'siersc');
  tu(elip([b,12.3+dy,WOZ.lopatka],[3.66,4.45,3.61]),'siersc');
  tu(elip([b,12+dy,12.5],[4.02,4.41,.84]),'uprzaz');
  tu(elip([b,13.55+dy,16.6],[3.99,4,.94]),'uprzaz');
  for (const s of [-1,1]) {
    tu(kaps([s*3.79+b,12.1+dy,12.5],[s*3.8+b,13.4+dy,16.7],.39),'uprzaz');
    tu(sph([s*3.94+b,13.5+dy,12.5],.52),'mosiadz');
  }
  for (let i=0;i<4;i++) {
    const s = i%2 ? 1 : -1, przod = i<2, x = s*2.02;
    const z = (przod?WOZ.lopatka:WOZ.zad)+s*(przod ? 1.24 : -1.32);
    const t = (faza+[.75,.25,0,.5][i])%1, przelot = Math.max(0,(t-.6)/.4);
    const u = ruch ? Math.sin(Math.PI*przelot) : o.noga===i ? o.unies : 0;
    const krok = ruch*(t<.6 ? .3-t : -.3*Math.cos(Math.PI*przelot));
    const noga = grupa(true,[x-2.7,-.1,z-8],[x+2.7,14.4,z+8]);
    const kolano = [x+b*.45,5.2+1.85*u,z+krok*.5+(przod ? .15+2.65*u : -.92-1.35*u)];
    const stopa = [x,1.3+(ruch?2.45:3.85)*u,z+krok+.22+(ruch?0:przod?-.62*u:-2.3*u)];
    noga(stozek([x+b,11.8+dy,z],kolano,1.94,.97),'siersc');
    noga(stozek(kolano,stopa,.89,.73),'skarpeta');
    noga(rbox([x,stopa[1]-.65,stopa[2]+.2],[1,.65,1.21],.28),'kopyto');
  }
  const ogon = o.ogon ?? (ruch ? .45*Math.sin(f) : 0), un = Math.abs(ogon);
  const kit = grupa(true,[-5,3,-2.5],[5,17,5]);
  lancuch(kit,[[b,14.3+dy,2.8],[b+.9*ogon,12.4,.9],[ogon*2.2,8.5+un*2,.4],[ogon*4,4.75+un*4,-.45-un]],1.37,.64,'grzywa');
  const kark = [b,14.6+dy,16.2], leb = [b,20.55-12*L,21.5+3*L], nos = pyskKonia(L);
  const gl = grupa(true,[-5,0,12.6],[5,31,29]);
  gl(stozek(kark,leb,3.15,2.28),'siersc');
  gl(elip(leb,[2.86,3.01,3.18]),'siersc');
  gl(stozek(leb,nos,2.51,1.78),'siersc');
  gl(elip(nos,[2,1.79,1.91]),'chrapy');
  for (const s of [-1,1]) {
    const [x,y,z] = leb;
    gl(stozek([x+s*1.25,y+1.6-L,z-.76],[x+s*1.88,y+4.1-3*L,z-1.25-2.5*L],.81,.23),'siersc');
    gl(sph([x+s*2.59,y+.34,z+1.04],.67),'oko');
    gl(sph([s*1.49,nos[1]+.28,nos[2]+1.12],.46),'kopyto');
    gl(kaps([x+s*2.65,y+1.55,z-.8],[x+s*2.68,y-1.16,z+.26],.3),'uprzaz');
    gl(kaps([x+s*2.68,y-1.16,z+.26],[s*1.86,nos[1]+.38,nos[2]-.26],.34),'uprzaz');
    gl(sph([s*1.91,nos[1]+.38,nos[2]-.26],.48),'mosiadz');
  }
  gl(elip([0,nos[1]+.66,nos[2]-.55],[2.12,1.76,.51]),'uprzaz');
  const wiatr = .58*ogon + .85*L;
  lancuch(gl,[[b,16.28+dy,14.3],[b+wiatr,leb[1]+1.45,leb[2]-2.65],[b,leb[1]+2.7,leb[2]],[b+wiatr,leb[1]+2.2,leb[2]+1.9]],1.47,.85,'grzywa');
  const m = MASCI[o.masc] || MASCI.brazowy;
  return {czesci,k:{},A:true,bezRumiencow:true,kolory:{...m,skora:'#f6bb88',baki:'#603128',surdut:'#245574',rondo:'#252139',
    szklo:'#65d9df',spodnieWozu:'#694134',rekawice:'#b66b36',chusta:'#d74028',
    skrzynka:'#ac632c',pakunek:'#e9b46b',poczta:'#a53242',tasma:'#ffdf9a',etykieta:'#fff6e2',
    miedzWozu:'#c4622c',kociol:'#267573',cera:'#eda276',blond:'#eda43e',oko:'#161320',kopyto:'#28212a',skarpeta:ciemniej(m.siersc,-.09),
    uprzaz:'#44261e',deska:'#a66a36',deskaCiemna:'#5c321f',drewno:'#b87a3d',szprycha:'#ca8747',skoraWozu:'#713326',
    zelazo:'#484758',zelazoCiemne:'#2e2c34',beczka:'#ad6a36',beczkaCiemna:'#693d24',worek:'#dbc395',sznur:'#896542'}};
}

export { renderuj, rampa, czubek, kula, E };
