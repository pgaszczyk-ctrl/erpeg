// The map's icons: the same little signboards that hang by the doors in the world (public/swiat/szyldy, 22×20), so
// the player already knows them; the kinds without a board get one drawn here in the same size.

const PLIKI: Record<string, string> = {
  shop: 'sklep', gear: 'sportowy', school: 'szkola', university: 'szkola', church: 'kosciol', office: 'urzad', hospital: 'szpital',
  police: 'policja', library: 'biblioteka', hotel: 'hotel', bank: 'bank', alchemist: 'alchemik', camp: 'kemping',
};
/** Board colour + a 12×10 pixel drawing. */
const RYSUNKI: Record<string, [string, string[]]> = {
  station: ['#2f5f7a', ['..########..', '.#........#.', '.#.##..##.#.', '.#.##..##.#.', '.#........#.', '.##########.', '.##.####.##.', '.##########.', '..#......#..', '.#........#.']],
  port: ['#2b3f6a', ['.....##.....', '....#..#....', '.....##.....', '...######...', '.....##.....', '.....##.....', '.#...##...#.', '.##..##..##.', '..########..', '....####....']],
  merchant: ['#9a3b2e', ['.##########.', '############', '##.##..##.##', '#..##..##..#', '.#........#.', '.#........#.', '.##########.', '.#........#.', '.#........#.', '.#........#.']],
  maker: ['#a4622a', ['...#..#..#..', '..#..#..#...', '...#..#..#..', '............', '.#########..', '.##########.', '.########.#.', '.##########.', '..#######...', '.#########..']],
  workshop: ['#5a5f66', ['..#......#..', '.##......##.', '.##......##.', '.###....###.', '..########..', '....####....', '....####....', '....####....', '....####....', '.....##.....']],
  zadanie: ['#b8892f', ['....####....', '....####....', '....####....', '....####....', '.....##.....', '.....##.....', '............', '.....##.....', '....####....', '.....##.....']],
  wlasne: ['#7a2f5a', ['.....##.....', '.....##.....', '....####....', '############', '.##########.', '..########..', '...######...', '..########..', '..###..###..', '.##......##.']],
  parking: ['#33684f', ['..#######...', '..##...###..', '..##....##..', '..##....##..', '..##...###..', '..#######...', '..##........', '..##........', '..##........', '..##........']],
};
export const IKONA_W = 22, IKONA_H = 20;

const obrazy = new Map<string, HTMLImageElement | HTMLCanvasElement>();
function rysowana(kolor: string, wiersze: string[]) {
  const c = document.createElement('canvas');
  c.width = IKONA_W;
  c.height = IKONA_H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1e1a24';
  g.fillRect(0, 1, 22, 18);
  g.fillStyle = kolor;
  g.fillRect(1, 2, 20, 16);
  g.fillStyle = 'rgba(255,240,200,.28)';
  g.fillRect(1, 2, 20, 1);
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.fillRect(1, 17, 20, 1);
  g.fillStyle = '#f6e6c2';
  wiersze.forEach((w, y) => [...w].forEach((z, x) => { if (z === '#') g.fillRect(x + 5, y + 5, 1, 1); }));
  return c;
}

/** The picture of a kind's icon, or null while its file is on the way (`gotowa` runs once it is there). */
export function ikona(rodzaj: string, gotowa: () => void): CanvasImageSource | null {
  const jest = obrazy.get(rodzaj);
  if (jest instanceof HTMLCanvasElement) return jest;
  if (jest) {
    if (jest.complete) return jest.naturalWidth ? jest : null;
    jest.addEventListener('load', gotowa, { once: true });
    return null;
  }
  const r = RYSUNKI[rodzaj];
  if (r) {
    const c = rysowana(...r);
    obrazy.set(rodzaj, c);
    return c;
  }
  const plik = PLIKI[rodzaj];
  if (!plik) return null;
  const img = new Image();
  obrazy.set(rodzaj, img);
  img.addEventListener('load', gotowa, { once: true });
  img.src = `swiat/szyldy/tablica_${plik}.png`;
  return null;
}

/** The same picture for a button of the side panel. */
export function ikonaHtml(rodzaj: string): HTMLElement {
  const c = document.createElement('canvas');
  c.width = IKONA_W;
  c.height = IKONA_H;
  const rysuj = () => {
    const i = ikona(rodzaj, rysuj);
    if (i) c.getContext('2d')!.drawImage(i, 0, 0, IKONA_W, IKONA_H);
  };
  rysuj();
  return c;
}
