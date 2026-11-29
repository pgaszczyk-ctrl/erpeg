// Odłamki komety (właściciel, 27 XI 2026): nadrzędny cel gry. Smoki strzegą odłamków w kilkunastu znanych
// miejscach świata; gracz je zbiera i porównuje w Gablocie (Kufer → Księga). Na końcu może się okazać, że to
// wcale nie kometa – teksty zostawiają tajemnicę, niczego nie przesądzają. Bez miejsc świętych i zamkniętych.
// Lista to propozycja do zatwierdzenia przez właściciela (miejsca w terenie, do których da się dojść).

import type { GatunekId } from './smoki';

type T = { pl: string; en: string };

export interface Odlamek {
  id: string;
  nazwa: T;
  lat: number;
  lon: number;
  gatunek: GatunekId;
  /** Kolor kryształu (poświata, ikona). */
  kolor: number;
  /** „Czym się różni” – notatka w Gablocie, krótka i tajemnicza. */
  cecha: T;
}

export const ODLAMKI: Odlamek[] = [
  { id: 'tatry', nazwa: { pl: 'Tatry – Dolina Pięciu Stawów', en: 'Tatra Mountains – Five Lakes Valley' }, lat: 49.2135, lon: 20.0490, gatunek: 'gorski', kolor: 0x8fd8ff,
    cecha: { pl: 'Zimny jak górski potok. Nocą pokrywa się szronem, choć wokół ciepło.', en: 'Cold as a mountain stream. At night it frosts over, though the air is warm.' } },
  { id: 'salisbury', nazwa: { pl: 'Równina Salisbury', en: 'Salisbury Plain' }, lat: 51.1830, lon: -1.8380, gatunek: 'lesny', kolor: 0xb6f07a,
    cecha: { pl: 'Pachnie mokrą trawą. Położony na kamieniu, kręci się powoli ku północy.', en: 'Smells of wet grass. Laid on a stone, it slowly turns to face north.' } },
  { id: 'islandia', nazwa: { pl: 'Islandia – Landmannalaugar', en: 'Iceland – Landmannalaugar' }, lat: 63.9910, lon: -19.0600, gatunek: 'ognisty', kolor: 0xff9a4a,
    cecha: { pl: 'Gorący. Pod palcami czuć bicie – równe, jak drugie serce.', en: 'Hot. Under your fingers there is a beat – steady, like a second heart.' } },
  { id: 'norwegia', nazwa: { pl: 'Norwegia – Preikestolen', en: 'Norway – Preikestolen' }, lat: 58.9860, lon: 6.1900, gatunek: 'gorski', kolor: 0xa9c8ff,
    cecha: { pl: 'Dźwięczy jak szkło, gdy wieje wiatr od morza.', en: 'It rings like glass when the wind blows from the sea.' } },
  { id: 'kapadocja', nazwa: { pl: 'Kapadocja – Göreme', en: 'Cappadocia – Göreme' }, lat: 38.6430, lon: 34.8300, gatunek: 'ognisty', kolor: 0xffc36b,
    cecha: { pl: 'W środku pływa pyłek, który zawsze opada w tę samą stronę.', en: 'A speck floats inside and always settles on the same side.' } },
  { id: 'namib', nazwa: { pl: 'Namib – Sossusvlei', en: 'Namib – Sossusvlei' }, lat: -24.7300, lon: 15.3400, gatunek: 'trujacy', kolor: 0xd88cff,
    cecha: { pl: 'Suchy jak piasek, a jednak zostawia na dłoni kroplę wody.', en: 'Dry as sand, yet it leaves a drop of water on your palm.' } },
  { id: 'kilimandzaro', nazwa: { pl: 'Kilimandżaro – brama Machame', en: 'Kilimanjaro – Machame Gate' }, lat: -3.1700, lon: 37.2400, gatunek: 'gorski', kolor: 0xe8f4ff,
    cecha: { pl: 'Lekki jak piórko. Rzucony w górę spada wolniej niż powinien.', en: 'Light as a feather. Tossed up, it falls slower than it should.' } },
  { id: 'sigiriya', nazwa: { pl: 'Sigiriya – Lwia Skała', en: 'Sigiriya – Lion Rock' }, lat: 7.9570, lon: 80.7600, gatunek: 'lesny', kolor: 0x6fe0a8,
    cecha: { pl: 'Na krawędzi wyryte znaki. Żaden uczony ich nie zna.', en: 'Signs are cut into its edge. No scholar knows them.' } },
  { id: 'halong', nazwa: { pl: 'Zatoka Ha Long', en: 'Ha Long Bay' }, lat: 20.9550, lon: 107.0500, gatunek: 'kwasowy', kolor: 0x7ff0e0,
    cecha: { pl: 'Słony w smaku. Przyłożony do ucha szumi jak muszla.', en: 'Tastes of salt. Held to your ear it hums like a shell.' } },
  { id: 'tokio', nazwa: { pl: 'Tokio – Odaiba', en: 'Tokyo – Odaiba' }, lat: 35.6270, lon: 139.7760, gatunek: 'kwasowy', kolor: 0xff8fc8,
    cecha: { pl: 'Mruga światłem, gdy w pobliżu przejeżdża pociąg.', en: 'It flickers whenever a train passes nearby.' } },
  { id: 'kings_canyon', nazwa: { pl: 'Australia – Kings Canyon', en: 'Australia – Kings Canyon' }, lat: -24.2500, lon: 131.5700, gatunek: 'ognisty', kolor: 0xff6a4a,
    cecha: { pl: 'Czerwony jak tutejsza ziemia. Cień rzuca w złą stronę.', en: 'Red as the soil here. Its shadow falls the wrong way.' } },
  { id: 'wielki_kanion', nazwa: { pl: 'Wielki Kanion', en: 'Grand Canyon' }, lat: 36.0570, lon: -112.1400, gatunek: 'ognisty', kolor: 0xffb05a,
    cecha: { pl: 'Ma warstwy jak skały kanionu. Jedna warstwa jest… nowsza.', en: 'Layered like the canyon walls. One layer is… newer.' } },
  { id: 'mojave', nazwa: { pl: 'Pustynia Mojave – Red Rock', en: 'Mojave Desert – Red Rock' }, lat: 36.1350, lon: -115.4270, gatunek: 'trujacy', kolor: 0xc9a0ff,
    cecha: { pl: 'Nuci. Cicho, tylko w nocy, zawsze tę samą melodię.', en: 'It hums. Quietly, only at night, always the same tune.' } },
  { id: 'machu_picchu', nazwa: { pl: 'Peru – szlak do Aguas Calientes', en: 'Peru – trail to Aguas Calientes' }, lat: -13.1550, lon: -72.5250, gatunek: 'gorski', kolor: 0x9affc8,
    cecha: { pl: 'Ciepły z jednej strony, zimny z drugiej. Strony się zamieniają co godzinę.', en: 'Warm on one side, cold on the other. The sides swap every hour.' } },
  { id: 'patagonia', nazwa: { pl: 'Patagonia – Torres del Paine', en: 'Patagonia – Torres del Paine' }, lat: -50.9420, lon: -73.0000, gatunek: 'gorski', kolor: 0x8ab8ff,
    cecha: { pl: 'Najcięższy ze wszystkich. Jakby chciał zostać w ziemi.', en: 'The heaviest of all. As if it wanted to stay in the ground.' } },
];

/** Tunables: smok strażnik jest silniejszy niż zwykłe smoki w terenie. */
export const ODLAMKI_SMOK = {
  /** Mnożnik siły (życie i ciosy) strażnika odłamka. */
  moc: 2.5,
  /** Od jakiej odległości od miejsca odłamka gra szuka legowiska (m). */
  szukajM: 4000,
  /** Klucz w session.flagi: odlamek:<id> = dzień zdobycia. */
  klucz: (id: string) => `odlamek:${id}`,
};

export const ODLAMKI_TEKSTY = {
  tytul: { pl: '💠 Odłamki komety', en: '💠 Comet shards' },
  zdobyty: { pl: 'Smok pada, a z jego legowiska wysuwa się świecący kryształ. Odłamek komety… choć z bliska nie wygląda jak kamień z nieba.',
    en: 'The dragon falls, and a glowing crystal slides out of its lair. A comet shard… though up close it does not look like a stone from the sky.' },
  wDzienniku: { pl: 'Smoki strzegą odłamków w odległych zakątkach świata. Zbierz je i porównaj.', en: 'Dragons guard the shards in far corners of the world. Gather them and compare.' },
  gablota: { pl: 'Gablota odłamków', en: 'Shard cabinet' },
  pusta: { pl: 'Jeszcze pusta. Mówią, że pierwszego strzeże smok w Tatrach.', en: 'Still empty. They say the first is guarded by a dragon in the Tatras.' },
  porownanie: { pl: 'Położone obok siebie, odłamki świecą mocniej. Każdy jest inny – jakby nie pochodziły z jednej komety.',
    en: 'Laid side by side, the shards glow brighter. Each is different – as if they did not come from one comet.' },
};
