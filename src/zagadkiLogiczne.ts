import type { Zagadka } from './content/zagadki';

// Puzzles the game makes up for the Normal and Hardcore levels (owner, 19 Dec 2026: „na normalnym dla 12-latków
// wzwyż, bez zagadek ile to 5+3 tylko coś ciekawszego; wiedza od 4 klasy podstawówki do końca liceum, trochę
// matematyki, bez wiedzy studenckiej”). No bare sums: every number sits in a little story or a logic puzzle.
// Level 2 = grades 4–8 of primary school (12+), level 3 = secondary school. Pure and Node-safe (tests import it).
// As everywhere in the riddles, the FIRST answer is the right one – the game shuffles them.

type R = () => number;

const DNI = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
const DZIEWCZYNY = ['Ala', 'Basia', 'Celina', 'Dorota', 'Ewa', 'Franka', 'Gosia', 'Hania', 'Iga', 'Julka', 'Kasia', 'Lena', 'Maja', 'Nina', 'Ola', 'Zosia'];
const CHLOPCY = ['Adam', 'Bartek', 'Czarek', 'Damian', 'Edek', 'Filip', 'Gustaw', 'Igor', 'Janek', 'Kuba', 'Leon', 'Marek', 'Olek', 'Piotrek', 'Staś', 'Tomek'];

function narzedzia(r: R) {
  const n = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const wybierz = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const tasuj = <T>(a: T[]) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  /** Right answer first, then three different wrong ones near it (never below `min`). */
  const blisko = (v: number, rozrzut: number, min = 0, fmt: (x: number) => string = String) => {
    const s = new Set<number>([v]);
    for (let t = 0; s.size < 4 && t < 200; t++) {
      const x = v + n(-rozrzut, rozrzut);
      if (x >= min) s.add(x);
    }
    for (let x = v + 1; s.size < 4; x++) s.add(x);
    return [...s].map(fmt);
  };
  return { n, wybierz, tasuj, blisko };
}

const zl = (v: number) => `${String(v).replace('.', ',')} zł`;
const nwd = (a: number, b: number): number => (b ? nwd(b, a % b) : a);

/** One made-up puzzle for level 2 (12+) or 3 (secondary school). */
export function zadanieLogiczne(level: number, r: R): Zagadka {
  const t = narzedzia(r);
  const { n, wybierz, tasuj, blisko } = t;
  const l3 = level >= 3;
  const rodzaje: (() => Zagadka)[] = [
    // Calendar.
    () => {
      const dzis = n(0, 6);
      if (!l3) {
        const za = n(2, 3), cof = n(1, 3);
        const slowoZa = za === 2 ? 'Pojutrze' : 'Za trzy dni';
        const slowoCof = cof === 1 ? 'wczoraj' : cof === 2 ? 'przedwczoraj' : 'trzy dni temu';
        const prawda = DNI[(dzis - cof + 7) % 7];
        const zle = tasuj(DNI.filter((d) => d !== prawda)).slice(0, 3);
        return { pytanie: `${slowoZa} będzie ${DNI[(dzis + za) % 7]}. Jaki dzień był ${slowoCof}?`, odpowiedzi: [prawda, ...zle] };
      }
      const k = n(25, 400);
      const prawda = DNI[(dzis + k) % 7];
      const zle = tasuj(DNI.filter((d) => d !== prawda)).slice(0, 3);
      return { pytanie: `Dziś jest ${DNI[dzis]}. Jaki dzień tygodnia będzie za ${k} dni?`, odpowiedzi: [prawda, ...zle] };
    },
    // Who is the tallest / shortest – order from pairs.
    () => {
      const ile = l3 ? 5 : 4;
      const osoby = tasuj([...DZIEWCZYNY]).slice(0, ile); // osoby[0] = najwyższa … ostatnia = najniższa
      const pary: string[] = [];
      for (let i = 0; i < ile - 1; i++) {
        pary.push(r() < 0.5 ? `${osoby[i]} jest wyższa od ${dopelniacz(osoby[i + 1])}` : `${osoby[i + 1]} jest niższa od ${dopelniacz(osoby[i])}`);
      }
      tasuj(pary);
      const pytaj = l3 ? (r() < 0.5 ? ['druga od końca pod względem wzrostu (druga najniższa)', ile - 2] : ['druga pod względem wzrostu (druga najwyższa)', 1]) : r() < 0.5 ? ['najwyższa', 0] : ['najniższa', ile - 1];
      const prawda = osoby[pytaj[1] as number];
      const zle = tasuj(osoby.filter((o) => o !== prawda)).slice(0, 3);
      return { pytanie: `${pary.join('. ')}. Która z nich jest ${pytaj[0]}?`, odpowiedzi: [prawda, ...zle] };
    },
    // Ages.
    () => {
      if (!l3) {
        const mlodszy = n(5, 14), roznica = n(2, 7);
        const imie = wybierz(DZIEWCZYNY), brat = wybierz(CHLOPCY);
        return { pytanie: `${imie} jest o ${roznica} ${roznica < 5 ? 'lata' : 'lat'} starsza od ${dopelniacz(brat)}. Razem mają ${2 * mlodszy + roznica} lat. Ile lat ma ${imie}?`, odpowiedzi: blisko(mlodszy + roznica, 4, 1) };
      }
      // Father k times older now, m times older in x years.
      for (let p = 0; p < 50; p++) {
        const syn = n(4, 14), k = n(3, 6), m = n(2, k - 1), ojciec = syn * k;
        const x = (ojciec - m * syn) / (m - 1);
        if (Number.isInteger(x) && x > 0 && x <= 30 && ojciec <= 60) {
          const imie = wybierz(CHLOPCY);
          return { pytanie: `${imie} ma ${syn} lat, a jego tata jest ${k} razy starszy. Za ile lat tata będzie ${m === 2 ? 'dwa' : m === 3 ? 'trzy' : m} razy starszy od ${dopelniacz(imie)}?`, odpowiedzi: blisko(x, 5, 1) };
        }
      }
      return rownanie();
    },
    // Shop: a discount, or a rise and a fall by the same percent.
    () => {
      if (!l3) {
        const p = wybierz([10, 20, 25, 30, 50]), cena = n(4, 30) * 20;
        const rzecz = wybierz(['Kurtka', 'Plecak', 'Rower', 'Gra planszowa', 'Para butów', 'Hulajnoga']);
        return { pytanie: `${rzecz} kosztuje ${zl(cena)}. W promocji jest o ${p}% taniej. Ile trzeba zapłacić?`, odpowiedzi: blisko(cena - (cena * p) / 100, 30, 1, zl) };
      }
      const p = wybierz([10, 20, 30, 40, 50]);
      const spadek = (p * p) / 100;
      return {
        pytanie: `Sklep podniósł cenę lampy o ${p}%, a tydzień później obniżył nową cenę o ${p}%. Jak zmieniła się cena w porównaniu z pierwotną?`,
        odpowiedzi: [`Spadła o ${String(spadek).replace('.', ',')}%`, 'Nie zmieniła się', `Wzrosła o ${String(spadek).replace('.', ',')}%`, `Spadła o ${p}%`],
      };
    },
    // Travel time.
    () => {
      if (!l3) {
        const h = n(6, 15), m = n(0, 11) * 5, dh = n(1, 4), dm = n(1, 11) * 5;
        const fmt = (x: number) => `${Math.floor(x / 60) % 24}:${String(x % 60).padStart(2, '0')}`;
        const start = h * 60 + m, koniec = start + dh * 60 + dm;
        const zle = new Set<string>();
        while (zle.size < 3) {
          const w = fmt(koniec + wybierz([-60, 60, -10, 10, -55, 55, 50, -50, 100]));
          if (w !== fmt(koniec)) zle.add(w);
        }
        return { pytanie: `Pociąg odjechał o ${fmt(start)} i jechał ${dh} h ${dm} min. O której dojechał?`, odpowiedzi: [fmt(koniec), ...zle] };
      }
      const v1 = n(6, 12) * 10, v2 = n(4, 10) * 10, godz = wybierz([0.5, 1, 1.5, 2, 3]);
      const d = (v1 + v2) * godz;
      const min = godz * 60;
      const fmt = (x: number) => (x >= 60 ? `${Math.floor(x / 60)} h${x % 60 ? ` ${x % 60} min` : ''}` : `${x} min`);
      const zle = [...new Set([min / 2, min * 2, min + 30, min - 15, min + 60, min * 1.5].filter((x) => x > 0 && x !== min && Number.isInteger(x)))].slice(0, 3);
      return { pytanie: `Dwa pociągi wyjeżdżają naraz z miast odległych o ${d} km i jadą naprzeciw siebie: jeden ${v1} km/h, drugi ${v2} km/h. Po jakim czasie się miną?`, odpowiedzi: [fmt(min), ...zle.map(fmt)] };
    },
    // Handshakes.
    () => {
      const k = l3 ? n(10, 25) : n(5, 9);
      return { pytanie: `Na spotkaniu jest ${k} osób i każdy wita się z każdym jednym uściskiem dłoni. Ile będzie wszystkich uścisków?`, odpowiedzi: blisko((k * (k - 1)) / 2, l3 ? 40 : 8, 1) };
    },
    // Think of a number.
    () => rownanie(),
    // Clock hands.
    () => {
      if (!l3) {
        const h = n(1, 6);
        return { pytanie: `Jaki kąt tworzą wskazówki zegara dokładnie o ${h}:00?`, odpowiedzi: blisko(h, 2, 0, (x) => `${x * 30}°`) };
      }
      const h = n(1, 11);
      const kat = Math.abs(30 * h + 15 - 180);
      const kat2 = Math.min(kat, 360 - kat);
      return { pytanie: `Jaki kąt (mniejszy) tworzą wskazówki zegara o ${h}:30? Pamiętaj, że wskazówka godzinowa też się przesuwa.`, odpowiedzi: blisko(kat2 / 15, 3, 0, (x) => `${x * 15}°`) };
    },
    // Map scale (level 2) / probability (level 3).
    () => {
      if (!l3) {
        const skala = wybierz([10000, 25000, 50000, 100000]), cm = n(2, 12);
        const km = (skala * cm) / 100000;
        const fmt = (x: number) => (x < 1 ? `${Math.round(x * 1000)} m` : `${String(x).replace('.', ',')} km`);
        const zle = [km * 10, km / 10, km * 2].filter((x) => x !== km);
        return { pytanie: `Na mapie w skali 1:${skala.toLocaleString('pl-PL')} dwie wieże dzieli ${cm} cm. Ile to w terenie?`, odpowiedzi: [fmt(km), ...zle.map(fmt)] };
      }
      const cz = n(1, 7), ni = n(2, 9), suma = cz + ni, g = nwd(cz, suma);
      const ulamek = (a: number, b: number) => { const k = nwd(a, b); return `${a / k}/${b / k}`; };
      const zle = [...new Set([ulamek(ni, suma), ulamek(cz, ni), `1/${suma}`].filter((x) => x !== ulamek(cz, suma)))];
      while (zle.length < 3) zle.push(`${cz + zle.length}/${suma + 1}`);
      return { pytanie: `W woreczku jest ${cz} czerwonych i ${ni} niebieskich kulek. Losujesz jedną na ślepo. Jakie jest prawdopodobieństwo, że będzie czerwona?`, odpowiedzi: [`${cz / g}/${suma / g}`, ...zle.slice(0, 3)] };
    },
    // School average.
    () => {
      const oceny = [n(2, 5), n(3, 5), n(2, 5)];
      const cel = l3 ? 4.5 : 4;
      const brak = Math.round(cel * 4 - oceny.reduce((a, b) => a + b, 0));
      if (brak < 1 || brak > 6) return rownanie();
      return { pytanie: `${wybierz(DZIEWCZYNY)} ma ze sprawdzianów oceny ${oceny.join(', ')}. Jaką ocenę musi dostać z czwartego, żeby średnia wyszła dokładnie ${String(cel).replace('.', ',')}?`, odpowiedzi: [String(brak), ...tasuj([1, 2, 3, 4, 5, 6].filter((x) => x !== brak)).slice(0, 2).map(String), 'Nie da się'] };
    },
  ];

  function rownanie(): Zagadka {
    const x = n(l3 ? 6 : 3, l3 ? 25 : 15), a = n(2, l3 ? 9 : 5), b = n(1, 30);
    if (l3 && r() < 0.5) {
      const c = a * (x - b);
      if (x > b) return { pytanie: `Myślę o liczbie. Odejmuję od niej ${b}, wynik mnożę przez ${a} i dostaję ${c}. O jakiej liczbie myślę?`, odpowiedzi: blisko(x, 6, 1) };
    }
    return { pytanie: `Myślę o liczbie. Mnożę ją przez ${a}, dodaję ${b} i wychodzi ${a * x + b}. O jakiej liczbie myślę?`, odpowiedzi: blisko(x, 5, 1) };
  }

  return wybierz(rodzaje)();
}

/** „od Ali”, „od Basi”, „od Tomka” – the genitive of a few first names, good enough for our lists. */
function dopelniacz(imie: string) {
  if (imie.endsWith('ia')) return imie.slice(0, -1) + 'i';
  if (imie.endsWith('ja')) return imie.slice(0, -2) + 'i';
  if (/[gk]a$/.test(imie)) return imie.slice(0, -1) + 'i';
  if (imie.endsWith('la')) return imie.slice(0, -1) + 'i';
  if (imie.endsWith('a')) return imie.slice(0, -1) + 'y';
  if (imie.endsWith('ek')) return imie.slice(0, -2) + 'ka';
  if (imie === 'Staś') return 'Stasia';
  return imie + 'a';
}

/**
 * A bare sum („Ile to jest 15 × 4?”, „Ile wynosi 45% z 120?”) – not asked from Normal up. Questions that merely
 * start like that but ask about something (pole kwadratu, suma kątów) stay.
 */
export function golyRachunek(pytanie: string) {
  return /^\s*(ile to jest|ile wynosi|oblicz)[:\s]+[−\-+(]?\d/i.test(pytanie);
}
