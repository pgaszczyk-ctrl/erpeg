import { tx } from './i18n';

const domyslne = { unik: 'Shift', lecz: 'Q', moc: 'H', akcja: 'E', obrot: 'R' };
type Ruch = keyof typeof domyslne;
const ruchy = Object.keys(domyslne) as Ruch[];
const dostepne = [...'EFGHKLNOPQRTUVXBY1234567890', 'Shift'];
const klucz = 'exp-skroty-1';
export const skroty = { ...domyslne };
try {
  const s = JSON.parse(localStorage.getItem(klucz) || '{}');
  if (ruchy.every(r => dostepne.includes(s[r])) && new Set(ruchy.map(r => s[r])).size === ruchy.length)
    for (const r of ruchy) skroty[r] = s[r];
} catch { /* use defaults */ }

export function klawisz(e: KeyboardEvent) {
  return e.code.startsWith('Shift') ? 'Shift' : e.code.replace(/^(Key|Digit)/, '');
}

export function ustawieniaKlawiszy() {
  const panel = document.createElement('section');
  const opis = { unik: tx('Unik', 'Dodge'), lecz: tx('Leczenie', 'Heal'), moc: tx('Umiejętność', 'Skill'),
    akcja: tx('Interakcja', 'Interact'), obrot: tx('Obrót kamery', 'Rotate camera') };
  const t = document.createElement('h3');
  t.textContent = tx('Sterowanie', 'Controls');
  const info = document.createElement('p');
  info.setAttribute('role','status');
  info.textContent = tx('Wybór zajętego klawisza zamieni skróty miejscami.', 'Choosing a key already in use swaps the two shortcuts.');
  panel.append(t);
  const pola = new Map<Ruch,HTMLSelectElement>();
  function zapisz() {
    for (const [r,p] of pola) p.value = skroty[r];
    const b = document.querySelector<HTMLButtonElement>('#hud .hud-rotate');
    if (b) b.title = b.ariaLabel = opis.obrot + ' (' + skroty.obrot + ')';
    try {
      localStorage.setItem(klucz, JSON.stringify(skroty));
      info.textContent = tx('Zapisano na tym urządzeniu.', 'Saved on this device.');
    } catch { info.textContent = tx('Zmiana działa do zamknięcia gry.', 'Change applies for this session.'); }
  }
  for (const r of ruchy) {
    const l = document.createElement('label'), p = document.createElement('select');
    p.dataset.skrot = r;
    for (const k of dostepne) p.add(new Option(k,k));
    p.value = skroty[r];
    p.onchange = () => {
      const drugi = ruchy.find(a => skroty[a] === p.value);
      if (drugi) skroty[drugi] = skroty[r];
      skroty[r] = p.value;
      zapisz();
      p.blur();
    };
    pola.set(r,p);
    l.append(opis[r], p);
    panel.append(l);
  }
  const reset = document.createElement('button');
  reset.textContent = tx('Przywróć domyślne', 'Reset defaults');
  reset.onclick = () => { Object.assign(skroty,domyslne); zapisz(); };
  panel.append(reset, info);
  return panel;
}
