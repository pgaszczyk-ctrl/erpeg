// Enemies in a party fight like alone (docs/sql/party_wrogowie.sql) on a disposable local database, never the real server.
// node: NODE_PATH=/path/to/node_modules node scripts/tests/party-wrogowie.mjs (needs @electric-sql/pglite there).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setupHealing } from '../near/healing-db.mjs';
import { sql } from './party-serwer.mjs';
import { modul } from './party-ataki-dane.mjs';
import { wstaw, PLIK, umysly, rodzaje } from './party-wrogowie-dane.mjs';
assert.equal(wstaw(readFileSync(PLIK, 'utf8')), readFileSync(PLIK, 'utf8'), 'rows differ from the game: WPISZ=1 node scripts/tests/party-wrogowie-dane.mjs');
const { gear, freshGear, pointsForLevel } = await modul('inventory'), { dokladnyProg } = await modul('content/progresja');
const { db, ids, room, tokens } = await setupHealing(['Ada', 'Bob']), q = async (s, p) => (await db.query(s, p)).rows;
for (const f of ['party_podziemia_155', 'leczenie_podziemia_155', 'party_zywioly']) await db.exec(sql(f));
await db.exec('create table if not exists public.game_settings(k text primary key,v numeric,updated_at timestamptz default now())');
for (const f of ['party_jak_solo', 'party_ataki', 'party_wrogowie']) await db.exec(sql(f));
assert.deepEqual((await q("select kind from party_d02_private.combat_kind where kind not in (select kind from party_d02_private.combat_mind where role='bazowa')")), []);

const tu = { lat: 51.25, lon: 22.56 }, metr = 1 / 111195, kx = Math.cos(tu.lat * Math.PI / 180);
const pkt = (e, n) => ({ lat: tu.lat + n * metr, lon: tu.lon + e * metr / kx }), xy = (p) => [(p.lon - tu.lon) / metr * kx, (p.lat - tu.lat) / metr];
const LEAD = 200, seats = (await q('select player,seat::int from party_d02_private.members order by seat'));
const poza = (e, n, angle = 0) => ({ ...pkt(e, n), lift: 0, walking: false, angle, level: 0 });
const ustaw = async (i, p) => q('update party_d02_private.members set pose=$2,moved=now() where player=$1', [ids[i], p]);
const cmd = async (c, i = 0, key = 'spawn:wrogowie') => (await q("select public.party_combat_d04($1,'prod',$2) r", [tokens[i], { partyId: room, groupKey: key, ...c }]))[0].r;
/** 80 × 80 cells of 2 m; `mur(e,n)` = a wall there (metres from the middle). */
const sciany = (mur) => {
  let bits = ''; const w = 80, a = pkt(-80, 80), wolne = Array.from({ length: w * w }, (_, i) => mur((i % w) * 2 - 79, 79 - Math.floor(i / w) * 2) ? 0 : 1);
  for (let i = 0; i < w * w; i += 4) bits += parseInt(wolne.slice(i, i + 4).join(''), 2).toString(16);
  return { w, h: w, lat: a.lat, lon: a.lon, dlat: 2 * metr, dlon: 2 * metr / kx, bits };
};
/** The same question for a point: its cell counts. */
const wScianie = (mur, [e, n]) => mur(Math.floor((e + 80) / 2) * 2 - 79, 79 - Math.floor((80 - n) / 2) * 2);
let nr = 0;
/** A fresh group; `krok` moves the server's clock by hand (200 ms a step), the hero stands where `gdzie(t)` says. */
async function walka(kinds, { mur, wave = 1, role, bliznie } = {}) {
  const key = 'spawn:t' + nr++; await ustaw(0, poza(0, 0)); await ustaw(1, poza(170, 0));
  await db.exec('delete from party_d02_private.combat_site; update party_d02_private.combat_clock set opened=0'); // foes of another fight would stand in the way
  const s = await cmd({ op: 'start', wave: 1, ...tu, ...(mur ? { walls: sciany(mur) } : {}), enemies: kinds.map(([kind, e, n], i) => ({ slot: '1/' + i, kind, ...pkt(e, n) })) }, 0, key);
  assert.ok(s.enemies, JSON.stringify(s));
  const [{ id }] = await q('select id from party_d02_private.combat_site where site=$1', [key]);
  let t = s.now; await q('update party_d02_private.combat_foe set ready=$2,pos=origin where site_id=$1', [id, t]);
  if (wave > 1) await q('update party_d02_private.combat_site set wave=$2,rank=$2 where id=$1', [id, wave]).then(() => q('update party_d02_private.combat_foe set wave=$2,role_name=$3 where site_id=$1', [id, wave, role]));
  void bliznie;
  const w = {
    id, key, get t() { return t; }, slady: [],
    foes: async () => (await q('select *,ready::float ready from party_d02_private.combat_foe where site_id=$1 order by slot', [id])).map((f) => ({ ...f, xy: xy(f.pos), d: 0 })),
    /** Until `koniec(foes)` or `ms` run out; every new act is kept. */
    async idz(ms, gdzie = () => [0, 0], koniec) {
      const od = t;
      while (t < od + ms) {
        t += 200; const p = gdzie(t - od, w.ostatni); if (p) await ustaw(0, poza(p[0], p[1], p[2] ?? 0));
        await q("select party_d02_private.combat_tick(g,$2,now()-interval '1 hour') from party_d02_private.combat_site g where id=$1", [id, t]);
        const f = w.ostatni = await w.foes();
        for (const e of f) { if (p) e.d = Math.hypot(e.xy[0] - p[0], e.xy[1] - p[1]); if (e.act && !w.slady.some((a) => a.life === e.life && a.seq === e.act.seq)) w.slady.push({ life: e.life, kind: e.kind, d: e.d, ...e.act }); }
        if (koniec?.(f)) return f;
      }
      return w.ostatni;
    },
  };
  return w;
}
const tryb = (m, i = 0) => (f) => f[i].mode === m;

// ---- Wolf: comes at its own pace, warns as long as alone (plus the way to the players), leaps along a locked line, rests.
{
  const w = await walka([['wilk', 0, 40]]); let f = await w.idz(1000); const po1 = f[0].xy[1]; f = await w.idz(1000); assert.ok(Math.abs(po1 - f[0].xy[1] - 11) < 0.7, 'pace ' + (po1 - f[0].xy[1]));
  f = await w.idz(9000, undefined, tryb('windup')); assert.equal(f[0].act.a, 'doskok'); assert.ok(f[0].d <= 7.3 && f[0].d > 4, 'from ' + f[0].d); assert.equal(f[0].act.hit - f[0].act.at, 650 + LEAD);
  // The hero steps aside after the line is locked: it runs past.
  f = await w.idz(2000, undefined, (x) => x[0].act.lock); assert.ok(f[0].act.hit - w.t <= 350 && f[0].act.tLat);
  const cel = xy({ lat: f[0].act.tLat, lon: f[0].act.tLon }); f = await w.idz(2000, () => [6, 0], tryb('recover'));
  assert.ok(Math.hypot(f[0].xy[0] - cel[0], f[0].xy[1] - cel[1]) < 0.01); assert.equal(f[0].strike, null, 'dodged'); assert.ok(Math.abs(f[0].ready - f[0].act.hit - 320 - 1000) < 2);
  f = await w.idz(9000, () => null, (x) => x[0].strike); assert.equal(f[0].strike.damage, 2); assert.equal(f[0].strike.seq, f[0].act.seq); assert.equal((await q('select count(*)::int n from party_d02_private.aid_strike where life=$1 and seq=$2', [f[0].life, f[0].act.seq]))[0].n, 1);
}
// ---- Boar: a missed charge leaves it dazed and exposed, a wall stops it.
{
  const w = await walka([['dzik', 0, 12]]); let f = await w.idz(6000, undefined, tryb('windup')); assert.equal(f[0].act.a, 'szarza');
  f = await w.idz(3000, (_, o) => o[0].act.lock ? [9, 0] : [0, 0], tryb('recover')); assert.equal(f[0].mark, '💫'); assert.equal(Number(f[0].open), f[0].act.hit + 600 + 1500); assert.equal(f[0].ready, Number(f[0].open));
  const m = await walka([['dzik', 0, 12]], { mur: (e, n) => n < -4 && n > -8 }); f = await m.idz(6000, undefined, tryb('recover')); assert.equal(f[0].act.a, 'szarza'); assert.ok(f[0].xy[1] >= -4.1, 'through the wall ' + f[0].xy); assert.ok(f[0].strike && !f[0].mark);
}
// ---- Digger: under ground nobody hits it, it comes out where the hero stood, the old one follows him.
for (const [kind, sledzi] of [['kopacz', false], ['stary_kopacz', true]]) {
  const w = await walka([[kind, 0, 14]]); if (sledzi) await db.exec("update party_d02_private.combat_foe set mode='idle' where mode='mimic'");
  let f = await w.idz(6000, undefined, tryb('under')); assert.ok(f[0].under); const ucieka = (t) => [Math.min(9, t / 100), 0];
  f = await w.idz(5000, ucieka, (x) => x[0].act.a === 'wynurz'); assert.ok(f[0].under, 'still under'); assert.ok(Math.abs(Math.hypot(...f[0].xy)) < 1.7 !== sledzi, kind + f[0].xy);
  await q('update party_d02_private.combat_site set tick=9e15 where id=$1', [w.id]);
  await db.exec('update party_d02_private.members set moved=now()'); const s = await cmd({ op: 'read' }, 0, w.key); assert.equal(s.enemies[0].fx.under, true);
  assert.equal((await cmd({ op: 'hit', lifeId: f[0].life, actionId: crypto.randomUUID(), at: s.now }, 0, w.key)).error, 'late');
  await q('update party_d02_private.combat_site set tick=$2 where id=$1', [w.id, w.t]); f = await w.idz(3000, () => null, tryb('recover')); assert.ok(!f[0].under);
}
// ---- Spider: from the side of the hero who looks south (angle 0); the web first, from a distance.
{
  const w = await walka([['pajak', 3, 20]]); await w.idz(9000, undefined, (f) => f[0].act?.a === 'doskok'); const [a, b] = w.slady; assert.equal(a.a, 'siec'); assert.ok(a.d >= 5 && a.d <= 14); assert.equal(b.a, 'doskok');
  const [e, n] = xy(b); assert.ok(Math.abs(e) > 3.5 && Math.abs(n) < 5.5, 'flank ' + [e, n]);
}
// ---- Acorn imp keeps its distance and never throws through a building; behind one it walks round.
{
  const w = await walka([['glut', 0, 30]]); let f = await w.idz(12000); assert.ok(f[0].d > 11 && f[0].d < 24.1, 'distance ' + f[0].d); assert.ok(w.slady.filter((a) => a.a === 'rzut').length >= 4);
  f = await w.idz(4000, () => [f[0].xy[0], f[0].xy[1] - 4]); assert.ok(f[0].d > 7, 'backs off ' + f[0].d);
  const dom = (e, n) => Math.abs(e) < 13 && n > 5 && n < 11, m = await walka([['glut', 0, 20]], { mur: dom });
  let wSciana = 0; await m.idz(15000, undefined, (x) => { if (wScianie(dom, x[0].xy)) wSciana++; return false; }); assert.equal(wSciana, 0);
  assert.ok(m.slady.length, 'found the way'); for (const s of m.slady) { const [e, n] = xy(s); for (let k = 0.05; k < 1; k += 0.05) assert.ok(!(Math.abs(e * k) < 12 && n * k > 6 && n * k < 10), 'shot through the house from ' + [e, n]); }
}
{ // A wolf inside a palisade leaves by its gate.
  const plot = (e, n) => { const r = Math.max(Math.abs(e), Math.abs(n - 25)); return r > 9 && r < 12 && !(n > 33 && Math.abs(e) < 3); }, w = await walka([['wilk', 0, 25]], { mur: plot });
  let zle = 0; await w.idz(16000, undefined, (x) => { if (wScianie(plot, x[0].xy)) zle++; return x[0].act; }); assert.equal(zle, 0); assert.ok(w.slady.length, 'came out ' + w.ostatni[0].xy);
}
// ---- At most two hand to hand and one from afar at one hero; from wave II two from afar, never both at once.
for (const [kind, wave, role, limit] of [['wilk', 1, null, 2], ['glut', 1, null, 1], ['bandyta', 3, 'kusznik', 2]]) {
  const w = await walka(Array.from({ length: 6 }, (_, i) => [kind, -10 + 4 * i, 12]), { wave, role }); let max = 0;
  await w.idz(12000, undefined, (f) => { max = Math.max(max, f.filter((e) => ['windup', 'dash'].includes(e.mode)).length); return false; });
  assert.equal(max, limit, kind); if (wave > 1) { const od = w.slady.map((a) => a.at).sort(); assert.ok(od.every((x, i) => !i || x > od[i - 1])); assert.equal(w.slady[0].pow, 1.74); }
  assert.ok(new Set(w.slady.map((a) => a.life)).size >= 3, 'they take turns');
}
// ---- Mounds, armour, rage, summons, a split: blows of a real hero.
const cios = async (w, i, konfig = {}, o = {}) => {
  Object.assign(gear, freshGear()); gear.equip.bron = 'zelazny'; gear.skills.miecz = gear.skills.luk = gear.skills.magia = pointsForLevel(20); Object.assign(gear.equip, konfig.equip); gear.imbue = konfig.imbue ?? {};
  await q('update public.players set save=$2,exp=$3 where id=$1', [ids[0], { equip: gear.equip, skills: gear.skills, nasycenia: gear.imbue, zuzycie: {} }, String(dokladnyProg(20))]);
  await db.exec("delete from party_d02_private.combat_clock; update party_d02_private.members set moved=now(); update party_d02_private.combat_site set tick=9e15");
  const f = (await w.foes())[i], s = await cmd({ op: 'read' }, 0, w.key), r = await cmd({ op: 'hit', effect: 'normal', lifeId: f.life, actionId: crypto.randomUUID(), at: s.now, ...o }, 0, w.key);
  return { ...r, foe: (await w.foes())[i], przed: f };
};
const obrazenia = [6, 7].map((x) => x * 1.38 * (1 + 0.02 * 19) ); void obrazenia;
const stoj = async (w, i, e, n) => q('update party_d02_private.combat_foe set pos=$2,origin=$2 where life=$1', [(await w.foes())[i].life, pkt(e, n)]);
{
  const w = await walka([['kamiennik', 0, 12]]); let f = await w.foes(); assert.equal(f[0].mode, 'mimic'); f = await w.idz(4000); assert.equal(f[0].mode, 'mimic', 'waits'); f = await w.idz(1000, () => [0, 7]); assert.equal(f[0].act.a, 'budzenie'); assert.equal(f[0].act.hit - f[0].act.at, 500 + LEAD);
  const m = await walka([['kamiennik', 0, 6], ['kamiennik', 0, -6]]); await ustaw(0, poza(0, 0)); const s = await (async () => { await db.exec('update party_d02_private.combat_site set tick=9e15'); return cmd({ op: 'read' }, 0, m.key); })(); assert.equal(s.enemies[0].fx.mimic, true);
  const a = await cios(m, 0), b = await cios(m, 0); assert.equal(a.ack.special, 'crit'); assert.equal(a.foe.mode, 'chase'); assert.ok(a.ack.damage > b.ack.damage * 1.5, a.ack.damage + ' ' + b.ack.damage);
}
{
  const w = await walka([['zebatkowy_zuk', 0, 5]]), zbroja = async () => q('update party_d02_private.combat_foe set shell=9e15,shell_at=$2 where life=$1', [(await w.foes())[0].life, Math.PI / 2]); // faces south, to the hero
  await zbroja(); let r = await cios(w, 0); assert.equal(r.ack.damage, 0); assert.ok(r.enemies[0].fx.shell); r = await cios(w, 0, { equip: { bron: 'luk' } }); const pol = r.ack.damage; assert.ok(pol > 0);
  await stoj(w, 0, 0, -5); r = await cios(w, 0); assert.ok(r.ack.damage > 0, 'from behind'); await stoj(w, 0, 0, 5);
  r = await cios(w, 0, { imbue: { zelazny: { e: 'mroz', until: Date.now() + 5e5 } } }); assert.ok(r.ack.damage > 0 && !r.enemies[0].fx.shell, 'frost breaks it');
  const suma = async () => { let x = 0; for (let k = 0; k < 12; k++) x += (await cios(w, 0)).ack.damage; return x; }; await q('update party_d02_private.combat_foe set hp=9000,maximum=9000');
  const zwykle = await suma(); await q('update party_d02_private.combat_foe set open=9e15'); const mocniej = await suma() / zwykle; assert.ok(mocniej > 1.25 && mocniej < 1.75, 'exposed ×' + mocniej); assert.ok((await cios(w, 0)).enemies[0].fx.open);
  r = await cios(w, 0, { imbue: { zelazny: { e: 'ogien', until: Date.now() + 5e5 } } }); assert.ok(Math.abs(r.enemies[0].fx.burn - r.now - 3000) < 5, 'others see the flames');
  // The armour itself: only when the hero is near, stands still in it.
  await q('update party_d02_private.combat_site set tick=$2 where id=$1', [w.id, w.t]); await db.exec('update party_d02_private.combat_foe set shell=0,open=0,slow=0,struck=9e14'); let f = await w.idz(4000, undefined, (x) => Number(x[0].shell) > w.t); assert.equal(f[0].act.a, 'pancerz'); assert.equal(f[0].ready, f[0].act.hit + 2500);
}
{
  const w = await walka([['szczurzy_krol', 0, 5]]); await q("update party_d02_private.combat_foe set hp=maximum*.665 where site_id=$1", [w.id]); let r = await cios(w, 0); assert.equal(r.enemies.length, 2, 'a rat breaks off'); const szczur = r.enemies.find((e) => e.kind === 'szczur'); assert.match(szczur.enemyKey, /^szczur\|1\|1\/0~0\|/);
  await q("update party_d02_private.combat_foe set hp=maximum*.335 where life=$1", [r.foe.life]); r = await cios(w, 0, { imbue: { zelazny: { e: 'mroz', until: Date.now() + 5e5 } } }); assert.equal(r.enemies.length, 2, 'frost holds it together'); assert.equal(r.foe.splits, 2);
  // The kill pays out like any other, and the fight ends only with the last rat.
  await q('update party_d02_private.combat_foe set hp=0.01,shell=0,pos=$2 where site_id=$1', [w.id, pkt(0, 4)]); for (const i of [0, 1]) { r = await cios(w, i); assert.ok(r.foe.death, JSON.stringify([r.error, r.ack])); assert.equal(r.closed, i === 1); assert.ok(r.enemies.find((e) => e.lifeId === r.foe.life).eligible); }
}
{
  const w = await walka([['starsza_driada', 0, 14]]); const f = await w.idz(40000); assert.equal(f.filter((e) => e.kind === 'driada').length, 4, 'calls two sisters twice'); assert.equal(f[0].calls, 2); assert.ok(w.slady.some((a) => a.a === 'siec') && w.slady.some((a) => a.a === 'rzut'));
  const m = await walka([['stary_debowiec', 0, 5]]); let g = await m.idz(9000, undefined, tryb('recover')); const odp = g[0].ready - g[0].act.hit; assert.equal(odp, 1900); assert.equal(Number(g[0].open), g[0].act.hit + 1800); await db.exec('update party_d02_private.combat_foe set hp=1'); g = await m.idz(9000, () => null, (x) => x[0].act.seq > 1 && x[0].mode === 'recover'); assert.equal(g[0].ready - g[0].act.hit, 1800, 'rests shorter in rage');
}
// ---- A stun during a run stops it; the players hear that it was cut.
{
  const w = await walka([['wilk', 0, 6]]); await db.exec('update party_d02_private.combat_foe set hp=900,maximum=900'); await w.idz(3000, undefined, tryb('windup')); const r = await cios(w, 0, { equip: { bron: 'szabla_hartowana' } }, { effect: 'special', skill: 'mocny', cast: crypto.randomUUID() }); assert.ok(r.ack, r.error); const e = r.enemies[0]; assert.equal(e.act.cut, true); assert.equal(e.state, 'recover'); assert.ok(e.fx.held);
}
// ---- Every kind for half a minute against a hero who walks about: it attacks, never errs, never enters a wall; the server's time.
{
  const dom = (e, n) => Math.abs(e - 9) < 4 && Math.abs(n - 6) < 4; let najw = 0, suma = 0, ile = 0; const bez = [];
  for (const kind of Object.keys(rodzaje).filter((k) => k !== 'smok' && k !== 'elzet')) {
    const w = await walka([[kind, 0, 13], [kind, -8, 12], [kind, 8, 14]], { mur: dom }); const od = performance.now(); let zle = 0;
    await w.idz(24000, (t) => [Math.cos(t / 2500) * 7 - 7, Math.sin(t / 2500) * 7, 1], (f) => { if (f.some((e) => !e.under && wScianie(dom, e.xy))) zle++; return false; });
    const ms = (performance.now() - od) / 120; najw = Math.max(najw, ms); suma += ms; ile++; assert.equal(zle, 0, kind + ' in a wall'); if (!w.slady.length) bez.push(kind);
    const ruchy = new Set(w.slady.map((a) => a.a)); if (process.env.WYPISZ) console.log(kind.padEnd(20), w.slady.length, [...ruchy].join(' '));
  }
  console.log('every kind fights:', ile, 'kinds; one step of three foes with the test\'s own reads', (suma / ile).toFixed(1), 'ms, at most', najw.toFixed(1)); assert.deepEqual(bez, []);
}
// ---- Rubbish, an old game, permissions, no second run.
{
  await db.exec('update party_d02_private.combat_clock set opened=0'); const dobre = sciany(() => false), e = [{ slot: '1/0', kind: 'wilk', ...pkt(0, 20) }];
  for (const zle of [{ ...dobre, w: 81 }, { ...dobre, bits: 'zz' }, { ...dobre, lat: dobre.lat + 0.01 }, { ...dobre, dlat: 1 }, { ...dobre, x: 1 }, 5]) assert.equal((await cmd({ op: 'start', wave: 1, ...tu, enemies: e, walls: zle }, 0, 'spawn:zle')).error, 'invalid');
  const s = await cmd({ op: 'start', wave: 1, ...tu, enemies: e }, 0, 'spawn:stary'); assert.equal(s.enemies.length, 1); assert.equal(s.walls, undefined);
}
await assert.rejects(db.exec(sql('party_wrogowie')), /Inna wersja/); await db.exec('rollback');
assert.deepEqual(await q("select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='party_d02_private' and has_function_privilege('anon',p.oid,'execute') and proname ~ '^(mind_|move_|shifted|offset_|path_|way_|good_walls|foe_|combat_|cave_|form_)'"), []);
assert.equal((await q("select has_table_privilege('anon','party_d02_private.combat_mind','select') a"))[0].a, false);
void umysly; void seats;
console.log('PASS party: enemies fight like alone'); process.exit(0);
