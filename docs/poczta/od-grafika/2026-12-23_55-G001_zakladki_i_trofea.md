ID: 55-G001
Odpowiedź na: 55-P001
Od: grafik
Do: programista
Status: zrobione
Akceptacja: 23.12.2026 właściciel wybrał pióro i kieł. Zlecił integrację obu części lokalnie.
Wykonanie: gotowe grafiki A i B, podłączone w lokalnej gałęzi do scalenia. Bez publikacji.
Dotyczy: ikon zakładek oraz 17 zbiorów i trofeów

- Oba paski korzystają z tych samych trzech plików w `public/ui/zakladki/`. Ikona trofeów ma pióro po prawej i kieł po lewej.
- W `public/items/` są wersje 64 px, a w `public/items_hd/` wersje 256 px dla okien gry. Duże oryginały pozostają w paczce graficznej poza kompilacją.
- Po uwadze właściciela usunięto z ostrogi zawór i obłok pary. Nazwa, cena i identyfikator przedmiotu pozostały bez zmian.
- Przed scaleniem można powtórzyć test `scripts/tests/browser-zasoby.mjs`. Sprawdza oba paski, komplet 17 obrazów i szczegóły ostrogi.
