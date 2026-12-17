// 8 directions × 12 frames per animal: idle, 2 grazing, glance and 8 strides.
import { renderuj } from '../src/chibi/rysownik.ts';
import { PNG } from 'pngjs';
import { writeFileSync } from 'node:fs';
const atlas = new PNG({ width: 48 * 12, height: 48 * 16 });
atlas.data.fill(0);
for (let row = 0; row < 16; row++)
  for (let pose = 0; pose < 12; pose++) {
    const o = {
      styl: 'A',
      stwor: row < 8 ? 'owca' : 'kozica',
      chod: pose >= 4,
      pasie: pose === 1 ? 0.7 : pose === 2 ? 1 : 0,
      spojrzenie: pose === 3 ? 1.15 : 0,
    };
    const f = renderuj(o, ((row % 8) * Math.PI) / 4, (pose - 4) / 8, 28);
    let count = 0;
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const n = (y * f.w + x) * 4;
        if (!f.px[n + 3]) continue;
        const dx = x + 24 - Math.round(f.ox),
          dy = y + 34 - Math.round(f.oy);
        if (dx < 0 || dy < 0 || dx >= 48 || dy >= 48) throw Error('cropped');
        atlas.data.set(f.px.subarray(n, n + 4), ((row * 48 + dy) * atlas.width + pose * 48 + dx) * 4);
        count++;
      }
    if (!count) throw Error('empty');
  }
writeFileSync('src/chibi/stada.png', PNG.sync.write(atlas));
