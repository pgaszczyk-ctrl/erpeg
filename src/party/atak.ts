// Cosmetic only: no target, damage or combat authority in this module.
export type RodzajAtaku = 'cios' | 'mocny' | 'luk' | 'czar';
export const RODZAJE_ATAKU: readonly RodzajAtaku[] = ['cios', 'mocny', 'luk', 'czar'];
export const ATAK_WIDOCZNY_MS = 1500; // legacy peers
export const ATAK_HISTORIA_MS = 3000;
export const ATAK_LIMIT = 8;
export const ATAK_NUMER_MAX = 999999;
export const ATAK_NOWY_PEER_MS = 400;
export const ATAK_KOLEJKA_MS = 3500;
// [sequence, kind, map-relative angle, age at the moment of sending]
export type ZdarzenieAtaku = [number, RodzajAtaku, number, number];
export type HistoriaAtakow = { stream: string; events: ZdarzenieAtaku[] };
type LokalnyAtak = { numer: number; rodzaj: RodzajAtaku; kat: number; kiedy: number };
const now = () => performance.now();
const nowyStream = () => Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(16).padStart(8, '0')).join('');

// A factory also permits deterministic independent clients in the transport test.
export function dziennikAtakow(makeStream = nowyStream) {
  let stream = makeStream(), numer = 0;
  const events: LokalnyAtak[] = [];
  function reset() { stream = makeStream(); numer = 0; events.length = 0; }
  function prune(t: number) {
    while (events.length && t - events[0].kiedy >= ATAK_HISTORIA_MS) events.shift();
  }
  function zapisz(r: RodzajAtaku, k: number, t = now()) {
    if (numer === ATAK_NUMER_MAX) reset(); // new stream, never guess at wrap
    prune(t);
    if (events.length === ATAK_LIMIT) events.shift();
    events.push({ numer: ++numer, rodzaj: r, kat: k, kiedy: t });
  }
  function ostatni(t = now()) {
    prune(t);
    const e = events[events.length - 1];
    return e && t - e.kiedy < ATAK_WIDOCZNY_MS ? { numer: e.numer, rodzaj: e.rodzaj, kat: e.kat } : undefined;
  }
  function historia(t = now(), angle = (k: number) => k): HistoriaAtakow | undefined {
    prune(t);
    return events.length ? { stream, events: events.map(e => [e.numer, e.rodzaj, angle(e.kat), Math.max(0, Math.floor(t - e.kiedy))]) } : undefined;
  }
  return { zapisz, ostatni, historia, reset };
}
const lokalny = dziennikAtakow();
export const zapiszAtak = lokalny.zapisz;
export const ostatniAtak = lokalny.ostatni;
export const historiaAtakow = lokalny.historia;
export const resetHistoriiAtakow = lokalny.reset;

const int = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
const katOK = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 3.15;
export function validHistoria(v: unknown): v is HistoriaAtakow {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const h = v as Partial<HistoriaAtakow>;
  if (Object.keys(h).length !== 2 || typeof h.stream !== 'string' || !/^[0-9a-f]{16}$/.test(h.stream) ||
      !Array.isArray(h.events) || h.events.length < 1 || h.events.length > ATAK_LIMIT) return false;
  let nr = 0, age = ATAK_HISTORIA_MS;
  for (const e of h.events) {
    if (!Array.isArray(e) || e.length !== 4 || !int(e[0], nr + 1, ATAK_NUMER_MAX) ||
        !RODZAJE_ATAKU.includes(e[1]) || !katOK(e[2]) || !int(e[3], 0, age)) return false;
    nr = e[0]; age = e[3];
  }
  return true;
}
export type OdebranyAtak = { id: string; kind: RodzajAtaku; angle: number; expires: number };
type AttackPose = { attacks?: HistoriaAtakow; attack?: number; attackKind?: RodzajAtaku; attackAngle?: number };

// One cursor per member seat, retained if its visual actor temporarily disappears.
export class AttackCursor {
  private stream?: string;
  private last = 0;
  private legacy?: number;
  private initialized = false;
  private retired: string[] = [];
  receive(pose: AttackPose, t: number, ageMs: number, freshOnly = false): OdebranyAtak[] {
    const limit = !this.initialized || freshOnly ? ATAK_NOWY_PEER_MS : ATAK_HISTORIA_MS;
    this.initialized = true;
    if (!Number.isFinite(ageMs) || ageMs < 0) return [];
    const out: OdebranyAtak[] = [];
    const h = pose.attacks;
    if (h !== undefined) {
      if (!validHistoria(h) || this.retired.includes(h.stream)) return out;
      if (h.stream !== this.stream) {
        if (this.stream) {
          this.retired.push(this.stream);
          if (this.retired.length > ATAK_LIMIT) this.retired.shift();
        }
        this.stream = h.stream; this.last = 0;
      }
      for (const [seq, kind, angle, age] of h.events) {
        if (seq <= this.last) continue;
        this.last = seq; // also consume stale events; never replay them later
        const total = age + ageMs;
        if (total < limit) {
          // A burst that passed the freshness check needs enough display time
          // even on a busy device. Never admit a stale event after a reconnect.
          // Reserve one compressed swing (250 ms) plus frame preparation
          // (95 ms rounded up) per preceding *accepted* event. Duplicate
          // snapshots cannot extend the deadline of an existing queue item.
          const playback = h.events.length > 1 ? Math.min(ATAK_KOLEJKA_MS, 2000 + out.length * 350) : 0;
          out.push({ id: h.stream + ':' + seq, kind, angle, expires: t + Math.max(playback, ATAK_KOLEJKA_MS - total) });
        }
      }
    } else if (!this.stream && int(pose.attack, 1, ATAK_NUMER_MAX) &&
        RODZAJE_ATAKU.includes(pose.attackKind as RodzajAtaku) && katOK(pose.attackAngle)) {
      // Old client: only the one actual event is known. Never invent missing ones.
      const diff = this.legacy === undefined ? 1 : (pose.attack - this.legacy + ATAK_NUMER_MAX) % ATAK_NUMER_MAX;
      if (diff > 0 && diff <= ATAK_NUMER_MAX / 2) {
        this.legacy = pose.attack;
        if (ageMs < Math.min(limit, ATAK_NOWY_PEER_MS)) out.push({ id: 'legacy:' + pose.attack,
          kind: pose.attackKind!, angle: pose.attackAngle, expires: t + ATAK_KOLEJKA_MS - ageMs });
      }
    }
    return out;
  }
}

// Bounded pending queue, independent of the current in-flight animation.
export function enqueueAttacks(queue: OdebranyAtak[], events: OdebranyAtak[], t: number) {
  for (let i = queue.length - 1; i >= 0; i--) if (queue[i].expires <= t) queue.splice(i, 1);
  for (const e of events) {
    if (e.expires <= t) continue;
    if (queue.length === ATAK_LIMIT) queue.shift();
    queue.push(e);
  }
}
export function nextAttack(queue: OdebranyAtak[], t: number) {
  while (queue.length) {
    const e = queue.shift()!;
    if (e.expires > t) return e;
  }
  return undefined;
}

/** The actual 16-direction renderer transform, including map and camera rotation. */
export const kierunekAtaku = (kat: number, south: number, quarter: number) =>
  ((Math.round((kat + south - quarter * Math.PI / 2) * 8 / Math.PI) % 16) + 16) % 16;
