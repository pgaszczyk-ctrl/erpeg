import type { CityMap } from '../CityMap'
import index from './index.json'
import { indeks } from './okolica'
type RecordPlan = [number,number,number,number,string]
const nearby = indeks(index as RecordPlan[], ([minLon,minLat,maxLon,maxLat])=>({minLon,minLat,maxLon,maxLat}))

type XY = { x: number; y: number }
type Box = { x0: number; y0: number; x1: number; y1: number }
type Plan = { origin: number[]; zones: number[][][][][]; stairs: number[][][] }
type Bench = Box & { path: Path2D; rings: XY[][]; depth: number }
type Mine = { pits: Bench[][]; stairs: XY[][] }
type Pen = CanvasRenderingContext2D
const colors = ['#b28255', '#996344', '#89583f', '#714638', '#603d36', '#523636', '#48333a', '#382c35', '#292534']
const touches = (a: Box, b: Box) => a.x1 >= b.x0 && a.x0 <= b.x1 && a.y1 >= b.y0 && a.y0 <= b.y1

/** Use the active projection (including rotated world sectors), never a tile-local origin. */
export function project(plan: Plan, map: CityMap): Mine {
  const [lon, lat, mx, my] = plan.origin
  const xy = ([x, y]: number[]) => map.fromLatLon(lat + y / my, lon + x / mx)
  const pits = plan.zones.map((levels) =>
    levels.flatMap((polygons, depth) =>
      polygons.map((poly) => {
        const path = new Path2D()
        let x0 = Infinity,
          y0 = Infinity,
          x1 = -Infinity,
          y1 = -Infinity
        const rings = poly.map((r) => {
          const points: XY[] = []
          for (let i = 0; i < r.length; i += 2) {
            const p = xy([r[i], r[i + 1]])
            x0 = Math.min(x0, p.x)
            x1 = Math.max(x1, p.x)
            y0 = Math.min(y0, p.y)
            y1 = Math.max(y1, p.y)
            if (i) path.lineTo(p.x, p.y)
            else path.moveTo(p.x, p.y)
            points.push(p)
          }
          path.closePath()
          return points
        })
        return { path, rings, x0, y0, x1, y1, depth }
      }),
    ),
  )
  return { pits, stairs: plan.stairs.map((line) => line.map(xy)) }
}

function block(c: Pen, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

function rock(c: Pen, x: number, y: number, size: number) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  block(c, '#271a2580', -3, -1, 9, 5)
  block(c, '#342632', -4, -3, 8, 6)
  block(c, '#342632', -2, -5, 5, 8)
  block(c, '#746068', -3, -2, 6, 4)
  block(c, '#a39087', -2, -4, 4, 4)
  block(c, '#d7bc99', -2, -4, 3, 1)
  block(c, '#473946', 1, -1, 2, 3)
  c.restore()
}

function ledge(c: Pen, b: Bench, box: Box, m: number) {
  c.save()
  c.clip(b.path, 'evenodd')
  c.fillStyle = colors[b.depth]
  c.fill(b.path, 'evenodd')
  // An inward cut only. Neither shadows nor rubble may spill onto a runway.
  for (const [w, color] of [
    [7.8, '#311c2860'],
    [5.6, '#392431'],
    [4.4, '#65383a'],
    [2.6, '#92543a'],
    [1.4, '#e6ae67'],
  ] as const) {
    c.strokeStyle = color
    c.lineWidth = m * w
    c.stroke(b.path)
  }
  for (const ring of b.rings) {
    let a = ring[ring.length - 1]
    for (const p of ring) {
      const dx = p.x - a.x,
        dy = p.y - a.y,
        d = Math.hypot(dx, dy)
      if (
        Math.max(p.x, a.x) >= box.x0 &&
        Math.min(p.x, a.x) <= box.x1 &&
        Math.max(p.y, a.y) >= box.y0 &&
        Math.min(p.y, a.y) <= box.y1
      ) {
        c.save()
        c.translate(a.x, a.y)
        c.rotate(Math.atan2(dy, dx))
        c.scale(m, m)
        for (let i = 1; i < d / m; i += 3) {
          block(c, '#39233180', i, -2.8, 0.4, 5.6)
          if (i % 18 === 1) {
            block(c, '#3a2530', i, -3.3, 1.3, 6.6)
            block(c, '#b77949', i + 0.25, -3, 0.65, 6)
            block(c, '#ffcb71', i + 0.25, -0.6, 0.65, 1.2)
            block(c, '#593528', i, -1, 16, 0.65)
            block(c, '#efb471', i, -1, 16, 0.24)
          }
        }
        c.restore()
      }
      a = p
    }
  }
  // World-anchored scatter shared across chunk edges.
  const step = 8 * m
  for (let i = Math.floor(Math.max(b.x0, box.x0) / step); i * step <= Math.min(b.x1, box.x1); i++) {
    for (let j = Math.floor(Math.max(b.y0, box.y0) / step); j * step <= Math.min(b.y1, box.y1); j++) {
      const n = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 0
      const x = (i + (n % 97) / 97) * step,
        y = (j + (n % 53) / 53) * step
      for (let k = 0; k < 8; k++) {
        const u = (((n * (k + 5)) % 101) / 101) * step,
          v = (((n * (k + 1)) % 109) / 109) * step
        block(c, k % 2 ? '#ffda9524' : '#39162529', i * step + u, j * step + v, m * (0.4 + k * 0.13), m * 0.35)
      }
      block(c, '#ffda952b', x, y, m * 1.6, m * 0.45)
      block(c, '#2f1e3045', x + m, y + m, m * 0.65, m * 0.6)
      if (n % 4 === 0) rock(c, x, y, m * (0.22 + (n % 13) * 0.021))
    }
  }
  c.restore()
}

function stair(c: Pen, [a, b, end]: XY[], m: number) {
  c.save()
  c.translate(b.x, b.y)
  c.rotate(Math.atan2(end.y - b.y, end.x - b.x))
  c.scale(m, m)
  const d = Math.hypot(a.x - b.x, a.y - b.y) / m
  block(c, '#e5b47780', -d, -1, d, 2)
  block(c, '#291e2a', 0, -2.4, 11, 4.8)
  for (let i = 0; i < 9; i++) {
    block(c, i % 2 ? '#96613f' : '#b77a48', i, -1.7, 0.84, 3.4)
    block(c, '#f3bf79', i, -1.7, 0.24, 3.4)
  }
  for (const s of [-1, 1]) {
    rock(c, 1, s * 3, 0.42)
    block(c, '#542c25', 0, 2 * s - 0.35, 10, 0.7)
    block(c, '#e0a557', 0, 2 * s - 0.25, 10, 0.27)
    for (const j of [0, 4, 8]) {
      block(c, '#2c1f2c', j - 0.6, 2 * s - 0.6, 1.2, 1.2)
      block(c, '#f4b65d', j - 0.34, 2 * s - 0.34, 0.68, 0.68)
    }
  }
  c.restore()
}

export function paint(c: Pen, mine: Mine, box: Box, m: number, overview = false) {
  c.save()
  c.lineJoin = 'round'
  for (const pit of mine.pits) {
    if (!touches(pit[0], box)) continue
    for (const b of pit)
      if (touches(b, box)) {
        if (overview) {
          c.fillStyle = colors[b.depth]
          c.fill(b.path, 'evenodd')
        } else ledge(c, b, box, m)
      }
  }
  for (const line of mine.stairs) {
    const { x, y } = line[1]
    if (x >= box.x0 - 100 * m && x <= box.x1 + 100 * m && y >= box.y0 - 100 * m && y <= box.y1 + 100 * m)
      stair(c, line, m)
  }
  c.restore()
}

/** Optional local data. Only fetch near the airport. Static art lives in recycled chunks. */
export class Wyrobiska {
  private loaded = new Map<string, Mine>()
  private retry = new Map<string, number>()
  private lights?: Phaser.GameObjects.Graphics
  private next = 0
  private dead = false
  constructor(
    private map: CityMap,
    private scene: Phaser.Scene,
    private m: number,
    private redraw: (b: Box) => void,
  ) {}
  destroy() {
    this.dead = true
    this.lights?.destroy()
  }
  update(cam: Phaser.Cameras.Scene2D.Camera) {
    const now = this.scene.time.now
    if (now < this.next) return
    this.next = now + 120
    const v = cam.worldView,
      pad = 600 * this.m
    const box = { x0: v.left - pad, y0: v.top - pad, x1: v.right + pad, y1: v.bottom + pad }
    this.lights?.clear()
    const corners = [box.x0,box.x1].flatMap(x=>[box.y0,box.y1].map(y=>this.map.toLatLon(x,y)))
    const lons=corners.map(p=>p.lon), lats=corners.map(p=>p.lat)
    const plans=nearby({minLat:Math.min(...lats),maxLat:Math.max(...lats),minLon:Math.min(...lons),maxLon:Math.max(...lons)})
    for (const [w, s, e, n, url] of plans) {
      const pts = [w, e].flatMap((x) => [s, n].map((y) => this.map.fromLatLon(y, x)))
      const xs = pts.map((p) => p.x),
        ys = pts.map((p) => p.y)
      const bounds = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
      if (!touches(bounds, box)) continue
      const mine = this.loaded.get(url)
      if (!mine) {
        if (now < (this.retry.get(url) ?? 0)) continue
        this.retry.set(url, Infinity)
        fetch(import.meta.env.BASE_URL+url, { signal: AbortSignal.timeout(8000) })
          .then((r) => {
            if(!r.ok)throw Error('Brak planu wyrobiska')
            return r.json()
          })
          .then((data) => {
            if (this.dead) return
            const mine=project(data,this.map)
            if(!mine.pits.length||mine.pits.some(zone=>!zone.length)||!mine.stairs.length||mine.stairs.some(r=>r.length!==3))
              throw Error('Niekompletny plan wyrobiska')
            this.loaded.set(url, mine)
            this.redraw(bounds)
          })
          .catch(() => this.retry.set(url, now + 30000))
        continue
      }
      for (const [, p, end] of mine.stairs) {
        if (!v.contains(p.x, p.y)) continue
        const l = (this.lights ??= this.scene.add.graphics().setDepth(-99999999))
        const alpha = 0.72 + 0.27 * Math.sin(now / 180 + p.x)
        for (const k of [-1, 1]) {
          const x = p.x + ((end.y - p.y) * k * 2) / 9,
            y = p.y - ((end.x - p.x) * k * 2) / 9
          l.fillStyle(0xff9a34, 0.23 * alpha).fillCircle(x, y, 4 * this.m)
          l.fillStyle(0xffee8a, alpha).fillRect(x - 1, y - 2, 2, 4)
        }
      }
    }
  }
  private probe?: Pen
  get active() {
    return this.loaded.size > 0
  }
  // Reject procedural trunks only, never alter OSM or general movement checks.
  cleared(x: number, y: number) {
    for (const mine of this.loaded.values()) {
      for (const [a, , b] of mine.stairs) {
        const dx = b.x - a.x,
          dy = b.y - a.y
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)))
        if (Math.hypot(x - a.x - t * dx, y - a.y - t * dy) < 6 * this.m) return true
      }
      for (const [b] of mine.pits) {
        if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue
        const probe = (this.probe ??= document.createElement('canvas').getContext('2d')!)
        if (probe.isPointInPath(b.path, x, y, 'evenodd')) return true
      }
    }
    return false
  }
  draw(c: Pen, x: number, y: number, size: number) {
    const pad = 8 * this.m
    for (const mine of this.loaded.values())
      paint(c, mine, { x0: x - pad, y0: y - pad, x1: x + size + pad, y1: y + size + pad }, this.m)
  }
}
