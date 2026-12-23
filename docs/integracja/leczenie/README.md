# Leczenie grupowe · materiał do scalenia

Na tej gałęzi dodano wyłącznie dokumentację i samodzielny diff 38 plików. Nie ma zmiany konfiguracji klienta ani pliku src/api.ts. Nie uruchomiono migracji. Zwykłe scalenie tej gałęzi dołączy wyłącznie pliki przeglądu. Aby odtworzyć kod, użyj poprawki raz, w osobnej kopii na bazie 684f5c0ee862b94244bb97edd811f11d84eadb20.

```bash
git show origin/chatgpt/20261223-leczenie-przeglad:docs/integracja/leczenie/leczenie.patch > ../leczenie.patch
git apply --check --index ../leczenie.patch
git apply --index ../leczenie.patch
git write-tree
```

Przed integracją zachowaj obsługę wrogów wychodzących z wejścia i mierz rzeczywistą utratę HP. Przy łączeniu z podziemiami przenieś ten pomiar do uruchomWspolna, patrz rejestr. Wymaga późniejszego uzgodnienia SQL. Nie uruchamiaj go na wspólnej bazie.
