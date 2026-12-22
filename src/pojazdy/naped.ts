import { PREDKOSC_PIESZO_KMH } from '../czasPodrozy';
import { roznicaKata } from '../walka/celowanieReczne';
import type { RodzajP01 } from '../chibi/pojazd';

export const tempo = {rower:90, hulajnoga:110};

// Velocity in map axes before terrain modifiers. Releasing the stick brakes;
// the bicycle follows an arc, the scooter keeps its original acceleration model.
export class Naped {
  x=0;
  y=0;
  stop() { this.x=this.y=0; }
  krok(typ:RodzajP01, v:{x:number;y:number}, dt:number, baza:number) {
    const k=tempo[typ]/PREDKOSC_PIESZO_KMH;
    if(typ==='rower'){
      const predkosc=Math.hypot(this.x,this.y), zadana=Math.hypot(v.x,v.y)*k;
      const kat=predkosc ? Math.atan2(this.x,this.y) : Math.atan2(v.x,v.y);
      const skret=zadana ? roznicaKata(kat,Math.atan2(v.x,v.y)) : 0;
      // Tighter turns at low speed. Reduce speed for a hairpin without crossing zero.
      const limit=dt*(4.25-1.6*Math.min(1,predkosc/(baza*k)));
      const kierunek=kat+Math.max(-limit,Math.min(limit,skret));
      const cel=zadana*(.46+.54*Math.max(0,Math.cos(skret)));
      const zmiana=baza*k*dt/(cel<predkosc ? .24 : .85);
      const nowa=predkosc+Math.max(-zmiana,Math.min(zmiana,cel-predkosc));
      v.x=this.x=nowa*Math.sin(kierunek);
      v.y=this.y=nowa*Math.cos(kierunek);
      return;
    }
    const dx=v.x*k-this.x, dy=v.y*k-this.y;
    const hamuje=this.x*dx+this.y*dy<0;
    const max=baza*k*dt/(hamuje ? .24 : .65);
    const f=Math.min(1,max/(Math.hypot(dx,dy)||1));
    v.x=this.x+=dx*f;
    v.y=this.y+=dy*f;
  }
}
