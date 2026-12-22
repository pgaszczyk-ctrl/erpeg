/** Network recovery is independent of the frame/texture cache and the render loop. */
type Manifest = { wersja: string; png: string; pozy: { p: string; r: number[][] }[] };
type KlatkaAtlasu = { img: HTMLImageElement; r: number[]; H: number; ruch: boolean };
type Stan = 'laduje' | 'jest' | 'brak';
const OPOZNIENIA = [1200, 6000, 60000];
const MAKS_PROB = OPOZNIENIA.length + 1;
const MAKS_ROWNOLEGLE = 2;
const gotowe = Promise.resolve();
class BrakAtlasu extends Error {}
class BladHTTP extends Error { constructor(readonly status: number) { super(`atlas HTTP ${status}`); } }
interface Zadanie {
  nazwa: string;
  proby: number;
  dodatkowa: boolean;
  aktywne: boolean;
  wKolejce: boolean;
  zakonczone: boolean;
  timer?: ReturnType<typeof setTimeout>;
  manifest?: Manifest;
  odswiezPNG?: boolean;
  pierwsza?: () => void;
}

async function pobierz<T>(url: string, cache: RequestCache, ms: number, odczyt: (r: Response) => Promise<T>): Promise<T> {
  const kontroler = new AbortController();
  const timer = setTimeout(() => kontroler.abort(), ms);
  try {
    const r = await fetch(url, { cache, signal: kontroler.signal });
    if (!r.ok) throw new BladHTTP(r.status);
    return await odczyt(r); // timeout covers the body, not just the response headers
  } finally { clearTimeout(timer); }
}

async function obraz(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    img.src = url;
    await Promise.race([img.decode(), new Promise<never>((_, no) => {
      timer = setTimeout(() => no(new Error('atlas decode timeout')), 8000);
    })]);
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('empty atlas');
    return img;
  } finally {
    clearTimeout(timer);
    URL.revokeObjectURL(url);
  }
}

export function utworzLadowanieAtlasow(wersja: string) {
  const atlasKlatek = new Map<string, KlatkaAtlasu>();
  const atlasy = new Map<string, Stan>();
  const zadania = new Map<string, Zadanie>();
  const kolejka: Zadanie[] = [];
  let aktywne = 0;
  let byloOffline = navigator.onLine === false;
  const offline = () => navigator.onLine === false;
  const zwolnijPierwsza = (z: Zadanie) => { z.pierwsza?.(); z.pierwsza = undefined; };
  const limit = (z: Zadanie) => MAKS_PROB + Number(z.dodatkowa);

  function kolejkuj(z: Zadanie) {
    if (z.aktywne || z.wKolejce || z.zakonczone || z.proby >= limit(z)) return;
    if (offline()) {
      byloOffline = true;
      atlasy.set(z.nazwa, 'brak');
      zwolnijPierwsza(z);
      return;
    }
    z.wKolejce = true;
    kolejka.push(z);
    pompuj();
  }

  function pompuj() {
    if (offline()) return;
    while (aktywne < MAKS_ROWNOLEGLE && kolejka.length) {
      const z = kolejka.shift()!;
      z.wKolejce = false;
      z.aktywne = true;
      aktywne++;
      z.proby++;
      // Do not change 'brak' back to 'laduje': the game may already be using its fallback.
      void proba(z).finally(() => {
        z.aktywne = false;
        aktywne--;
        zwolnijPierwsza(z);
        pompuj();
      });
    }
  }

  async function proba(z: Zadanie) {
    const dir = z.nazwa.includes('/') ? z.nazwa.slice(0, z.nazwa.lastIndexOf('/') + 1) : '';
    try {
      if (!z.manifest) {
        let m: Manifest;
        try { m = await pobierz(`chibi/${z.nazwa}.json`, 'no-cache', 8000, r => r.json()); }
        catch (e) {
          if (e instanceof BladHTTP && [401, 403, 404, 410].includes(e.status)) throw new BrakAtlasu(e.message);
          throw e;
        }
        if (typeof m?.wersja === 'string' && m.wersja !== wersja) throw new BrakAtlasu('old atlas');
        if (m?.wersja !== wersja || typeof m.png !== 'string' || !/^[^/\\?#]+\.png$/i.test(m.png) || !Array.isArray(m.pozy)
          || !m.pozy.length || !m.pozy.every(p => typeof p?.p === 'string' && Number(p.p.split('|')[1]) > 0
            && Array.isArray(p.r) && p.r.every(f => Array.isArray(f) && f.length === 12 && f.every(Number.isFinite)))) {
          throw new Error('invalid atlas manifest');
        }
        z.manifest = m;
      }
      const m = z.manifest;
      let blob: Blob;
      try { blob = await pobierz(`chibi/${dir}${m.png}`, z.odswiezPNG ? 'reload' : 'default', 15000, r => r.blob()); }
      catch (e) {
        // A deployment may replace the hash-named PNG while this tab has an older manifest.
        if (e instanceof BladHTTP && [404, 410].includes(e.status)) z.manifest = undefined;
        throw e;
      }
      let img: HTMLImageElement;
      try {
        img = await obraz(blob);
        if (m.pozy.some(({ r }) => r.some(f => f[2] < 0 || f[3] < 0 || f[4] < 0 || f[5] < 0
          || f[2] + f[4] > img.naturalWidth || f[3] + f[5] > img.naturalHeight))) throw new Error('atlas rectangle outside PNG');
      } catch (e) {
        // Only a corrupt/incorrect image needs to bypass a potentially poisoned HTTP cache.
        z.odswiezPNG = true;
        throw e;
      }
      // Publish only after the whole image and manifest have passed validation. Keep existing textures.
      for (const { p, r } of m.pozy) {
        const H = Number(p.split('|')[1]), ruch = /"(chod|bieg)":1/.test(p);
        for (const f of r) atlasKlatek.set(p + '|' + f[0] + '|' + f[1], { img, r: f, H, ruch });
      }
      atlasy.set(z.nazwa, 'jest');
      z.zakonczone = true;
      z.manifest = undefined;
    } catch (e) {
      atlasy.set(z.nazwa, 'brak');
      if (e instanceof BrakAtlasu) { z.zakonczone = true; z.manifest = undefined; }
      else if (offline()) byloOffline = true;
      else if (z.proby < limit(z)) {
        z.timer = setTimeout(() => {
          z.timer = undefined;
          kolejkuj(z);
        }, OPOZNIENIA[Math.min(z.proby - 1, OPOZNIENIA.length - 1)]);
      }
      if (z.proby >= limit(z) && z.dodatkowa) z.manifest = undefined;
    }
  }

  window.addEventListener('offline', () => {
    byloOffline = true;
    for (const z of zadania.values()) {
      if (z.zakonczone) continue;
      atlasy.set(z.nazwa, 'brak');
      clearTimeout(z.timer);
      z.timer = undefined;
      zwolnijPierwsza(z);
    }
  });
  window.addEventListener('online', () => {
    if (!byloOffline || offline()) return;
    byloOffline = false;
    for (const z of zadania.values()) {
      if (z.zakonczone) continue;
      clearTimeout(z.timer);
      z.timer = undefined;
      // One additional recovery attempt after real offline/online, even if the timed budget is exhausted.
      if (z.proby >= MAKS_PROB && !z.dodatkowa) z.dodatkowa = true;
      kolejkuj(z);
    }
    pompuj();
  });

  function wczytajAtlas(nazwa: string): Promise<void> {
    if (atlasy.has(nazwa) || !wersja || typeof fetch === 'undefined') return gotowe;
    const z: Zadanie = { nazwa, proby: 0, dodatkowa: false, aktywne: false, wKolejce: false, zakonczone: false };
    zadania.set(nazwa, z);
    atlasy.set(nazwa, offline() ? 'brak' : 'laduje');
    const pierwsza = new Promise<void>(ok => { z.pierwsza = ok; });
    kolejkuj(z);
    return pierwsza;
  }
  return { atlasKlatek, atlasy, wczytajAtlas };
}
