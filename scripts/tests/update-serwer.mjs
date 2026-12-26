import assert from 'node:assert/strict';
import { setupHealing } from '../near/healing-db.mjs';
import { sql } from './party-serwer.mjs';
import { podstawa } from './update-wspolny.mjs';
import { aktualizacja } from '../update-sql.mjs';
const {db,query}=await setupHealing();
const one=async(s)=>Object.values((await query(s))[0])[0];
try {
  for(const f of ['party_podziemia_155','leczenie_podziemia_155']) await db.exec(sql(f));
  await podstawa(db);
  const all=aktualizacja();
  const stan=()=>one("select md5(string_agg(prosrc,',' order by oid)) from pg_proc where proname in ('party_combat_d04','combat_tick','combat_blow','sprawdz_walke','poboczne')");
  const przed=await stan();
  await assert.rejects(db.exec(all.replace('do $kontrola$',()=>"do $$begin raise exception 'test atomic'; end$$;\ndo $kontrola$")),/test atomic/);
  await db.exec('rollback'); assert.equal(await stan(),przed);
  assert.equal(await one("select count(*)::int from party_d02_private.combat_kind where kind='malpolud'"),0);
  await db.exec(all);
  const po=await stan(); assert.notEqual(po,przed);
  await assert.rejects(db.exec(all)); await db.exec('rollback'); assert.equal(await stan(),po);
  assert.equal(+await one(`select exp1129.poboczne('{}','{"flagi":{"cud:angel":1}}',0)`),300);
  assert.equal(+await one(`select exp1129.poboczne('{"flagi":{"cud:angel":1}}','{"flagi":{"cud:angel":1}}',0)`),0);
  assert.equal(await one("select count(*)::int from party_d02_private.combat_mind where role='bazowa' and kind in ('malpolud','malpolud_miotacz','stary_malpolud','chupacabra','stara_chupacabra')"),5);
  console.log('PASS 8 migracji łącznie, wycofanie przed zatwierdzeniem, ochrona przed duplikatem, 5 stworów i EXP za odkrycie');
} finally { await db.close(); }
