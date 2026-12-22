// Run in its own Node process. Compare geometry AND point ordering, since
// later procedural steps rely on deterministic output.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import lib from 'clipper-lib';
import { batchMapSweep } from '../map-sweep.mjs';

function run() {
  const box = (x, y) => [{X:x,Y:y},{X:x+18,Y:y},{X:x+18,Y:y+14},{X:x,Y:y+14}];
  const paths = Array.from({length: 400}, (_, i) => box((i*37)%389, (i%24)*9));
  const result = [];
  const c = new lib.Clipper();
  for (const kind of [lib.ClipType.ctUnion, lib.ClipType.ctDifference]) {
    c.Clear();
    c.AddPaths(paths, lib.PolyType.ptSubject, true);
    c.AddPaths(paths.slice(0,40).map(p=>p.map(({X,Y})=>({X:X+6,Y:Y-5}))), lib.PolyType.ptClip, true);
    for (let i=0;i<2;i++) {
      const out = [];
      assert(c.Execute(kind, out, lib.PolyFillType.pftNonZero, lib.PolyFillType.pftNonZero));
      assert(out.length);
      result.push(JSON.stringify(out));
    }
  }
  for(const delta of [-2, 3]) {
    const o = new lib.ClipperOffset();
    o.AddPaths(paths, lib.JoinType.jtRound, lib.EndType.etClosedPolygon);
    const out = [];
    o.Execute(out,delta);
    assert(out.length);
    result.push(JSON.stringify(out));
  }
  return result;
}
const expected = run();
batchMapSweep(lib);
assert.deepEqual(run(), expected);
console.log('PASS equal heights, union, difference, offsets, clear and repeated execution');
const dir = mkdtempSync('.cache-map-test-');
try {
  const {id,bbox} = JSON.parse(readFileSync('data/towns.json')).towns[0];
  const file=dir+'/town.json';
  const build = bounds => execFileSync(process.execPath,['scripts/build-map.mjs','--src',
    'data/towns/'+id+'.geojsonseq.gz','--bbox',bounds.join(','),'--out',file],{encoding:'utf8'});
  const cached = /map: up to date/;
  assert.doesNotMatch(build(bbox),cached);
  assert.match(build(bbox),cached);
  const changed = [...bbox];
  changed[0] += .001;
  assert.doesNotMatch(build(changed),cached);
  assert.equal(JSON.parse(readFileSync(file)).bounds.minLon,changed[0]);
  console.log('PASS same output path, changed bounds force a rebuild');
} finally { rmSync(dir,{recursive:true,force:true}); }
