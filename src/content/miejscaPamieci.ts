// Miejsca pamięci (właściciel, 29.11.2026: „cmentarze mogą mieć misje, chyba że to zabytki jak Majdanek czy
// Auschwitz – te nie mogą mieć questów”): byłe obozy i miejsca kaźni. Gra nie stawia tu wejść do lochów, gangów,
// łowisk, obozów potworów ani kartek z polowaniem. Zwykłe cmentarze dalej mogą mieć krypty i zadania.
// Strefa = punkt + promień w km (z zapasem na cały teren muzeum). Dopisywać ręcznie.

export interface MiejscePamieci { nazwa: string; lat: number; lon: number; km: number }

export const MIEJSCA_PAMIECI: MiejscePamieci[] = [
  { nazwa: 'Majdanek', lat: 51.2207, lon: 22.6003, km: 1.4 },
  { nazwa: 'Auschwitz I', lat: 50.0268, lon: 19.2036, km: 0.9 },
  { nazwa: 'Auschwitz II-Birkenau', lat: 50.0353, lon: 19.1783, km: 1.4 },
  { nazwa: 'Treblinka', lat: 52.6316, lon: 22.0517, km: 1.6 },
  { nazwa: 'Sobibór', lat: 51.4473, lon: 23.5937, km: 1.2 },
  { nazwa: 'Bełżec', lat: 50.3720, lon: 23.4578, km: 0.9 },
  { nazwa: 'Chełmno nad Nerem', lat: 52.1525, lon: 18.7296, km: 0.8 },
  { nazwa: 'Chełmno – Las Rzuchowski', lat: 52.2205, lon: 18.7015, km: 1.2 },
  { nazwa: 'Stutthof', lat: 54.3289, lon: 19.1525, km: 1.0 },
  { nazwa: 'Gross-Rosen', lat: 50.9960, lon: 16.2780, km: 1.0 },
  { nazwa: 'Płaszów', lat: 50.0330, lon: 19.9580, km: 0.8 },
  { nazwa: 'Palmiry', lat: 52.3718, lon: 20.7553, km: 0.8 },
  { nazwa: 'Dachau', lat: 48.2700, lon: 11.4681, km: 1.0 },
  { nazwa: 'Buchenwald', lat: 51.0221, lon: 11.2477, km: 1.2 },
  { nazwa: 'Mauthausen', lat: 48.2566, lon: 14.5013, km: 1.0 },
  { nazwa: 'Bergen-Belsen', lat: 52.7580, lon: 9.9078, km: 1.2 },
  { nazwa: 'Sachsenhausen', lat: 52.7660, lon: 13.2640, km: 1.0 },
  { nazwa: 'Ravensbrück', lat: 53.1906, lon: 13.1696, km: 1.0 },
  { nazwa: 'Terezín', lat: 50.5135, lon: 14.1675, km: 1.0 },
  { nazwa: 'Babi Jar', lat: 50.4713, lon: 30.4497, km: 1.0 },
  { nazwa: 'Katyń', lat: 54.7740, lon: 31.7895, km: 1.0 },
];

/** Czy punkt (lat, lon) leży w strefie miejsca pamięci. */
export function wMiejscuPamieci(lat: number, lon: number): MiejscePamieci | null {
  for (const m of MIEJSCA_PAMIECI) {
    const dLat = (lat - m.lat) * 111.2, dLon = (lon - m.lon) * 111.2 * Math.cos((m.lat * Math.PI) / 180);
    if (dLat * dLat + dLon * dLon < m.km * m.km) return m;
  }
  return null;
}

/** To samo dla punktu mapy gry (city.toLatLon). */
export function punktPamieci(city: { toLatLon(x: number, y: number): { lat: number; lon: number } }, x: number, y: number) {
  const ll = city.toLatLon(x, y);
  return wMiejscuPamieci(ll.lat, ll.lon);
}
