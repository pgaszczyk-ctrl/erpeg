import assert from 'node:assert/strict';

// Part of party-browser.mjs (PARTY_ATAKI=1): the special button in the real game, two players, the server's own count (docs/sql/party_ataki.sql).
// PRZED=1: the same game on a server without the migration must still hit, the old way.
const PROBY = [
  { bron: 'szabla_hartowana', id: 'mocny', ilu: 3, znak: '💫' }, { bron: 'zelazny', id: 'zamach', ilu: 3 }, { bron: 'zelazny', dystans: 'tarcza_drewniana', id: 'tarcza', ilu: 1, znak: '💫' },
  { bron: 'zelazny', id: 'zamach', esencja: 'mroz', ilu: 3, fx: 'root' }, { bron: 'siekiera', id: 'ziemia', ilu: 3, znak: '💫' }, { bron: 'topor_drwalski', id: 'wir', ilu: 3 }, { bron: 'kamien_na_sznurku', id: 'seria', ilu: 2 },
  { bron: 'luk', id: 'przebicie', ilu: 1 }, { bron: 'luk', dystans: 'kolczan_lowcy', id: 'salwa', ilu: 1 }, { bron: 'kusza', id: 'belt', ilu: 1, znak: '💫' }, { bron: 'pistolet_parowy', id: 'parowy', ilu: 1, znak: '💨' },
  { bron: 'rozdzka', id: 'krag', ilu: 3 }, { bron: 'rozdzka', dystans: 'kula', id: 'wachlarz', ilu: 2 }, { bron: 'rozdzka', dystans: 'ksiega', id: 'mocny_czar', ilu: 1 }, { bron: 'kostur_krysztalowy', id: 'lodowa_fala', ilu: 1, znak: '❄' },
  // Drawn and used at once: the save with the new weapon is still on its way, the game asks again.
  { bron: 'szabla_hartowana', id: 'mocny', ilu: 3, znak: '💫', odRazu: true },
];
export async function ataki(a, b, shot, db, przed) {
  const sql = async (s, p) => { await db.exec('reset role'); const r = (await db.query(s, p)).rows; await db.exec('set role anon'); return r; };
  await Promise.all([a, b].map((p) => p.evaluate(() => {
    const s = __game.scene.getScene('game'), x = 13311, y = 4925; s.player.setPosition(x, y); s.player.ochronaM = 0;
    window.zyj = setInterval(() => s.player.heal(100), 200); window.ciosy = []; window.widziane = new Set();
    window.foes = [[7, 0], [-5, 5], [-5, -6]].map(([dx, dy], i) => { const e = s.spawnEnemy(x + dx, y + dy, undefined, 'bandyta', true); e.grupaUliczna = true; e.setData('worldSlot', ['ataki', i]); return e; });
    s.events.on('trafienie', (t) => { if (foes.includes(t.cel) && t.fx.bohater) ciosy.push([foes.indexOf(t.cel), +t.ile.toFixed(2)]); });
    const daze = foes[0].constructor.prototype.daze; foes.forEach((f) => { f.daze = function (n, ms, m = '💫', k) { widziane.add(m); return daze.call(this, n, ms, m, k); }; });
    setInterval(() => foes.forEach((f) => { const t = s.time.now; if (f.unieruchomionyDo > t) widziane.add('root'); if (f.ruchDo > t) widziane.add('slow'); }), 30);
  })));
  for (let i = 0; i < 100 && !(await a.evaluate(() => foes.every((f) => __game.scene.getScene('game').surface.bodies.get(f)?.life))); i++) await a.waitForTimeout(200);
  const nowe = async (ms) => { /* they stand still until the attack: here only the hero's attacks matter */ await db.exec(`reset role; update party_d02_private.combat_foe set hp=9000,maximum=9000,mode='idle',pos=origin${przed ? '' : ',act=null,stun=extract(epoch from clock_timestamp())*1000+' + ms} where death is null; delete from party_d02_private.combat_hit; update party_d02_private.combat_clock set ready=0; set role anon`); if (!przed) await sql('update party_d02_private.combat_clock set special_ready=0'); };
  const bledy = [];
  for (const c of PROBY) {
    // A new weapon must reach the server by itself, right before the attack.
    await a.evaluate(() => { window.zaloz = ({ bron, dystans, esencja }) => { Object.assign(__gear.equip, { bron, dystans: dystans ?? null }); __gear.magic = true; __gear.imbue = esencja ? { [bron]: { e: esencja, until: Date.now() + 540000 } } : {}; Object.assign(__gear.ammo, { strzaly: 90, belty: 90, naboje: 90 }); __game.scene.getScene('game').applySkill(); }; });
    if (!c.odRazu) await a.evaluate((c) => zaloz(c), c);
    let traf = [], widac;
    for (let proba = 0; proba < 4 && traf.length < c.ilu; proba++) {
      await nowe(c.odRazu ? 1800 : 900); await a.waitForTimeout(700);
      await Promise.all([a, b].map((p) => p.evaluate(() => { ciosy.length = 0; widziane.clear(); })));
      if (c.odRazu) { await a.evaluate(() => zaloz({ bron: 'kijek' })); await a.waitForTimeout(900); }
      const gra = await a.evaluate((c) => { if (c.odRazu) zaloz(c); const s = __game.scene.getScene('game'); s.player.setPosition(13311, 4925); s.player.facing.set(1, 0); s.player.zadyszkaDo = 0; s.atakOburacz = false; const u = s.umiejetnosc().id; __zasoby.s = __zasoby.m = 200; __zasoby.mocnyAt = -99; s.specjalny(s.time.now); return u; }, c);
      assert.equal(gra, c.id); await a.waitForTimeout(2300); await a.waitForFunction(() => ciosy.length, null, { timeout: 3000 }).catch(() => {});
      traf = await sql(`select ${przed ? "hit_type as skill,'' as c" : 'skill,cast_id::text c'},life::text,amount::float from party_d02_private.combat_hit where hit_type not in ('burn','bleed') order by ms`);
      widac = await Promise.all([a, b].map((p) => p.evaluate(() => ({ ciosy: ciosy.slice(), widziane: [...widziane] }))));
    }
    const wrogow = new Set(traf.map((t) => t.life)).size;
    console.log(c.id.padEnd(12), c.bron, c.dystans ?? '', c.esencja ?? '', '→', wrogow, 'foes', traf.map((t) => t.amount.toFixed(1)).join(' '), '| Jam', widac[0].widziane.join(' '), '| Arceus', widac[1].widziane.join(' '));
    try {
      assert.ok(wrogow >= (przed ? 1 : c.ilu), 'too few hits'); assert.ok(widac[0].ciosy.length >= Math.min(traf.length, wrogow), 'numbers not shown'); assert.equal(widac[1].ciosy.length, 0);
      if (!przed) {
        assert.ok(traf.every((t) => t.skill === c.id), 'other attack'); assert.equal(new Set(traf.map((t) => t.c)).size, 1, 'one use');
        for (const w of widac) for (const z of [c.znak, c.fx].filter(Boolean)) assert.ok(w.widziane.includes(z), 'not seen by both: ' + z);
      } else assert.ok(traf.every((t) => ['heavy', 'sweep', 'normal'].includes(t.skill)));
    } catch (e) { bledy.push(c.id + ' ' + c.bron + ': ' + e.message.split('\n')[0]); }
    if (['mocny', 'lodowa_fala'].includes(c.id) || c.fx) await shot(b, 'atak-' + c.id);
  }
  assert.deepEqual(bledy, []); console.log('PASS special attacks in the browser', przed ? '(old server)' : '');
}
