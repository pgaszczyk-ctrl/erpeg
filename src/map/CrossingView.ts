import type Phaser from 'phaser';
import { rotate } from './obrot';
import { apronLengthM, apronWidthM, tunnelLight, type Axis, type Crossings, type Level } from './poziomy';

type Pt = { x: number; y: number };
const dots = 2,
  tile = 160;
const ash = ['#7b7174', '#8e817d', '#978883', '#80787a', '#776c70', '#a49182'];
const granite = ['#b9a693', '#d5c1a8', '#ae9d93', '#b4a296', '#c7b8aa'];
const slate = ['#777279', '#87817f', '#7d7677', '#827c7c', '#6d696e', '#908781'];
const ink = '#332c39',
  brass = '#c1995d';

// All art is baked in map coordinates. Project vertical offsets towards screen up
// even after a camera turn. Use the same axis & pier footprints as the physics.
class Masonry {
  g: CanvasRenderingContext2D;
  a: Axis;
  m: number;
  up: Pt;
  seed = 271;
  constructor(g: CanvasRenderingContext2D, a: Axis, m: number, q: number) {
    this.g = g;
    this.a = a;
    this.m = m;
    this.up = rotate(0.27, -1, -q);
  }
  pick(colors: string[]) {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return colors[(this.seed >>> 0) % colors.length];
  }
  p(s: number, d: number, z = 0) {
    const half = this.a.level === -1 ? this.a.width / (5.4 * this.m) : 1;
    const t = this.a.at(s * this.m, d * this.m * half);
    return { x: t.x + this.up.x * z * this.m, y: t.y + this.up.y * z * this.m };
  }
  path(points: Pt[], color: string, w = 0) {
    const g = this.g;
    g.beginPath();
    for (const p of points) g.lineTo(p.x, p.y);
    if (w) {
      g.lineJoin = 'round';
      g.strokeStyle = color;
      g.lineWidth = w * this.m;
      g.stroke();
    } else {
      g.fillStyle = color;
      g.closePath();
      g.fill();
    }
  }
  glow(p: Pt, r: number, color: string) {
    const g = this.g,
      R = r * this.m;
    const l = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
    l.addColorStop(0, color);
    l.addColorStop(1, '#ffb13a00');
    g.fillStyle = l;
    g.fillRect(p.x - R, p.y - R, 2 * R, 2 * R);
  }
  light(s: number, d: number, z: number) {
    const p = this.p(s, d, z),
      g = this.g,
      m = this.m;
    this.path([this.p(s, d, z - 3), p], ink, 0.85);
    this.glow(p, 5, '#ff9b3766');
    this.glow(p, 2.4, '#ffbb36aa');
    g.save();
    g.translate(p.x, p.y);
    g.rotate((Math.round(Math.atan2(this.up.x, -this.up.y) / (Math.PI / 2)) * Math.PI) / 2);
    g.scale(m, m);
    for (const [w, h, c] of [
      [2.3, 3, ink],
      [1.6, 2.1, '#f59631'],
      [0.95, 1.8, '#fff6bb'],
    ] as const) {
      g.fillStyle = c;
      g.fillRect(-w / 2, -h / 2, w, h);
    }
    g.fillStyle = brass;
    g.fillRect(-1.3, -1.7, 2.6, 0.45);
    g.fillRect(-0.32, -2.25, 0.64, 0.65);
    g.restore();
  }
  face(s: number, t: number, d: number, z: number, h: number, c: string) {
    this.path([this.p(s, d, z), this.p(t, d, z), this.p(t, d, h), this.p(s, d, h)], c);
  }
  pier(s: number, d: number, h: number) {
    const e = d - Math.sign(d) * 3;
    this.path([this.p(s + 1.65, d), this.p(s + 1.65, e), this.p(s + 1.65, e, h), this.p(s + 1.65, d, h)], '#514655');
    this.face(s - 1.65, s + 1.65, d, 0, h, ink);
    for (let i = 0; i < h; i += 1.25) {
      this.face(s - 1.58, s + 1.58, d, i, i + 1.05, this.pick(ash));
      this.path([this.p(s - 1.5, d, i + 1), this.p(s + 1.5, d, i + 1)], '#dfcba283', 0.23);
    }
    for (const z of [0.6, 3.8, h - 1]) {
      this.face(s - 1.96, s + 1.96, d, z - 0.4, z + 0.44, '#4e444d');
      this.face(s - 1.96, s + 1.96, d, z, z + 0.43, '#c6af96');
    }
  }
  arch(s: number, t: number, d: number, h: number) {
    const mid = (s + t) / 2,
      w = (t - s) / 2 - 1.5;
    const pt = (a: number, k = 0) => this.p(mid - (w + k) * Math.cos(a), d, 3.8 + (h - 6.1 + k) * Math.sin(a));
    const arc = Array.from({ length: 25 }, (_, i) => pt((i * Math.PI) / 24));
    this.path([this.p(s + 1.5, d, h), ...arc, this.p(t - 1.5, d, h)], '#574e58');
    this.g.save();
    this.g.clip();
    for (let z = 4; z < h; z += 1.35)
      for (let x = s - (((z * 10) | 0) % 3); x < t; x += 3) this.face(x, x + 2.86, d, z, z + 1.2, this.pick(ash));
    this.g.restore();
    this.path(arc, ink, 1.3);
    for (let i = 0; i < 19; i++) {
      const a = (i * Math.PI) / 19,
        b = a + Math.PI / 19,
        k = i === 9 ? 2 : 1.35;
      const block = [pt(a), pt(b), pt(b, k), pt(a, k)];
      this.path(block, i === 9 ? '#e1ac59' : this.pick(granite));
      this.path(block, ink, 0.35);
      this.path([block[2], block[3]], '#f6e5c4', 0.28);
    }
  }
  deck() {
    const m = this.m,
      a = this.a,
      L = a.length / m,
      W = a.width / m;
    const h = (s: number) => a.lift(s * m);
    const side = this.up.x * a.segments[0].v - this.up.y * a.segments[0].u > 0 ? 1 : -1;
    const line = (s: number, t: number, d: number, z: number, color: string, w: number) => {
      const pts = [this.p(s, d, h(s) + z)];
      for (let x = s + 2; x < t; x += 2) pts.push(this.p(x, d, h(x) + z));
      pts.push(this.p(t, d, h(t) + z));
      this.path(pts, color, w);
    };
    const piers = a.piers.map((s) => s / m);
    const edge = (d: number) => Array.from({ length: Math.ceil(L) + 1 }, (_, i) => this.p(Math.min(i, L), d));
    this.path([...edge(-W), ...edge(W + 2).reverse()], '#211a3555');
    for (const sign of [-side, side]) {
      const d = sign * W;
      for (const s of piers) this.pier(s, d, h(s));
      for (let i = 1; i < piers.length; i++) this.arch(piers[i - 1], piers[i], d, h(piers[i]));
      for (const [s, t] of [
        [0, piers[0] ?? a.start / m],
        [piers[piers.length - 1] ?? L - a.end / m, L],
      ]) {
        for (let x = s; x < t; x += 2) {
          const y = Math.min(t, x + 2.05);
          this.path([this.p(x, d), this.p(y, d), this.p(y, d, h(y)), this.p(x, d, h(x))], this.pick(ash));
        }
      }
      for (const s of piers) this.light(s, d, 5.6);
      // Copper pipes run just below the cornice.
      if (piers.length > 1)
        for (const z of [-1.4, -2.25]) {
          line(piers[0], piers[piers.length - 1], d, z, ink, 0.8);
          line(piers[0], piers[piers.length - 1], d, z + 0.14, '#be8850', 0.32);
        }
    }
    // Continuous ribbon beneath the individually cut setts. Samples overlap at curved joins.
    const top = (s: number, d: number) => this.p(s, d, h(s));
    const row = (d: number) => Array.from({ length: Math.ceil(L) + 1 }, (_, i) => top(Math.min(i, L), d));
    this.path([...row(-W), ...row(W).reverse()], '#514b53');
    for (let j = 0; j < Math.floor((2 * W) / 1.5); j++) {
      const d = -W + 1.5 * j;
      for (let x = -1.4 * (j % 2); x < L; x += 2.9) {
        const s = Math.max(0, x),
          t = Math.min(L, x + 2.81);
        this.path([top(s, d), top(t, d), top(t, d + 1.41), top(s, d + 1.41)], this.pick(slate));
        this.path([top(s, d), top(t, d)], '#f8e6d44a', 0.19);
      }
    }
    for (const k of [-1, 1]) {
      const d = k * W;
      line(0, L, d - k * 2, 0, '#cba774b8', 0.52);
      line(0, L, d, 0, ink, 1.8);
      line(0, L, d, 0.35, '#cab69c', 0.85);
      for (let s = 1; s < L; s += 4) {
        this.face(s - 0.44, s + 0.44, d, h(s), h(s) + 3.1, ink);
        this.face(s - 0.52, s + 0.52, d, h(s) + 2.85, h(s) + 3.25, brass);
        if (s % 20 === 1) this.light(s, d, h(s) + 5.25);
      }
      for (const z of [1.1, 2.7]) {
        line(0, L, d, z, ink, 0.8);
        line(0, L, d, z + 0.23, brass, 0.28);
      }
    }
  }
  // The headwall on the far side is seen from above. Its opening is hidden by the road.
  // Project the shadow onto the service road, always outwards from the portal.
  portals(q: number, first: boolean) {
    const L = this.a.length / this.m;
    const axis = this.a.segments[0];
    const facing = rotate(axis.u, axis.v, q).y;
    for (const s of [first ? 0 : L]) {
      const out = s === 0 ? -1 : 1;
      const at = (u: number, d: number, z = 0) => this.p(s + out * u, d, z);
      const far = out * facing < 0;
      const width = apronWidthM;
      const g = this.g;
      g.save();
      for (let j = 0; j < apronLengthM / 1.5; j++) {
        const a = j * 1.5,
          b = a + 1.5;
        g.globalAlpha = Math.min(1, (apronLengthM - a) / 6);
        for (let i = -3; i < 3; i++) {
          const left = i / 3,
            right = (i + 1) / 3;
          this.path(
            [at(a, left * width(a)), at(a, right * width(a)), at(b, right * width(b)), at(b, left * width(b))],
            this.pick(slate),
          );
        }
      }
      g.restore();
      const p0 = at(0, 0),
        p1 = at(far ? 8 : 4, 0);
      const shade = g.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
      shade.addColorStop(0, '#121122f5');
      shade.addColorStop(0.38, '#211d37b5');
      shade.addColorStop(1, '#211d3700');
      g.beginPath();
      for (const p of [at(0, -5.5), at(0, 5.5), at(8, 3.8), at(8, -3.8)]) g.lineTo(p.x, p.y);
      g.fillStyle = shade;
      g.fill();
      if (far) {
        // Low stone coping follows the shoulder. The flared retaining walls lead down to the path.
        for (const k of [-1, 1]) {
          for (let j = 0; j < 5; j++) {
            const a = j * 1.6,
              b = a + 1.6;
            const v = (u: number, z: number) => at(u, k * (5.4 + 0.22 * u), z);
            const h = (u: number) => 3.4 - 0.34 * u;
            const face = [v(a, 0), v(b, 0), v(b, h(b)), v(a, h(a))];
            this.path(face, this.pick(ash));
            this.path(face, ink, 0.19);
            this.path([face[2], face[3]], '#d2bfa2', 0.55);
          }
        }
        for (let i = -5; i < 5; i++) {
          const a = i * 2,
            b = a + 2;
          const h = Math.abs(a + 1) === 9 ? 2.45 : 1.85;
          this.path([at(0, a), at(0, b), at(0, b, h), at(0, a, h)], this.pick(ash));
          const cap = [at(0, a, h), at(0, b, h), at(-1.3, b, h), at(-1.3, a, h)];
          this.path(cap, this.pick(granite));
          this.path([...cap, cap[0]], ink, 0.2);
          this.path([cap[2], cap[3]], '#ead9b7', 0.23);
        }
        this.path([at(-1.3, -10), at(-1.3, 10)], ink, 0.45);
        continue;
      }
      const pt = (a: number, k = 0) => this.p(s, (5.4 + k) * Math.cos(a), 3 + (7 + k) * Math.sin(a));
      const arch = Array.from({ length: 21 }, (_, i) => pt((i * Math.PI) / 20));
      this.path([this.p(s, -5.4), this.p(s, 5.4), ...arch], '#181724');
      for (let i = 0; i < 13; i++) {
        const a = (i * Math.PI) / 13,
          b = a + Math.PI / 13;
        const block = [pt(a), pt(b), pt(b, 2.4), pt(a, 2.4)];
        this.path(block, i === 6 ? brass : this.pick(granite));
        this.path(block, ink, 0.28);
      }
      for (const k of [-1, 1]) {
        for (let j = 0; j < 6; j++) {
          const d = k * (5.2 + j);
          this.path(
            [this.p(s, d), this.p(s, d + k), this.p(s, d + k, 7 - j * 0.8), this.p(s, d, 7.8 - j * 0.8)],
            this.pick(ash),
          );
        }
        this.light(s + out * 0.8, k * 6.4, 4.7);
      }
    }
  }
  corridor() {
    const L = this.a.length / this.m;
    const q = (s: number, t: number, d: number, e: number, color: string) => {
      // Keep the slab and cable channels on the same curve as the floor.
      const cuts = t - s < 4 ? [] : this.a.segments.map((a) => a.s / this.m).filter((u) => s < u && u < t);
      this.path(
        [
          this.p(s, d),
          ...cuts.map((u) => this.p(u, d)),
          this.p(t, d),
          this.p(t, e),
          ...cuts.reverse().map((u) => this.p(u, e)),
          this.p(s, e),
        ],
        color,
      );
    };
    q(-12, L + 12, -5.5, 5.5, '#2a2534');
    for (let i = 0; i < 8; i++)
      for (let s = -10; s < L + 10; s += 2.5) {
        const x = s + (i % 2) * 1.25,
          d = -5.4 + i * 1.35;
        q(x, x + 2.35, d, d + 1.23, this.pick(['#625662', '#5d535c', '#726364', '#524b59']));
      }
    for (const k of [-1, 1]) {
      for (let i = 0; i < 7; i++)
        for (let s = -5; s < L + 6; s += 3) {
          const d = k * (5.5 + i * 1.4),
            x = s + (i % 2) * 1.5;
          q(x, x + 2.85, d, d + 1.3 * k, this.pick(['#403944', '#4d434e', '#493f46']));
        }
      for (const d of [6.8, 9.3]) {
        q(0, L, d * k, (d + 0.87) * k, '#291d25');
        q(0, L, d * k, (d + 0.44) * k, '#bd7943');
      }
      for (let s = 1.5; s < L; s += 8) {
        q(s, s + 1, k * 6, k * 15, ink);
        q(s, s + 0.6, k * 6, k * 13, '#97816c');
        this.light(s, k * 5.7, 0);
        this.glow(this.p(s, k * 5), 9, '#ffad4b65');
      }
    }
    for (const s of [-1, L + 1]) {
      this.glow(this.p(s, 0), 12, '#fff2cdef');
      this.glow(this.p(s, 0), 7, '#fffce2');
    }
  }
}

type Patch = { image: Phaser.GameObjects.Image; tex: Phaser.Textures.CanvasTexture; masked: boolean };
let serial = 0;
class StructureView {
  indoor = 0;
  private last?: Pt & { level: Level };
  private patches: Patch[] = [];
  private master?: HTMLCanvasElement;
  private x = 0;
  private y = 0;
  private quarter = -1;
  private portals: Patch[] = [];
  private anchor?: Pt;
  private focus?: Pt;
  private pierCount = -1;
  private axis: Axis;
  private inside?: Patch;
  private shade?: Phaser.GameObjects.Rectangle;
  private scene: Phaser.Scene;
  private c: Crossings;
  constructor(scene: Phaser.Scene, c: Crossings, axis: Axis) {
    this.axis = axis;
    this.scene = scene;
    this.c = c;
  }
  private patch(x: number, y: number, depth: number): Patch {
    const key = 'crossing-' + serial++;
    const tex = this.scene.textures.createCanvas(key, tile * dots, tile * dots)!;
    const image = this.scene.add
      .image(x, y, key)
      .setOrigin(0)
      .setScale(1 / dots)
      .setDepth(depth);
    const p = { image, tex, masked: false };
    this.patches.push(p);
    return p;
  }
  private bake(q: number, x: number, y: number) {
    this.destroy();
    this.quarter = q;
    const c = this.c,
      b = this.axis;
    this.pierCount = b.piers.length;
    this.anchor = { x, y };
    if (b.level < 0) {
      for (const s of [0, b.length]) {
        const end = b.at(s);
        const portal = this.patch(end.x - tile / 2, end.y - tile / 2, -500000);
        this.portals.push(portal);
        const g = portal.tex.context;
        g.scale(dots, dots);
        g.translate(-portal.image.x, -portal.image.y);
        new Masonry(g, b, c.m, q).portals(q, s === 0);
        portal.tex.refresh();
      }
      return;
    }
    const pad = 40 * c.m,
      box = b.bounds;
    // Bound texture memory even for long, diagonal structures.
    const x0 = Math.floor(Math.max(x - 650, box.x0 - pad)),
      y0 = Math.floor(Math.max(y - 650, box.y0 - pad));
    const x1 = Math.ceil(Math.min(x + 650, box.x1 + pad)),
      y1 = Math.ceil(Math.min(y + 650, box.y1 + pad));
    this.x = x0;
    this.y = y0;
    const master = (this.master = document.createElement('canvas'));
    master.width = (x1 - x0) * dots;
    master.height = (y1 - y0) * dots;
    const g = master.getContext('2d')!;
    g.scale(dots, dots);
    g.translate(-this.x, -this.y);
    new Masonry(g, b, c.m, q).deck();

    for (let x = this.x; x < this.x + master.width / dots; x += tile)
      for (let y = this.y; y < this.y + master.height / dots; y += tile) {
        const { s, d } = b.project(x + tile / 2, y + tile / 2),
          r = tile * 0.71 + 40 * c.m;
        if (s > -r && s < b.length + r && Math.abs(d) < r) this.paint(this.patch(x, y, 960000));
      }
  }
  private corridor(x: number, y: number, q: number) {
    const t = this.axis,
      c = this.c;
    if (this.focus && Math.hypot(x - this.focus.x, y - this.focus.y) < 8 * c.m) return;
    const mid = (this.focus = { x, y });
    if (!this.shade) this.shade = this.scene.add.rectangle(x, y, 4096, 4096, 0x100f1e).setDepth(965000);
    this.shade.setPosition(x, y);
    const p = (this.inside ??= this.patch(x - tile / 2, y - tile / 2, 965001));
    p.image.setPosition(x - tile / 2, y - tile / 2);
    p.tex.context.resetTransform();
    p.tex.context.globalCompositeOperation = 'source-over';
    p.tex.context.clearRect(0, 0, tile * dots, tile * dots);
    const ctx = p.tex.context;
    ctx.scale(dots, dots);
    ctx.translate(-p.image.x, -p.image.y);
    new Masonry(ctx, t, c.m, q).corridor();
    const vignette = ctx.createRadialGradient(mid.x, mid.y, 14 * c.m, mid.x, mid.y, 28 * c.m);
    // Feather the cutaway instead of fading in an opaque square over the surface.
    vignette.addColorStop(0, '#100f1e00');
    vignette.addColorStop(1, '#100f1e');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = vignette;
    ctx.fillRect(p.image.x, p.image.y, tile, tile);
    p.tex.refresh();
  }
  private paint(p: Patch, hole?: Pt) {
    const g = p.tex.context,
      { x, y } = p.image;
    g.clearRect(0, 0, tile * dots, tile * dots);
    g.drawImage(
      this.master!,
      (x - this.x) * dots,
      (y - this.y) * dots,
      tile * dots,
      tile * dots,
      0,
      0,
      tile * dots,
      tile * dots,
    );
    p.masked = !!hole;
    if (hole) {
      const u = (hole.x - x) * dots,
        v = (hole.y - y) * dots,
        r = 19 * this.c.m * dots;
      const mask = g.createRadialGradient(u, v, 0, u, v, r);
      mask.addColorStop(0, 'black');
      mask.addColorStop(0.4, 'black');
      mask.addColorStop(1, 'transparent');
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = mask;
      g.fillRect(0, 0, tile * dots, tile * dots);
      g.globalCompositeOperation = 'source-over';
    }
    p.tex.refresh();
  }
  update(x: number, y: number, level: Level, q: number) {
    const c = this.c;
    const a = this.axis,
      { s, d } = a.project(x, y);
    const focus = a.at(Math.max(0, Math.min(a.length, s)));
    if (
      q !== this.quarter ||
      this.pierCount !== a.piers.length ||
      (a.level === 1 && this.anchor && Math.hypot(focus.x - this.anchor.x, focus.y - this.anchor.y) > 260)
    )
      this.bake(q, focus.x, focus.y);
    if (a.level === -1) {
      const light = tunnelLight(level === -1 ? Math.min(s, a.length - s) / c.m : 0);
      if (level === -1) this.corridor(x, y, q);
      this.indoor = light.darkness;
      this.shade?.setAlpha(light.darkness);
      this.inside?.image.setAlpha(light.floor);
      for (const p of this.portals) p.image.setAlpha(1 - light.floor);
      return 0;
    }
    const off = rotate(0, -5, -q),
      hole = { x: Math.round(x + off.x), y: Math.round(y + off.y) },
      r = 19 * c.m;
    const lift = level === 1 ? a.lift(s) * c.m : 0;
    // At a ramp mouth the road is already flush with the ground. A hole here
    // would remove the road and put it back in one frame when the level flips.
    const overpass = level === 0 && Math.abs(d) < 54 * c.m && s > 0 && s < a.length;
    if (this.last?.x === hole.x && this.last.y === hole.y && this.last.level === level) return lift;
    this.last = { ...hole, level };
    for (const p of this.patches) {
      if (
        overpass &&
        hole.x > p.image.x - r &&
        hole.x < p.image.x + tile + r &&
        hole.y > p.image.y - r &&
        hole.y < p.image.y + tile + r
      )
        this.paint(p, hole);
      else if (p.masked) this.paint(p);
    }
    return lift;
  }
  destroy() {
    for (const p of this.patches) {
      p.image.destroy();
      this.scene.textures.remove(p.tex.key);
    }
    this.last = undefined;
    this.patches = [];
    this.master = undefined;
    this.shade?.destroy();
    this.shade = undefined;
    this.inside = undefined;
    this.portals = [];
    this.focus = undefined;
    this.indoor = 0;
  }
}

// Physics sees the whole loaded neighbourhood. Only nearby objects own textures.
export class CrossingView {
  indoor = 0;
  readonly views = new Map<Axis, StructureView>();
  private scene: Phaser.Scene;
  private c: Crossings;
  constructor(scene: Phaser.Scene, c: Crossings) {
    this.scene = scene;
    this.c = c;
  }
  update(x: number, y: number, level: Level, q: number, current?: Axis) {
    const c = this.c,
      active = current ?? c.at(level, x, y);
    const distance = (a: Axis) => {
      const p = a.project(x, y);
      return Math.hypot(p.d, Math.max(0, -p.s, p.s - a.length));
    };
    const nearby = [...c.nearby(x, y, 620)]
      .filter((a) => distance(a) < 620)
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, 16);
    if (active && !nearby.includes(active)) nearby.push(active);
    for (const [a, v] of this.views)
      if (!nearby.includes(a)) {
        v.destroy();
        this.views.delete(a);
      }
    let lift = 0;
    this.indoor = 0;
    for (const a of nearby) {
      let view = this.views.get(a);
      if (!view) {
        view = new StructureView(this.scene, c, a);
        this.views.set(a, view);
      }
      const h = view.update(x, y, a === active ? level : 0, q);
      if (a === active) {
        lift = h;
        this.indoor = view.indoor;
      }
    }
    return lift;
  }
  destroy() {
    for (const v of this.views.values()) v.destroy();
    this.views.clear();
  }
}
