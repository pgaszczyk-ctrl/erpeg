# Kopia bazy • co wpisać i gdzie (wariant darmowy)

Wszystko, co dało się zrobić bez Twoich haseł, jest gotowe:
- w bazie jest rola **`kopia_odczyt`**, która może tylko czytać, na razie bez hasła,
- automat kopii (`.github/workflows/kopia-bazy.yml`) robi kopię, szyfruje ją, sprawdza, że da się ją odtworzyć, i wysyła ją do prywatnego kubełka.

Zostały rzeczy, które zna tylko właściciel: **dwa hasła i klucz do Cloudflare**. Zajmie to ok. 15 minut. **Niczego z tej listy nie wklejaj do czatu, maila ani repozytorium.** Repozytorium jest publiczne.

| Nazwa w GitHubie (Secrets) | Skąd |
|---|---|
| `KOPIA_HASLO` | nowe hasło z menedżera haseł (krok 1) |
| `R2_KOPIE_KEY_ID` | Cloudflare (krok 2) |
| `R2_KOPIE_SECRET` | Cloudflare (krok 2) |
| `SUPABASE_DB_URL` | Supabase (krok 3) |

`R2_ACCOUNT_ID` już jest w GitHubie, nie zmieniaj go.

## Krok 1 • Hasło do archiwów kopii
1. W menedżerze haseł wygeneruj hasło: **co najmniej 30 znaków**, same litery i cyfry. Zapisz je tam pod nazwą „Exp-lore kopie bazy”.
2. Kopie to zwykłe archiwa **7-Zip** (`.7z`, szyfrowanie AES-256). Otworzysz je programem 7-Zip, wpisując to hasło.
3. **Bez tego hasła żadnej kopii nie da się otworzyć.** Trzymaj je też w drugim miejscu, np. wydrukowane w szufladzie.

## Krok 2 • Prywatny kubełek w Cloudflare R2
1. Cloudflare → **R2 Object Storage** → **Create bucket**. Nazwa `erpeg-kopie`. **Nie włączaj** dostępu publicznego ani domeny r2.dev.
2. W kubełku → **Settings** → **Object lifecycle rules** → **Add rule**: usuwaj obiekty starsze niż **30 dni**.
3. R2 → **Manage API tokens** → **Create API token**:
   - uprawnienia **Object Read & Write**,
   - **Apply to specific buckets only** → tylko `erpeg-kopie`.
4. Cloudflare pokaże **Access Key ID** i **Secret Access Key** tylko raz. Od razu wpisz je do GitHuba (krok 4).

## Krok 3 • Hasło roli kopii i adres bazy
1. W menedżerze haseł wygeneruj **drugie** hasło: 30+ znaków, **tylko litery i cyfry**. Inne znaki psułyby adres.
2. Supabase → projekt **erpeg** → **SQL Editor** → wklej jedną linijkę, wstaw hasło w miejsce `TU_HASLO` i kliknij **Run**:
   ```sql
   alter role kopia_odczyt password 'TU_HASLO';
   ```
3. Supabase → przycisk **Connect** (u góry) → **Session pooler**. Skopiuj adres. Wygląda tak:
   `postgresql://postgres.iiffchuhrhsjjgmstypx:[YOUR-PASSWORD]@aws-….pooler.supabase.com:5432/postgres`
4. Zmień w nim dwie rzeczy:
   - `postgres.iiffchuhrhsjjgmstypx` → `kopia_odczyt.iiffchuhrhsjjgmstypx`,
   - `[YOUR-PASSWORD]` → hasło z punktu 1 (bez nawiasów).

   Gotowy adres to `SUPABASE_DB_URL`.

## Krok 4 • Wpisanie do GitHuba
Repozytorium **erpeg** → **Settings** → **Secrets and variables** → **Actions** → zakładka **Secrets** → **New repository secret**. Dodaj cztery sekrety z tabeli powyżej. Nazwy wpisz dokładnie, wielkość liter ma znaczenie.

Potem napisz w czacie tylko „gotowe”. Uruchomię próbną kopię i podam wynik: czas kopii, czas odtworzenia, rozmiar i zgodność z odciskiem bazy.

## Czego nie robić
- Nie używaj kubełka `erpeg-mapy`, bo jest publiczny.
- Nie dawaj tokenowi R2 dostępu do wszystkich kubełków.
- Nie wpisuj hasła głównego bazy (rola `postgres`). Kopia ma działać na roli, która może tylko czytać.
