// Lokalny serwer drużyny (PGlite) w stanie z żywej bazy od 1.153. Nigdy prawdziwa baza.
import { readFileSync } from 'node:fs';
export const sql = (n) => readFileSync(new URL(`../../docs/sql/${n}.sql`, import.meta.url), 'utf8');
export async function serwerDruzyny(db) {
  await db.exec(sql('party_d02'));
  for (const f of ['party_combat_d04', 'party_rewards_d06', 'party_d05', 'party_spacing_d07', 'party_attack_history_d08']) await db.exec(sql(f));
  await db.exec('alter table party_d02_private.combat_credit add column if not exists xp_weights jsonb');
  await db.exec(`update party_d02_private.combat_rule set data=jsonb_set(data,'{glut,warta}','{"hp":{"3":94,"4":116,"5":150},"dobosz":{"3":0,"4":1,"5":1}}') where name='RODZINY'`);
  for (const f of ['party_combat_przed_153', 'party_krytyki_153']) await db.exec(sql(f));
}
