// Catalogue of the special attacks for the admin panel (owner, 30 Nov 2026: „chcę w panelu admina widzieć krótkiego
// gifa z atakiem + nazwa, zasięg, szerokość, siła – żeby wiedzieć co już mamy, a co dodać”). Every number is read
// from the same constants the game uses (WALKA, WALKA_SPECJALNE, the items), so the panel can't drift from the game.
// GIFs: public/ataki/<id>.webp, recorded in the real game by scripts/nagraj-ataki.mjs.
import { WALKA, WALKA_SPECJALNE, zasiegDystansu } from './walka';
import { PRZEDMIOTY } from './przedmioty';

/** PLAYER.attackReach + attackRadius (objects/Player.ts) – the sword's reach in map px at reach 1. */
const MIECZ_PX = 9 + 11;
/** Hero height in map px (skala.ts W = 56 × 0.36 × SKALA_POSTACI 2/3). */
const POSTAC_PX = 56 * 0.36 * (2 / 3);

export type StatusAtaku = 'prod' | 'test' | 'martwy';

export interface AtakSpecjalny {
  id: string;
  nazwa: string;
  ikona: string;
  /** What the hero must hold to get it. */
  skad: string;
  status: StatusAtaku;
  /** One line for the status chip when it needs explaining. */
  uwagaStatusu?: string;
  zasieg: string;
  szerokosc: string;
  sila: string;
  /** Extra effects (stun, pierce, element…). */
  efekty: string[];
  /** What the player actually sees – honest, so the owner knows what needs art. */
  animacja: string;
  /** Recorded in the game (public/ataki/<id>.webp). */
  gif: boolean;
}

const postaci = (px: number) => `${(px / POSTAC_PX).toFixed(1).replace('.', ',')} wzrostu postaci`;
const blisko = (razy: number) => `${postaci(MIECZ_PX * razy)} (${razy.toString().replace('.', ',')}× zasięg miecza)`;
const dystans = (mocny: boolean) =>
  `${[1, 10, 20].map((l) => `poz. ${l}: ${postaci(zasiegDystansu(l, MIECZ_PX, mocny))}`).join(' · ')}`;
const razy = (x: number) => `×${(Math.round(x * 100) / 100).toString().replace('.', ',')}`;

const S = WALKA_SPECJALNE;
const grom = PRZEDMIOTY.find((p) => p.id === 'gromowladny')?.lancuch;

export const ATAKI_SPECJALNE: AtakSpecjalny[] = [
  {
    id: 'wir', nazwa: 'Wir', ikona: '🌀', skad: 'Miecz, topór lub młot dwuręczny', status: 'test',
    zasieg: blisko(S.wir.zasieg), szerokosc: '360°', sila: razy(S.wir.mnoznik), efekty: ['Raz na cel'],
    animacja: 'Obrót całej postaci ze smugą broni.', gif: false,
  },
  {
    id: 'seria', nazwa: 'Potrójny błysk', ikona: '⚡', skad: 'Grot na linie', status: 'test',
    zasieg: blisko(S.seria.zasieg), szerokosc: 'Do trzech celów', sila: razy(S.seria.mnoznik), efekty: ['Raz na cel'],
    animacja: 'Ostrze wraca między kolejnymi trafieniami.', gif: false,
  },
  {
    id: 'zamach', nazwa: 'Zamach', ikona: '🌀', skad: 'Miecz (bez tarczy; nie szabla)', status: 'prod',
    zasieg: blisko(S.zamach.zasieg), szerokosc: '360° – dookoła', sila: `${razy(S.zamach.mnoznik)} zwykłego ciosu, każdy wróg w kole`,
    efekty: ['żywioł broni, jeśli ją ma'],
    animacja: 'Biały okrąg (wspólny „zamiatacz”) + obrót ludzika z bronią.', gif: true,
  },
  {
    id: 'tarcza', nazwa: 'Uderzenie tarczą', ikona: '🛡', skad: 'Miecz + tarcza', status: 'prod',
    zasieg: blisko(S.tarcza.zasieg), szerokosc: `${S.tarcza.katStopnie}° przed bohaterem`, sila: `${razy(S.tarcza.mnoznik)} zwykłego ciosu (obuchowy)`,
    efekty: [`ogłuszenie ${S.tarcza.ogluszenieMs / 1000} s`.replace('.', ','), 'odrzut'],
    animacja: 'Mosiężne fale uderzeniowe pchające się w stożku, pył spod tarczy.', gif: true,
  },
  {
    id: 'przebicie', nazwa: 'Strzał przebijający', ikona: '🎯', skad: 'Łuk (bez kołczanu)', status: 'prod',
    zasieg: dystans(true), szerokosc: `linia – przelatuje przez ${S.przebicie} kolejnych wrogów (razem ${S.przebicie + 1})`,
    sila: `${razy(WALKA.luk.mocnyMnoznik)} zwykłego strzału każdemu`,
    efekty: ['mocny strzał: celniejszy', 'zasięg ×1,3 od poziomu łuku 4'],
    animacja: 'Złota smuga wzdłuż całego lotu, złota gwiazdka na każdym przebitym wrogu.', gif: true,
  },
  {
    id: 'krag', nazwa: 'Krąg mocy', ikona: '🔮', skad: 'Różdżka (bez niczego w drugiej ręce)', status: 'prod',
    zasieg: blisko(S.krag.zasieg), szerokosc: '360° – dookoła', sila: `${razy(S.krag.mnoznik)} zwykłego czaru, każdy wróg w kole`,
    efekty: ['żywioł różdżki albo magia'],
    animacja: 'Fioletowo-błękitny pierścień magii rośnie od bohatera, runy wylatują po okręgu.', gif: true,
  },
  {
    id: 'wachlarz', nazwa: 'Kula ognia', ikona: '🔥', skad: 'Różdżka + szklana kula', status: 'prod',
    uwagaStatusu: 'Od 1.092 (wcześniej „Fala ognia”: 5 zwykłych niebieskich pocisków).',
    zasieg: dystans(false), szerokosc: `wybuch: promień ${blisko(S.kulaOgnia.zasieg)}`,
    sila: `trafiony ${razy(S.kulaOgnia.bezposrednio)}, wokół wybuchu ${razy(S.kulaOgnia.obszar)} zwykłego czaru`,
    efekty: ['ogień (słabość driad, odporność chochlików)', 'wolny lot – da się uniknąć'],
    animacja: 'Pikselowa kula ognia z iskrami, wybuch: błysk, pierścień, krater, płomienie, wstrząs.', gif: true,
  },
  {
    id: 'mocny_czar', nazwa: 'Mocny czar', ikona: '✨', skad: 'Różdżka + księga', status: 'prod',
    zasieg: dystans(true), szerokosc: '1 cel', sila: `${razy(WALKA.mnoznikCzaru)} zwykłego czaru`,
    efekty: ['zasięg ×1,3 od poziomu magii 4'],
    animacja: 'Własny pocisk: fioletowa kula arkanu; przy trafieniu fioletowy pierścień z czterema promieniami.', gif: true,
  },
  {
    id: 'blask', nazwa: 'Blask Excaliboo', ikona: '☀', skad: 'Excaliboo (moc od krzepy 7)', status: 'prod',
    zasieg: blisko(S.blask.zasieg), szerokosc: '360° – dookoła', sila: `${razy(S.blask.mnoznik)} zwykłego ciosu, światło`,
    efekty: [`oślepienie ${(S.blask.oslepienieMs / 1000).toString().replace('.', ',')} s`, 'nieumarli ×2'],
    animacja: 'Złoty pierścień światła rosnący od bohatera.', gif: true,
  },
  {
    id: 'lancuch', nazwa: 'Łańcuch piorunów (pasywny)', ikona: '⚡', skad: 'Gromowładny miecz + magia 3', status: 'prod',
    zasieg: grom ? `${grom.zasiegW} wzrostu postaci na skok` : '—', szerokosc: grom ? `do ${grom.skoki} skoków` : '—',
    sila: grom ? `${Math.round(grom.szansa * 100)} % ciosów, każdy skok ${razy(grom.mnoznik)} poprzedniego` : '—',
    efekty: ['piorun (słabość stworów wodnych i Kozła)', 'nie na przycisku – sam się odpala'],
    animacja: 'Zygzak białej linii między wrogami.', gif: false,
  },
  {
    id: 'mocny', nazwa: 'Mocny cios', ikona: '💥', skad: 'Szabla / karabela', status: 'prod',
    zasieg: blisko(WALKA.zasiegMiecz), szerokosc: `${WALKA.mocnyLukStopnie}° przed bohaterem`, sila: `${razy(WALKA.mocnyMnoznikLive)} zwykłego ciosu`,
    efekty: [`ogłuszenie ${WALKA.miecz.ogluszenieMs / 1000} s`.replace('.', ','), 'odrzut'],
    animacja: 'Szeroki biały łuk + zamach bronią.', gif: true,
  },
  {
    id: 'salwa', nazwa: 'Salwa', ikona: '🏹', skad: 'Łuk + kołczan', status: 'prod',
    zasieg: dystans(true), szerokosc: `${S.salwa.strzal} strzały w wachlarzu (złoty kołczan: ${S.salwa.strzal + S.salwa.zlotyDodaje})`,
    sila: `${razy(WALKA.luk.mocnyMnoznik)} zwykłego strzału każda`, efekty: ['jedna strzała z kołczanu na każdą'],
    animacja: 'Wachlarz złotych strzał.', gif: true,
  },
  {
    id: 'parowy', nazwa: 'Strzał parowy', ikona: '💨', skad: 'Pistolet parowy', status: 'prod',
    zasieg: blisko(S.parowy.zasieg), szerokosc: `${S.parowy.katStopnie}° przed bohaterem`, sila: `${razy(S.parowy.mnoznik)} zwykłego strzału, każdy w stożku`,
    efekty: [`oszołomienie ${(S.parowy.oszolomienieMs / 1000).toString().replace('.', ',')} s`, 'odrzut', 'zużywa 1 nabój'],
    animacja: 'Mosiężny błysk z lufy i stożek kłębów białej pary.', gif: true,
  },
  {
    id: 'belt', nazwa: 'Bełt ogłuszający', ikona: '🔩', skad: 'Kusza', status: 'prod',
    zasieg: dystans(true), szerokosc: '1 cel', sila: `${razy(S.belt.mnoznik)} zwykłego strzału`,
    efekty: [`ogłuszenie ${(S.belt.ogluszenieMs / 1000).toString().replace('.', ',')} s`, 'odrzut'],
    animacja: 'Stalowy bełt, biały pierścień uderzenia na trafionym.', gif: true,
  },
  {
    id: 'lodowa_fala', nazwa: 'Lodowa fala', ikona: '❄', skad: 'Kryształowy kostur', status: 'prod',
    zasieg: blisko(S.lodowaFala.zasieg), szerokosc: `${S.lodowaFala.katStopnie}° przed bohaterem`, sila: `${razy(S.lodowaFala.mnoznik)} zwykłego czaru, mróz`,
    efekty: [`zamrożenie ${(S.lodowaFala.zamrozenieMs / 1000).toString().replace('.', ',')} s`, 'mróz (słabość chochlików, odporność wilków i nieumarłych)'],
    animacja: 'Lodowe kolce wyrastają falą od bohatera, mgiełka mrozu, kolce pękają na odłamki.', gif: true,
  },
  {
    id: 'ziemia', nazwa: 'Uderzenie w ziemię', ikona: '🪨', skad: 'Siekiera / kilof', status: 'prod',
    zasieg: blisko(S.ziemia.zasieg), szerokosc: '360° – dookoła', sila: `${razy(S.ziemia.mnoznik)} zwykłego ciosu (obuchowy)`,
    efekty: [`ogłuszenie ${(S.ziemia.ogluszenieMs / 1000).toString().replace('.', ',')} s`, 'wstrząs ekranu'],
    animacja: 'Poszarpane pęknięcia rozbiegają się w ziemi, pierścień kurzu, podskakujące kamyki.', gif: true,
  },
];

export const STATUSY_ATAKOW: Record<StatusAtaku, string> = {
  prod: 'na produkcji',
  test: 'tylko na teście',
  martwy: 'w kodzie, nieosiągalny',
};
