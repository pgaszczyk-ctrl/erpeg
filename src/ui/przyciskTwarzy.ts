import { tx } from '../i18n';
import { LICZBA_TWARZY, numerTwarzy, numerZarostu } from '../chibi/twarze';

export const kolejnaTwarz = (t?: number) => (numerTwarzy(t) + 1) % LICZBA_TWARZY;

export function opiszTwarz(b: HTMLButtonElement, t?: number) {
  const nr = numerTwarzy(t);
  const nazwa = [tx('Klasyczna', 'Classic'), tx('Pełna', 'Round'), tx('Owalna', 'Oval')][nr];
  b.title = tx('Zmień twarz', 'Change face') + ' · ' + (nr + 1) + '/' + LICZBA_TWARZY + ' · ' + nazwa;
  b.setAttribute('aria-label', b.title);
  if (!b.firstChild) b.innerHTML = '<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path fill-rule="evenodd" d="M5 1h6v1h2v2h2v7h-2v2h-2v2H5v-2H3v-2H1V4h2V2h2zm0 2v2H3v5h2v2h2v1h2v-1h2v-2h2V5h-2V3z"/><path d="M5 5h2v3H5zm4 0h2v3H9zM5 9h1v1h4V9h1v1h-1v1H6v-1H5z"/></svg>';
}

export const kolejnyZarost = (z?: number) => (numerZarostu('m',z) + 1) % 3;

export function opiszZarost(b: HTMLButtonElement, z?: number) {
  const nr = numerZarostu('m',z);
  const nazwa = [tx('Bez zarostu','Clean-shaven'), tx('Krótki zarost','Stubble'), tx('Dłuższa broda','Longer beard')][nr];
  b.title = tx('Zmień zarost','Change beard') + ' · ' + (nr+1) + '/3 · ' + nazwa;
  b.setAttribute('aria-label', b.title);
  if (!b.firstChild) b.innerHTML = '<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path fill-rule="evenodd" d="M1 2h2v4h2V5h2V4h2v1h2v1h2V2h2v8h-2v2h-2v2H9v1H7v-1H5v-2H3v-2H1zm4 6v1h1v1h4V9h1V8z"/></svg>';
}
