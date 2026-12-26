#!/usr/bin/env bash
# EXP-LORE S01 • próba kopii i odtworzenia na DANYCH SYNTETYCZNYCH (lokalnie, bez sieci).
# Sprawdza cały łańcuch: kopia logiczna → szyfrowanie age → odszyfrowanie → odtworzenie
# do osobnego klastra → porządki → odcisk schematu → kontrolne postacie i wypłaty.
# Dodatkowo kopia fizyczna (pg_basebackup), która pokazuje, że stan drużyn (UNLOGGED) nie wraca.
# NIE łączy się z Supabase. Wynik: PASS / FAIL + zmierzone czasy.
set -euo pipefail
TU=$(cd "$(dirname "$0")" && pwd)
BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
PRAC=$(mktemp -d /tmp/exp-kopia.XXXXXX); chmod 755 "$PRAC"
JA=(); [ "$(id -u)" = 0 ] && JA=(runuser -u postgres --) && chown postgres "$PRAC"
pg() { "${JA[@]}" "$@"; }
sprzataj() { for k in A B C; do [ -d "$PRAC/$k" ] && pg "$BIN/pg_ctl" -D "$PRAC/$k" -m immediate stop >/dev/null 2>&1 || true; done; rm -rf "$PRAC"; }
trap sprzataj EXIT
start() { pg "$BIN/pg_ctl" -D "$PRAC/$1" -o "-p $2 -k $PRAC -c listen_addresses=''" -l "$PRAC/$1.log" -w start >/dev/null; }
sql() { local port=$1; shift; pg "$BIN/psql" -X -q -v ON_ERROR_STOP=1 -h "$PRAC" -p "$port" -d gra "$@"; }
ms() { date +%s%3N; }

pg "$BIN/initdb" -D "$PRAC/A" -A trust -U postgres >/dev/null
start A 55431
pg "$BIN/createdb" -h "$PRAC" -p 55431 gra
sql 55431 -f "$TU/syntetyczna-baza.sql" >/dev/null
sql 55431 -c "select pg_switch_wal()" >/dev/null   # unlogged: dane drużyn tylko w pamięci/plikach

# Regresja S01: eksport gry ma objąć również nowy schemat, bez schematów Supabase.
sql 55431 -c 'create schema nowy_s01; create table nowy_s01.proba(id int);'
pg env PG_BIN="$BIN" DB="host=$PRAC port=55431 dbname=gra" bash "$TU/zrzut-gry.sh" "$PRAC/gra.dump"
pg "$BIN/pg_restore" -l "$PRAC/gra.dump" > "$PRAC/lista.txt"
grep -q ' TABLE DATA nowy_s01 proba ' "$PRAC/lista.txt"
if grep -Eq ' SCHEMA - (auth|cron|extensions) ' "$PRAC/lista.txt"; then
  echo "FAIL: zrzut gry zawiera schemat techniczny"; exit 1
fi

# Odcisk źródła (bez porządków) – do porównania schematu.
sql 55431 -At -F' ' -f "$TU/odcisk.sql" > "$PRAC/odcisk-A.txt"

# 1) Kopia logiczna + szyfrowanie kluczem jednorazowym (w produkcji: klucz publiczny właściciela).
T0=$(ms)
pg "$BIN/pg_dump" -h "$PRAC" -p 55431 -d gra -Fc -f "$PRAC/kopia.dump"
age-keygen -o "$PRAC/klucz.txt" 2>/dev/null
age -r "$(grep -o 'age1[0-9a-z]*' "$PRAC/klucz.txt")" -o "$PRAC/kopia.dump.age" "$PRAC/kopia.dump"
rm "$PRAC/kopia.dump"
T1=$(ms)

# 2) Odtworzenie do OSOBNEGO klastra B (inny port, inny katalog).
age -d -i "$PRAC/klucz.txt" -o "$PRAC/odtw.dump" "$PRAC/kopia.dump.age"; chown postgres "$PRAC/odtw.dump" 2>/dev/null || true
pg "$BIN/initdb" -D "$PRAC/B" -A trust -U postgres >/dev/null
start B 55432
pg "$BIN/psql" -X -q -h "$PRAC" -p 55432 -d postgres -c "create role anon nologin; create role authenticated nologin" >/dev/null
pg "$BIN/createdb" -h "$PRAC" -p 55432 gra
pg "$BIN/pg_restore" -h "$PRAC" -p 55432 -d gra --exit-on-error "$PRAC/odtw.dump"
T2=$(ms)

# 3) Bezpiecznik porządków: bez oznaczenia celu musi odmówić.
if sql 55432 -f "$TU/po-odtworzeniu.sql" >/dev/null 2>&1; then echo "FAIL: porządki ruszyły bez oznaczenia celu"; exit 1; fi
sql 55432 -c "set exp.cel = 'kopia-robocza'" -f "$TU/po-odtworzeniu.sql" >/dev/null 2>&1 || \
  { PGOPTIONS="-c exp.cel=kopia-robocza" sql 55432 -f "$TU/po-odtworzeniu.sql" >/dev/null; }
T3=$(ms)

# 4) Odcisk schematu B == A (co do bajtu; liczności osobno).
sql 55432 -At -F' ' -f "$TU/odcisk.sql" > "$PRAC/odcisk-B.txt"
if ! diff <(grep -v '^wiersze' "$PRAC/odcisk-A.txt") <(grep -v '^wiersze' "$PRAC/odcisk-B.txt") >/dev/null; then
  echo "FAIL: schemat po odtworzeniu różni się"; for p in 55431 55432; do sql $p -At -F" " -f "$TU/odcisk-szczegoly.sql" > "$PRAC/szcz-$p.txt"; done; diff "$PRAC/szcz-55431.txt" "$PRAC/szcz-55432.txt" | grep -v "^. wiersze" || true; exit 1; fi

# 5) Kontrolne postacie, sesje, zapis, wypłaty.
if ! wynik=$(sql 55432 -f "$TU/sprawdz-kontrolne.sql" 2>&1); then echo "FAIL: kontrola danych"; echo "$wynik"; exit 1; fi
echo "$wynik" | grep -o 'PASS:.*' 
T4=$(ms)

# 6) Kopia fizyczna (odpowiednik kopii Supabase Pro): stan drużyn UNLOGGED nie wraca.
pg "$BIN/pg_basebackup" -h "$PRAC" -p 55431 -D "$PRAC/C" -X stream >/dev/null
rm -f "$PRAC/C/postmaster.pid"; start C 55433
n=$(sql 55433 -At -c "select (select count(*) from party_d02_private.rooms)||'/'||(select count(*) from players)||'/'||(select count(*) from party_d02_private.combat_receipt)")
[ "$n" = "0/5/1" ] || { echo "FAIL: kopia fizyczna: pokoje/postacie/wypłaty = $n (oczekiwano 0/5/1)"; exit 1; }

echo "PASS: kopia syntetyczna odtworzona; schemat zgodny ($(grep SCHEMAT_RAZEM "$PRAC/odcisk-B.txt" | cut -d' ' -f2) obiektów)"
echo "Czasy [ms]: kopia+szyfrowanie=$((T1-T0)) odtworzenie=$((T2-T1)) porządki=$((T3-T2)) kontrola=$((T4-T3)) razem=$((T4-T0))"
echo "Kopia fizyczna: pokoje drużyn po odtworzeniu = 0 (UNLOGGED), postacie 5, wypłaty 1"
