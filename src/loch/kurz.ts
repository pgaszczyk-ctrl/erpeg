/** Kurz/para z pukania: mała pikselowa chmurka (2 klatki, 10×8). */
export function plotnoKurzu(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 20;
  c.height = 8;
  const x = c.getContext('2d')!;
  const wz = [
    ['..xxx.....', '.xoooxx...', 'xooooooxx.', 'xoooooooox', '.xxooooxx.', '...xxxx...'],
    ['..........', '...xx.....', '..xooxx...', '.xooooox..', '..xxoxx...', '....x.....'],
  ];
  wz.forEach((rows, f) => rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    x.fillStyle = ch === 'x' ? '#949098' : '#c6c2c6';
    x.fillRect(f * 10 + i, j + 1, 1, 1);
  })));
  return c;
}
