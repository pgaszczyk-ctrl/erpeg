import { WALKA, WALKA_SPECJALNE as S } from '../content/walka';
import { MAGIA_ZYWIOLOW as M } from '../content/magiaZywiolow';
import { TECHNIKI } from '../balans/style';
import { PIORUNY, SWIATLO, UMIEJETNOSCI, type Przedmiot } from '../content/przedmioty';
import { umiejetnoscOId, type IdUmiejetnosci } from '../content/umiejetnosci';
import { ZYWIOLY, type Zywiol } from '../content/zywioly';
import type { ZakresTrafienia } from '../content/bron';
import { bronDrugiejReki, dodatkiBroni, gear, imbueOf, item, lancuchWymaga, powerRequirement, powerSkill, skladnikiCiosu, udzialDrugiej } from '../inventory';
import { tx } from '../i18n';
import type { StatRow } from './weaponStats';

// ============================================================================
//  MOCE PRZEDMIOTÓW W LICZBACH (właściciel, 24.12.2026: „samo «pioruny» nic nie mówi, musi być coś w stylu
//  «łańcuch piorunów 1–3»; nie tłumaczymy, że strzela raz na jakiś czas”).
//  Każda moc, która zadaje obrażenia, pokazuje ich zakres dla TEJ postaci – z tych samych stałych i tego samego
//  rzutu co walka, więc karta nie rozjedzie się z grą. Odporności wrogów nie są wliczone.
//  Test: node scripts/tests/opisy-mocy.mjs
// ============================================================================

const EN = { miecz: 'Strength', luk: 'Accuracy', magia: 'Focus' } as const;
const od = (skill: keyof typeof EN, n: number) => tx(` od ${UMIEJETNOSCI[skill].dopelniacz} ${n}`, ` from ${EN[skill]} ${n}`);
const sek = (ms: number) => `${(ms / 1000).toLocaleString(tx('pl-PL', 'en-US'))} s`;

/** „1–3”, a gdy oba końce wychodzą tyle samo: „8”. Nigdy „0”: ułamek obrażeń to nadal obrażenia. */
export function zakres([a, b]: ZakresTrafienia) {
  const n = (v: number) => (v > 0 && v < 1 ? '<1' : String(Math.round(v)));
  return n(a) === n(b) ? n(a) : `${n(a)}–${n(b)}`;
}
const razy = ([a, b]: ZakresTrafienia, k: number): ZakresTrafienia => [a * k, b * k];

/** Jeden zwykły cios albo strzał bohatera tą bronią (przed zaokrągleniem i odpornościami). */
function trafienie(p: Przedmiot, nowa: boolean, druga?: Przedmiot | null) {
  const strzal = !!p.rodzaj && (p.rodzaj !== 'magia' || gear.magic);
  const off = druga === undefined ? item(gear.equip.dystans) : druga ?? undefined;
  const s = skladnikiCiosu(p, strzal, nowa, off);
  // Moce i ataki specjalne liczą się w walce od całego trafienia, więc razem z dodatkami żywiołów.
  const plus = (z: ZakresTrafienia, q: Przedmiot, u: number): ZakresTrafienia => powerRequirement(q.id) ? z
    : dodatkiBroni(q).reduce<ZakresTrafienia>(([a, b], d) => [a + d.zakres[0] * u, b + d.zakres[1] * u], z);
  const glowna = plus(razy(s.pierwsza.baza, s.pierwsza.mnoznik), p, 1);
  const wsparcie: ZakresTrafienia = s.druga && off ? plus(razy(s.druga.baza, s.druga.mnoznik), off, udzialDrugiej(p, off)) : [0, 0];
  return { glowna, wsparcie, razem: [glowna[0] + wsparcie[0], glowna[1] + wsparcie[1]] as ZakresTrafienia };
}

/** O ile obrażeń mocniejszy jest strzał z tym kołczanem albo czar z tą kulą / księgą. */
export function premiaWsparcia(p: Przedmiot) {
  const reka = item(gear.equip.bron);
  // Bez pasującej broni w ręce: tyle da zwykłemu łukowi albo różdżce.
  const bron = reka?.rodzaj === p.rodzaj && !reka?.pomoc?.obieRece ? reka : item(p.rodzaj === 'luk' ? 'luk' : 'rozdzka');
  return Math.round(skladnikiCiosu(bron, true, false, p).druga?.baza[0] ?? 0);
}

/** Obrażenia ataku specjalnego jednemu wrogowi. */
export function opisSpecjalnego(id: IdUmiejetnosci, bron: Przedmiot | undefined, nowa = false, druga?: Przedmiot | null) {
  const { nazwa } = umiejetnoscOId(id);
  if (!bron) return nazwa;
  if (id === 'uzdrowienie') return bron.pomoc ? `${nazwa} +${bron.pomoc.hp} HP` : nazwa;
  const { razem } = trafienie(bron, nowa, druga);
  const z = (k: number) => zakres(razy(razem, k));
  if (id === 'wachlarz') return tx(`${nazwa} ${z(S.kulaOgnia.bezposrednio)}, obok ${z(S.kulaOgnia.obszar)}`, `${nazwa} ${z(S.kulaOgnia.bezposrednio)}, nearby ${z(S.kulaOgnia.obszar)}`);
  if (id === 'salwa') {
    const kolczan = druga === undefined ? gear.equip.dystans : druga?.id;
    const strzal = bron.id === 'luk_marcina' ? 5 : S.salwa.strzal + (kolczan === 'kolczan_zloty' ? S.salwa.zlotyDodaje : 0);
    return `${nazwa} ${strzal} × ${z(S.salwa.mnoznik)}`;
  }
  const k: Record<Exclude<IdUmiejetnosci, 'uzdrowienie' | 'wachlarz' | 'salwa'>, number> = {
    mocny: WALKA.mocnyMnoznikLive, zamach: S.zamach.mnoznik, tarcza: S.tarcza.mnoznik, ziemia: S.ziemia.mnoznik,
    wir: S.wir.mnoznik, seria: S.seria.mnoznik, blask: S.blask.mnoznik,
    mocny_strzal: WALKA.luk.mocnyMnoznik, przebicie: WALKA.luk.mocnyMnoznik, belt: S.belt.mnoznik, parowy: S.parowy.mnoznik,
    mocny_czar: WALKA.mnoznikCzaru, krag: S.krag.mnoznik, lodowa_fala: S.lodowaFala.mnoznik,
  };
  return `${nazwa} ${z(k[id])}`;
}

/** Podpalenie zwykłym trafieniem: wszystkie „tiki” razem. */
const PODPALENIE = M.ogien.tikCzesc * Math.floor(M.ogien.paliMs / M.ogien.tikMs);

/** Co niesie żywioł: obrażenia i skutek uboczny. */
function wierszeZywiolu(z: Zywiol, cios: ZakresTrafienia, dopisek = '', spi = false): StatRow[] {
  const wiersz = (label: string, value: string): StatRow => (spi ? [label + dopisek, value, 'brak'] : [label + dopisek, value]);
  const { nazwa } = ZYWIOLY[z];
  const out = [wiersz(nazwa, zakres(cios))];
  if (z === 'ogien') out.push(wiersz(tx('Podpalenie', 'Burning'), `+${zakres(razy(cios, PODPALENIE))}`));
  const wolniej = (k: number, ms: number) => tx(`−${Math.round((1 - k) * 100)}% ruchu, ${sek(ms)}`, `−${Math.round((1 - k) * 100)}% speed, ${sek(ms)}`);
  if (z === 'mroz') out.push(wiersz(tx('Spowolnienie', 'Slow'), wolniej(M.lod.zwolnienieRuch, M.lod.zwolnienieMs)));
  if (z === 'piorun') out.push(wiersz(tx('Porażenie', 'Shock'), wolniej(M.prad.zwolnienieRuch, M.prad.zwolnienieMs)));
  return out;
}

/** Wszystkie moce broni: żywioł ciosów (esencja wygrywa z własnym), pioruny, łańcuch, światło, techniki broni dwuręcznej. */
export function moceBroni(p: Przedmiot, mode: 'owned' | 'buy' | 'off' = 'owned'): StatRow[] {
  const nowa = mode === 'buy', reka = item(gear.equip.bron);
  const calosc = trafienie(mode === 'off' && reka ? reka : p, nowa);
  // Broń w drugiej ręce daje swój udział. Kołczan i kula wzmacniają broń główną, druga broń ma własny żywioł.
  const cios = mode === 'off' ? calosc.wsparcie : bronDrugiejReki() ? calosc.glowna : calosc.razem;
  const spi = !!powerRequirement(p.id);
  const dopisek = p.mocWymaga ? od(powerSkill(p.id), p.mocWymaga) : '';
  const out: StatRow[] = [];
  const esencja = nowa ? undefined : imbueOf(p.id)?.e.zywiol;
  if (esencja) out.push(...wierszeZywiolu(esencja, cios));
  else if (p.zywiol) out.push(...wierszeZywiolu(p.zywiol, cios, dopisek, spi));
  const moc = (label: string, value: string) => out.push(spi ? [label + dopisek, value, 'brak'] : [label + dopisek, value]);
  if (p.efekt === 'pioruny') moc(tx('Pioruny z nieba', 'Lightning strikes'), String(PIORUNY.obrazenia));
  if (p.lancuch) {
    const { mnoznik, skoki, magia } = p.lancuch;
    const [min, max] = calosc.razem;
    const label = tx('Łańcuch piorunów', 'Chain lightning') + (lancuchWymaga(p.id) ? od('magia', magia) : '');
    const value = zakres([min * mnoznik ** skoki, max * mnoznik]);
    out.push(lancuchWymaga(p.id) || spi ? [label, value, 'brak'] : [label, value]);
  }
  if (p.efekt === 'swiatlo') moc(tx('Świeci', 'Glows'), tx(`+${Math.round((SWIATLO - 1) * 100)}% widoczności`, `+${Math.round((SWIATLO - 1) * 100)}% sight`));
  if (p.oburacz === 'miecz') out.push([tx('Drugi cel', 'Second target'), zakres(razy(calosc.razem, TECHNIKI.ciecie))]);
  if (p.oburacz === 'topor') out.push([tx('Zadrapanie', 'Scratch'), `+${zakres(razy(calosc.razem, TECHNIKI.krwawienie * TECHNIKI.tiki.length))}`]);
  return out;
}

/** Flakon: ile zrobi na broni trzymanej w ręce. '' = flakon bez obrażeń albo nie ma czego nasycić. */
export function mocEsencji(z: Zywiol | undefined) {
  const bron = item(gear.equip.bron);
  if (!z || !bron) return '';
  const cios = trafienie(bron, false)[bronDrugiejReki() ? 'glowna' : 'razem'];
  const co = wierszeZywiolu(z, cios).map(([label, value]) => `${label} ${value}`).join(' · ');
  return tx(`Na broni w ręce: ${co}.`, `On the weapon in hand: ${co}.`);
}
