-- S01 • rola tylko do odczytu dla automatycznej kopii (pg_dump).
-- URUCHOMIONE na bazie erpeg 20.12.2026 za zgodą właściciela, BEZ hasła (rola nie może się
-- jeszcze zalogować). Hasło ustawia wyłącznie właściciel w Supabase → SQL Editor:
--   alter role kopia_odczyt password '<hasło z menedżera haseł>';
-- bypassrls: pg_dump odmawia kopii tabel z RLS bez tego prawa (wszystkie tabele gry mają RLS).
-- pg_read_all_data daje SELECT na wszystkich tabelach i USAGE na schematach (także auth).
create role kopia_odczyt login bypassrls connection limit 2;
grant pg_read_all_data to kopia_odczyt;
alter role kopia_odczyt set default_transaction_read_only = on;
alter role kopia_odczyt set statement_timeout = '10min';
comment on role kopia_odczyt is 'Exp-lore: automatyczna kopia (pg_dump), tylko odczyt. Haslo ustawia wlasciciel.';
-- Usunięcie (gdyby kopia przestała być potrzebna):
--   drop role kopia_odczyt;
