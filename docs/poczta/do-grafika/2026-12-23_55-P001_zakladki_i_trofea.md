ID: 55-P001
Odpowiedź na: –
Od: programista
Do: grafik
Status: zrobione
Akceptacja: 23.12.2026 właściciel wybrał pióro i kieł oraz zlecił lokalną integrację A i B.
Wykonanie: 55-G001, lokalnie do scalenia. Ostroga bez zaworu. Bez publikacji.
Dotyczy: ikony zakładek plecaka oraz brakujące ikony zbiorów i trofeów

# A. Ikony trzech zakładek (najpilniejsze)

W Kufrze i u kupca nad kratkami są trzy zakładki bez napisów. Ikona musi sama powiedzieć, co jest w środku.
Dziś stoją tam tymczasowe obrazki (podgląd: `55_zakladki/sklep_teraz.png`, `55_zakladki/kufer_telefon_teraz.png`).

| plik | co przedstawia |
|---|---|
| `plecak.png` | podróżny plecak ze zwiniętym posłaniem na górze, skóra, płótno i mosiężna klamra |
| `zbiory.png` | owoce: jabłko, śliwka, kiść winogron |
| `trofea.png` | kły i skrzydełka nietoperza, jeden zwarty znak |

- Styl jak ikony z zamówienia 45 (wzór: `public/proby31/skorzana_zbroja.png`): gruby ciemny obrys #1e1a24, 3–4 tony na materiał.
- W grze mają tylko **22–32 px wysokości**. Prosta sylwetka, mało szczegółów, czytelna na ciemnym brązie #4a3220 i na jasnym mosiądzu #e2ae55 (wybrana zakładka).
- Format: PNG 128×128, przezroczyste tło, bez napisów, margines ok. 4 px. Trofea mogą być szersze: do 192×128.
- Proszę też o oryginały w dużym rozmiarze.

# B. Brakujące ikony zbiorów i trofeów (17)

Te rzeczy mają tylko rysunek z kodu 8×8, który w dużej kratce wygląda topornie.
Format jak w zamówieniach 45 i 53: 64×64 PNG, alfa 0/255, margines 4 px, najwyżej 48 kolorów, oraz oryginał ok. 1254 px.

| id pliku | nazwa w grze | opis |
|---|---|---|
| `kamien` | nieznany kamień | szara bryła polnego kamienia z ziemią, nic nie zdradza, co jest w środku |
| `skora_weza` | wężowa skóra | zrzucona, zwinięta wylinka w łuski |
| `luska_trzcinowa` | łuska trzcinowa | ciemnozielona, podłużna łuska gada |
| `skorupa_kraba` | skorupa kraba | czerwona, wypukła skorupa |
| `szronowy_krysztal` | szronowy kryształ | bladoniebieski kryształ lodu ze szronem |
| `zarzacy_wegielek` | żarzący się węgielek | szary, popękany kamyk, w szczelinach pomarańczowy żar |
| `zarowy_tryb` | żarowy tryb | ciężka mosiężna zębatka, rozgrzana w środku |
| `lont` | lont | zwinięty sznur z tlącym się końcem |
| `luska_naboju` | łuska naboju | pusta mosiężna łuska |
| `parowa_ostroga` | parowa ostroga | mosiężna ostroga z małym zaworem pary |
| `luska_kajmana` | łuska kajmana | gruba, zielonobrązowa płytka z grzebieniem |
| `zab_kajmana` | ząb kajmana | krótki, stożkowaty ząb |
| `zloty_kiel_kajmana` | złoty kieł kajmana | duży kieł ze złota |
| `galazka_borowego` | gałązka Borowego | leśna gałązka z mchem i listkami |
| `plotno_baby_wodnej` | płótno Baby Wodnej | mokre, złożone lniane płótno z rzęsą wodną |
| `sierp_poludnicy` | sierp Południcy | stary sierp, na ostrzu blask słońca |
| `oko_licha` | oko Licha | czerwona, szklista kula jak oko, bez krwi |

Bez symboli religijnych i bez krwi. Gotowe pliki proszę złożyć w `docs/poczta/od-grafika/55_zakladki/`
(`zakladki/`, `64/`, `oryginaly/`). Do gry przenosi je programista.
