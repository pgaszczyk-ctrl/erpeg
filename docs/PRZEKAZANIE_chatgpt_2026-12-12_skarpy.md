## 12.12.2026 — TEST, Rury, śnieg i oznaczenia wrogów

- Na telefonie przy wyłączonym efekcie gór wracały grube poziomice i okrągłe głazy. Śnieg przykrywał też cienie. W MapRenderer, ziemia09, skarpy i runo rozdzieliłem statyczny rysunek terenu od ruchu kamery. Skarpy i łamane skały widać również na śniegu. Na stokach i w zagłębieniach ubyło drzew dekoracyjnych. Drzewa interaktywne i zasady ruchu zostały bez zmian.
- nmt, terrain i MapRenderer ponawiają pobieranie po błędzie i odświeżają obraz po doładowaniu wysokości. Zasięg dokładnych danych pozostał ten sam.
- Slime i KameraTerenu trzymają pasek HP, nazwę i gwiazdki razem nad wrogiem po obrocie. Cień zostaje przy stopach.
- Sprawdziłem kompilację TEST, world-identity, world-platform, browser-world-identity i rozszerzony browser-wysokosci. W Chromium sprawdziłem cztery obroty na komputerze i w rozmiarze telefonu, także ze śniegiem i bez ruchomego efektu. W zwykłej grze sprawdziłem trzy chochliki. Pozostaje ocena na fizycznym telefonie. Bez zmian w bazie i wydaniu produkcyjnym.
