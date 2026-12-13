# Exp-lore – świat i lore: materiał wyjściowy dla autora

> Dla autora powieści. Zbiera to, co już jest w grze, oraz kierunek, który przyjęliśmy dla świata. Wszystko poza punktem 2 („Twarde zasady”) można śmiało zmieniać i rozwijać. Nazwa gry „Exp-lore” jest robocza.

## 1. O grze w kilku zdaniach

Exp-lore to gra przygodowa na telefon, pixel-art, widok z góry. Gra się na **prawdziwej mapie**: przede wszystkim Lublina z okolicami (Jastków, Garbów, Nałęczów, Motycz), do tego miasteczek przy stacjach Lubelszczyzny i dużych miast Polski. Gracz chodzi prawdziwymi ulicami, a prawdziwe budynki pełnią w grze swoje role: w kościele dostaje zlecenia, w szkole quizy, w bibliotece uczy się magii, na dworcu łapie woźnicę.

Odbiorcy to w dużej mierze **dzieci i rodziny**: domyślny poziom trudności nazywa się „Dziecięcy”, a zagadki są dopasowane do wieku. Świat ma być ciepły, zabawny i bezpieczny, ale z nutą tajemnicy i prawdziwą przygodą. Można się w nim trochę bać, ale nie ma w nim okrucieństwa.

## 2. Twarde zasady (wynikają z tego, jak działa gra)

- **Prawdziwe miejsca.** Akcja dzieje się pod prawdziwymi adresami i w prawdziwych rodzajach miejsc (dowolna świątynia, dowolna biblioteka, konkretny zamek). Nie wymyślamy ulic.
- **Brak teleportów.** Podróżuje się pieszo (bohater idzie ok. 70 km/h), konnym wozem woźnicy, pociągiem, promem, armatą miejską. Podróż trwa realny czas.
- **Porażka nie jest końcem.** Pokonany bohater budzi się w najbliższym szpitalu i traci część złota z plecaka i doświadczenia.
- **Bohater ma dom** tam, gdzie zaczął grę. Tam się leczy i trzyma skrzynię.
- **Gracze są z różnych miast.** Historia nie może wymagać przyjazdu do Lublina: każdy wątek musi dać się przeżyć w dowolnym mieście.
- **Miejsca zakazane** (biblia arkionu, poprawione przez właściciela 29.11.2026): nigdy miejsca pamięci i kaźni (Majdanek, Auschwitz i inne byłe obozy – lista w `src/content/miejscaPamieci.ts`), obiekty wojskowe, szkoły, prawdziwe szpitale jako miejsca zdarzeń. Zwykłe cmentarze **mogą** mieć misje i krypty. Świątynie i miejsca święte tylko z zewnątrz i z szacunkiem – nic się z nich nie wynosi.

## 3. Klimat świata: lekki, baśniowy steampunk

> **To dzisiejszy świat, ale technika zatrzymała się na parze, mosiądzu i gazowych latarniach.**

- **Bardzo lekko.** Para jest ozdobą i smaczkiem, a nie przemysłowym brudem: parowozy, gazowe latarnie, zegary na wieżach, mosiężne rury, sterowiec na niebie. Ludzie żyją zwyczajnie.
- **Bez laserów.** Nic nie świeci magicznym blaskiem; tajemnica świata to ciepło i drgania, a nie promienie.
- **Miecz, łuk i magia** są na porządku dziennym (właściciel: magia graczy – różdżki, „Kula ognia” – pasuje do świata).

## 4. Rdzeń lore: arkion (obowiązuje od 29.11.2026)

Pełna wersja: „Arkion Worldwide – ujednolicona biblia fabularna i specyfikacja v2” (Claude Docs). Dawny lore v1.1 (Smoczy Pakt, Wielka Wojna o Tryby, Pęknięcie Magii, Rdza Umysłu, kometa podana wprost przez maga) jest **nieaktualny**.

**Arkion (wielką literą)** to kometa, która wraca mniej więcej co 1000 lat. **arkion (małą literą)**, w dawnych księgach „ogień wieków”, to szary, ciężki minerał podobny do żelaza, który spadł przy jej pierwszym przelocie. W spoczynku lekko grzeje. Gdy kometa jest blisko, drga i oddaje więcej ciepła. Objaw zależy od tego, przez co drgania i ciepło się przenoszą: belka i półka (brzęczą garnki), mur (ciepła ściana), woda (cieplejsza studnia), skała.

**Dwa rodzaje arkionu:**
- **Złoża Pierwotne** – tam, gdzie spadł: skały, gorące źródła, jaskinie, kaldery, rafy, dna jezior. Tu mieszkają smoki i opiekunowie źródeł.
- **Bryły Wędrowne** – okruchy, które ludzie przez wieki wozili jako „wieczny ogień” szlakami kupieckimi: w murach, fundamentach, studniach, piecach, starych mechanizmach. Dlatego objawy pojawiają się w każdym starym mieście świata.

**Burze Arkionidów.** Mniej więcej raz na 150 lat Ziemia przechodzi przez smugę okruchów komety i przez kilka nocy arkion lekko drga. Stąd wpisy w starych księgach skarg w równych odstępach (np. ok. 1720 i 1870). Żaden żyjący człowiek nie pamięta poprzedniej burzy. Teraz drgania nie cichną po kilku nocach, tylko narastają.

**Stworzenia reagują na ciepło i drgania:**
- **Smoki** są głodne ciepła i rozdrażnione, a nie złe. Mieszkają w miejscach bardzo niedostępnych: przy szczytach, w jaskiniach, w lochach, głęboko w kanałach – nigdy na ulicach miasta (do 5 na kontynent, osiągalnych w paśmie odległości z biblii; lista kandydatów: `docs/lore/smoki-kandydaci.md`). Uspokaja je ciepło (otwarty odpływ, przekierowana para, stara melodia), a nie miecz. Smok wygnany z wyczerpanego złoża wędruje i pojawia się tam, gdzie go nikt nie widział.
- **Driady** żyją w drzewach nad złożami. Ciepło z ziemi budzi je w środku zimy, drzewa kwitną nie w porę, niewyspane driady są złośliwe.
- **Chochliki** uwielbiają ciepły metal: kradną drgające garnki, biją się o złom, podkradają bryły z murów. Stąd gangi.


**Krasnoludy (dodane przez właściciela 13.12.2026).** Rzemieślniczy lud żyjący obok ludzi, nie w legendzie. Najbardziej znany jest **Klan Żarowych Trybów**: kowale, mechanicy i budowniczowie pieców. Od pokoleń wiedzą, że niektóre stare kamienie „trzymają ciepło” i że maszyna z takim kamieniem w sercu chodzi bez węgla. Nazywają je po prostu **ciepłymi maszynami** (słowa „arkion” nie używają, dopóki gracz go nie pozna). Część klanu wierzy, że ciepłe maszyny dadzą im przewagę nad ludzkimi miastami, więc zbroi się z zapasów zamkniętych pod warsztatami i ogradza całe osady murem (forty osadnicze). To nie są złoczyńcy: bronią swojego, płacą mechanizmami za części, a fort po pokonaniu dowódcy na jakiś czas staje się przyjazny (handel, odpoczynek). Inne załogi fortów to ludzie: Wolne Chorągwie (drużyny wyrzutków) i Bractwo Przeprawy (pobierają opłaty przy przeprawach). W grze forty mają fikcyjne nazwy („Fort pod <miejscowość>”), nic nie sugeruje, że mieszkańcy prawdziwej wsi to bandyci.

**Zasada „gracz nie wie za dużo”.** Nikt w grze nie mówi „kometa”, zanim gracz sam tego nie odkryje (wiedza `KNOWS_COMET`); stacja i Naczelny Inżynier pojawiają się dopiero później. Mag i uczeni mówią o „dziwnym cieple i drganiach”, nie znając przyczyny.

**Ludzie Inżyniera** działają z prawdziwymi papierami i w dobrej wierze (to nie złoczyńcy z kreskówki). Główna oś (akty I–IV: Zgłoszenia, Źródło Odniesienia, Zimne Źródło, Stacja) jest opisana w biblii i będzie pisana z właścicielem quest po queście.

## 5. Co już jest w grze (fabuła, którą trzeba uwzględnić albo przepisać)

**Główna historia „Cień smoka”:**
1. Po minucie gry nad bohaterem przelatuje cień smoka z piskiem. Potwory uciekają. Bohater: *„Co to za cień? Trochę to było straszne… i ten pisk? Muszę się dowiedzieć więcej.”*
2. W szkołach, kościołach i na uczelniach można zapytać o cienie. Połowa miejsc coś wie (*„Stare księgi mówiły, że kiedyś wrócą…”*) i odsyła na uczelnię albo do ratusza.
3. **Martin**, znawca smoków i kart, mówi, że to na pewno smok, i odsyła do maga. **Luigi**, hiszpańskojęzyczny macho, poleca Martina. Obaj zapraszają do tawerny „magicownia.pl” (prawdziwe miejsce, partner gry: fani gier karcianych).
4. **Mag Albrecht** kręci się przy uczelni, nosi spiczastą czapkę. Od 5. poziomu postaci mówi, że smoki są niespokojne, bo w okolicy coś dziwnie grzeje i drga, i wskazuje leże za miastem. Przed 5. poziomem zleca próby (gang chochlików, lekcja o smokach, wypalony krąg, mikstura).
5. **Spotkanie ze smokiem**, do wyboru:
   - walka i tytuł **„Pogromca smoka”**;
   - rozmowa i tytuł **„Brat smoków”**. Smok skarży się, że skały pod jego leżem grzeją nierówno i nie może spać, i prosi o starą melodię ludzi z gór (potem smocza melodia).
6. Na tym historia się dziś kończy.

**Teksty w grze (29.11.2026, dostosowane do arkionu):** mag i jego próby mówią o dziwnym cieple i drganiach, bez komety, Paktu, Wojny o Tryby i Rdzy Umysłu; smok skarży się, że skały pod jego leżem grzeją nierówno. Ścieżka „Brat smoków” kończy się **smoczą melodią**: smok nuci nutki (widać je na pięciolinii), gracz powtarza je na fujarce. Poza Lublinem zamiast maga Albrechta czeka **Wędrowny Mędrzec** z imieniem zależnym od kraju (lista w `src/content/historia.ts`, z imionami kobiecymi na czas, gdy będzie obrazek mędrczyni). Nowe misje: „Rury na ratuszu”, „Tajemnica stacji” (Podkowa Szczęścia: +10% monet z potworów i band; zniżka −25% u woźniców na zawsze i jeden kurs gratis na dworcu Lublin Główny) i „Zmarznięty smok” u Martina (15 drewna). Na później: Tępy Miecz (potwory ×3 życia dalej niż 5 km od domu), smary u Alchemika, regiony (strefa domu 5 km ma pierwszeństwo przed regionem Wschód). Dalszy ciąg powinien się rozgałęziać według tytułu.

**Postacie stałe** (każda ma swoje miejsce w Lublinie):
- biało-czarny **pies**, który zgubił świnkę-zabawkę;
- **Siostra Margo**, zakonnica od dobrych manier;
- **Dziadek Marek i Babcia Iwonka**, od zagadek naukowych;
- **Babcia Grażynka** z Garbowa: wiejska, zbiera owoce, zna się na roślinach;
- **Luigi**, **Martin** i **Mag Albrecht**;
- **Trener Zbyszek** i **Biegaczka Ania** na boiskach;
- **woźnice** na stacjach;
- **alchemik** na stacjach benzynowych, który z owoców robi mikstury;
- **mądrale**, czyli ludzie z zagadkami z życia;
- zwykli **mieszkańcy**: witają się, idą po sprawunkach, czasem proszą o pomoc („chochliki ukradły mi…”) albo wyzywają na przyjacielski pojedynek.

**Istoty:**

| Istota | Gdzie w grze | Dziś w grze |
|---|---|---|
| Chochlik | w gangach wszędzie | psotny, złośliwy, kradnie |
| Herszt / wielki herszt | środek terenu gangu | większy goblin z hełmem i maczugą; pokonany rozbija gang |
| Driada | lasy | duch lasu, złośliwa |
| Zombie | przy wodzie | do przemyślenia w świetle arkionu |
| Szkielet | przy cmentarzach (nie w miejscach pamięci) | do przemyślenia w świetle arkionu |
| Bandyta | listy gończe policji | ludzie z przezwiskami: Mietek Łom, Zdzichu Wytrych, Czarny Kazik… |
| Smok | w historii; do 5 na kontynent w miejscach niedostępnych (w przygotowaniu) | głodny ciepła, rozdrażniony; uspokaja go ciepło |

**Rola miejsc:**
- **kościół i urząd** dają drobne zlecenia (przegoń chochliki, zanieś ciasto, przynieś grzyby na zupę dla ubogich);
- **policja** wystawia listy gończe;
- **szkoła** prowadzi quizy;
- **biblioteka** uczy magii, a jej towarzystwo naukowe tworzy atlas okolic i wysyła na wyprawy do wsi;
- **uczelnia** to siedziba maga;
- **szpital** leczy;
- **bank** prowadzi lokaty i sprzedaje diamenty;
- w **hotelu** się nocuje;
- na **stacji** czekają woźnice;
- przy **rondzie** stoi wędrowny kupiec;
- przy drogach za miastem stoją **drogowskazy**.

## 6. Rozstrzygnięcia i pytania otwarte

Rozstrzygnięte przez właściciela (29.11.2026):
- **„Cień smoka”** to cień jakiegoś obudzonego smoka (nie latającej stacji).
- **Cmentarze** mogą mieć misje i krypty (także „Czarci Wyrok”), poza miejscami pamięci jak Majdanek czy Auschwitz.
- **Magia graczy** pasuje do świata.
- **Smoki**: tylko w miejscach niedostępnych, do 5 na kontynent.
- **Krasnoludy** wchodzą do świata (13.12.2026), maszyny klanu to „ciepłe maszyny” (sekcja 4).

Otwarte:
1. Kanoniczna Dolina Wydobycia: Bieszczady czy Słowacja? Ile stacji latających?
2. Kings Canyon i Wielki Kanion (miejsca święte rdzennych ludów) na liście Złóż: wyłączyć na stałe?

## 7. Czego potrzebujemy od autora

- **Tekst o świecie** zgodny z biblią arkionu: objawy w miastach, opiekunowie źródeł, smoki, driady i chochliki, mag oraz bohater. Najlepiej z zaznaczeniem, co gracz ma odkrywać po kolei, a co zostaje tajemnicą na później.
- **Dalszy ciąg głównej historii** po spotkaniu ze smokiem, w krokach (kto, gdzie jako rodzaj miejsca, co mówi, co trzeba zrobić), osobno dla „Pogromcy smoka” i „Brata smoków”.
- **Krótkie teksty w tonie gry.** To telefon, więc dialog ma 1–3 zdania na okienko. Ciepło, z humorem, zrozumiale dla dziecka.
- Pomysły na **misje poboczne** mile widziane. Adresy i mechanikę dopasujemy sami.
