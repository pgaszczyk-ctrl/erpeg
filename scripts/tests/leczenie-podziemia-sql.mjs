// Leczenie towarzysza we wspólnym podziemiu na lokalnej bazie (PGlite), nigdy na prawdziwej. Wymaga połączonych gałęzi
// leczenia i claude/druzyna-podziemia: PGLITE_MODULE=…/node_modules/@electric-sql/pglite node scripts/tests/leczenie-podziemia-sql.mjs
// BEZ_POPRAWKI=1 = pokazuje błąd (pod ziemią brak rannych w zasięgu).
import assert from 'node:assert/strict';
import { setupHealing } from '../near/healing-db.mjs';
import { sql } from './party-serwer.mjs';
const { db, query, ids, seats, room, heal } = await setupHealing(['Tank', 'Mag', 'Obok']);
const lecz = async (pozy) => {
  await db.exec('truncate party_d02_private.aid_state, party_d02_private.aid_cast');
  for (const [i, pose] of pozy.entries()) {
    await query('update party_d02_private.members set pose=$2,moved=now() where player=$1', ids[i], pose);
    await heal(i, { hp: 2, max: 12 });
  }
  const r = await heal(1, { hp: 2, max: 12, cast: crypto.randomUUID(), weapon: 'kostur_jutrzenki', mana: 26 });
  return { kto: new Set((r.links ?? []).map((s) => seats.indexOf(s))), tank: (await heal(0, { hp: 2, max: 12 })).incoming?.hp ?? 0 };
};
const p = (level, cave, m = 0) => ({ level, ...(cave ? { cave } : {}), lat: 51 + m / 111195, lon: 22, lift: 0, walking: false, angle: 0 });
const A = 'ulica:a:b', B = 'ulica:c:d';
try {
  await db.exec(sql('party_podziemia_155'));
  if (!process.env.BEZ_POPRAWKI) for (let i = 0; i < 2; i++) await db.exec(sql('leczenie_podziemia_155'));
  for (const l of [0, -3, -4, -5]) {
    const c = l ? A : undefined, r = await lecz([p(l, c, 10), p(l, c), p(l, c, 60)]);
    console.log(`poziom ${l}: uleczeni ${r.kto.size}, tank +${r.tank} HP`);
    assert.deepEqual(r, { kto: new Set([0]), tank: 6 }, 'towarzysz 10 m dalej, a nie ten 60 m dalej');
  }
  assert.equal((await lecz([p(-4, A, 5), p(-3, A), p(0, undefined, 5)])).kto.size, 0, 'inny poziom i ulica nad głową');
  assert.equal((await lecz([p(-3, B, 5), p(-3, A), p(-3, B, 5)])).kto.size, 0, 'inne podziemie');
  assert.equal((await query(`select has_function_privilege('anon','party_d02_private.aid_distance(text,uuid,uuid,uuid)','execute') a`))[0].a, false);
  // Spóźnione wycofanie obecności z ulicy. Stare pozycje są jeszcze w zasięgu 50 m.
  for (const [i, actor] of ids.entries()) {
    await query(`insert into street146.live(actor,sid,seen,lat,pose,hero,nick,voice_ok)
      select id,token_hash,now(),51,$2,'{}','Test',false from players where id=$1`, actor, p(0, undefined, i * 5));
  }
  for (const pozy of [
    [p(-4, A, 5), p(-3, A), p(0, undefined, 5)],
    [p(-3, B, 5), p(-3, A), p(-3, A, 60)],
    [p(-3, A, 5), p(0), p(-5, B, 5)],
  ]) {
    await query('update street146.live set seen=now()');
    assert.equal((await lecz(pozy)).kto.size, 0, 'po zejściu nie wolno użyć pozycji z ulicy');
  }
  await query('update street146.live set seen=now()');
  assert.equal((await lecz([p(-5, A, 5), p(-5, A), p(-5, B, 5)])).tank, 6, 'leczenie w tej samej jaskini nadal działa');
  console.log('PASS leczenie we wspólnym podziemiu');
} finally { await db.close(); }
