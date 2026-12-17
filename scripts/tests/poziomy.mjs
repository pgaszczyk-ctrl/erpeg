// node scripts/tests/poziomy.mjs — pure geometry, no R2 or Phaser required
import assert from 'node:assert/strict';
import { Crossings, tunnelLight } from '../../src/map/poziomy.ts';
for (const m of [1.92, 2.88])
  for (let q = 0; q < 4; q++) {
    const c = new Crossings(m), r=q*Math.PI/2;
    const pt=(x,y)=>({x:501.52+(x*Math.cos(r)-y*Math.sin(r))*m,y:6510.94+(y*Math.cos(r)+x*Math.sin(r))*m});
    const part=(points,level=1)=>({pts:points.map(p=>pt(...p)),level,layer:level*3,kind:'major'});
    c.add([
      {...part([[0,0],[90,0],[118,0]]),cutB:true},
      {...part([[204,12],[150,0],[108,0]]),cutB:true},
      part([[0,0],[90,0],[118,0]]),
      part([[204,23],[150,11],[0,11]]),
      part([[300,20],[300,55]],-1)
    ],{heightAt:(x,y)=>Math.hypot(x-pt(0,0).x,y-pt(0,0).y)/m*.04});
    assert.equal(c.axes.length,2);
    const b=c.axes.find(a=>a.level===1), t=c.axes.find(a=>a.level===-1);
    assert.ok(Math.abs((b.length-b.start-b.end)/m-205.3)<1);
    assert.ok(Math.abs(t.length/m-35)<.2);
    for (const end of [0, t.length]) {
      const out = end === 0 ? -m : m;
      const paved = (pt) => c.tunnelPaving(pt.x, pt.y);
      assert.ok(paved(t.at(end + out * 8)));
      assert.ok(!paved(t.at(end + out * 8, 8 * m)));
      assert.ok(!paved(t.at(end + out * 15)));
    }
    assert.equal(b.height(0), 0);
    assert.equal(b.height(b.length), 0);
    assert.equal(b.height(b.start), 7);
    assert.notEqual(b.start,b.end);
    for (const a of [b, t]) {
      const step = (level, p, next) => c.step(level, p.x, p.y, next.x, next.y, 2);
      for (const dir of [-1, 1]) {
        const at = (s) => a.at(dir === 1 ? s : a.length - s);
        let level = 0,
          prev = at(-3 * m);
        for (let s = -2 * m; s < a.length + 3 * m; s += 0.47 * m) {
          const p = at(s);
          assert.ok(c.near(p.x, p.y));
          level = step(level, prev, p);
          assert.equal(level, s < 0 || s > a.length ? 0 : a.level);
          const saved = JSON.parse(JSON.stringify({ x: p.x, y: p.y, level }));
          assert.equal(c.restore(saved.level, saved.x, saved.y), level);
          assert.equal(c.restore(undefined, saved.x, saved.y), 0);
          prev = p;
        }
      }
      for (const k of [0.1, 0.36, 0.55, 0.91])
        for (const dir of [-1, 1]) {
          const s = a.length * k,
            p = a.at(s),
            side = a.at(s, dir * (a.width + 30 * m));
          assert.equal(step(a.level, p, side), null); // whole impulse
          assert.equal(step(0, side, p) === a.level, false); // no lateral boarding
          let prev = p,
            stopped = false;
          for (let d = 1; d < a.width + 10; d++) {
            const next = a.at(s, d * dir);
            if (step(a.level, prev, next) === null) {
              stopped = true;
              break;
            }
            prev = next;
          }
          assert.ok(stopped);
          assert.equal(c.restore(a.level, prev.x, prev.y), a.level);
        }
      // Clipped/overlapping fragments match in either order. The opposite road does not.
      const path = (u, v) =>
        [u, v].flatMap((s) => {
          const p = a.at(s);
          return [p.x, p.y];
        });
      const mid = a.length / 2;
      assert.ok(c.matches(path(a.start, mid + m), 1, a.level));
      assert.ok(c.matches(path(a.length - a.end, mid - m), 1, a.level));
      assert.ok(!c.matches(path(mid - m, mid + m), 1, -a.level));
    }
    for (const s of b.piers) {
      for (const d of [-b.width/m, b.width/m]) {
        const p = b.at(s, d * m);
        assert.ok(c.pillar(p.x, p.y));
        const other = b.at(s + 4 * m, d * m);
        assert.ok(!c.pillar(other.x, other.y));
      }
      const p = b.at(s);
      assert.ok(!c.pillar(p.x, p.y));
    }
    for (const s of [16, 48, 79, 132]) {
      const p = b.at(b.start + s * m, -20 * m),
        end = b.at(b.start + s * m, 20 * m);
      assert.equal(c.step(0, p.x, p.y, end.x, end.y, 2), 0);
    }
  }
console.log('PASS 2 scales × 4 rotations: portals, curves, side impulse, dodge, save, fragments, piers and passages');

// No blackout at the threshold. On the way out the street lights up before the corridor fades.
assert.deepEqual(tunnelLight(0), { floor: 0, darkness: 0 });
assert.equal(tunnelLight(5).darkness, 0);
assert.ok(tunnelLight(5).floor > 0.9);
assert.equal(tunnelLight(10).darkness, 0.5);
assert.deepEqual(tunnelLight(15), { floor: 1, darkness: 1 });
for (let i = 1; i <= 180; i++) {
  const prev = tunnelLight((i - 1) / 10),
    next = tunnelLight(i / 10);
  assert.ok(next.floor >= prev.floor && next.darkness >= prev.darkness);
  assert.ok(next.darkness - prev.darkness < 0.016 && next.floor - prev.floor < 0.026);
}
console.log('PASS tunnel daylight, continuous fade and separate corridor');

const {structures}=await import('../levels.mjs');
const rows=[
  {highway:'secondary',bridge:'yes',layer:'2'},
  {highway:'path',tunnel:'yes',layer:'-1'},
  {highway:'residential',layer:'2'},
  {highway:'service',tunnel:'building_passage'},
  {highway:'primary',bridge:'yes',tunnel:'yes'},
].map(properties=>JSON.stringify({properties,geometry:{type:'LineString',coordinates:[[0,0],[.001,0]]}}));
assert.deepEqual(structures(rows).map(row=>row.slice(0,3)),[[1,'medium',2],[-1,'path',-1]]);
const c=new Crossings(1);
const part={level:1,layer:1,kind:'medium',pts:[{x:0,y:0},{x:65,y:0}]};
c.add([{...part,cutB:true}]);
assert.equal(c.axes.length,0);
c.add([part,part]);
c.add([part]);
assert.equal(c.axes.length,1);
assert(!c.matches([30,-3,30,3],1,1));
assert(c.pillar(32.5,6));
c.clearRoads(c.axes[0],x=>Math.abs(x-30)<5);
assert(!c.pillar(32.5,6));
assert.equal(c.step(0,30,-15,30,15,1),0);
console.log('PASS regional tags, uncertain edges, copies and lower road');
