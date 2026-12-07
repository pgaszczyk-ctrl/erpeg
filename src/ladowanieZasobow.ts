import Phaser from 'phaser';
import { report } from './errlog';

/** Tries per file before giving up (owner, 7 Dec 2026: „ponowna próba, max 3, zamiast cichego braku grafiki”). */
const PROB = 3;
/** Pause before the next try, ×try number. */
const ODSTEP_MS = 700;

/**
 * A file a scene's loader failed to fetch is logged with its name and fetched again (up to PROB times in all),
 * instead of the picture silently missing. Hooks every loader of the scene once.
 */
const PODPIETE = new WeakSet<Phaser.Loader.LoaderPlugin>();

export function ponawiajZasoby(scene: Phaser.Scene) {
  // A restarted scene keeps its loader: hook it only once.
  if (PODPIETE.has(scene.load)) return;
  PODPIETE.add(scene.load);
  const proby = new Map<string, number>();
  scene.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
    const id = `${file.type}:${file.key}`;
    const n = (proby.get(id) ?? 1);
    const url = typeof file.url === 'string' ? file.url : file.key;
    if (n >= PROB) {
      console.error(`[zasoby] Nie udało się wczytać „${url}” po ${PROB} próbach.`);
      report('asset', `${url} (${PROB} prób)`);
      return;
    }
    proby.set(id, n + 1);
    console.warn(`[zasoby] Nie wczytano „${url}” – ponawiam (próba ${n + 1}/${PROB}).`);
    setTimeout(() => {
      if (!scene.sys.isActive() && !scene.sys.isPaused() && !scene.sys.isSleeping()) return;
      const Klasa = file.constructor as new (loader: Phaser.Loader.LoaderPlugin, cfg: Record<string, unknown>) => Phaser.Loader.File;
      const cfg = { ...(file.config as Record<string, unknown> | undefined), key: file.key, url: file.url };
      try {
        scene.load.addFile(new Klasa(scene.load, cfg));
        if (!scene.load.isLoading()) scene.load.start();
      } catch (e) {
        console.error(`[zasoby] Ponowne wczytanie „${url}” się nie udało:`, e);
      }
    }, ODSTEP_MS * n);
  });
}
