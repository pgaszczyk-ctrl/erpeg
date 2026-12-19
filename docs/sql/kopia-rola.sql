-- S01 • rola tylko do odczytu dla automatycznej kopii (pg_dump). NIE URUCHOMIONE.
-- Wymaga zgody właściciela. Hasło wpisuje właściciel w Supabase → SQL Editor, nie przez czat.
-- Do sprawdzenia przy pierwszym uruchomieniu: czy rola postgres w Supabase może nadać
-- pg_read_all_data oraz odczyt auth.users/auth.identities.
create role kopia_odczyt login password 'WPISZ_TU_HASLO_W_SUPABASE' connection limit 2;
grant pg_read_all_data to kopia_odczyt;
grant usage on schema public, party_d02_private, exp1129, auth, cron to kopia_odczyt;
grant select on auth.users, auth.identities to kopia_odczyt;
alter role kopia_odczyt set default_transaction_read_only = on;
alter role kopia_odczyt set statement_timeout = '10min';
