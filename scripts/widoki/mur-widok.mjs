// Widok „Popatrz” Wielkiego Muru z prawdziwej linii i wysokości: node scripts/widoki/mur-widok.mjs (najpierw osm-obrysy.mjs wielkimur i mur-wysokosci.py)
import { execFileSync } from 'node:child_process';
execFileSync('node', ['node_modules/rolldown/bin/cli.mjs', './scripts/widoki/teren/mur-widok.ts', '--file', '.cache/mur-widok.mjs', '--format', 'esm', '--platform', 'node', '--external', 'pngjs'], { stdio: ['ignore', 'ignore', 'inherit'] });
execFileSync('node', ['.cache/mur-widok.mjs'], { stdio: 'inherit' });
