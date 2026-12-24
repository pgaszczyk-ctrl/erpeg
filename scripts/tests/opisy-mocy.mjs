// Buduje i uruchamia scripts/tests/opisy-mocy.ts (Vite, bo gra czyta import.meta.env i style CSS).
import { build } from 'vite';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
globalThis.window ??= { addEventListener() {}, matchMedia: () => ({ matches: false }), location: new URL('http://x/') };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.document ??= { documentElement: {}, createElement: () => ({ style: {} }), head: { append() {} } };
globalThis.location ??= new URL('http://x/?lang=pl');
const outDir = mkdtempSync(join(tmpdir(), 'opisy-mocy-'));
await build({ configFile: false, logLevel: 'error', define: { 'import.meta.env.VITE_TEST': '"1"' },
  build: { ssr: 'scripts/tests/opisy-mocy.ts', outDir, emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'test.mjs' } } } });
await import(join(outDir, 'test.mjs'));
