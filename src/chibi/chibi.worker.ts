import { renderuj } from './rysownik';

// Liczy klatki ludzika-chibi w tle (ok. 50 ms każda), żeby gra się nie przycinała.
self.onmessage = (e: MessageEvent<{ id: number; o: unknown; yaw: number; faza: number; H: number }>) => {
  const { id, o, yaw, faza, H } = e.data;
  let r;
  try {
    r = renderuj(o, yaw, faza, H);
  } catch (error) {
    // Always return the job id. A single bad outfit must not stall the shared queue.
    console.error('chibi: render failed', error);
    self.postMessage({ id, failed: true });
    return;
  }
  (self as unknown as Worker).postMessage({ id, w: r.w, h: r.h, ox: r.ox, oy: r.oy, baza: r.baza, ostrze: r.ostrze, lina: r.lina, px: r.px.buffer }, [r.px.buffer, ...(r.baza ? [r.baza.tlo.buffer, r.baza.z.buffer] : [])]);
};
