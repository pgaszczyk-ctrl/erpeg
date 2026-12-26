import assert from 'node:assert/strict';

// Part of party-browser.mjs (PARTY_WROGOWIE=1): enemies fight in a party like alone, two players in the real game (docs/sql/party_wrogowie.sql).
// PRZED=2: the same game on a server without that migration still fights, the old way.
const X = 13311, Y = 4925;
export async function wrogowie(a, b, shot, db, przed) {
  const sql = async (s, p) => { await db.exec('reset role'); const r = (await db.query(s, p)).rows; await db.exec('set role anon'); return r; };
  const strony = [a, b], obie = (f, arg) => Promise.all(strony.map((p) => p.evaluate(f, arg)));
  await obie(() => {
    const s = __game.scene.getScene('game'); window.S = s; s.player.ochronaM = 0; window.rany = []; window.dziennik = []; window.zle = 0; window.odp = [];
    const acc = s.surface.accept.bind(s.surface); s.surface.accept = (g, c, r, seat) => { odp.push([c.op, r?.error ?? '', r?.enemies?.[0]?.state, r?.enemies?.[0]?.act?.a, !!c.walls, JSON.stringify(c).length].join(' ')); if (odp.length > 40) odp.shift(); return acc(g, c, r, seat); };
    const hurt = s.player.hurt.bind(s.player); s.player.hurt = (f, n, d, ...r) => { const x = hurt(f, n, d, ...r); if (x) { rany.push(d); s.player.invulnerableUntil = s.player.ochronaFaliDo = 0; s.player.vel.set(0, 0); s.player.stunnedUntil = 0; s.player.heal(100); } return x; };
    s.events.on('update', () => {
      if (window.stoj) s.player.setPosition(...stoj); s.player.vel.set(0, 0);
      for (const [e, b] of s.surface.bodies) {
        if (!b.ai) continue; const w = [b.ai.stan, b.ai.atak, b.ai.akt?.seq, !!e.podZiemia].join(' ');
        if (e.wpis !== w) { e.wpis = w; dziennik.push({ life: b.life, kind: e.kindId, stan: b.ai.stan, atak: b.ai.atak, seq: b.ai.akt?.seq ?? 0, pod: !!e.podZiemia, x: e.x, y: e.y, t: s.time.now }); }
        if (!e.podZiemia && window.pilnuj && pilnuj(e.x, e.y)) zle++;
      }
    });
  });
  let nr = 0;
  /** Both games see the same foes; metres from (X, Y). */
  const grupa = async (kinds, [pa, pb], tuX = X, tuY = Y) => {
    await db.exec('reset role; delete from party_d02_private.combat_site; set role anon'); const id = 'wrog' + nr++;
    await a.evaluate((p) => { stoj = p; }, [tuX + pa[0] * 1.92, tuY + pa[1] * 1.92]); await b.evaluate((p) => { stoj = p; }, [tuX + pb[0] * 1.92, tuY + pb[1] * 1.92]);
    await obie(() => { for (const e of window.foes ?? []) { S.surface.bezMozgu(e); S.surface.bodies.delete(e); S.enemies = S.enemies.filter((x) => x !== e); e.destroy(); } S.surface.groups.clear(); for (const e of [...S.enemies]) if (e.getData('partyOnly')) { S.enemies = S.enemies.filter((x) => x !== e); e.destroy(); } rany.length = dziennik.length = 0; zle = 0; });
    await a.waitForTimeout(1200); // the new place reaches the server
    await obie(({ kinds, id, x, y }) => { window.foes = kinds.map(([kind, dx, dy], i) => { const e = S.spawnEnemy(x + dx * 1.92, y + dy * 1.92, undefined, kind, true); e.grupaUliczna = true; e.setData('worldSlot', [id, i]); return e; }); }, { kinds, id, x: tuX, y: tuY });
  };
  const czekaj = async (p, f, ms = 20000, arg) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).catch(async (e) => { console.log('STAN', JSON.stringify(await p.evaluate(() => ({ dziennik: dziennik.slice(-12), rany, odp: odp.slice(-14), room: S.surface.room, retry: S.surface.retry, grupy: S.surface.groups.size, pos: [S.player.x, S.player.y], bodies: [...S.surface.bodies].map(([e, b]) => [e.kindId, b.life, b.ai?.stan, e.x, e.y]) })))); throw e; });
  const dziennik = (p) => p.evaluate(() => dziennik.slice()), rany = (p) => p.evaluate(() => rany.length);

  if (przed) {
    await grupa([['dzik', 0, -14]], [[0, 0], [12, 0]]); await czekaj(a, () => rany.length > 0, 30000); assert.ok(await a.evaluate(() => [...S.surface.bodies.values()].every((x) => !x.ai) && S.surface.bezUlicy)); console.log('PASS the new game on the older server'); return;
  }
  // CZESC=szarza|kopacz|kilka|krol|dom runs one part.
  const czesc = process.env.CZESC;
  // ---- A charge: the same attack at the same moment on both screens, it runs along its line; whoever stands there is hurt, whoever leaves it isn't.
  if (!czesc || czesc === 'szarza') {
    await grupa([['dzik', 0, -15]], [[0, 0], [14, 2]]);
    await czekaj(a, () => dziennik.some((d) => d.atak === 'szarza' && d.stan === 'atak')); await a.waitForTimeout(700);
    const [da, dbb] = [await dziennik(a), await dziennik(b)], sz = da.find((d) => d.atak === 'szarza' && d.stan === 'zapowiedz'), szb = dbb.find((d) => d.seq === sz.seq && d.life === sz.life && d.stan === 'zapowiedz'), bieg = da.find((d) => d.seq === sz.seq && d.stan === 'atak');
    assert.ok(szb, 'the friend sees the same charge'); assert.equal(await rany(a), 1, 'hit once'); assert.equal(await rany(b), 0); // An overloaded machine answers late, so the usual warning counts, not a single one.
    const ostrzezenia = async () => { const d = await dziennik(a); return d.filter((x) => x.atak === 'szarza' && x.stan === 'zapowiedz').map((z) => (d.find((x) => x.seq === z.seq && x.stan === 'atak')?.t ?? NaN) - z.t).filter((x) => x > 0).sort((x, y) => x - y); };
    let o = await ostrzezenia(); for (let i = 0; i < 40 && o.length < 3; i++) { await a.waitForTimeout(500); o = await ostrzezenia(); }
    console.log('charge: warnings', o.map(Math.round).join(' '), 'ms (alone 1000)'); assert.ok(o[o.length >> 1] > 700, 'time to dodge');
    await grupa([['dzik', 0, -15]], [[0, 0], [30, 20]]); await czekaj(a, () => [...S.surface.bodies.values()].some((x) => x.ai?.atak === 'szarza' && x.ai.stan === 'zapowiedz' && x.ai.until - S.time.now < 300)); await a.evaluate(([x, y]) => { stoj = [x + 8 * 1.92, y]; }, [X, Y]);
    await czekaj(a, () => [...S.surface.bodies.keys()].some((e) => e.isDazed(S.time.now) && e.odslonietyDo > S.time.now)); assert.equal(await rany(a), 0, 'dodged'); await shot(b, 'wrog-szarza');
  }
  // ---- A digger goes under on both screens, can't be struck there, comes out where the hero stood.
  if (!czesc || czesc === 'kopacz') {
    await grupa([['kopacz', 0, -13]], [[0, 0], [16, 0]]); for (const p of strony) await czekaj(p, () => dziennik.some((d) => d.pod)); const zycie = await a.evaluate(() => { const e = [...S.surface.bodies.keys()].find((x) => x.podZiemia); if (!e) return 'out'; const h = e.hp; e.hit(S.player, S.time.now, 50, { bohater: true }); return e.hp === h; }); assert.ok(zycie);
    await czekaj(a, () => dziennik.some((d) => d.atak === 'wynurz' && !d.pod)); { const w = (await dziennik(a)).find((d) => d.atak === 'wynurz'); assert.ok(Math.hypot(w.x - X, w.y - Y) < 3 * 1.92, 'came out at ' + [w.x - X, w.y - Y]); } assert.ok(await rany(a)); assert.equal(await rany(b), 0); await czekaj(b, () => dziennik.some((d) => d.pod) && ![...S.surface.bodies.keys()].some((x) => x.podZiemia && S.surface.bodies.get(x).ai.stan === 'odpoczynek'));
  }
  // ---- Several kinds at once: web, acorns, armour, a bite; every picture runs without an error, the friend's flames show.
  if (!czesc || czesc === 'kilka') {
    await grupa([['pajak', -6, -14], ['glut', 6, -16], ['zebatkowy_zuk', 0, -6]], [[0, 0], [5, 3]]); for (const p of strony) await czekaj(p, () => ['siec', 'rzut', 'zamach'].every((x) => dziennik.some((d) => d.stan === 'zapowiedz' && d.atak === x)), 25000);
    { const ataki = new Set((await dziennik(a)).filter((d) => d.stan === 'zapowiedz').map((d) => d.atak)), u = new Set((await dziennik(b)).filter((d) => d.stan === 'zapowiedz').map((d) => d.atak)); console.log('attacks seen', [...ataki].join(' '), '| friend', [...u].join(' ')); for (const x of ['siec', 'rzut', 'zamach']) assert.ok(ataki.has(x) && u.has(x), x); }
    await shot(a, 'wrog-kilka');
    await a.evaluate(() => { __gear.equip.bron = 'zelazny'; __gear.imbue = { zelazny: { e: 'ogien', until: Date.now() + 540000 } }; S.applySkill(); }); await a.waitForTimeout(1500);
    await sql("update party_d02_private.combat_foe set hp=9000,maximum=9000 where death is null"); await a.waitForTimeout(500);
    for (let i = 0; i < 6 && !(await b.evaluate(() => [...S.surface.bodies.keys()].some((e) => S.magia.pali(e)))); i++) { await a.evaluate(() => { const e = [...S.surface.bodies.keys()].filter((x) => !x.podZiemia).sort((p, q) => Math.hypot(p.x - S.player.x, p.y - S.player.y) - Math.hypot(q.x - S.player.x, q.y - S.player.y))[0]; stoj = [e.x + 6, e.y + 6]; S.player.setPosition(...stoj); S.player.facing.set(-1, -1).normalize(); e.hit(S.player, S.time.now, 20, { bohater: true, rodzaj: 'ostrze', zywiol: 'ogien' }); }); await a.waitForTimeout(900); }

    assert.ok(await b.evaluate(() => [...S.surface.bodies.keys()].some((e) => S.magia.pali(e))), "the friend's flames"); await shot(b, 'wrog-plomien');
  }
  // ---- The Rat King loses a rat: one new enemy with the same life on both screens.
  if (!czesc || czesc === 'krol') {
    await grupa([['szczurzy_krol', 0, -8]], [[0, 0], [8, 0]]); await czekaj(a, () => [...S.surface.bodies.values()].some((x) => x.life)); await sql('update party_d02_private.combat_foe set hp=maximum*.665'); await a.waitForTimeout(500);
    for (let i = 0; i < 8 && (await a.evaluate(() => S.surface.bodies.size)) < 2; i++) { await a.evaluate(() => { const [e] = S.surface.bodies.keys(); stoj = [e.x + 6, e.y + 6]; S.player.setPosition(...stoj); e.hit(S.player, S.time.now, 20, { bohater: true, rodzaj: 'ostrze' }); }); await a.waitForTimeout(700); }
    for (const p of strony) await czekaj(p, () => [...S.surface.bodies.keys()].some((e) => e.kindId === 'szczur')); const [la, lb] = await obie(() => [...S.surface.bodies].find(([e]) => e.kindId === 'szczur')[1].life); assert.equal(la, lb);
  }
  // ---- A real building of Lublin between the hero and three wolves: they come round it, nobody walks through the wall.
  if (!czesc || czesc === 'dom') {
    const dom = await a.evaluate(([x, y]) => {
      for (let r = 20; r < 300; r += 6) for (let k = 0; k < 24; k++) {
        const cx = x + Math.cos(k / 24 * 6.283) * r, cy = y + Math.sin(k / 24 * 6.283) * r, w = S.city.buildingAt(cx, cy); if (!w) continue;
        for (const [dx, dy] of [[1, 0], [0, 1]]) { const p = [cx - dx * 26, cy - dy * 26], q = [cx + dx * 26, cy + dy * 26]; if ([p, q].every(([m, n]) => [-6, 0, 6].every((i) => [-6, 0, 6].every((j) => !S.city.isBlocked(m + i, n + j)))) && S.city.isBlocked(cx, cy)) return { x: cx, y: cy, p: [p[0] - cx, p[1] - cy], q: [q[0] - cx, q[1] - cy] }; }
      } return null;
    }, [X, Y]);
    assert.ok(dom, 'a house nearby'); await obie(() => { window.pilnuj = (x, y) => S.city.isBlocked(x, y) && S.city.isBlocked(x - 5, y) && S.city.isBlocked(x + 5, y) && S.city.isBlocked(x, y - 5) && S.city.isBlocked(x, y + 5); });
    const m = (v) => v.map((x) => x / 1.92); await grupa([['wilk', ...m(dom.q)], ['wilk', m(dom.q)[0] + 2, m(dom.q)[1] + 2], ['glut', m(dom.q)[0] - 2, m(dom.q)[1] + 2]], [m(dom.p), [m(dom.p)[0] + 3, m(dom.p)[1] + 3]], dom.x, dom.y);
    await czekaj(a, () => dziennik.some((d) => d.stan === 'zapowiedz'), 25000); await a.waitForTimeout(2500); const plany = await sql('select site,walls is not null w,length(walls->>$1) n,length(replace(walls->>$1,$2,$3)) zajete from party_d02_private.combat_site', ['floor', '1', '']); console.log('plans of the street', JSON.stringify(plany)); assert.ok(plany.length && plany.every((p) => p.w && p.n === 6400) && plany.some((p) => p.zajete > 100), 'the plan of the street reached the server');
    const wDomu = await obie(() => zle); console.log('frames inside the house:', wDomu); assert.ok(wDomu.every((x) => x === 0)); await shot(a, 'wrog-dom');
  }
  console.log('PASS enemies fight like alone, two players');
}
