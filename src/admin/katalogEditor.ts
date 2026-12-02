import {
  EFEKTY_ZESTAWU, SRODOWISKO_KATALOGU, sprawdzKatalog, wzoryKatalogu,
  type EfektZestawu, type Katalog, type WersjaKatalogu,
} from '../content/katalog';
import { rpc } from '../api';
import { itemLargeUrl } from '../ui/itemIcon';

type AdminCall = <T>(name: string, args: Record<string, unknown>) => Promise<T>;

function node<K extends keyof HTMLElementTagNameMap>(tag: K, ...children: (Node | string)[]) {
  const result = document.createElement(tag);
  result.append(...children);
  return result;
}

function button(label: string, action: () => void, primary = false) {
  const result = node('button', label);
  result.type = 'button';
  result.className = primary ? 'b p' : 'b';
  result.onclick = action;
  return result;
}

function field(label: string, control: HTMLElement) {
  const result = node('label', node('span', label), control);
  result.className = 'f';
  return result;
}

function text(label: string, value: string, change: (value: string) => void, readonly = false) {
  const input = node('input');
  input.value = value;
  input.readOnly = readonly;
  input.oninput = () => change(input.value);
  return field(label, input);
}

function number(label: string, value: number, change: (value: number) => void) {
  const input = node('input');
  input.type = 'number';
  input.step = 'any';
  input.value = String(value);
  input.oninput = () => change(input.valueAsNumber);
  return field(label, input);
}

function select<T extends string>(label: string, options: readonly (readonly [T, string])[], value: T, change: (v: T) => void) {
  const input = node('select', ...options.map(([id, name]) => {
    const option = node('option', name);
    option.value = id;
    return option;
  }));
  input.value = value;
  input.onchange = () => change(input.value as T);
  return field(label, input);
}

function row(...children: Node[]) {
  const result = node('div', ...children);
  result.className = 'row';
  return result;
}

async function obrazkiPliku(file: File) {
  if (!['image/png', 'image/webp'].includes(file.type) || file.size > 1500000)
    throw new Error('Wybierz PNG lub WebP do 1,5 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width < 22 || bitmap.height < 22 || Math.max(bitmap.width, bitmap.height) > 2048)
      throw new Error('Obraz musi mieć od 22 do 2048 px na bok.');
    const image = node('canvas');
    const scale = 256 / Math.max(bitmap.width, bitmap.height);
    image.width = Math.max(1, Math.round(bitmap.width * scale));
    image.height = Math.max(1, Math.round(bitmap.height * scale));
    const full = image.getContext('2d')!;
    full.drawImage(bitmap, 0, 0, image.width, image.height);
    const rgba = full.getImageData(0, 0, image.width, image.height).data;
    let left = image.width, top = image.height, right = -1, bottom = -1, transparent = false;
    for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
      const alpha = rgba[(y * image.width + x) * 4 + 3];
      if (!alpha) transparent = true;
      if (alpha <= 60) continue;
      left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
    if (!transparent || right < left) throw new Error('Wymagany widoczny przedmiot na przezroczystym tle.');
    const mini = node('canvas');
    mini.width = mini.height = 22;
    const ctx = mini.getContext('2d')!;
    const w = right - left + 1, h = bottom - top + 1, ratio = 20 / Math.max(w, h);
    ctx.drawImage(image, left, top, w, h, (22 - w * ratio) / 2, (22 - h * ratio) / 2, w * ratio, h * ratio);
    const pixels = ctx.getImageData(0, 0, 22, 22);
    const mask = Uint8Array.from({ length: 484 }, (_, i) => pixels.data[4 * i + 3] >= 90 ? 1 : 0);
    for (let i = 0; i < mask.length; i++) {
      const x = i % 22;
      if (mask[i]) pixels.data[4 * i + 3] = 255;
      else if ((x > 0 && mask[i - 1]) || (x < 21 && mask[i + 1]) || mask[i + 22] || mask[i - 22])
        pixels.data.set([30, 26, 36, 255], i * 4);
      else pixels.data[4 * i + 3] = 0;
    }
    if (!mask.some(Boolean)) throw new Error('Sylwetka znika po pomniejszeniu. Użyj grubszych linii.');
    ctx.putImageData(pixels, 0, 0);
    return { obraz: image.toDataURL(), miniatura: mini.toDataURL() };
  } finally { bitmap.close(); }
}

export async function katalogEditor(main: HTMLElement, call: AdminCall) {
  main.append(node('h2', 'Katalog przedmiotów, skarbce i zestawy'));
  const info = node('p', `Środowisko: ${SRODOWISKO_KATALOGU.toUpperCase()}. Opublikowany katalog gra pobiera przy następnym wejściu.`);
  const message = node('p');
  message.setAttribute('role', 'status');
  main.append(info, message);
  let snapshot: WersjaKatalogu;
  const args = { p_srodowisko: SRODOWISKO_KATALOGU };
  try { snapshot = await rpc<WersjaKatalogu>('game_katalog', args); }
  catch (error) { message.textContent = (error as Error).message; return; }
  const publishedIds = new Set(snapshot.katalog.przedmioty.map(p => p.id));
  const draft: Katalog = structuredClone(snapshot.katalog);
  const container = node('div');
  const builtin = wzoryKatalogu();
  const patterns = builtin.map(p => [p.id, p.nazwa] as const);
  const items = () => [...patterns, ...draft.przedmioty.map(p => [p.id, p.nazwa] as const)];
  const profiles = () => draft.profile.map(p => [p.id, p.nazwa] as const);
  const id = (prefix: string) => prefix + crypto.randomUUID().slice(0, 12).replaceAll('-', '');
  let tab = 'Przedmioty';
  let uploading = 0;
  const publication = button('Opublikuj katalog', () => void publish(), true);
  async function publish() {
    try {
      if (uploading) throw new Error('Poczekaj na podgląd grafiki.');
      sprawdzKatalog(draft);
      publication.disabled = true;
      snapshot = await call<WersjaKatalogu>('admin_zapisz_katalog', { ...args, p_rewizja: snapshot.rewizja, p_katalog: draft });
      for (const p of snapshot.katalog.przedmioty) publishedIds.add(p.id);
      draw();
      message.textContent = `Zapisano rewizję ${snapshot.rewizja}.`;
    } catch (error) { message.textContent = (error as Error).message; }
    finally { publication.disabled = false; }
  }
  main.append(row(...['Przedmioty','Skarbce','Zestawy'].map(name => button(name, () => { tab = name; draw(); })), publication), container);
  function card(...children: Node[]) {
    const result = node('article', ...children);
    result.className = 'card';
    return result;
  }
  function drawItems() {
    const add = button('+ Dodaj przedmiot', () => {
      const base = builtin.find(p => p.id === 'stalowy') ?? builtin[0];
      draft.przedmioty.push({ id: id('nowy_'), wzor: base.id, nazwa: 'Nowy przedmiot', opis: '', moc: base.moc, cena: 0 });
      draw();
    });
    return [add, ...draft.przedmioty.map(p => {
      const file = node('input');
      file.type = 'file';
      file.accept = 'image/png,image/webp';
      file.onchange = async () => {
        if (!file.files?.[0]) return;
        uploading++;
        try { Object.assign(p, await obrazkiPliku(file.files[0])); draw(); message.textContent = 'Grafika i miniatura są gotowe.'; }
        catch (error) { message.textContent = (error as Error).message; }
        finally { uploading--; }
      };
      const full = p.obraz ?? itemLargeUrl(p.wzor);
      const images = [full, p.miniatura].flatMap((src, index) => {
        if (!src) return [];
        const image = node('img'); image.src = src; image.alt = index ? 'Miniatura łupu' : 'Grafika przedmiotu'; image.width = index ? 44 : 128;
        if (index) image.style.imageRendering = 'pixelated';
        return [image];
      });
      return card(node('h3', p.nazwa), row(...images), row(
        text('ID', p.id, () => {}, true),
        ...(publishedIds.has(p.id) ? [node('span', `Wzór: ${patterns.find(([key]) => key === p.wzor)?.[1] ?? p.wzor}`)]
          : [select('Wzór i slot', patterns, p.wzor, v => { p.wzor = v; draw(); })]),
        text('Nazwa', p.nazwa, v => { p.nazwa = v; }),
        number('Moc bazowa', p.moc, v => { p.moc = v; }),
        number('Cena w monetach', p.cena, v => { p.cena = v; }),
        text('Opis', p.opis, v => { p.opis = v; }), field('Grafika PNG/WebP', file),
        ...(!publishedIds.has(p.id) ? [button('Usuń szkic przedmiotu', () => { draft.przedmioty = draft.przedmioty.filter(x => x !== p); draw(); })] : []),
      ));
    })];
  }
  function drawProfiles() {
    const add = button('+ Dodaj profil skarbca', () => {
      draft.profile.push({ id: id('skarb_'), nazwa: 'Nowy profil', jakosci: [4,16,36,30,14], lup: [] });
      draw();
    });
    const newRule = button('+ Przypisz do skrzyń', () => {
      draft.reguly.push({ profil: draft.profile[0].id, rodzaj: 'zwykly', od: 1, do: 1 });
      draw();
    });
    return [add, ...draft.profile.map(p => card(node('h3', p.nazwa),
      row(text('Nazwa profilu', p.nazwa, v => { p.nazwa = v; }),
        ...['Słaba','Zwykła','Solidna','Świetna','Mistrzowska'].map((name, i) => number(name + ' (%)', p.jakosci[i], v => { p.jakosci[i] = v; }))),
      ...p.lup.map(w => row(select('Dodatkowy przedmiot', items(), w.id, v => { w.id = v; }),
        number('Szansa (%)', w.szansa, v => { w.szansa = v; }),
        button('Usuń wpis', () => { p.lup = p.lup.filter(x => x !== w); draw(); }))),
      row(button('+ Dodatkowy łup', () => { p.lup.push({ id: items()[0][0], szansa: 5 }); draw(); }),
        button('Usuń profil', () => { draft.profile = draft.profile.filter(x => x !== p); draw(); })))),
      node('h3', 'Przypisania według typu i piętra'),
      ...(draft.profile.length ? [newRule] : []),
      ...draft.reguly.map(r => card(row(select('Profil', profiles(), r.profil, v => { r.profil = v; }),
        select('Typ skrzyni', [['zwykly','Zwykła'],['ukryty','Ukryta']], r.rodzaj, v => { r.rodzaj = v; }),
        number('Od piętra', r.od, v => { r.od = v; }), number('Do piętra', r.do, v => { r.do = v; }),
        button('Usuń przypisanie', () => { draft.reguly = draft.reguly.filter(x => x !== r); draw(); }))))]
  }
  function drawSets() {
    const add = button('+ Dodaj zestaw', () => {
      draft.zestawy.push({ id: id('zestaw_'), nazwa: 'Nowy zestaw', czesci: [], bonusy: [] });
      draw();
    });
    const effects = Object.entries(EFEKTY_ZESTAWU) as [EfektZestawu, string][];
    return [add, ...draft.zestawy.map(s => {
      let next = items().find(([key]) => !s.czesci.includes(key))?.[0] ?? '';
      return card(node('h3', s.nazwa), text('Nazwa zestawu', s.nazwa, v => { s.nazwa = v; }),
        ...s.czesci.map(key => row(node('span', items().find(([id]) => id === key)?.[1] ?? key),
          button('Odłącz', () => { s.czesci = s.czesci.filter(x => x !== key); draw(); }))),
        row(select('Zaproponowana część', items().filter(([key]) => !s.czesci.includes(key)), next, v => { next = v; }),
          button('+ Dodaj część', () => { if (next) { s.czesci.push(next); draw(); } })),
        ...s.bonusy.map(b => row(
          select('Próg bonusu', [['liczba','Liczba części'],['komplet','Komplet']], b.od === 'komplet' ? 'komplet' : 'liczba',
            v => { b.od = v === 'komplet' ? 'komplet' : 2; draw(); }),
          ...(b.od === 'komplet' ? [] : [number('Od liczby części', b.od, v => { b.od = v; })]),
          select('Efekt', effects, b.efekt, v => { b.efekt = v; }),
          number('Wartość', b.wartosc, v => { b.wartosc = v; }),
          button('Usuń bonus', () => { s.bonusy = s.bonusy.filter(x => x !== b); draw(); }))),
        row(button('+ Dodaj bonus', () => { s.bonusy.push({ od: 2, efekt: 'pancerz', wartosc: 1 }); draw(); }),
          button('Usuń zestaw', () => { draft.zestawy = draft.zestawy.filter(x => x !== s); draw(); })));
    })];
  }
  function draw() {
    container.replaceChildren(node('h3', tab), ...(tab === 'Przedmioty' ? drawItems() : tab === 'Skarbce' ? drawProfiles() : drawSets()));
  }
  draw();
}
