import { ustawEdycjeBroni } from './content/edycjaBroni';
import { ustawPancerze } from './content/pancerz';
import { ustawBronie } from './content/bron';
import { PLAYER } from './objects/Player';
import { PX_PER_M } from './map/CityMap';
import { PRZEDMIOTY } from './content/przedmioty';
import { OWOCE, WSKRZESZENIE, DIAMENT, ALCHEMIK, LECZENIE_OWOCAMI, LAS } from './content/sklepy';
import { NAMIOT } from './content/hotele';
import { ZUZYCIE, STRZALY, AMUNICJA } from './content/zuzycie';
import { POKRETLA } from './content/ustawienia';
import { POLA } from './content/pola';
import { GORY } from './content/gory';
import { WOZNICA, POCIAG } from './content/pociagi';
import { PROM } from './content/porty';
import { GENERATOR } from './artillery/generator';
import { rpc } from './api';

// Wpisuje pokrętła z panelu admina (content/ustawienia.ts) w stałe gry.

// Ceny bazowe (do mnożników) – zapamiętane przed jakąkolwiek zmianą.
const CENY_PRZEDMIOTOW = new Map(PRZEDMIOTY.map((p) => [p.id, p.cena]));
const WYTRZYMALOSC = new Map(PRZEDMIOTY.map((p) => [p.id, p.wytrzymalosc]));
const CENY_ZBIOROW = new Map(Object.entries(OWOCE).map(([k, o]) => [k, o.cena]));

const USTAW: Record<string, (v: number) => void> = {
  predkosc_kmh: (v) => (PLAYER.speed = (v / 3.6) * PX_PER_M),
  woznica_oplata: (v) => (WOZNICA.oplata = Math.round(v)),
  woznica_za_km: (v) => (WOZNICA.zaKm = v),
  woznica_kmh: (v) => (WOZNICA.kmh = v),
  pociag_oplata: (v) => (POCIAG.oplata = Math.round(v)),
  pociag_za_km: (v) => (POCIAG.zaKm = v),
  pociag_kmh: (v) => (POCIAG.kmh = v),
  prom_oplata: (v) => (PROM.oplata = Math.round(v)),
  prom_za_km: (v) => (PROM.zaKm = v),
  prom_kmh: (v) => (PROM.kmh = v),
  armata_za_km: (v) => (GENERATOR.zaKm = v),
  wskrzeszenie_diamenty: (v) => (WSKRZESZENIE.diamentow = Math.round(v)),
  diament_monet: (v) => (DIAMENT.monet = Math.round(v)),
  ceny_przedmiotow: (v) => PRZEDMIOTY.forEach((p) => { if (!p.pojazd) p.cena = Math.round((CENY_PRZEDMIOTOW.get(p.id) ?? p.cena) * v); }),
  ceny_zbiorow: (v) => Object.entries(OWOCE).forEach(([k, o]) => (o.cena = Math.max(1, Math.round((CENY_ZBIOROW.get(k) ?? o.cena) * v)))),
  namiot_pole: (v) => (NAMIOT.cenaPola = Math.round(v)),
  alchemik_cena: (v) => (ALCHEMIK.cena = Math.round(v)),
  alchemik_owocow: (v) => (ALCHEMIK.owocow = Math.round(v)),
  leczenie_owocow: (v) => (LECZENIE_OWOCAMI.owocow = Math.round(v)),
  grzybow_na_kratke: (v) => (LAS.grzybowNaKratke = Math.round(v)),
  uderzen_na_drzewo: (v) => (LAS.uderzenNaDrzewo = Math.round(v)),
  pola_dojrzale: (v) => (POLA.dojrzale = v),
  wytrzymalosc_mnoznik: (v) => PRZEDMIOTY.forEach((p) => {
    const base = WYTRZYMALOSC.get(p.id);
    if (base && !p.szklany) p.wytrzymalosc = Math.max(1, Math.round(base * v));
  }),
  naprawa_czesc_ceny: (v) => (ZUZYCIE.naprawaCzescCeny = v),
  strzala_cena: (v) => (AMUNICJA.strzaly.cena = Math.round(v * 2) / 2),
  kolczan: (v) => (STRZALY.kolczan = Math.round(v)),
  gory_paralaksa: (v) => (GORY.paralaksa = v),
  gory_granica_lasu: (v) => (GORY.granicaLasu = v),
  gory_granica_lasu_stopien: (v) => (GORY.granicaLasuNaStopien = v),
  gory_skaly_nad_lasem: (v) => (GORY.skalyNadLasem = v),
  gory_rozmycie: (v) => (GORY.rozmycie = v),
  gory_paralaksa_od: (v) => (GORY.paralaksaOdM = v),
  gory_paralaksa_pelna: (v) => (GORY.paralaksaPelnaM = v),
  gory_przyciemnienie: (v) => (GORY.przyciemnienie = v),
  gory_przyciemnienie_szer: (v) => (GORY.przyciemnienieSzerM = v),
  gory_rzezba_od: (v) => (GORY.rzezbaOdM = v),
  gory_rzezba_pelna: (v) => (GORY.rzezbaPelnaM = v),
  gory_rzezba_promien: (v) => (GORY.rzezbaPromienM = v),
  gory_zabudowa_od: (v) => (GORY.zabudowaOd = v),
  gory_zabudowa_pelna: (v) => (GORY.zabudowaPelna = v),
  gory_zabudowa_zostaje: (v) => (GORY.zabudowaZostaje = v),
};

/** Wpisuje wartości z serwera (brakujące = domyślne). */
export function applySettings(values: Record<string, number>) {
  for (const p of POKRETLA) {
    const v = Number(values[p.k]);
    USTAW[p.k]?.(Number.isFinite(v) ? Math.min(p.max, Math.max(p.min, v)) : p.domyslnie);
  }
  const cena = POKRETLA.find(p => p.k === 'ceny_przedmiotow')!;
  const mnoznik = Number(values[cena.k]);
  ustawEdycjeBroni(values, Number.isFinite(mnoznik) ? Math.min(cena.max, Math.max(cena.min, mnoznik)) : cena.domyslnie);
  ustawBronie(values);
  ustawPancerze(values);
}

let loading: Promise<void> | null = null;

/** Pokrętła z serwera, raz na start gry (najwyżej 5 s czekania; bez serwera – domyślne). */
export function loadSettings() {
  loading ??= Promise.race([
    rpc<Record<string, number>>('game_settings', {}),
    new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), 5000)),
  ])
    .then((v) => applySettings(v ?? {}))
    .catch(() => {
      applySettings({});
      loading = null; // try again next time
    });
  return loading;
}
