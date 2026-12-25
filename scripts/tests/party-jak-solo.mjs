// One blow alone and in a party must be the same: every weapon, off hand, robe, essence, wear and admin setting.
// The game's own losujAtak + rozliczAtak against combat_roll on a disposable local database; never the real server.
// node scripts/tests/dodatki-zywiolow.mjs && NODE_PATH=/path/to/node_modules node scripts/tests/party-jak-solo.mjs   (needs @electric-sql/pglite there)
// PRZED=1 = the server without docs/sql/party_jak_solo.sql: only lists what differs.
import assert from 'node:assert/strict';
import path from 'node:path';
import { setupHealing } from '../near/healing-db.mjs';
import { sql } from './party-serwer.mjs';
const M = (f) => import(path.resolve('work/dodatki-modules', f));
const inv = await M('inventory.js'), { gear, freshGear, item, pointsForLevel, ustawPoziomPostaci, ustawPoziomBroni, fits, weaponRequirement, rodzajCiosu, zywiolBroni } = inv;
const { PRZEDMIOTY } = await M('content/przedmioty.js'), { ODPORNOSCI } = await M('content/zywioly.js'), { ustawBronie } = await M('content/bron.js');
const { losujAtak } = await M('balans/odpornosc/atak.js'), { rozliczAtak } = await M('balans/odpornosc/index.js'), { ESENCJE } = await M('content/esencje.js');
const { dokladnyProg } = await M('content/progresja.js');
const PRZED = !!process.env.PRZED, { db, ids, room, tokens } = await setupHealing(['Ada', 'Bob']), q = async (s, p) => (await db.query(s, p)).rows;
for (const f of ['party_podziemia_155', 'leczenie_podziemia_155', 'party_zywioly']) await db.exec(sql(f));
await db.exec('create table if not exists public.game_settings(k text primary key,v numeric,updated_at timestamptz default now())');
if (!PRZED) await db.exec(sql('party_jak_solo'));
const ROLL = 'party_d02_private.combat_roll(jsonb,text,party_d02_private.combat_foe)';
// A twin of the server's function with a chosen die instead of random(): lowest and highest roll without sampling.
const blizniak = async () => db.exec((await q('select pg_get_functiondef($1::regprocedure) d', [ROLL]))[0].d
  .replace('party_d02_private.combat_roll(', 'party_d02_private.test_roll(').replaceAll('random()', "current_setting('t.r')::float8"));
await blizniak();
let poziom = 20; ustawPoziomPostaci(() => poziom); ustawPoziomBroni(() => poziom);
const bronie = PRZEDMIOTY.filter((p) => p.miejsce === 'bron'), wrogowie = ['bandyta', 'szkielet', 'glut', 'wodnik'].filter((k) => k in ODPORNOSCI || k === 'bandyta');
let zle = 0, ile = 0; const opisy = new Map();
async function porownaj(nazwa, przypadki) {
  const dane = [];
  for (const c of przypadki) {
    Object.assign(gear, freshGear()); poziom = c.poziom ?? 20; gear.magic = true;
    for (const u of ['miecz', 'luk', 'magia', 'krzepa']) if (u in gear.skills || u !== 'krzepa') gear.skills[u] = pointsForLevel(c.skill ?? 20);
    Object.assign(gear.equip, { bron: c.bron, dystans: c.dystans ?? null, ...c.ubior });
    gear.wear = { ...c.wear }; gear.imbue = { ...c.imbue };
    if (weaponRequirement(c.bron)) continue;
    const p = item(c.bron), strzal = p.rodzaj ? p : undefined;
    for (const kind of c.wrogowie ?? wrogowie) for (const [profil, wave] of [[null, 1], [null, 3], [c.profil ?? 'piorun', 3]]) {
      const cel = { kindId: kind, odpornosc: ODPORNOSCI[kind], poziomWroga: wave === 1 ? 1 : 3, obronaFali: { profilOdpornosci: profil ?? undefined, chroniony: false } };
      const solo = [0, 0.999999].map((r) => {
        const zrodla = losujAtak(strzal, undefined, () => r);
        return rozliczAtak(cel, zrodla.razem, { zrodla, zywiol: zywiolBroni(), bohater: true, rodzaj: strzal ? (p.rodzaj === 'magia' ? 'magia' : 'strzala') : rodzajCiosu() }).obrazenia;
      });
      dane.push({ c, kind, profil, wave, solo, save: { equip: gear.equip, skills: gear.skills, nasycenia: gear.imbue, zuzycie: gear.wear }, exp: String(dokladnyProg(poziom)) });
    }
  }
  const wynik = [];
  for (const r of ['0', '0.999999']) {
    await q("select set_config('t.r',$1,false)", [r]);
    wynik.push((await q(`select (party_d02_private.test_roll(d->'save',d->>'exp',jsonb_populate_record(null::party_d02_private.combat_foe,
      jsonb_build_object('kind',d->>'kind','hp',10000000,'wave',(d->>'wave')::int,'slot','1/0','role_name','bazowa','resistance',d->>'profil')))).damage::float x
      from jsonb_array_elements($1::jsonb) with ordinality t(d,n) order by n`, [JSON.stringify(dane.map(({ save, exp, kind, wave, profil }) => ({ save, exp, kind, wave, profil })))])).map((w) => w.x));
  }
  dane.forEach((d, i) => {
    ile++;
    const baza = [wynik[0][i], wynik[1][i]];
    if (d.solo.some((v, k) => Math.abs(v - baza[k]) > 0.002)) {
      zle++; const l = opisy.get(nazwa) ?? []; opisy.set(nazwa, l);
      l.push(`${d.c.bron}${d.c.dystans ? ' + ' + d.c.dystans : ''} poz.${d.c.poziom ?? 20}/${d.c.skill ?? 20} ${JSON.stringify(d.c.ubior ?? {})} ${d.kind} fala ${d.wave} ${d.profil ?? ''}: solo ${d.solo.map((x) => x.toFixed(2))} serwer ${baza}`);
    }
  });
}
const teraz = Date.now(), wszystkie = (f) => bronie.flatMap((p) => f(p));
await porownaj('sama broń', wszystkie((p) => [[1, 1], [10, 5], [20, 12], [20, 20], [40, 20]].map(([poziom, skill]) => ({ bron: p.id, poziom, skill }))));
const drugie = PRZEDMIOTY.filter((d) => fits(d.id, 'dystans')).map((d) => d.id);
await porownaj('druga ręka', wszystkie((p) => p.oburacz || p.pomoc?.obieRece ? [] : drugie.map((dystans) => ({ bron: p.id, dystans, wrogowie: ['bandyta', 'szkielet'] }))));
const zbroje = PRZEDMIOTY.filter((d) => ['zbroja', 'helm', 'buty'].includes(d.miejsce) && (d.stroj || d.wymaganaKrzepa));
await porownaj('ubiór', wszystkie((p) => zbroje.map((z) => ({ bron: p.id, ubior: { [z.miejsce]: z.id }, wrogowie: ['bandyta'] }))));
for (const e of ESENCJE.filter((e) => !e.cel)) await porownaj('esencja ' + e.id, wszystkie((p) => ({ bron: p.id, imbue: { [p.id]: { e: e.id, until: teraz + 9 * 60000 } } })));
await porownaj('esencja po czasie', wszystkie((p) => ({ bron: p.id, imbue: { [p.id]: { e: 'ogien', until: teraz - 1000 } } })));
await porownaj('esencja na drugiej ręce', ['zelazny', 'stalowy'].flatMap((b) => ['rycerski', 'gromowladny'].map((d) => ({ bron: b, dystans: d, imbue: { [d]: { e: 'mroz', until: teraz + 9 * 60000 } } }))));
const zuzyte = bronie.filter((p) => p.wytrzymalosc);
await porownaj('zepsuta', zuzyte.map((p) => ({ bron: p.id, wear: { [p.id]: p.wytrzymalosc } })));
await porownaj('prawie zepsuta', zuzyte.map((p) => ({ bron: p.id, wear: { [p.id]: p.wytrzymalosc - 1 } })));
await porownaj('zepsuta druga ręka', zuzyte.filter((p) => fits(p.id, 'dystans')).map((p) => ({ bron: 'swietlisty', dystans: p.id, wear: { [p.id]: 99999 } })));
await porownaj('zepsuta z esencją', zuzyte.map((p) => ({ bron: p.id, wear: { [p.id]: 99999 }, imbue: { [p.id]: { e: 'ogien', until: teraz + 9 * 60000 } } })));
// Damage and durability set in the admin panel (public.game_settings) reach the party too; nonsense is ignored on both sides.
const ustaw = async (v) => { ustawBronie(v); await db.exec('truncate public.game_settings'); for (const [k, x] of Object.entries(v)) await q('insert into public.game_settings(k,v) values($1,$2)', [k, x]); };
const zakres = (a, b) => a * 10001 + b;
for (const v of [{ bron_rycerski_zakres: zakres(5, 9), bron_luk_zakres: zakres(30, 30), bron_kijek_zakres: zakres(2, 3), bron_rozdzka_zakres: zakres(10000, 10000) },
  { bron_rycerski_trwalosc: 10, wytrzymalosc_mnoznik: 0.1 }, { wytrzymalosc_mnoznik: 25 }, { bron_rycerski_zakres: zakres(9, 5), bron_luk_zakres: 7.5, bron_rycerski_trwalosc: -4 }]) {
  await ustaw(v);
  await porownaj('panel ' + JSON.stringify(v), ['rycerski', 'luk', 'kijek', 'rozdzka', 'szklany_miecz', 'stalowy'].flatMap((bron) => [null, 'kula', 'kolczan_zloty'].flatMap((dystans) =>
    [0, 9, 10, 14, 15, 90, 120, 900, 24000].map((n) => ({ bron, dystans, wear: { [bron]: n }, wrogowie: ['bandyta'] })))));
}
await ustaw({});
for (const [k, l] of opisy) console.log(`\n${k}: ${l.length} różnic\n  ` + l.filter((_, i) => i % Math.ceil(l.length / 7) === 0).join('\n  '));
console.log(`${ile} porównań, ${zle} różnic`);
if (!PRZED) {
  assert.equal(zle, 0);
  // Tempo of the hand is the game's own (rounding aside).
  const tempo = [];
  for (const p of bronie) for (const s of [1, 6, 13, 20]) {
    Object.assign(gear, freshGear()); poziom = 20; for (const u of ['miecz', 'luk', 'magia']) gear.skills[u] = pointsForLevel(s); gear.equip.bron = p.id;
    if (weaponRequirement(p.id)) continue;
    const [r] = await q(`select delay_ms d from party_d02_private.combat_roll($1::jsonb,'242400',jsonb_populate_record(null::party_d02_private.combat_foe,'{"kind":"bandyta","hp":9999,"wave":1}'))`, [JSON.stringify({ equip: gear.equip, skills: gear.skills })]);
    const gra = inv.cooldown(p.rodzaj === 'luk' ? 'luk' : p.rodzaj === 'magia' ? 'magia' : 'miecz');
    if (Math.abs(r.d - gra) > 2) tempo.push(`${p.id}/${s}: solo ${gra} serwer ${r.d}`);
  }
  if (tempo.length) console.log('Tempo, tylko informacja:', tempo.length, tempo.slice(0, 6));
  // The rows in the migration are the catalogue's.
  const wiersze = Object.fromEntries((await q('select * from party_d02_private.combat_weapon')).map((r) => [r.weapon, r]));
  assert.equal(Object.keys(wiersze).length, bronie.length);
  for (const p of bronie) assert.deepEqual([wiersze[p.id].durability, wiersze[p.id].glass, wiersze[p.id].onehand], [p.wytrzymalosc ?? null, !!p.szklany, inv.jednoreczna(p)], p.id);
  // Broken = exactly the stick's 4–6 (owner, 25 Dec 2026).
  const rzut = async (save, r) => { await q("select set_config('t.r',$1,false)", [r]); return (await q(`select (party_d02_private.test_roll($1::jsonb,'0',jsonb_populate_record(null::party_d02_private.combat_foe,'{"kind":"bandyta","hp":9999,"wave":1}'))).damage::float x`, [JSON.stringify(save)]))[0].x; };
  const S = { miecz: 114020 }, k = 1.54, blisko = (a, b, co) => assert.ok(Math.abs(a - b) < 0.002, `${co}: ${a} zamiast ${b}`);
  const zep = { equip: { bron: 'zelazny' }, skills: S, zuzycie: { zelazny: 600 } };
  blisko(await rzut(zep, '0'), 4 * k, 'zepsuta'); blisko(await rzut(zep, '0.999999'), 6 * k, 'zepsuta');
  // A damaged save never stops a fight.
  for (const x of [{ zuzycie: 'x' }, { zuzycie: { zelazny: '-5' } }, { zuzycie: { zelazny: 1e30 } }, { zuzycie: null, nasycenia: 7 }, { nasycenia: { zelazny: { e: 'ogien', until: 'jutro' } } }, { nasycenia: { zelazny: { e: 5, until: teraz + 60000 } } }, {}])
    blisko(await rzut({ equip: { bron: 'zelazny' }, skills: S, ...x }, '0'), 6 * k, JSON.stringify(x));
  // The phone's clock may run a little fast; a term far ahead is refused.
  const kula = { equip: { bron: 'zelazny' }, skills: S }, ognia = async (ms) => (await q('select party_d02_private.weapon_essence($1::jsonb,$2) e', [JSON.stringify({ ...kula, nasycenia: { zelazny: { e: 'ogien', until: Date.now() + ms } } }), 'zelazny']))[0].e;
  assert.deepEqual([await ognia(601000), await ognia(3600000), await ognia(-1)], ['ogien', null, null]);
  // A broken hammer never crushes, a whole one does.
  const miazdzy = async (n) => (await q(`select count(*)::int n from generate_series(1,400) i, lateral party_d02_private.combat_special($1::jsonb||jsonb_build_object('i',i),'242400',
    jsonb_populate_record(null::party_d02_private.combat_foe,'{"kind":"bandyta","hp":9999,"wave":1,"slot":"1/0","role_name":"bazowa"}'),10) s where s.special='crush'`, [JSON.stringify({ equip: { bron: 'mlot_dwureczny' }, skills: { miecz: 114020 }, zuzycie: { mlot_dwureczny: n } })]))[0].n;
  assert.ok(await miazdzy(5) > 10); assert.equal(await miazdzy(99999), 0);
  // A real blow through party_combat_d04: the save's essence and wear count, the oak essence stops a wind-up.
  const id = ids[0], token = tokens[0];
  const tu = { lat: 51.25, lon: 22.56 }, z = { partyId: room, groupKey: 'spawn:proba' }, cmd = async (c) => (await q("select public.party_combat_d04($1,'prod',$2) r", [token, { ...z, ...c }]))[0].r;
  await q('update party_d02_private.members set pose=$1', [{ ...tu, lift: 0, walking: false, angle: 0, level: 0 }]);
  const start = async () => { await db.exec('update party_d02_private.members set moved=now()'); return cmd({ op: 'read' }); };
  await start(); let s = await cmd({ op: 'start', wave: 1, ...tu, enemies: [{ ...tu, kind: 'bandyta', slot: '1/0' }] }); assert.equal(s.enemies?.length, 1, JSON.stringify(s));
  const bij = async (save, n) => {
    await q('update public.players set save=$2,exp=$3 where id=$1', [id, save, '0']); const wyniki = [];
    for (let i = 0; i < n; i++) {
      await db.exec("update party_d02_private.combat_foe set hp=9000,maximum=9000; update party_d02_private.combat_clock set ready=0,opened=0;");
      s = await start(); await db.exec("update party_d02_private.combat_foe set mode='windup',ready=extract(epoch from clock_timestamp())*1000+600,target=(select min(seat) from party_d02_private.members)");
      const r = await cmd({ op: 'hit', effect: 'normal', lifeId: s.enemies[0].lifeId, actionId: crypto.randomUUID(), at: s.now });
      assert.ok(r.ack, JSON.stringify(r)); wyniki.push({ ...r.ack, state: r.enemies[0].state });
    }
    return wyniki;
  };
  const za10 = () => Date.now() + 600000, czysty = await bij({ equip: { bron: 'zelazny' }, skills: S }, 40), stepiony = await bij({ equip: { bron: 'zelazny' }, skills: S, zuzycie: { zelazny: 600 } }, 40);
  assert.ok(czysty.every((a) => a.damage >= 6 * k - 0.01 && a.damage <= 8 * k + 0.01 && !a.stun && a.state === 'windup'), JSON.stringify(czysty[0]));
  assert.ok(stepiony.every((a) => a.damage >= 4 * k - 0.01 && a.damage <= 6 * k + 0.01)); assert.ok(stepiony.some((a) => a.damage < 6 * k - 0.01));
  const dab = await bij({ equip: { bron: 'zelazny' }, skills: S, nasycenia: { zelazny: { e: 'dab', until: za10() } } }, 150), ogl = dab.filter((a) => a.stun);
  assert.ok(ogl.length > 35 && ogl.length < 88, `oak ${ogl.length}/150`); assert.ok(ogl.every((a) => a.state === 'recover') && dab.filter((a) => !a.stun).every((a) => a.state === 'windup'));
  // Once only, and nobody from outside may call the helpers.
  await assert.rejects(db.exec(sql('party_jak_solo')), /Inna wersja/); await db.exec('rollback');
  assert.equal((await q("select bool_or(has_function_privilege('anon',p.oid,'execute')) a from pg_proc p where proname in ('weapon_now','weapon_broken','weapon_essence','element_left','combat_roll')"))[0].a, false);
  console.log('PASS', { ogluszenia: ogl.length + '/150' });
}
process.exit();
