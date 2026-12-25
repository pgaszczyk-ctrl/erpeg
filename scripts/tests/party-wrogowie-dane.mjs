// The rows of docs/sql/party_wrogowie.sql (combat_mind) made from the game's own profiles. WPISZ=1 node scripts/tests/party-wrogowie-dane.mjs writes them;
// party-wrogowie.mjs fails when they differ.
import { readFileSync, writeFileSync } from 'node:fs';
import { modul } from './party-ataki-dane.mjs';
const { profilDruzyny, planSerwera } = await modul('party/profil'), { RODZINY } = await modul('balans/grupy/dane');
export const rodzaje = Object.fromEntries([...readFileSync('src/objects/Slime.ts', 'utf8').matchAll(/^  (\w+): \{.*? hp: (\d+),.*? damage: ([\d.]+)/gm)].map(([, k, , d]) => [k, +d]));
export const umysly = () => {
  const pary = Object.keys(rodzaje).map((k) => [k, 'bazowa']);
  for (const [rodzina, r] of Object.entries(RODZINY)) for (const rola of new Set(Object.values(r.sklad).flat(2))) pary.push([rola === 'dowodca' ? r.lider : rodzina, rola]);
  return pary.map(([kind, role]) => { const { profil, oslab } = profilDruzyny(kind, rodzaje[kind], role); return { kind, role, plan: planSerwera(profil, oslab) }; });
};
export const PLIK = 'docs/sql/party_wrogowie.sql';
export const wstaw = (sql) => sql.replace(/(-- BEGIN umysly\n)[\s\S]*?(    -- END umysly)/, (_, a, b) => a + umysly().map((u) => `    ('${u.kind}','${u.role}','${JSON.stringify(u.plan)}')`).join(',\n') + '\n' + b);
if (process.argv[1]?.endsWith('party-wrogowie-dane.mjs') && process.env.WPISZ) { writeFileSync(PLIK, wstaw(readFileSync(PLIK, 'utf8'))); console.log('written', umysly().length); }
