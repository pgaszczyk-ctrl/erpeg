# Ruch na ulicy: piesi, rowery, hulajnogi i wozy · Claude

| | |
|---|---|
| Gałąź | `claude/sleepy-heisenberg-b4lbmn` |
| SHA kodu | `7c7de394b9ac1bfcdd4e5c8825c8a7f53738a50d` |
| Baza i wspólny przodek | `4cecadda98cf103095ddd2cbb55b11352e4b8f75` (1.155; 0 za bazą) |
| **Stan** | **GOTOWE DO SCALENIA.** Właściciel: „nie wdrażaj, zostaw do scalenia czatowi GPT”. Nic nie wydano |

## Dla gracza
- Nikt nie pojawia się ani nie znika w kadrze. Wszyscy wchodzą zza krawędzi ekranu, a zza rogu i za róg przechodzą łagodnie (0,45 s).
- Rowerzyści jadą swoją drogą dalej, z ulicy na ulicę. Znikają po 200–600 m, tylko poza kadrem. Śledzeni jadą bez limitu.
- Jadących jest średnio 1,5 naraz zamiast 3. Co czwarty jedzie hulajnogą parową.
- Piesi idą dalej w kolejną ulicę. W ślepym końcu czekają jak na kogoś (postój, parę kroków w tył i w przód) i dopiero wracają. Odwracanie trwa do pół sekundy.
- Po zmroku ludzie w kadrze po kolei podchodzą do domu (do 45 m) i przez sekundę rozpływają się w mgiełce.
- Jadący wóz dostaje dalszą drogę, dopóki jest w pobliżu gracza.

## Technicznie
- Nowe: `src/content/ruchUlicy.ts` (wszystkie liczby), `src/ulica/trasa.ts` (droga dokładana przed jadącym, pamięta tylko ok. 40 px za nim), `spacer.ts`, `kadr.ts`, `mgielka.ts`.
- Przebudowane: `src/pojazdy/rowerzysci.ts`, `src/scenes/Karawany.ts` (`przedluz`), `src/scenes/Townsfolk.ts`, `src/chibi/LudzieChibi.ts`. Drobne: `FixedNpcs.ts`, `Npcs.ts`, `obrazy.ts`, `atlasPozy.ts`, `GameScene.ts` (jeden parametr i import).
- Bez nazw miast, krajów i identyfikatorów OSM. Losowanie mieszkańców bez zmian: te same osoby, imiona i miejsca startu co w 1.155.
- Atlas postaci trzeba przebudować (`npm run build` robi to sam, ok. 2 min): pozy hulajnogistów, +53 kB obrazka i +6 kB JSON.

## Zależności i konflikty
- Bez zależności. Próbne `git merge-tree` z `claude/wizardly-cerf-6zfu38` (mosty), `claude/great-archimedes-kais5l` i `claude/confident-archimedes-3fjlok`: bez konfliktów (24.12.2026).
- Po scaleniu z mostami warto powtórzyć `ruch-ulicy.mjs`: zmieniają `CityMap.isBlocked`.

## SQL, zapisy, multiplayer
- Bez SQL i zmian zapisu. Powrót do 1.155 jest bezpieczny.
- Ruch uliczny jest lokalny, jak dotąd. Dwóch graczy widzi innych rowerzystów i inne kroki przechodniów.

## Testy z 24.12.2026 (Node 22.24)
| Polecenie | Wynik |
|---|---|
| `tsc --noEmit`, `vite build` zwykły i z `VITE_TEST=1`, `chibi-atlas.mjs` | OK |
| `ruch-ulicy.mjs` (nowy): Lublin, Berlin, Singapur | PASS. Bez skoków i nagłych obrotów. Śledzony rowerzysta w Lublinie przejechał 20 km |
| `pojazdy.mjs` (testy NPC przepisane na nową jazdę), `stacje-koszt.mjs`, `sektory.mjs`, `world-identity.mjs`, `brod.mjs` | PASS |
| `browser-ruch-ulicy.mjs` (nowy, sprawdza każdą klatkę): Lublin 1280×720, Berlin 1280×720, 844×390 i 390×844, Singapur 844×390 | PASS, 0 błędów |
| Ten sam test na czystym 1.155, Berlin, 30 s | 8 błędów: wyskoki, znikanie i obroty pieszych i rowerów |
| Ten sam test, `WOZ=1`, Berlin | PASS. Wóz śledzony 25 s jechał bez przerwy |
| Koszt na klatkę (ludzie, rowery, wozy, obrazy razem), Berlin, 2 próby na przemian | 1.155: 1,48 i 1,80 ms. Po zmianie: 1,41 i 1,78 ms |

Przeglądarka działała bez karty graficznej (ok. 15–45 kl./s), telefon tylko emulowany.

## Ograniczenia i uwagi
- **Wóz nie przejedzie 100 km bez przerwy.** Staje przed wiaduktem lub mostem z osobnym poziomem, przed zabudową i na zbyt ciasnym zakręcie. Czeka tam, aż gracz odejdzie, i nie znika w kadrze. W próbach przejeżdżał 180–1460 m w Lublinie, 140–730 m w Berlinie, 200–420 m w Singapurze. Dalej wymaga rysowania wozu na poziomach mostów.
- `ucieczka-chochliki.mjs` pada na mapie Lublina (23 zamiast 24) tak samo w czystym 1.155. Części o rowerach przechodzą. Zgłaszane już przy mostach.
- Ruch prawostronny wszędzie, także w krajach z lewostronnym.
- Nie sprawdzono: fizyczny telefon, drużyna, świt (powrót ludzi na ulicę) w przeglądarce.
