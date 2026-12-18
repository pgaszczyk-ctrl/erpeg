import type Phaser from 'phaser';
import { consumeHeal, consumeStrong } from '../controls';
import { tx } from '../i18n';
import { TEST } from '../version';
import { beginMapIntro, hideLoadingMap } from './loadingMap';
import './porazka.css';

export type RescueView = ReturnType<typeof pokazPorazke>;
const SKIP_AFTER = 450;

/** The loading cover also suspends gameplay and keeps the HUD from taking input.
 * Keep just one frame of the old map while the live canvas paints the destination. */
export function pokazPorazke(game: Phaser.Game) {
  const cover = document.getElementById('loading-map')!;
  // One draw per fall. Only the test build can pin a variant for screenshots.
  const preview = TEST ? new URLSearchParams(location.search).get('porazka') : null;
  const alt = preview === 'cholibka' || (preview !== 'nosze' && Math.random() < 0.5);
  const view = document.createElement('div');
  view.id = 'porazka';
  view.setAttribute('role', 'status');
  view.innerHTML = `
    <canvas aria-hidden="true"></canvas>
    <div class="pz-copy">
      <svg viewBox="0 0 96 64" aria-hidden="true" shape-rendering="crispEdges">
        <!-- Folded atlas, with the ocean and parchment colours of the EXP-LORE badge. -->
        <g transform="rotate(6 48 29)">
          <path fill="#29170d" d="M11 9 35 2l23 5 24-6v45l-24 6-23-5-24 7z"/>
          <path fill="#a65a25" d="M13 11 35 4l23 5 22-6v41l-22 6-23-5-22 7z"/>
          <path fill="#ffe2a1" d="M13 11 35 4v38l-22 7zM58 9l22-6v38l-22 6z"/>
          <path fill="#dca75b" d="M35 4l23 5v38l-23-5z"/>
          <path fill="#fff3c7" d="M13 11 35 4v2l-20 6v36l-2 1zM58 9l22-6v2l-20 6v35l-2 1z"/>
          <path fill="#277486" d="M17 14l16-5v5h-3v3h-5v4h-3v4h-5zM62 12l15-4v9h-5v-2h-4v3h-6zM70 38h7v2l-13 3v-3h6z"/>
          <path fill="none" stroke="#85391c" stroke-width="1.7" stroke-dasharray="3 2" d="M25 25q9-15 19-9t20 4"/>
          <path fill="none" stroke="#a43519" stroke-width="2.5" d="m65 17 7 6m-7 0 7-6"/>
        </g>
        <!-- The strap, brass fittings and blue-green lenses from the wordmark. -->
        <g transform="translate(0 6) rotate(-8 48 35)">
          <path fill="#27120c" d="M2 32h3v-2h12v-2h18v2h26v-3h16v2h12v2h4v11h-4v2H72v-2H23v2H5v-2H2z"/>
          <path fill="#8f4426" d="M4 33h14v-2h56v1h16v8H73v-2H20v3H4z"/>
          <path fill="#d78045" d="M5 33h14v2H5zM74 32h15v2H74z"/>
          <path fill="#48200e" d="M8 37h3v2H8zM82 36h3v2h-3zM45 31h6v10h-6z"/>
          <path fill="#ffbf3e" d="M13 31h4v2h-2v7h2v2h-4zM76 30h4v11h-4v-2h2v-7h-2zM44 32h8v3h-8zM44 37h8v2h-8z"/>
          <g id="pz-lens">
            <path fill="#25130d" d="M28 20h10v2h4v3h3v5h2v10h-2v5h-3v3h-4v2H28v-2h-5v-3h-3v-5h-2V30h2v-5h3v-3h5z"/>
            <path fill="#b3611d" d="M28 22h10v2h4v3h2v5h1v7h-2v5h-3v2h-3v2h-9v-2h-4v-3h-2v-4h-2v-8h2v-4h2v-3h4z"/>
            <circle cx="33" cy="34" r="12" fill="#ffc549"/>
            <path fill="#fff0a4" d="M28 23h10v2H28v2h-3v4h-2v-4h2v-2h3zM40 40h2v2h-2v2h-4v-2h4z"/>
            <circle cx="33" cy="34" r="9" fill="#271910"/>
            <circle cx="33" cy="34" r="7.5" fill="#0b3944"/>
            <path fill="#21747b" d="M27 37 37 27l2 3-10 10zM31 41l9-9v5l-4 4z"/>
            <path fill="#b0edcf" d="M34 40h3v-2h2v-3h1v3h-2v2h-2v1h-2z"/>
            <path fill="#fffce1" d="M28 31h2v-2h4v2h-3v2h-3z"/>
          </g>
          <use href="#pz-lens" x="30"/>
        </g>
      </svg>
      <strong>${alt ? tx('CHOLIBKA!', 'DARN IT!') : tx('NA NOSZACH', 'STRETCHER TIME')}</strong>
      <span>${alt ? tx('Odwagi było dużo. Może zbyt dużo.', 'Plenty of courage. Maybe too much.')
        : tx('Gdyby kózka… i tak dalej.', 'Look before you leap… and all that.')}</span>
    </div>
    <div class="pz-hint"></div>`;
  const hint = view.querySelector<HTMLElement>('.pz-hint')!;
  const frame = view.querySelector('canvas')!;
  const input = new AbortController();
  const { signal } = input;
  cover.hidden = false;
  cover.setAttribute('aria-busy', 'true');
  beginMapIntro();
  consumeStrong();
  consumeHeal();
  cover.dataset.phase = 'rescue';
  cover.append(view);

  // WebGL's drawing buffer may be empty outside postrender.
  let captured!: () => void;
  const firstFrame = new Promise<void>(resolve => { captured = resolve; });
  const capture = () => {
    const src = game.canvas;
    const scale = Math.min(1, 1440 / src.width);
    frame.width = Math.round(src.width * scale);
    frame.height = Math.round(src.height * scale);
    try { frame.getContext('2d')?.drawImage(src, 0, 0, frame.width, frame.height); }
    catch { /* Lost context: keep the dark cover instead. */ }
    captured();
  };
  game.events.once('postrender', capture);

  let finish!: () => void;
  const presentation = new Promise<void>(resolve => { finish = resolve; });
  let ended = false;
  let loading: number | undefined;
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimeout(prompt);
    // No flash of the loading message for a destination already painted.
    loading = window.setTimeout(() => {
      view.dataset.waiting = 'true';
      hint.textContent = tx('Wczytywanie okolicy…', 'Loading the area…');
    }, 140);
    finish();
  };
  const start = performance.now();
  const prompt = window.setTimeout(() => {
    hint.textContent = matchMedia('(pointer:coarse)').matches
      ? tx('Dotknij, aby pominąć', 'Tap to skip')
      : tx('Kliknij lub naciśnij spację, aby pominąć', 'Click or press Space to skip');
  }, SKIP_AFTER);
  const timer = window.setTimeout(end, 2000);
  let quietAfter = 0;
  let escapeHeld = false;
  function intercept(e: Event) {
    if (e instanceof KeyboardEvent && (e.ctrlKey || e.metaKey || e.altKey)) return;
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
    if (e instanceof KeyboardEvent && e.key === 'Escape') escapeHeld = e.type === 'keydown';
    quietAfter = performance.now() + 300;
    if (performance.now() - start < SKIP_AFTER || ended) return;
    if (e.type === 'pointerdown' || (e instanceof KeyboardEvent && e.type === 'keydown' && !e.repeat)) end();
  }
  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'click', 'touchstart', 'touchend']) {
    window.addEventListener(type, intercept, { capture: true, passive: false, signal });
  }
  window.addEventListener('blur', () => { escapeHeld = false; }, { signal });

  return {
    firstFrame, presentation, signal,
    // A double tap / repeating Escape must not choose the first dialog button.
    quiet: () => !escapeHeld && performance.now() >= quietAfter,
    close() {
      input.abort();
      captured();
      game.events.off('postrender', capture);
      clearTimeout(prompt);
      clearTimeout(timer);
      clearTimeout(loading);
      finish();
      view.remove();
      if (cover.dataset.phase === 'rescue') hideLoadingMap();
    },
  };
}
