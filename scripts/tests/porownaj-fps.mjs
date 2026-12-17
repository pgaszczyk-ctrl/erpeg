// node scripts/tests/porownaj-fps.mjs before1 after1 [before2 after2 ...]
// Each directory is OUT from browser-fps-lublin.mjs. Use one host and identical map inputs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const dirs = process.argv.slice(2);
assert(dirs.length >= 2 && dirs.length % 2 === 0, 'expected pairs of baseline and candidate directories');
const phases = ['start', 'first', 'reverse', 'repeat', 'combat', 'return'];
const play = phases.slice(1);
const groups = [...phases.map(name => [name, [name]]), ['play', play], ['all', phases]];
const lights = ['day', 'night'];
const round = n => Number(n.toFixed(1));
const samples = dirs.map(dir => Object.fromEntries(lights.map(light => {
  const { browser, options, url, route, results, errors } = JSON.parse(readFileSync(join(dir, light + '.json'), 'utf8'));
  assert.deepEqual(errors, [], dir);
  assert.deepEqual(results.map(r => r.stats.name), phases, dir);
  const settings = { browser, options, route, query: new URL(url).search, renderer: results[0].renderer };
  const frames = {};
  for (const { stats, renderer, times, gaps, steps } of results) {
    assert.equal(renderer, settings.renderer);
    if (stats.name !== 'start') assert(steps > 0 && !gaps, dir + ' ' + stats.name);
    const dt = times.slice(1).map((t, i) => t - times[i]);
    assert(dt.length && dt.every(t => t >= 0));
    assert.equal(dt.length, stats.n);
    assert.equal(dt.filter(t => t > 33).length, stats.over33);
    frames[stats.name] = dt;
  }
  return [light, { settings, frames }];
})));
for (const light of lights) {
  for (const sample of samples) assert.deepEqual(sample[light].settings, samples[0][light].settings);
}

// Recompute nearest-rank p95 from raw frame intervals. Never average phase percentiles.
function summary(runs, times, names) {
  const dt = runs.flatMap(run => times.flatMap(light => names.flatMap(name => run[light].frames[name])));
  dt.sort((a, b) => a - b);
  return { p95: round(dt[Math.ceil(.95 * dt.length) - 1]), slow: dt.filter(t => t > 33).length, n: dt.length };
}
for (const times of [['day'], ['night'], lights]) {
  for (const [phase, names] of groups) {
    const [before, after] = [0, 1].map(side => summary(samples.filter((_, i) => i % 2 === side), times, names));
    const delta = { p95: round(after.p95 - before.p95), slow: after.slow - before.slow };
    console.log(JSON.stringify({ light: times.join('+'), phase, before, after, delta }));
  }
}
