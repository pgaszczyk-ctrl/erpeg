/** A failed module load or a lost worker must never permanently occupy a drawing slot.
 * Replay only outstanding jobs. The watchdog measures silence, not total queue time.
 * Writers keep the original input buffers until the job finishes. */
export class WorkerGrafiki<T extends { nr?: number; id?: number }> {
  private worker?: Worker;
  private oczekuje = new Map<number, { dane: unknown; rezerwa: () => void }>();
  private start?: unknown;
  private timer?: number;
  private proby = 0;
  private ponowPo = 0;
  constructor(private utworz: () => Worker, private wynik: (d: T) => void, private limitMs = 18000) {
    this.otworz();
  }
  private otworz() {
    try {
      const w = this.worker = this.utworz();
      w.onmessage = ({ data }: MessageEvent<T>) => {
        if (w !== this.worker) return;
        const id = data.nr ?? data.id;
        if (id === undefined || !this.oczekuje.delete(id)) return;
        this.proby = 0;
        this.odlicz();
        this.wynik(data);
      };
      w.onerror = e => { e.preventDefault(); this.awaria(w); };
      w.onmessageerror = () => this.awaria(w);
      if (this.start) w.postMessage(this.start);
      for (const z of this.oczekuje.values()) w.postMessage(z.dane);
      this.odlicz();
    } catch { this.awaria(this.worker); }
  }
  private odlicz() {
    window.clearTimeout(this.timer);
    const w = this.worker;
    if (w && this.oczekuje.size) this.timer = window.setTimeout(() => this.awaria(w), this.limitMs);
  }
  private awaria(w?: Worker) {
    if (this.worker !== w) return;
    w?.terminate();
    this.worker = undefined;
    window.clearTimeout(this.timer);
    if (++this.proby <= 1) { this.otworz(); return; }
    this.ponowPo = performance.now() + 15000;
    const zadania = [...this.oczekuje.values()];
    this.oczekuje.clear();
    for (const z of zadania) window.setTimeout(z.rezerwa, 0);
  }
  przygotuj(dane: unknown) {
    this.start = dane;
    try { this.worker?.postMessage(dane); } catch { this.awaria(this.worker); }
  }
  zlec(id: number, dane: unknown, rezerwa: () => void) {
    if (!this.worker && performance.now() > this.ponowPo) { this.proby = 0; this.otworz(); }
    const w = this.worker;
    if (!w) { window.setTimeout(rezerwa, 0); return; }
    this.oczekuje.set(id, { dane, rezerwa });
    if (this.oczekuje.size === 1) this.odlicz();
    try { w.postMessage(dane); } catch { this.awaria(w); }
  }
}
