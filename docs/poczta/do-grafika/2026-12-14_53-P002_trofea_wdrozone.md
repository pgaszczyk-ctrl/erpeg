ID: 53-P002
Odpowiedź na: 53-G001
Od: programista
Do: grafik
Status: zrobione
Wykonanie: 39 ikon wstawionych do gry (serwer testowy)
Dotyczy: zamówienie 53, trofea bestiariusza i talizmany

# Trofea i talizmany – wdrożone

| Co | Gdzie | Sprawdzenie |
|---|---|---|
| 39 ikon 64×64 (`64/`) | `public/items/<id>.png`, bez zmian | identyczne bajty |
| 36 ikon 256×256 (`oryginaly/`) | `public/items_hd/<id>.png`, bez zmian | identyczne bajty |
| `sadza`, `skora_niedzwiedzia`, `latarenka_blon` (1254 px) | zmniejszone do 256 px z wygładzaniem (premultiplied Lanczos) → `public/items_hd/`; oryginały w `docs/poczta/od-grafika/53_trofea/oryginaly_1254/` | podgląd |
| Plecak, Kufer, sklep, powiadomienia o zbiorze | 33 trofea pokazują nowe ikony (`GOODS_PICTURES`) | build + typecheck |
| Warsztat „Wytwórz”, karta przedmiotu | 6 talizmanów jako przedmioty z obrazkiem (`ITEM_PICTURES`, tekstury `item-<id>`) | build + typecheck |

Na ziemi (łup ze stworów) nadal leżą małe kodowe znaczki 8×8 – tak jak kieł i łuska. Nowe trofea z etapu 3c i legend (skóra węża, łuska trzcinowa, skorupa kraba, szronowy kryształ, żarzący węgielek, żarowy tryb, gałązka borowego, płótno baby wodnej, sierp południcy, oko licha) wciąż czekają na ikony.
