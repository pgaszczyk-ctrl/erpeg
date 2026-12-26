import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { wersjaRysownika } from './scripts/chibi-atlas/wersja.mjs';

// Which code a build is (shown on the test server): short commit + date.
const commit = (() => {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return '';
  }
})();

// A full release points PRODUKCJA at its immediate parent. Read the raw commit even in shallow CI checkouts.
const wspolneWydanie = (() => {
  try {
    const pin = readFileSync('PRODUKCJA', 'utf8').trim();
    const head = execSync('git cat-file -p HEAD', { encoding: 'utf8' });
    return head.split('\n')[1] === 'parent ' + pin;
  } catch { return false; }
})();

const build = `${commit} ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;

// base: './' so the built game works from any sub-path (e.g. GitHub Pages).
// Game, admin and the separate test2 map laboratory.
export default defineConfig({
  base: './',
  // __WERSJA_RYSOWNIKA__: the chibi renderer's version – the game ignores frame atlases/cached frames of another one.
  define: { __WSPOLNE_WYDANIE__: JSON.stringify(wspolneWydanie), __BUILD__: JSON.stringify(build), __WERSJA_RYSOWNIKA__: JSON.stringify(wersjaRysownika()) },
  // version.json next to the page: a running game checks it for a new version (src/update.ts).
  plugins: [{ name: 'version-json', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build }) }); } }],
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: { main: 'index.html', admin: 'admin.html', test2: 'test2.html', artillery: 'artillery.html' },
      output: {
        // Phaser is large and unchanged between game updates; let browsers keep it cached.
        manualChunks(id) {
          if (id.includes('/node_modules/phaser/')) return 'phaser';
          if (id.includes('/public/') && id.includes('?inline')) return 'rysunki';
        },
      },
    },
  },
});
