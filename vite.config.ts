import { defineConfig, loadEnv } from 'vite';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
// @ts-ignore – plain Node module shared with scripts/tests/srodowisko.mjs
import { wybierzSerwer } from './scripts/srodowisko.mjs';

// Which code a build is (shown on the test server): short commit + date.
const commit = (() => {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return '';
  }
})();

const build = `${commit} ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;

// base: './' so the built game works from any sub-path (e.g. GitHub Pages).
// Game, admin and the separate test2 map laboratory.
// S02: which game server this build talks to. Stops the build when TEST/PROD are mixed up
// or a non-publishable key would reach the browser (config/srodowiska.json).
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env } as Record<string, string | undefined>;
  const serwer = wybierzSerwer(JSON.parse(readFileSync('config/srodowiska.json', 'utf8')), env);
  return {
  base: './',
  define: { __BUILD__: JSON.stringify(build), __SERWER__: JSON.stringify(serwer) },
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
};
});
