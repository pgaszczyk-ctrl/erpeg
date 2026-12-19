import type { Misja } from '../content/fabula';
import type { MissionState } from '../quests';

// A generated quest may be completed before the server has seen its acceptance.
// Carry the description until the completion is acknowledged, not on every save.
export class ZleceniaDoZapisu {
  private oczekujace = new Map<string, Misja>();

  ukoncz(m: Misja) {
    if (m.id.startsWith('gen-')) this.oczekujace.set(m.id, m);
  }

  migawka(gen: Record<string, Misja>, stany: Record<string, MissionState>) {
    const opis = Object.values(gen).filter(m => stany[m.id] === 'active' || stany[m.id] === 'goal');
    const potwierdzenia = [...this.oczekujace.values()].filter(m => stany[m.id] === 'done');
    const aktywne = new Set(opis.map(m => m.id));
    const missions: Record<string, MissionState> = {};
    for (const [id, st] of Object.entries(stany)) {
      if (!id.startsWith('gen-') || st === 'done' || aktywne.has(id)) missions[id] = st;
    }
    return {
      gen: opis.concat(potwierdzenia), missions,
      potwierdz: () => {
        for (const m of potwierdzenia) if (this.oczekujace.get(m.id) === m) this.oczekujace.delete(m.id);
      },
    };
  }
}
