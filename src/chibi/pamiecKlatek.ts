// Frames computed on this device are kept between visits (owner, 20 Dec 2026: „rozwiąż raz na zawsze problem
// niezaładowanych zasobów”): the hero's and the party's poses (and the rare creature/townsfolk poses that are not in
// the ready-made atlas) go to IndexedDB with the renderer's version in the key, so the next visit shows them at once
// instead of waiting for the workers. Capped at MAKS frames (oldest written go first); other versions are dropped.
import type { BazaKroku } from './bronWRuchu';

export type ZapisanaKlatka = {
  w: number; h: number; ox: number; oy: number; px: ArrayBuffer; t: number;
  baza?: BazaKroku; ostrze?: unknown; lina?: unknown;
};

const BAZA = 'exp-chibi-klatki', MAGAZYN = 'k';
/** Frames kept on the device (~10–20 kB each). */
export const MAKS = 3000;

export class PamiecKlatek {
  /** Keys (without the version) stored for the current renderer version. */
  readonly klucze = new Set<string>();
  private db?: IDBDatabase;
  private doZapisu = new Map<string, ZapisanaKlatka>();
  private zapisujeDo = 0;
  readonly gotowa: Promise<void>;

  constructor(private wersja: string) {
    this.gotowa = new Promise((ok) => {
      if (!wersja || typeof indexedDB === 'undefined') { ok(); return; }
      let req: IDBOpenDBRequest;
      try { req = indexedDB.open(BAZA, 1); } catch { ok(); return; }
      req.onupgradeneeded = () => { const s = req.result.createObjectStore(MAGAZYN); s.createIndex('t', 't'); };
      req.onerror = () => ok();
      req.onblocked = () => ok();
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(MAGAZYN, 'readwrite');
        const s = tx.objectStore(MAGAZYN);
        const pre = wersja + '|';
        const r = s.getAllKeys();
        r.onsuccess = () => {
          let ile = 0;
          for (const k of r.result as string[]) {
            if (typeof k === 'string' && k.startsWith(pre)) { this.klucze.add(k.slice(pre.length)); ile++; }
            else s.delete(k);
          }
          // Too many: drop the oldest written.
          if (ile > MAKS) {
            let zbedne = ile - Math.floor(MAKS * 0.8);
            s.index('t').openKeyCursor().onsuccess = (e) => {
              const c = (e.target as IDBRequest<IDBCursor | null>).result;
              if (!c || zbedne <= 0) return;
              s.delete(c.primaryKey);
              this.klucze.delete(String(c.primaryKey).slice(pre.length));
              zbedne--;
              c.continue();
            };
          }
        };
        tx.oncomplete = () => { this.db = db; ok(); };
        tx.onerror = () => { this.db = db; ok(); };
      };
    });
  }

  ma(klucz: string) { return this.klucze.has(klucz); }

  pobierz(klucz: string): Promise<ZapisanaKlatka | undefined> {
    const db = this.db;
    if (!db) return Promise.resolve(undefined);
    return new Promise((ok) => {
      try {
        const r = db.transaction(MAGAZYN, 'readonly').objectStore(MAGAZYN).get(this.wersja + '|' + klucz);
        r.onsuccess = () => ok(r.result as ZapisanaKlatka | undefined);
        r.onerror = () => ok(undefined);
      } catch { ok(undefined); }
    });
  }

  /** Remember a computed frame (written in batches, about once a second). */
  zapisz(klucz: string, k: ZapisanaKlatka) {
    if (!this.db || this.klucze.has(klucz)) return;
    this.klucze.add(klucz);
    this.doZapisu.set(klucz, k);
    if (!this.zapisujeDo) this.zapisujeDo = setTimeout(() => this.zapiszTeraz(), 1000) as unknown as number;
  }

  private zapiszTeraz() {
    this.zapisujeDo = 0;
    const db = this.db;
    if (!db || !this.doZapisu.size) return;
    const paczka = this.doZapisu;
    this.doZapisu = new Map();
    try {
      const s = db.transaction(MAGAZYN, 'readwrite').objectStore(MAGAZYN);
      for (const [klucz, k] of paczka) s.put(k, this.wersja + '|' + klucz);
    } catch { for (const klucz of paczka.keys()) this.klucze.delete(klucz); }
  }
}
