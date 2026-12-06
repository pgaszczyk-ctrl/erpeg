// Włącznik zajętych budynków (osobno, żeby src/przejete.ts dało się liczyć w Node bez import.meta.env).
import { TEST } from './version';

/** Włączone na serwerze testowym; `?przejete=0|1` wymusza (pamiętane na urządzeniu). */
export function przejeteWlaczone() {
  try {
    const q = new URLSearchParams(location.search).get('przejete');
    if (q === '0' || q === '1') localStorage.setItem('exp-przejete', q);
    const z = localStorage.getItem('exp-przejete');
    if (z === '0' || z === '1') return z === '1';
  } catch { /* brak localStorage */ }
  return TEST;
}

