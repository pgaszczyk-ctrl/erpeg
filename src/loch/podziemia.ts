// Podziemia wydarzeń z ulicy (od trzeciej fali): kanał, chochlicza nora, tunel kopaczy, wilcza jama, kryjówka bandytów.
// Układ daje zwykły generator lochów, jaskiń i domów; tu tylko to, czym te miejsca się różnią. Poziomy 3–5 = gwiazdki.
import type { Podziemie } from '../balans/wejscia';
import { rng } from '../rng';
import { obrysDomu, planDomu } from './dom';
import { hashLochu, planLochu, type PlanLochu } from './plan';

type Ozdoba = PlanLochu['ozdoby'][number]['co'];
const OZDOBY: Partial<Record<Podziemie, Ozdoba[]>> = {
  kanal: ['gruz', 'beczka', 'kosci', 'lancuch', 'gruz'],
  norka: ['jablka', 'jablka', 'gniazdo', 'lup', 'korzen', 'grzybki'],
  tunel: ['kopiec', 'kopiec', 'gruz', 'kilof', 'lup', 'korzen'],
  jama: ['kosci', 'kosci', 'gniazdo', 'czaszka', 'korzen', 'kopiec'],
};

export function planPodziemia(co: Podziemie, seed: number, poziom: number): PlanLochu {
  let p: PlanLochu;
  if (co === 'melina') {
    // ★★★ parter domu, ★★★★ piwnica, ★★★★★ skarbiec pod piwnicą.
    const ob = obrysDomu(seed);
    const s = poziom === 5 ? hashLochu(`skarbiec|${seed}`) : seed;
    p = planDomu({ rings: ob?.rings ?? [], drzwi: ob?.drzwi ?? { x: 10, y: 14 }, frakcja: 'bandyci', pieter: 1, piwnica: true, klasa: 1, maksBok: 44 }, s, poziom === 3 ? 1 : 0);
    p.zejscie = poziom === 3 ? p.piwnica ?? null : poziom === 4 ? { ...p.skrzynia } : null;
    p.piwnica = null;
    p.poziom = poziom;
    p.normalne = 5;
    p.ozdoby = p.ozdoby.filter(o => !p.zejscie || Math.abs(o.x - p.zejscie.x) > 1 || Math.abs(o.y - p.zejscie.y) > 2);
  } else {
    p = planLochu(co === 'kanal' ? 'podziemia' : 'jaskinia', seed, false, { poziom, normalne: 5, ukryty: false }, { kanal: true });
    const r = rng(hashLochu(`ozdoby|${co}|${seed}|${poziom}`)), lista = OZDOBY[co]!;
    p.ozdoby = p.ozdoby.map(o => o.co === 'pajeczyna' ? o : { ...o, co: lista[Math.floor(r() * lista.length)] })
      .filter(o => !p.woda?.[o.y * p.w + o.x]);
    if (co === 'jama') p.pochodnie = [];
  }
  p.kanal = co;
  p.seed = seed; // Po tym ziarnie gra odnajduje walkę, z której się zeszło.
  p.maSkrzynie = false; // Jeden rejestr nagród dla ulicy i podziemi.
  return p;
}
