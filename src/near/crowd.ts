/** Use game postupdate times, including worker contention and composition.
 * Pause gaps do not count as slow frames. Hysteresis keeps labels stable. */
export class CrowdBudget {
  private names: {x:number;y:number;w:number;h:number}[] = [];
  /** Coordinates are rotated with the camera, in map units around the hero's
   * feet. Keep the centre clear and avoid collisions between ordinary names. */
  placeName(x:number, bottom:number, w:number, h:number, height:number, priority:boolean) {
    if (this.labels === Infinity) return true;
    const y = bottom-h/2;
    if (!priority) {
      if (Math.abs(x)<w/2+height*.35 && bottom>-height && bottom-h<0) return false;
      for (const n of this.names)
        if (Math.abs(x-n.x)<(w+n.w)/2+1 && Math.abs(y-n.y)<(h+n.h)/2+.5) return false;
    }
    this.names.push({x,y,w,h});
    return true;
  }
  private start = 0;
  private frames = 0;
  private last = 0;
  private slow = false;
  labels = Infinity;
  full = Infinity;
  trim = false;
  tick(now:number, count:number, mobile:boolean) {
    this.names.length = 0;
    if (!this.last || now-this.last > 500) {
      this.start = now;
      this.frames = 0;
    } else this.frames++;
    if (now-this.start >= 1000) {
      const ms = (now-this.start)/this.frames;
      if (ms > 30) this.slow = true;
      if (ms < 22) this.slow = false;
      this.start = now;
      this.frames = 0;
    }
    this.last = now;
    this.trim = this.slow || mobile;
    this.labels = count <= 10 ? Infinity : this.trim ? 8 : 16;
    this.full = count <= 10 ? Infinity : this.trim ? 4 : 8;
  }
}
