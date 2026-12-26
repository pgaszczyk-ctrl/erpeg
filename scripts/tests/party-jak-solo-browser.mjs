import assert from 'node:assert/strict';

// Part of party-browser.mjs (PARTY_JAK_SOLO=1): what the player does to the weapon reaches the party's server at once,
// also in the middle of a fight, and the server's blow follows it (docs/sql/party_jak_solo.sql).
export async function jakSolo(a, b, shot, db, zapisy) {
  const zapis = async () => (await db.query("select save->'zuzycie' z,save->'nasycenia' n,save->'equip'->>'bron' b from party_save_view where name='Jam'")).rows[0];
  const czekaj = async (f, co) => { const t = Date.now(); for (let i = 0; i < 60; i++) { if (await f()) return Date.now() - t; await a.waitForTimeout(100); } throw Error(co + ' ' + JSON.stringify(await zapis())); };
  await czekaj(async () => zapisy.Jam > 0, 'no save after joining');
  await a.waitForTimeout(1500); const n0 = zapisy.Jam; await a.waitForTimeout(4000);
  assert.equal(zapisy.Jam, n0, 'nothing changed, nothing saved');
  await Promise.all([a, b].map((p) => p.evaluate(() => {
    const s = __game.scene.getScene('game'), x = 13311, y = 4925; s.player.setPosition(x - 5, y); s.player.ochronaM = 0;
    window.zyj = setInterval(() => s.player.heal(100), 300);
    const e = s.spawnEnemy(x, y, undefined, 'wielki_glut', true); e.grupaUliczna = true; e.setData('worldSlot', ['jaksolo', 1]); window.foe = e; window.ciosy = [];
    s.events.on('trafienie', (t) => { if (t.cel === foe && t.fx.bohater) ciosy.push(t.ile); });
  })));
  for (let i = 0; i < 60 && !(await a.evaluate(() => !!__game.scene.getScene('game').surface.bodies.get(foe)?.life)); i++) await a.waitForTimeout(200);
  const bij = async (n, stop = () => false) => {
    const od = await a.evaluate(() => ciosy.length); let ogluszony = 0;
    for (let i = 0; i < n * 4 && (await a.evaluate(() => ciosy.length)) < od + n; i++) {
      await db.exec("reset role; update party_d02_private.combat_foe set hp=maximum where death is null; set role anon");
      await a.evaluate(() => { const s = __game.scene.getScene('game'); s.player.setPosition(foe.x - 5, foe.y); foe.hit(s.player, s.time.now, 6, { bohater: true, rodzaj: 'ostrze', zywiol: 'fizyczny' }); });
      await a.waitForTimeout(700);
      if (await a.evaluate(() => foe.dazedUntil > __game.scene.getScene('game').time.now)) { ogluszony++; if (stop()) break; }
    }
    return { ile: (await a.evaluate((od) => ciosy.slice(od), od)).map((x) => +x.toFixed(2)), ogluszony };
  };
  const w = async (f) => { const t = await a.evaluate(f); return t; };
  // The fixture has sword skill 20 and hero level 1. Under the new balance only 10% of training applies.
  const k = 1 + (0.24 + 0.3) * (process.env.UPDATE==='1' ? .1 : 1);
  const calosc = await bij(4); console.log('whole', calosc.ile);
  assert.ok(calosc.ile.length && calosc.ile.every((x) => x >= 6 * k - 0.1 && x <= 8 * k + 0.1), JSON.stringify(calosc));
  await w(() => { __gear.wear.zelazny = 600; });
  console.log('broken saved after', await czekaj(async () => (await zapis()).z?.zelazny === 600, 'broken weapon not saved'), 'ms');
  const zepsuta = await bij(4); console.log('broken', zepsuta.ile);
  assert.ok(zepsuta.ile.every((x) => x >= 4 * k - 0.1 && x <= 6 * k + 0.1), JSON.stringify(zepsuta));
  await w(() => { delete __gear.wear.zelazny; __gear.imbue.zelazny = { e: 'mroz', until: Date.now() + 600000 }; });
  console.log('essence saved after', await czekaj(async () => (await zapis()).n?.zelazny?.e === 'mroz' && !(await zapis()).z?.zelazny, 'essence not saved'), 'ms');
  const mroz = await bij(4); console.log('frost on imps', mroz.ile);
  assert.ok(mroz.ile.every((x) => x >= 1.5 * 6 * k - 0.1), JSON.stringify(mroz));
  await w(() => { __gear.imbue.zelazny = { e: 'dab', until: Date.now() + 600000 }; });
  await czekaj(async () => (await zapis()).n?.zelazny?.e === 'dab', 'oak not saved');
  const dab = await bij(25, () => true); console.log('oak: stunned after', dab.ile.length, 'blows'); await shot(a, 'dab');
  assert.ok(dab.ogluszony > 0, 'the oak essence never stunned');
  await w(() => { __gear.equip.bron = 'kijek'; });
  await czekaj(async () => (await zapis()).b === 'kijek', 'another weapon not saved');
  console.log('PASS party like solo, saves:', zapisy);
}
