// EXP-LORE S02 • wybór i kontrola serwera gry przy budowaniu (Node, bez zależności).
// Używa go vite.config.ts; test: node scripts/tests/srodowisko.mjs
// Zasady:
//  - build TEST (VITE_TEST=1) bierze wpis 'test', zwykły build – wpis 'prod';
//  - VITE_SRODOWISKO, jeśli podane, musi zgadzać się z VITE_TEST (inaczej stop);
//  - VITE_SERWER_URL / VITE_SERWER_KLUCZ mogą nadpisać wpis tylko adresem z tego samego
//    przypisania (nie da się podać bazy PROD do builda TEST, gdy bazy są rozdzielone);
//  - do przeglądarki trafia tylko klucz publikowalny (sb_publishable_…), nigdy sekretny;
//  - brak automatycznego przełączania na PROD, gdy TEST jest niedostępny.
const REF = /^https:\/\/([a-z0-9]{20})\.supabase\.co\/?$/;

export function ref(url) {
  const m = REF.exec(url ?? '');
  return m ? m[1] : null;
}

/** Zwraca { srodowisko, url, klucz } albo rzuca Error z opisem po polsku. */
export function wybierzSerwer(cfg, env = {}) {
  const test = env.VITE_TEST === '1';
  const srodowisko = test ? 'test' : 'prod';
  const bledy = [];
  if (env.VITE_SRODOWISKO && env.VITE_SRODOWISKO !== srodowisko)
    bledy.push(`VITE_SRODOWISKO=${env.VITE_SRODOWISKO}, a build to ${srodowisko} (VITE_TEST=${env.VITE_TEST ?? 'brak'}).`);
  for (const s of ['prod', 'test']) {
    if (!cfg?.[s] || !ref(cfg[s].url)) bledy.push(`Brak poprawnego adresu serwera '${s}' w config/srodowiska.json.`);
    if (!cfg?.[s]?.klucz) bledy.push(`Brak klucza publikowalnego '${s}'.`);
  }
  if (bledy.length) throw new Error(bledy.join('\n'));
  const url = (env.VITE_SERWER_URL || cfg[srodowisko].url).replace(/\/$/, '');
  const klucz = env.VITE_SERWER_KLUCZ || cfg[srodowisko].klucz;
  const tu = ref(url), refProd = ref(cfg.prod.url), refTest = ref(cfg.test.url);
  if (!tu) bledy.push(`Nieprawidłowy adres serwera: ${url}`);
  if (!/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(klucz))
    bledy.push('Klucz dla przeglądarki musi być publikowalny (sb_publishable_…). Klucz sekretny lub service_role nie może trafić do gry.');
  if (cfg.wspolnaBaza !== true) {
    if (refProd === refTest) bledy.push('wspolnaBaza=false, ale PROD i TEST wskazują ten sam projekt.');
    if (cfg.prod.klucz === cfg.test.klucz) bledy.push('wspolnaBaza=false, ale PROD i TEST mają ten sam klucz.');
    if (test && tu === refProd) bledy.push('Build TEST wskazuje bazę PROD – zatrzymano.');
    if (!test && tu === refTest) bledy.push('Build PROD wskazuje bazę TEST – zatrzymano.');
  }
  if (tu && tu !== (test ? refTest : refProd)) bledy.push(`Adres ${url} nie jest przypisany do środowiska ${srodowisko}.`);
  if (env.VITE_SERWER_KLUCZ && env.VITE_SERWER_KLUCZ !== cfg[srodowisko].klucz)
    bledy.push(`Klucz z VITE_SERWER_KLUCZ nie jest przypisany do środowiska ${srodowisko}.`);
  if (bledy.length) throw new Error(bledy.join('\n'));
  return { srodowisko, url, klucz, wspolnaBaza: cfg.wspolnaBaza === true };
}
