import { tx } from '../i18n';

// ============================================================================
//  KAMIEŃ TELEPORTACJI – przedmiot TESTOWY (właściciel, 23 XII 2026)
//  Leży w plecaku; „Użyj” pyta o współrzędne (jak skopiowane z Google) i przenosi
//  w najbliższe miejsce, gdzie da się stanąć. Kto może go mieć, mówi serwer
//  (docs/sql/kamien_teleportacji.sql). Po testach: usuń wiersze z tabeli (kamień gaśnie
//  od razu, bez wydania), potem ten plik, src/teleport.ts i wpis w przedmioty.ts.
// ============================================================================
export const KAMIEN = 'kamien_teleportacji';

export const KAMIEN_TEKSTY = {
  get uzyj() { return tx('🌀 Użyj', '🌀 Use'); },
  get okno() { return tx('🌀 Kamień teleportacji', '🌀 Teleport stone'); },
  get pytanie() { return tx('Wklej szerokość i długość geograficzną skopiowaną z Map Google, np. 51.2477, 22.5678.', 'Paste the latitude and longitude copied from Google Maps, e.g. 51.2477, 22.5678.'); },
  get zle() { return tx('Nie rozumiem tych współrzędnych. Wpisz szerokość i długość, np. 51.2477, 22.5678.', 'I can’t read these coordinates. Enter latitude and longitude, e.g. 51.2477, 22.5678.'); },
  get przenies() { return tx('Przenieś mnie', 'Take me there'); },
  get szuka() { return tx('🌀 Kamień szuka miejsca…', '🌀 The stone is looking for a spot…'); },
  get jestes() { return tx('🌀 Kamień przeniósł cię w nowe miejsce.', '🌀 The stone has brought you to a new place.'); },
  get brak() { return tx('w pobliżu nie ma gdzie stanąć', 'there is nowhere to stand nearby'); },
  get nieUdalo() { return tx('Kamień zgasł: ', 'The stone went dark: '); },
  get dlugo() { return tx('mapa wczytuje się za długo', 'the map is taking too long to load'); },
  get prezent() { return tx('🌀 W plecaku leży Kamień teleportacji. Kliknij go i wybierz „Użyj”.', '🌀 There is a Teleport stone in your backpack. Tap it and choose “Use”.'); },
  get niedostepny() { return tx('Kamień nie reaguje – ta postać nie bierze udziału w testach.', 'The stone does nothing – this character is not part of the test.'); },
};
