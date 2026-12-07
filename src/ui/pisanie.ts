import Phaser from 'phaser';
import { szybkoscTekstu, ZNAKI_NA_S } from '../ustawieniaGracza';

/**
 * One writing mechanism for every text that appears letter by letter (owner, 7 Dec 2026): dialog windows
 * (UIScene) and the bubbles over people's heads. Graphemes, not UTF-16 units, so Polish letters and emoji
 * never break; short pauses after punctuation; the speed comes from the player's setting.
 */
/** Extra pauses while writing, in letters' time: after a comma-like mark, a sentence end, a paragraph. */
const PAUZA_PRZECINEK = 3, PAUZA_ZDANIE = 8, PAUZA_AKAPIT = 6;

const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
/** Splits text into what the eye sees as single characters (Polish letters with marks, emoji with modifiers). */
export function grafemy(t: string): string[] {
  return segmenter ? Array.from(segmenter.segment(t), (s) => s.segment) : Array.from(t);
}
/** The writing schedule for wrapped lines (blank line = paragraph break), at `naS` graphemes per second. */
export function planPisania(linie: string[][], naS: number) {
  const ms = 1000 / Math.max(1, naS);
  const czasy: number[] = [];
  const akapity: number[] = [];
  let t = 0;
  linie.forEach((g) => {
    if (!g.join('').trim()) {
      // A blank line (its spaces count as already written): the paragraph before it ends here.
      const bylTekst = czasy.length > 0;
      for (let k = 0; k < g.length; k++) czasy.push(t);
      if (bylTekst && akapity[akapity.length - 1] !== czasy.length) { akapity.push(czasy.length); t += PAUZA_AKAPIT * ms; }
      return;
    }
    g.forEach((z, j) => {
      czasy.push(t);
      t += ms;
      const dalej = g[j + 1];
      if (/^[.!?…]$/.test(z) && (dalej === undefined || /^\s$/.test(dalej))) t += PAUZA_ZDANIE * ms;
      else if (/^[,;:—–]$/.test(z)) t += PAUZA_PRZECINEK * ms;
    });
  });
  return { czasy, akapity, razem: czasy.length };
}

/** Graphemes per second now (0 = the player wants everything at once). */
export function znakowNaSekunde() {
  return ZNAKI_NA_S[szybkoscTekstu()];
}

/**
 * Writes `full` into a Phaser text (a bubble over someone's head) letter by letter. The text keeps the size of
 * the whole line from the start, so its background doesn't grow while writing. Returns a stop function.
 */
export function piszWTekscie(t: Phaser.GameObjects.Text, full: string): () => void {
  const naS = znakowNaSekunde();
  t.setText(full);
  if (!naS) return () => {};
  t.setFixedSize(t.width, t.height);
  const g = grafemy(full);
  const { czasy, razem } = planPisania([g], naS);
  const start = t.scene.time.now;
  let n = 0;
  t.setText('');
  const ev = t.scene.time.addEvent({ delay: 16, loop: true, callback: () => {
    if (!t.active) { ev.remove(); return; }
    const czas = t.scene.time.now - start;
    while (n < razem && czasy[n] <= czas) n++;
    t.setText(g.slice(0, n).join(''));
    if (n >= razem) ev.remove();
  } });
  return () => { ev.remove(); if (t.active) t.setText(full); };
}

/**
 * Marks where a dialog's task line starts (owner, 7 Dec 2026: „najpierw dialog, zadanie kursywą i miedzianą
 * czcionką”): the paragraph after this invisible character is drawn in copper italics. Put it at the end of the text.
 */
export const ZNAK_ZADANIA = '\u2063';
