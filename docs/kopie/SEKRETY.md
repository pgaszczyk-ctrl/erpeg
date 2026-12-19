# Kopia bazy • co dodać i gdzie (wariant darmowy)

Zrób to sam, w przeglądarce, na swoim komputerze. **Żadnej z tych wartości nie wklejaj do czatu, maila ani plików w repozytorium.** Claude widzi później tylko nazwy sekretów, nie ich treść.

Potrzebne są 4 rzeczy. Całość zajmuje ok. 20–30 minut.

| Nazwa w GitHubie | Rodzaj | Co to jest |
|---|---|---|
| `KOPIA_AGE_ODBIORCA` | zmienna (Variable) | **publiczna** połowa klucza szyfrującego, zaczyna się od `age1…` |
| `SUPABASE_DB_URL` | sekret | adres połączenia z bazą, z hasłem |
| `R2_KOPIE_KEY_ID` | sekret | identyfikator klucza do prywatnego kubełka |
| `R2_KOPIE_SECRET` | sekret | tajna część tego klucza |

`R2_ACCOUNT_ID` już jest w GitHubie (używa go wysyłka mapy świata) – nie zmieniaj go.

---

## Krok 1 • Klucz szyfrujący (na Twoim komputerze)

Kopie będą zaszyfrowane. Odszyfrować je może tylko ten, kto ma **klucz prywatny** – czyli tylko Ty. GitHub i Claude dostają wyłącznie część publiczną.

1. Pobierz program **age** ze strony https://github.com/FiloSottile/age/releases (najnowsza wersja):
   - Windows: plik kończący się na `windows-amd64.zip`, rozpakuj.
   - Mac: najprościej w Terminalu `brew install age` (jeśli masz Homebrew), albo plik `darwin-arm64.tar.gz` (Mac z procesorem M) / `darwin-amd64.tar.gz`.
2. Otwórz terminal (Windows: w rozpakowanym folderze kliknij pasek adresu, wpisz `cmd`, Enter) i wpisz:
   ```
   age-keygen -o exp-lore-kopie-klucz.txt
   ```
   (na Windows: `age-keygen.exe -o exp-lore-kopie-klucz.txt`)
3. Program wypisze linię `Public key: age1…`. **To jest część publiczna** – skopiuj ją (cały ciąg od `age1`).
4. Plik `exp-lore-kopie-klucz.txt` to **klucz prywatny**. Zachowaj go w dwóch miejscach, np. w menedżerze haseł i na pendrivie w szufladzie. Bez niego żadnej kopii nie da się otworzyć. Nie wysyłaj go nikomu.

## Krok 2 • Prywatny kubełek w Cloudflare R2

1. Cloudflare → **R2 Object Storage** → **Create bucket**. Nazwa: `erpeg-kopie`. Lokalizacja: automatyczna (albo „Europe”). **Nie włączaj** dostępu publicznego ani domeny r2.dev (to inny kubełek niż publiczny `erpeg-mapy`).
2. W kubełku `erpeg-kopie` → **Settings** → **Object lifecycle rules** → **Add rule**: usuwaj obiekty starsze niż **30 dni** (wystarczy na tej skali; przy 36 MB koszt jest praktycznie zerowy).
3. R2 → **Manage API tokens** → **Create API token**:
   - uprawnienia: **Object Read & Write**,
   - zakres: **Apply to specific buckets only** → tylko `erpeg-kopie`,
   - czas ważności: bez limitu albo rok (wtedy wpisz sobie przypomnienie).
4. Po utworzeniu Cloudflare pokaże **Access Key ID** i **Secret Access Key** – tylko raz. Od razu przejdź do kroku 4 albo zapisz je tymczasowo w menedżerze haseł.

## Krok 3 • Adres połączenia z bazą

**Zalecane:** osobna rola tylko do czytania, żeby wyciek tego sekretu nie pozwalał niczego zmienić w grze. Rolę przygotuję jutro razem z Tobą (wymaga Twojej zgody, bo to zmiana w bazie, i hasła, które wpiszesz Ty). Do tego czasu **nie rób kroku 3** – zrobimy go jutro o 9:00 wspólnie.

Dla porządku, jak to będzie wyglądało:
1. Supabase → projekt **erpeg** → przycisk **Connect** (u góry) → zakładka **Session pooler** (nie „Direct connection” – GitHub nie łączy się przez IPv6).
2. Skopiujesz adres w rodzaju `postgresql://<rola>.iiffchuhrhsjjgmstypx:[HASŁO]@aws-….pooler.supabase.com:5432/postgres` i zamienisz `[HASŁO]` na hasło roli kopii.

## Krok 4 • Wpisanie do GitHuba

Repozytorium **erpeg** → **Settings** → **Secrets and variables** → **Actions**.

1. Zakładka **Variables** → **New repository variable**: nazwa `KOPIA_AGE_ODBIORCA`, wartość `age1…` z kroku 1.
2. Zakładka **Secrets** → **New repository secret**, kolejno:
   - `R2_KOPIE_KEY_ID` = Access Key ID z kroku 2,
   - `R2_KOPIE_SECRET` = Secret Access Key z kroku 2,
   - `SUPABASE_DB_URL` = adres z kroku 3 (jutro).
3. Wielkość liter w nazwach ma znaczenie – wpisz dokładnie jak wyżej.

## Czego nie robić
- Nie wklejaj klucza prywatnego, hasła ani adresu z hasłem do czatu, maila, Discorda ani do repozytorium (repo jest publiczne).
- Nie używaj kubełka `erpeg-mapy` – jest publiczny.
- Nie dawaj tokenowi R2 dostępu do wszystkich kubełków.

## Co dalej (jutro o 9:00)
Rola tylko do odczytu i `SUPABASE_DB_URL` → włączenie automatu → pierwsza kopia → próbne odtworzenie w izolowanej bazie i porównanie z dzisiejszym odciskiem → pomiar czasu. Na koniec sprawdzimy razem, że Twoim kluczem prywatnym da się otworzyć kopię.
