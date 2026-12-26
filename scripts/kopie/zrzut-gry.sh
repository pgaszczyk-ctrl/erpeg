#!/usr/bin/env bash
# S01 • Eksportuj dokładnie te schematy, które sprawdza odcisk. auth ma osobną kopię.
set -euo pipefail
umask 077
tu=$(cd "$(dirname "$0")" && pwd)
bin=${PG_BIN:-/usr/lib/postgresql/17/bin}
# Nazwy w -n są wzorcami pg_dump. Odrzuć nietypowe nazwy przed podziałem po wierszach.
lista=$("$bin/psql" -X -qAt -v ON_ERROR_STOP=1 -d "$DB" -f "$tu/obiekty.sql" -c "
  select case when nazwa collate \"C\" ~ '^[a-z_][a-z0-9_]*$' then nazwa else '!' end
    from kopia_obiekty where rodzaj = 'schemat' order by 1" -c rollback)
opcje=()
while IFS= read -r nazwa; do
  [[ "$nazwa" =~ ^[a-z_][a-z0-9_]*$ ]] || { echo 'S01: brak poprawnej listy schematów' >&2; exit 1; }
  opcje+=(-n "$nazwa")
done <<< "$lista"
"$bin/pg_dump" -d "$DB" -Fc --strict-names "${opcje[@]}" -f "$1"
