// Fixed profiles make the exhaust repeatable in tests without using the game's RNG.
const cecha=(i:number,k:number)=>((i*k)%31)/30;
export const obloczki=Array.from({length:30},(_,j)=>{
  const i=j+1;
  return {
    czas:1.28+.57*cecha(i,17), wzlot:8+4*cecha(i,7),
    promien:2.55+1.35*cecha(i,13), wzrost:.65+.62*cecha(i,23),
    dryf:3.2*(cecha(i,11)-.5), faza:Math.PI*2*cecha(i,19),
    platki:Array.from({length:3+j%3},(_,n)=>{
      const a=2*Math.PI*(n/(3+j%3)+cecha(i,29));
      return {x:.49*Math.cos(a),y:.44*Math.sin(a),r:.37+.33*cecha(i+n,7)};
    })
  };
});
type Dymek={wzor:typeof obloczki[number];wiek:number;x:number;y:number;moc:number;tempo:number};

export class Para {
  moc=0;
  readonly dymki:Dymek[]=[];
  private faza=0;
  private nr=0;
  // Offsets are relative to the rider in map axes. Old puffs keep their course in a turn.
  krok(dt:number,kat:number|undefined,dx:number,dy:number,skala:number) {
    if(dt<=0) return;
    if(dt>.5 || Math.hypot(dx,dy)>1000*dt){
      this.dymki.length=this.moc=this.faza=0;
      return;
    }
    const tempo=Math.min(1,Math.hypot(dx,dy)/(dt*38*skala));
    const cel=kat===undefined || tempo<.03 ? 0 : Math.min(1,.48+.68*tempo);
    this.moc+=Math.max(-dt*.86,Math.min(dt*.48,cel-this.moc));
    for(let i=this.dymki.length-1;i>=0;i--){
      const d=this.dymki[i];
      d.wiek+=dt;
      if(d.wiek>=d.wzor.czas){this.dymki.splice(i,1);continue;}
      d.x-=dx*.46;
      d.y-=dy*.46;
    }
    if(kat===undefined){this.faza=this.moc=0;return;}
    const hz=1.6+this.moc*(6.6+2.6*tempo);
    this.faza+=dt*hz;
    while(this.faza>=1) {
      this.faza--;
      const wiek=this.faza/hz;
      const komin=-8.45*.6*skala;
      this.dymki.push({wzor:obloczki[this.nr++%obloczki.length],wiek,moc:this.moc,tempo,
        x:komin*Math.sin(kat)-dx*.46*wiek/dt,y:komin*Math.cos(kat)-dy*.46*wiek/dt});
    }
  }
  rysuj(rysuj:(d:Dymek,wys:number,r:number,alfa:number)=>void) {
    for(const d of this.dymki){
      const {wzor:w,moc,tempo,wiek}=d, t=wiek/w.czas;
      const wys=wiek*w.wzlot*(.48+.55*moc+.28*tempo)*(.74+.4*t);
      const r=.39+w.promien*(.45+.53*moc+.19*tempo)*Math.pow(t,w.wzrost);
      const alfa=(.18+.32*moc)*Math.min(1,wiek*9)*(1-t*t)**2;
      rysuj(d,wys,r,alfa);
    }
  }
}
