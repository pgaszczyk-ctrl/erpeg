import { tx } from '../../i18n';
import { ZYWIOLY, type Zywiol } from '../../content/zywioly';
import type { GatunekGrupy, Rola } from '../grupy/dane';
import type { Plan, RolaFali } from '../posilki';

const rodzina: Record<GatunekGrupy, [string,string]> = {
  glut: ['Chochliki','Imps'], bandyta: ['Bandyci','Bandits'], wilk: ['Wilki','Wolves'],
  kopacz: ['Kopacze','Diggers'], szczur: ['Szczury','Rats'],
};
const role: Record<Rola, [string,string]> = {
  bazowa: ['Straż','Guard'], psotnik: ['Psotnik','Trickster'], miotacz: ['Miotacz','Thrower'],
  dobosz: ['Dobosz','Drummer'], tarczownik: ['Tarczownik','Shield bearer'], kusznik: ['Kusznik','Crossbowman'],
  nozownik: ['Nożownik','Knifeman'], osilek: ['Osiłek','Brute'], wynurzenie: ['Podkop','Burrower'],
  szarza: ['Szarża','Charger'], skalny: ['Skalny','Rock digger'], nagonka: ['Naganiacz','Driver'],
  flanka: ['Flanka','Flanker'], skok: ['Skok','Leaper'], dowodca: ['Dowódca','Leader'],
};
const uzyj: Record<Zywiol, string> = { fizyczny:'broni', ogien:'ognia', mroz:'mrozu', piorun:'pioruna', swiatlo:'światła', magia:'magii' };
const stopnie = ['', 'I', 'II', 'III', 'IV', 'V'];
const css = `
#hud-ster .fala-hud{position:absolute;top:calc(7px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);
  color:#fff1cf;background:#241d29f5;border:2px solid #171220;border-radius:6px;box-shadow:inset 0 0 0 1px #98683b,0 2px 3px #1117;
  padding:4px 10px 5px;text-align:center;pointer-events:none;max-width:calc(100% - 34px);box-sizing:border-box;
  font:700 15px/18px 'Alegreya Sans',system-ui,sans-serif;font-variant-numeric:tabular-nums;width:max-content}
#hud-ster .hs-cel:not(:empty) ~ .fala-hud{top:calc(45px + env(safe-area-inset-top))}
#hud-ster .fala-hud b{display:inline-block;font-weight:900;color:#ffda79}
#hud-ster .fala-hud i{display:inline-block;color:#ffda79;font:900 18px/16px sans-serif;vertical-align:-1px;margin-right:6px}
#hud-ster .fala-hud span{font-size:14px;color:#ffbfaf}
#hud-ster .fala-hud em{font-style:normal;color:#a6f6d6}
#hud-ster .fala-hud span:not([hidden]){display:block;margin-top:1px}
#hud-ster .fala-hud em:not(:empty){margin-left:5px}
@media (max-width:540px){#hud-ster .fala-hud{top:calc(61px + env(safe-area-inset-top));font-size:14px}
#hud-ster .hs-cel:not(:empty) ~ .fala-hud{top:calc(61px + env(safe-area-inset-top))}}
`;

export class HudFal {
  private el = document.createElement('div');
  private tytul = document.createElement('b');
  private czas = document.createElement('strong');
  private strzalka = document.createElement('i');
  private opor = document.createElement('span');
  private kontra = document.createElement('em');
  private tekst = document.createTextNode('');
  private klucz = '';
  private kat?: number;

  constructor() {
    this.el.className = 'fala-hud';
    this.el.setAttribute('role','status');
    this.el.setAttribute('aria-live','polite');
    const styl = document.createElement('style');
    styl.textContent = css;
    this.opor.append(this.tekst, this.kontra);
    this.el.append(styl, this.strzalka, this.tytul, this.czas, this.opor);
  }

  pokaz(plan: Plan, cel?: RolaFali, ms?: number, kat?: number) {
    if (!this.el.isConnected) document.getElementById('hud-ster')?.append(this.el);
    const sekundy = ms === undefined ? '' : ms > 0 ? ' · ' + Math.ceil(ms / 1000) + ' s' : tx(' · w drodze',' · incoming');
    if (this.czas.textContent !== sekundy) this.czas.textContent = sekundy;
    if (kat !== this.kat) {
      this.kat = kat;
      this.strzalka.textContent = kat === undefined ? '' : '➤';
      this.strzalka.style.transform = 'rotate(' + (kat ?? 0) + 'rad)';
    }
    const nazwa = cel ? cel.stopien === 'czempion' ? '♛ ' + tx('Czempion','Champion')
      : (cel.stopien === 'elita' ? '◆ ' : '') + tx(...role[cel.rola])
      : tx(...rodzina[plan.gatunek]);
    const ranga = plan.fala === plan.ranga ? '' : tx(' · Ranga ',' · Rank ') + stopnie[plan.ranga];
    const tytul = tx('Fala ','Wave ') + stopnie[plan.fala] + ranga + ' · ' + nazwa;
    const opory: Zywiol[] = [];
    for (const c of cel ? [cel] : plan.czlonkowie) if (c.profilOdpornosci) opory.push(c.profilOdpornosci);
    const klucz = tytul + opory.join() + plan.kontra;
    if (this.klucz === klucz) return;
    this.klucz = klucz;
    this.tytul.textContent = tytul;
    this.opor.hidden = !opory.length;
    this.tekst.data = opory.length ? opory.map(z => ZYWIOLY[z].nazwa).join(' / ') + ' −95%' : '';
    this.kontra.textContent = opory.length ? '→ ' + tx('Użyj ' + uzyj[plan.kontra], 'Use ' + ZYWIOLY[plan.kontra].nazwa.toLowerCase()) : '';
  }
  ukryj() { if (this.el.isConnected) this.el.remove(); }
}
