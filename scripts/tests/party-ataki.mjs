// Special attacks, frost, lightning, fire, stuns and knock-back in a party = alone (docs/sql/party_ataki.sql). The game's own code against a
// disposable local database, never the real server. node: NODE_PATH=/path/to/node_modules node scripts/tests/party-ataki.mjs (needs @electric-sql/pglite there).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setupHealing } from '../near/healing-db.mjs';
import { sql } from './party-serwer.mjs';
import { modul, wstaw, PLIK } from './party-ataki-dane.mjs';
assert.equal(wstaw(readFileSync(PLIK, 'utf8')), readFileSync(PLIK, 'utf8'), 'rows differ from the game: WPISZ=1 node scripts/tests/party-ataki-dane.mjs');
const { gear, freshGear, item, pointsForLevel, ustawPoziomPostaci, ustawPoziomBroni, fits, weaponRequirement, rodzajCiosu, zywiolBroni, specjalnyBroni, isBroken, lancuchBroni, meleeDamage, shotDamage } = await modul('inventory');
const { PRZEDMIOTY } = await modul('content/przedmioty'), { ODPORNOSCI } = await modul('content/zywioly'), { WALKA, WALKA_SPECJALNE: S } = await modul('content/walka');
const { losujAtak } = await modul('balans/odpornosc/atak'), { rozliczAtak, zastosujEfekty } = await modul('balans/odpornosc/index');
const { specjalnyZEkwipunku } = await modul('content/umiejetnosci'), { dokladnyProg } = await modul('content/progresja'), { bazaBroni } = await modul('content/bron');
const { db, ids, room, tokens } = await setupHealing(['Ada', 'Bob']), q = async (s, p) => (await db.query(s, p)).rows;
for (const f of ['party_podziemia_155', 'leczenie_podziemia_155']) await db.exec(sql(f));
await (await import('./update-wspolny.mjs')).wgrajCalosc(db);
const BLOW = 'party_d02_private.combat_blow(jsonb,text,party_d02_private.combat_foe,party_d02_private.combat_skill,numeric)';
await db.exec((await q('select pg_get_functiondef($1::regprocedure) d', [BLOW]))[0].d.replace('party_d02_private.combat_blow(', 'party_d02_private.test_blow(').replaceAll('random()', "current_setting('t.r')::float8"));
let poziom = 20; ustawPoziomPostaci(() => poziom); ustawPoziomBroni(() => poziom);
const bronie = PRZEDMIOTY.filter((p) => p.miejsce === 'bron'), drugie = [null, ...PRZEDMIOTY.filter((d) => fits(d.id, 'dystans')).map((d) => d.id)], teraz = Date.now();
const naloz = ({ bron, dystans = null, lvl = 20, skill = 20, wear = {}, imbue = {}, ubior = {}, magia = skill }) => {
  Object.assign(gear, freshGear()); poziom = lvl; gear.magic = true;
  for (const u of ['miecz', 'luk', 'magia']) gear.skills[u] = pointsForLevel(u === 'magia' ? magia : skill);
  Object.assign(gear.equip, { bron, dystans, ...ubior }); gear.wear = { ...wear }; gear.imbue = { ...imbue };
  return JSON.parse(JSON.stringify({ save: { equip: gear.equip, skills: gear.skills, nasycenia: gear.imbue, zuzycie: gear.wear }, exp: String(dokladnyProg(lvl)) }));
};
const chwyt = (p) => p.rodzaj ? (p.rodzaj === 'magia' ? 'magia' : 'luk') : 'miecz';
/** GameScene.umiejetnosc + the refusals of GameScene.specjalny. */
const atakGry = (p, d) => weaponRequirement(p.id) || (p.oburacz && isBroken(p.id)) ? null : specjalnyBroni() ?? specjalnyZEkwipunku(chwyt(p), d, p.id);

// ---- 1. Which special the gear gives
const pary = bronie.flatMap((p) => drugie.filter((d) => !(d && (p.oburacz || p.pomoc?.obieRece))).flatMap((dystans) => [[1, 1], [9, 6], [10, 7], [20, 20]].map(([lvl, skill]) => ({ bron: p.id, dystans, lvl, skill }))))
  .concat(bronie.filter((p) => p.wytrzymalosc).map((p) => ({ bron: p.id, wear: { [p.id]: 99999 } })));
const wybor = pary.map((c) => { const s = naloz(c); return { ...s, gra: atakGry(item(c.bron), c.dystans ?? null), c }; });
(await q(`select party_d02_private.hero_special(d->'save',d->>'exp') s from jsonb_array_elements($1::jsonb) with ordinality t(d,n) order by n`, [JSON.stringify(wybor.map(({ save, exp }) => ({ save, exp })))]))
  .forEach((r, i) => assert.equal(r.s, wybor[i].gra, JSON.stringify(wybor[i].c)));
console.log('which special:', wybor.length, 'sets of gear, all the same;', [...new Set(wybor.map((w) => w.gra))].filter(Boolean).join(' '));

// ---- 2. Damage and elements of every attack: GameScene's own calls on both ends of the dice
const z = (losy, wymus, strzal, mn, fx) => { const zrodla = losujAtak(strzal, wymus, losy); return [zrodla.razem * mn, { ...fx, zrodla }]; };
const ATAKI = {
  mocny: (r) => z(r, undefined, undefined, WALKA.mocnyMnoznikLive, { mocny: true, rodzaj: rodzajCiosu(), zywiol: zywiolBroni() }),
  zamach: (r) => z(r, undefined, undefined, S.zamach.mnoznik, { mocny: true, rodzaj: rodzajCiosu(), zywiol: zywiolBroni() }),
  wir: (r) => z(r, undefined, undefined, S.wir.mnoznik, { mocny: true, rodzaj: rodzajCiosu(), zywiol: zywiolBroni() }),
  seria: (r) => z(r, undefined, undefined, S.seria.mnoznik, { mocny: true, rodzaj: rodzajCiosu(), zywiol: zywiolBroni() }),
  ziemia: (r) => z(r, 'fizyczny', undefined, S.ziemia.mnoznik, { mocny: true, rodzaj: 'tepe' }),
  blask: (r) => z(r, 'swiatlo', undefined, S.blask.mnoznik, { mocny: true, rodzaj: 'ostrze', zywiol: 'swiatlo' }),
  tarcza: (r) => [meleeDamage(r) * S.tarcza.mnoznik, { mocny: true, rodzaj: 'tepe' }],
  przebicie: (r, p) => z(r, undefined, p, WALKA.luk.mocnyMnoznik, { mocny: true, rodzaj: 'strzala', zywiol: zywiolBroni(p.id) }),
  belt: (r, p) => z(r, undefined, p, S.belt.mnoznik, { mocny: true, rodzaj: 'strzala', zywiol: zywiolBroni(p.id) }),
  salwa: (r, p) => z(r, undefined, p, S.salwa.mnoznik, { mocny: false, rodzaj: 'strzala', zywiol: zywiolBroni(p.id) }),
  parowy: (r, p) => z(r, undefined, p, S.parowy.mnoznik, { mocny: true, rodzaj: 'strzala', zywiol: zywiolBroni(p.id) }),
  krag: (r, p) => z(r, undefined, p, S.krag.mnoznik, { mocny: true, rodzaj: 'magia', zywiol: zywiolBroni(p.id) ?? 'magia' }),
  mocny_czar: (r, p) => z(r, undefined, p, WALKA.mnoznikCzaru, { mocny: true, rodzaj: 'magia', zywiol: zywiolBroni(p.id) ?? 'magia' }),
  lodowa_fala: (r, p) => [shotDamage(p, r) * S.lodowaFala.mnoznik, { mocny: true, rodzaj: 'magia', zywiol: 'mroz' }],
  wachlarz: (r, p) => z(r, 'ogien', p, S.kulaOgnia.bezposrednio, { mocny: false, rodzaj: 'magia', zywiol: 'ogien' }),
  'wachlarz/1': (r, p) => [losujAtak(p, 'ogien', r).razem * S.kulaOgnia.obszar, { mocny: true, rodzaj: 'magia', zywiol: 'ogien' }],
  kolba: (r, p) => [shotDamage(p, r) * WALKA.bliskiMnoznik, { rodzaj: 'tepe' }],
  zwykly: (r, p) => p.rodzaj ? z(r, undefined, p, 1, { rodzaj: p.rodzaj === 'magia' ? 'magia' : 'strzala', zywiol: zywiolBroni(p.id) ?? (p.rodzaj === 'magia' ? 'magia' : undefined) })
    : z(r, undefined, undefined, 1, { rodzaj: rodzajCiosu(), zywiol: zywiolBroni() }),
};
const esencje = [null, 'mroz', 'ogien', 'piorun', 'swiatlo'], sprawy = [], uzyte = {};
for (const c of bronie.flatMap((p) => drugie.filter((d) => !(d && (p.oburacz || p.pomoc?.obieRece))).flatMap((dystans) => [[20, 20], [12, 8], [40, 3]].flatMap(([lvl, skill]) =>
  (lvl === 20 ? (!dystans || dystans.startsWith('k') || dystans === 'stalowy' ? esencje : [null, 'ogien']) : [null]).flatMap((e) => (e || lvl !== 20 || dystans ? [{}] : [{}, { [p.id]: 99999 }]).map((wear) => ({ bron: p.id, dystans, lvl, skill, wear, imbue: e ? { [p.id]: { e, until: teraz + 540000 } } : {} }))))))) {
  const s = naloz(c), p = item(c.bron), id = atakGry(p, c.dystans);
  if (!id || id === 'uzdrowienie') continue;
  const lista = [id, ...(id === 'wachlarz' ? ['wachlarz/1'] : []), ...(c.dystans && c.dystans.length % 3 ? [] : ['zwykly', ...(p.rodzaj ? ['kolba'] : [])])];
  for (const a of lista) for (const [kind, profil, wave] of [['bandyta', null, 1], ['szkielet', null, 3], ['glut', 'piorun', 3], ['driada', null, 3]]) {
    uzyte[a] = (uzyte[a] ?? 0) + 1;
    // The server always counts each hand with its own element, as the game does in groups.
    const cel = { kindId: kind, odpornosc: ODPORNOSCI[kind], poziomWroga: wave === 1 ? 1 : 3, obronaFali: { profilOdpornosci: profil ?? undefined, chroniony: false } };
    const gra = [0, 0.999999].map((r) => {
      const [sila, fx] = ATAKI[a](() => r, p), w = rozliczAtak(cel, sila, { ...fx, bohater: true }), ef = { mroz: 0, piorun: 0, ogien: 0 };
      zastosujEfekty(w, w.obrazenia, wave > 1, (zyw, ile, moc) => { ef[zyw] = Math.max(ef[zyw], zyw === 'ogien' ? ile : moc); });
      return [w.obrazenia, ef.ogien, ef.mroz, ef.piorun];
    });
    sprawy.push({ ...s, kind, profil, wave, skill: a === 'zwykly' ? null : a.split('/')[0], part: a.endsWith('/1') ? 1 : 0, gra, c, a });
  }
}
let ile = 0;
for (const [k, r] of [['0', 0], ['0.999999', 1]]) {
  await q("select set_config('t.r',$1,false)", [k]);
  for (let i = 0; i < sprawy.length; i += 4000) {
    const cz = sprawy.slice(i, i + 4000);
    (await q(`select b.damage::float d,b.fire::float f,b.chill::float c,b.bolt::float b from jsonb_array_elements($1::jsonb) with ordinality t(d,n) left join party_d02_private.combat_skill s on s.skill=d->>'skill' and s.part=(d->>'part')::int,
      lateral party_d02_private.test_blow(d->'save',d->>'exp',jsonb_populate_record(null::party_d02_private.combat_foe,jsonb_build_object('kind',d->>'kind','hp',1e7,'wave',(d->>'wave')::int,'resistance',d->>'profil')),s,1) b order by n`,
      [JSON.stringify(cz.map(({ save, exp, kind, profil, wave, skill, part }) => ({ save, exp, kind, profil, wave, skill, part })))])).forEach((w, j) => {
      const { gra, c, a, kind } = cz[j]; ile++;
      [w.d, w.f, w.c, w.b].forEach((x, n) => assert.ok(Math.abs(x - gra[r][n]) < 0.002, `${a} ${JSON.stringify(c)} ${kind} ${['damage', 'fire', 'frost', 'lightning'][n]}: game ${gra[r]} server ${[w.d, w.f, w.c, w.b]}`));
    });
  }
}
console.log('damage and elements:', ile, 'comparisons, 0 differences;', JSON.stringify(uzyte));

// ---- 3. Whole fights through party_combat_d04
const tu = { lat: 51.25, lon: 22.56 }, metr = 1 / 111195, zakres = { partyId: room, groupKey: 'spawn:ataki' };
const cmd = async (c, i = 0) => (await q("select public.party_combat_d04($1,'prod',$2) r", [tokens[i], { ...zakres, ...c }]))[0].r;
await q('update party_d02_private.members set pose=$1', [{ ...tu, lift: 0, walking: false, angle: 0, level: 0 }]);
const czytaj = async () => { await db.exec('update party_d02_private.members set moved=now()'); return cmd({ op: 'read' }); };
const N = 6;
await db.exec('update party_d02_private.members set moved=now()');
let s = await cmd({ op: 'start', wave: 1, ...tu, enemies: Array.from({ length: N }, (_, i) => ({ lat: tu.lat + (3 + i) * metr, lon: tu.lon, kind: ['bandyta', 'glut', 'driada', 'bandyta', 'bandyta', 'koziol'][i], slot: '1/' + i })) });
assert.equal(s.enemies?.length, N, JSON.stringify(s));
const zycia = s.enemies.map((e) => e.lifeId);
const od_nowa = async (konfig, extra = '') => {
  const x = naloz(konfig); await q('update public.players set save=$2,exp=$3 where id=$1', [ids[0], x.save, x.exp]);
  await db.exec(`delete from party_d02_private.combat_hit; delete from party_d02_private.combat_clock; update party_d02_private.combat_foe set hp=9000,maximum=9000,mode='idle',ready=0,act=null,cool='{}',target=null,pos=origin,stun=0,daze=0,mark=null,root=0,slow=0,slow_by=1,shock=0,shock_by=1,guard=0,stagger=0; ${extra}`);
};
const bij = async (i, o = {}) => { const st = await czytaj(); return cmd({ op: 'hit', effect: 'normal', lifeId: zycia[i], actionId: crypto.randomUUID(), at: st.now, ...o }); };
const spec = (i, skill, cast, o = {}) => bij(i, { effect: 'special', skill, cast, ...o });
const wrog = (r, i) => r.enemies.find((e) => e.lifeId === zycia[i]), stan = async (i) => (await q('select * from party_d02_private.combat_foe where life=$1', [zycia[i]]))[0];
const cofnij = (ms) => db.exec(`update party_d02_private.combat_hit set ms=ms-${ms}; update party_d02_private.combat_clock set ready=ready-${ms},special_ready=special_ready-${ms},cast_ms=cast_ms-${ms};
  update party_d02_private.combat_foe set ready=ready-${ms},stun=stun-${ms},daze=daze-${ms},root=root-${ms},slow=slow-${ms},shock=shock-${ms},guard=guard-${ms},stagger=stagger-${ms}`);

// Whirl of a plain sword: everyone once, then nothing until it is ready again; the ordinary blow has its own pace.
await od_nowa({ bron: 'zelazny' }); let c1 = crypto.randomUUID();
for (const i of [0, 1, 2]) { const r = await spec(i, 'zamach', c1); assert.ok(r.ack?.damage > 0, JSON.stringify(r.error)); }
assert.equal((await spec(0, 'zamach', c1)).error, 'cooldown', 'one foe once');
assert.equal((await spec(3, 'zamach', crypto.randomUUID())).error, 'cooldown', 'the next one too soon');
assert.ok((await bij(3)).ack, 'an ordinary blow in between');
assert.equal((await spec(3, 'wir', crypto.randomUUID())).error, 'gear');
await cofnij(5000); assert.ok((await spec(3, 'zamach', crypto.randomUUID())).ack);
assert.equal((await spec(4, 'zamach', c1)).error, 'cooldown', 'an old cast is gone');
// A repeated command is the same blow.
{ await cofnij(5000); const a = crypto.randomUUID(), cast = crypto.randomUUID(), r1 = await spec(0, 'zamach', cast, { actionId: a }), hp = wrog(r1, 0).hp, r2 = await spec(0, 'zamach', cast, { actionId: a }); assert.ok(r2.ack.duplicate); assert.equal(wrog(r2, 0).hp, hp); }

// Knock-back, a lost wind-up, no movement and no blow while stunned.
await od_nowa({ bron: 'szabla_hartowana' }, "update party_d02_private.combat_foe set mode='windup',ready=extract(epoch from clock_timestamp())*1000+600,target=(select min(seat) from party_d02_private.members);");
{
  const przed = await stan(0), r = await spec(0, 'mocny', crypto.randomUUID()), e = wrog(r, 0), po = await stan(0);
  assert.equal(e.state, 'recover'); assert.equal(e.attackAt, null); assert.equal(e.fx.mark, '💫'); assert.ok(Math.abs(e.fx.daze - r.now - 800) < 5);
  const pchniety = (po.pos.lat - przed.pos.lat) / metr; assert.ok(Math.abs(pchniety - 7.81) < 0.05, 'thrown ' + pchniety);
  await db.exec('update party_d02_private.combat_site set tick=tick-400'); await czytaj(); assert.deepEqual((await stan(0)).pos, po.pos, 'stands while stunned');
  await cofnij(900); await db.exec('update party_d02_private.combat_site set tick=tick-400'); await czytaj(); assert.notDeepEqual((await stan(0)).pos, po.pos, 'walks again');
  // The boss loses the blow it was winding up, but nothing stuns or moves it.
  await db.exec('update party_d02_private.combat_clock set special_ready=0'); await q("update party_d02_private.combat_foe set mode='windup',ready=9e15,pos=origin where life=$1", [zycia[5]]);
  const b0 = await stan(5), b = wrog(await spec(5, 'mocny', crypto.randomUUID()), 5); assert.equal(b.state, 'recover'); assert.equal(b.fx.daze, undefined); assert.ok(b.fx.held); assert.deepEqual((await stan(5)).pos, b0.pos);
}
// Every stun of the game, with its own time and sign.
for (const [konfig, id, ms, znak] of [[{ bron: 'zelazny', dystans: 'tarcza_drewniana' }, 'tarcza', S.tarcza.ogluszenieMs, '💫'], [{ bron: 'siekiera' }, 'ziemia', S.ziemia.ogluszenieMs, '💫'], [{ bron: 'excalibur' }, 'blask', S.blask.oslepienieMs, '☀'],
  [{ bron: 'kusza' }, 'belt', S.belt.ogluszenieMs, '💫'], [{ bron: 'pistolet_parowy' }, 'parowy', S.parowy.oszolomienieMs, '💨'], [{ bron: 'kostur_krysztalowy' }, 'lodowa_fala', S.lodowaFala.zamrozenieMs, '❄']]) {
  await od_nowa(konfig); const r = await spec(0, id, crypto.randomUUID()), e = wrog(r, 0); assert.ok(r.ack?.damage > 0, id + JSON.stringify(r.error)); assert.equal(e.fx.mark, znak, id); assert.ok(Math.abs(e.fx.daze - r.now - ms) < 5, id);
}
// Hits per use.
for (const [konfig, id, razem, naJednego] of [[{ bron: 'luk' }, 'przebicie', 3, 1], [{ bron: 'luk', dystans: 'kolczan_lowcy' }, 'salwa', 3, 3], [{ bron: 'luk', dystans: 'kolczan_zloty' }, 'salwa', 5, 5], [{ bron: 'luk_marcina' }, 'salwa', 5, 5], [{ bron: 'rope_dart' }, 'seria', 3, 1], [{ bron: 'rozdzka', dystans: 'ksiega' }, 'mocny_czar', 1, 1]]) {
  await od_nowa(konfig); const cast = crypto.randomUUID(); let n = 0; for (let k = 0; k < 7; k++) if ((await spec(naJednego > 1 ? 0 : k % 5, id, cast)).ack) n++; assert.equal(n, razem, id);
}
// Fireball: one direct hit, the burst reaches the others.
await od_nowa({ bron: 'rozdzka', dystans: 'kula' }); c1 = crypto.randomUUID();
assert.ok((await spec(0, 'wachlarz', c1)).ack); assert.equal((await spec(1, 'wachlarz', c1)).error, 'cooldown'); assert.equal((await spec(0, 'wachlarz', c1, { part: 1 })).error, 'cooldown');
for (const i of [1, 2]) assert.ok((await spec(i, 'wachlarz', c1, { part: 1 })).ack);

// Frost: slower; a strong blow holds in ice, then the guard gives only the slow. A held foe still strikes in reach.
const zEsencja = (e, bron = 'zelazny', o = {}) => ({ bron, imbue: { [bron]: { e, until: Date.now() + 540000 } }, ...o });
await od_nowa(zEsencja('mroz')); { const r = await bij(0), f = wrog(r, 0).fx; assert.ok(Math.abs(f.slow - r.now - 1500) < 5 && f.slowBy === 0.45 && !f.root && !f.held, JSON.stringify(f)); }
await od_nowa(zEsencja('mroz')); {
  let r = await spec(0, 'zamach', crypto.randomUUID()), f = wrog(r, 0).fx; assert.ok(Math.abs(f.root - r.now - 1000) < 5 && !f.slow, JSON.stringify(f));
  await db.exec('update party_d02_private.combat_clock set special_ready=0'); r = await spec(0, 'zamach', crypto.randomUUID()); assert.ok(wrog(r, 0).fx.slow, 'guard');
}
const krok = async (extra, ms = 400) => { // metres walked in one server step towards a hero 30 m away
  await od_nowa({ bron: 'zelazny' }, `update party_d02_private.combat_foe set target=null,mode='chase'; update party_d02_private.combat_foe set pos=jsonb_build_object('lat',${tu.lat + 30 * metr},'lon',${tu.lon}) ${extra ? ',' + extra : ''} where life='${zycia[0]}'; update party_d02_private.combat_site set tick=extract(epoch from clock_timestamp())*1000-${ms};`);
  const a = await stan(0);
  await db.exec(`update party_d02_private.members set moved=now();
    select party_d02_private.combat_tick(g,g.tick+${ms},now()-interval '6 seconds') from party_d02_private.combat_site g`);
  const b = await stan(0); return (a.pos.lat - b.pos.lat) / metr;
};
{ const T = 9e15, zwykle = await krok(''), wolno = await krok(`slow=${T},slow_by=.45`), lod = await krok(`root=${T}`), stoi = await krok(`stun=${T}`);
  console.log('one step, metres: plain', zwykle.toFixed(2), 'slowed', wolno.toFixed(2), 'in ice', lod, 'stunned', stoi); assert.ok(Math.abs(zwykle-4)<.02 && Math.abs(wolno / zwykle - 0.45) < 0.01); assert.equal(lod, 0); assert.equal(stoi, 0); }
const zamach = async (extra) => { await od_nowa({ bron: 'zelazny' }, `update party_d02_private.combat_foe set mode='chase',seen=1,${extra} where life='${zycia[0]}'; update party_d02_private.combat_site set tick=tick-400;`); const r = await czytaj(), e = wrog(r, 0); return e.attackAt && e.attackAt - r.now; };
assert.equal(await zamach('root=9e15'), 950, 'in ice it still strikes'); assert.equal(await zamach('stun=9e15'), null); assert.equal(await zamach('shock=9e15,shock_by=.55'), 200+Math.round(750 / 0.55));
// Lightning: a slowed pace also stretches a blow already begun; a strong one stuns.
await od_nowa(zEsencja('piorun'), `update party_d02_private.combat_foe set mode='windup',ready=extract(epoch from clock_timestamp())*1000+500,target=(select min(seat) from party_d02_private.members);`);
{ const e0 = await stan(0), r = await bij(0), e = wrog(r, 0), zostalo = Number(e0.ready) - r.now; assert.equal(e.state, 'windup'); assert.ok(Math.abs(e.attackAt - r.now - zostalo / 0.55) < 2); assert.ok(e.fx.shock && e.fx.shockBy === 0.55 && e.fx.slowBy === 0.6);
  const r2 = await spec(0, 'zamach', crypto.randomUUID()); assert.equal(wrog(r2, 0).fx.mark, '⚡'); assert.ok(Math.abs(wrog(r2, 0).fx.daze - r2.now - 750) < 5); }
// A hammer staggers, at most every 2.4 s; the axe bleeds and fire burns from the force before resistance.
await od_nowa({ bron: 'mlot_dwureczny' }); { const r = await bij(0); assert.ok(Math.abs(wrog(r, 0).fx.daze - r.now - 180) < 5); await cofnij(1500); assert.equal(wrog(await bij(0), 0).fx.daze, undefined); await cofnij(1500); assert.ok(wrog(await bij(0), 0).fx.daze); }
await od_nowa({ bron: 'topor_dwureczny' }); { await bij(0); const [h] = await q('select raw::float from party_d02_private.combat_hit'); await cofnij(600); const r = await bij(0, { effect: 'bleed' }); assert.ok(Math.abs(r.ack.damage - h.raw * 0.09) < 0.002); }
await od_nowa(zEsencja('ogien')); {
  await bij(1); const [h] = await q('select amount::float,fire::float from party_d02_private.combat_hit'); const opor = ODPORNOSCI.glut.ogien;
  assert.equal((await bij(0, { effect: 'burn' })).error, 'cooldown', 'the flame passes on only after a second');
  let n = 0; const tiki = []; for (let k = 0; k < 9; k++) { await cofnij(500); const r = await bij(1, { effect: 'burn' }); if (r.ack) { n++; tiki.push(r.ack.damage); } }
  assert.equal(n, 6); assert.ok(tiki.every((t) => Math.abs(t - h.fire * 0.12 * opor) < 0.002), JSON.stringify([tiki, h, opor]));
  await od_nowa(zEsencja('ogien')); await bij(0); const [g] = await q('select fire::float from party_d02_private.combat_hit'); await cofnij(1800); let m = 0;
  for (let k = 0; k < 5; k++) { const r = await bij(2, { effect: 'burn' }); if (r.ack) { m++; assert.ok(Math.abs(r.ack.damage - g.fire * 0.12 * 1.6 * ODPORNOSCI.driada.ogien) < 0.002); } await cofnij(500); }
  assert.equal(m, 3, 'a dryad takes the flame over'); assert.equal((await bij(3, { effect: 'burn' })).error, 'cooldown', 'an ordinary flame passes on once');
}
// Chain lightning after an ordinary blow.
await od_nowa({ bron: 'gromowladny' }); assert.ok(lancuchBroni()); {
  const cast = crypto.randomUUID(); assert.equal((await spec(1, 'lancuch', cast, { part: 1 })).error, 'cooldown'); await bij(0); const [h] = await q('select raw::float from party_d02_private.combat_hit');
  const r = await spec(1, 'lancuch', cast, { part: 1 }), r2 = await spec(3, 'lancuch', cast, { part: 2 }); assert.ok(Math.abs(r.ack.damage - h.raw * 0.6 * (ODPORNOSCI.glut.piorun ?? 1)) < 0.002); assert.ok(Math.abs(r2.ack.damage - h.raw * 0.36) < 0.002);
  assert.equal((await spec(4, 'lancuch', cast, { part: 2 })).error, 'cooldown'); assert.ok(wrog(r2, 3).fx.shock); await od_nowa({ bron: 'gromowladny', magia: 1 }); await bij(0); assert.equal((await spec(1, 'lancuch', cast, { part: 1 })).error, 'cooldown');
}
// A tired archer and a blow with the bow itself.
await od_nowa({ bron: 'luk', skill: 1 }); { const [a, b] = bazaBroni(item('luk')).map((x) => x * 1.38 * 1.25); for (let k = 0; k < 8; k++) { await cofnij(3000); const r = await bij(0, { power: 0.8 }); assert.ok(r.ack.special || (r.ack.damage >= a * 0.8 - 0.01 && r.ack.damage <= b * 0.8 + 0.01), r.ack.damage + ''); }
  await cofnij(3000); const r = await spec(0, 'kolba', crypto.randomUUID()); assert.ok(r.ack.damage <= b * 0.5 + 0.01 && !r.ack.special); assert.equal((await bij(0)).error, 'cooldown'); }
// Reach: the special's own, the body of a big foe counts.
await od_nowa({ bron: 'zelazny' }, `update party_d02_private.combat_foe set pos=jsonb_build_object('lat',${tu.lat + 18 * metr},'lon',${tu.lon});`);
assert.equal((await bij(0)).error, 'range'); assert.ok((await bij(5)).ack, 'a boss is bigger'); assert.ok((await spec(0, 'zamach', crypto.randomUUID())).ack);
// An older game: the same commands and shares as before.
await od_nowa({ bron: 'zelazny' }); { const k = 1.54, lv = 1.38, r = await bij(0, { effect: 'heavy' }), w = await bij(1, { effect: 'sweep' }); assert.ok(r.ack.damage >= 6 * k * 2.2 - .01 && w.ack, JSON.stringify([r.error, w.error, r.ack])); assert.equal(wrog(r, 0).fx.held, undefined); }
// Rubbish is refused, a death pays out as before.
for (const o of [{ effect: 'special' }, { skill: 'zamach' }, { effect: 'special', skill: 'zamach', cast: 'x' }, { effect: 'special', skill: "z'", cast: crypto.randomUUID() }, { power: 2 }, { power: '0.5' }, { power: 0 }, { effect: 'heavy', power: 0.5 }, { effect: 'special', skill: 'zamach', cast: crypto.randomUUID(), part: 99 }])
  assert.equal((await bij(0, o)).error, 'invalid', JSON.stringify(o));
await od_nowa({ bron: 'zelazny' }, 'update party_d02_private.combat_foe set hp=0.5'); { const r = await spec(0, 'zamach', crypto.randomUUID()), e = wrog(r, 0); assert.equal(e.hp, 0); assert.ok(e.deathId && e.eligible); assert.deepEqual(e.fx, {}); assert.equal((await spec(0, 'zamach', crypto.randomUUID())).error, 'dead'); }
await assert.rejects(db.exec(sql('party_ataki')), /Inna wersja/); await db.exec('rollback');
assert.equal((await q("select bool_or(has_function_privilege('anon',p.oid,'execute')) a from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='party_d02_private' and proname ~ '^(hero_|hand_|combat_|foe_|stretched)'"))[0].a, false);
assert.equal((await q("select has_table_privilege('anon','party_d02_private.combat_skill','select') a"))[0].a, false);
console.log('PASS party: special attacks'); process.exit(0);
