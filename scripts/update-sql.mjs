// Jedna transakcja dla wspólnego wydania. Generowanie lokalne, bez połączenia z bazą.
// node scripts/update-sql.mjs > work/update.sql
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const kolejnosc = ['cuda_dzungla_156', 'zbroja_mistrza_156', 'party_zywioly', 'party_jak_solo', 'party_ataki', 'party_wrogowie', 'party_sila_156', 'glebokosc_157'];
export function aktualizacja() {
  const etapy = kolejnosc.map((id) => {
    const s = readFileSync(new URL('../docs/sql/' + id + '.sql', import.meta.url), 'utf8');
    const liczba = id === 'zbroja_mistrza_156' ? 0 : 1;
    for (const re of [/^begin;\s*$/gmi, /^commit;\s*$/gmi])
      if ([...s.matchAll(re)].length !== liczba) throw Error('Sprawdź granice transakcji ' + id);
    return '-- Etap ' + id + '\n' + s.replace(/^(begin|commit);[ \t]*$/gmi, '').trimEnd() + '\nset local search_path to default;\n';
  });
  return ["begin;", "set local lock_timeout='5s';", ...etapy,
    `do $kontrola$
begin
  if exists(select from party_d02_private.combat_kind k where not exists(
    select from party_d02_private.combat_mind m where m.kind=k.kind and m.role='bazowa')) then
    raise exception 'Brak profilu przeciwnika w drużynie';
  end if;
  if not exists(select from party_d02_private.combat_gear where item='zbroja_mistrza' and metal)
    or not exists(select from party_d02_private.combat_rule where name='DRUZYNA'
      and data->'pancerz' @> '{"zbroja_mistrza":16,"peleryna_tropiciela":4}') then
    raise exception 'Brak nowego pancerza';
  end if;
end $kontrola$;`, 'commit;'].join('\n');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(aktualizacja());
