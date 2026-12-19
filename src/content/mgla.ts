// ============================================================================
//  MGŁA NIEZNANYCH MIEJSC – zamiast czarnej pustki stara mapa (pergamin).
//  W dzień jasna, nocą ciemna, o świcie i zmierzchu płynnie pomiędzy –
//  według prawdziwego wschodu i zachodu słońca dla miejsca na mapie.
//  Plik od grafika (opcjonalnie): public/swiat/mgla_pergamin.png, kafelkujący
//  się, duże miękkie plamy (drobne szczegóły i tak się rozmyją).
// ============================================================================

export const MGLA = {
  /** Kolor pergaminu w pełnym dniu (R, G, B). */
  dzien: [206, 200, 178],
  /** Jak bardzo przyciemnić nocą mapę poza światłem latarni i bohatera oraz pergamin mgły (0 = wcale, 1 = czarno). Było 0,85; właściciel 19.12.2026: „zbyt ciemno” → 0,70 (wydane w 1.130). */
  nocCiemnosc: 0.70,
  /** Poznane, ale teraz niewidoczne miejsca: jak mocno je przykryć lekką mgiełką (0–255), bez pergaminu. */
  poznaneKrycie: 150,
  /** Kolor tej mgiełki (R, G, B). */
  mgielka: [226, 229, 234] as [number, number, number],
  /** Pergamin przesuwa się razem z bohaterem o taką część jego drogi (0 = przypięty do mapy, 1 = jedzie z graczem). */
  paralaksa: 1 / 20,
  /** Plik grafika z teksturą pergaminu (w public/swiat/): 'mgla_pergamin' (rzadsza siatka, polecana) albo 'mgla_pergamin_gestsza'. */
  plik: 'mgla_pergamin',
  /** Widziany budynek odsłania też tyle punktów mapy ziemi wokół siebie, żeby krawędź mgły nie szarpała tuż przy ścianie. */
  odScian: 4,
  /** Miękka krawędź pola widzenia (px mapy, rozmycie maski; 0 = ostra jak dawniej). Właściciel 5.10.2026. */
  miekkaKrawedz: 14,
};
