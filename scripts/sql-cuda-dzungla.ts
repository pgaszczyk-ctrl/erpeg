// Tworzy docs/sql/cuda_dzungla_156.sql z liczb gry (stwory dżungli, doświadczenie za cuda świata), żeby serwer nie rozjechał się z grą.
// node node_modules/rolldown/bin/cli.mjs scripts/sql-cuda-dzungla.ts --file .cache/sql.mjs --format esm --platform node && node .cache/sql.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { DOMYSLNY_LUP, ZWIERZETA } from '../src/content/stwory';
import { ODPORNOSCI } from '../src/content/zywioly';
import { CUDA, CUDA_EXP } from '../src/content/cudaSwiata';

const NOWE = ['malpolud', 'malpolud_miotacz', 'stary_malpolud', 'chupacabra', 'stara_chupacabra'];
const ELITY = ['stary_malpolud', 'stara_chupacabra'], WOLANE = ['malpolud', 'chupacabra'];
const slime = readFileSync('src/objects/Slime.ts', 'utf8').split('\n');
const k = NOWE.map((id) => {
  const l = slime.find((q) => q.startsWith(`  ${id}: {`))!;
  const n = (p: string) => Number(new RegExp(`\\b${p}: ([\\d.]+)`).exec(l)![1]);
  return { id, hp: n('hp'), v: n('chaseSpeed'), dmg: n('damage'), exp: n('exp'), skala: n('scale') };
});
const J = (v: unknown) => JSON.stringify(v), zw = NOWE.filter((id) => ZWIERZETA.has(id));
const zmiany: [string, string, string][] = [
  ['exp1129.katalog_walki()', '"waz_pnaczowy":20,', `"waz_pnaczowy":20,${k.map((q) => `"${q.id}":${q.exp},`).join('')}`],
  ['exp1129.katalog_walki()', '"goracznik":[{', `${NOWE.map((id) => `"${id}":${J((DOMYSLNY_LUP as Record<string, unknown>)[id])},`).join('')}"goracznik":[{`],
  ['exp1129.katalog_walki()', '"trzcinowy_lowca","krab_brzegowy"],', `"trzcinowy_lowca","krab_brzegowy",${zw.map(J).join(',')}],`],
  ['exp1129.katalog_walki()', '"przywolani": ["szczur",', `"przywolani": ["szczur",${WOLANE.map(J).join(',')},`],
  ['exp1129.poboczne(jsonb,jsonb,bigint)', '  if elzet<5 and etap>=5 then wynik:=wynik+100; end if;', `  if elzet<5 and etap>=5 then wynik:=wynik+100; end if;
  -- Cuda świata (src/content/cudaSwiata.ts): każdy raz w życiu postaci, tylko z listy, ${CUDA_EXP} EXP.
  if exists(select from jsonb_object_keys(coalesce(a->'flagi','{}')) q where q like 'cud:%' and not coalesce(b->'flagi','{}') ? q) then
    raise exception 'Cofnięto cud świata';
  end if;
  if exists(select from jsonb_object_keys(coalesce(b->'flagi','{}')) q where q like 'cud:%' and not substr(q,5)=any(exp1129.cuda())) then
    raise exception 'Nieznany cud świata';
  end if;
  wynik:=wynik+${CUDA_EXP}*(select count(*) from jsonb_object_keys(coalesce(b->'flagi','{}')) q where q like 'cud:%' and not coalesce(a->'flagi','{}') ? q);`],
  ['party_d02_private.foot_m(text)', '    else 1 end', `${k.map((q) => `    when k='${q.id}' then ${q.skala}`).join('\n')}\n    else 1 end`],
];
const wiersze = zmiany.map(([f, a, b], i) => `    (${i + 1},'${f}',\n     $stare$${a}$stare$,\n     $nowe$${b}$nowe$)`).join(',\n');
writeFileSync('docs/sql/cuda_dzungla_156.sql', `-- Cuda świata i dżungla (24.12.2026). PRZYGOTOWANE, NIE WGRANE. Plik powstaje z liczb gry: scripts/sql-cuda-dzungla.ts.
-- Trzeba wgrać za zgodą właściciela PRZED opublikowaniem gry: bez tego serwer odrzuci CAŁY zapis postaci, która zdobędzie cud
-- (${CUDA_EXP} EXP) albo pokona małpoluda czy chupacabrę. Starsza gra działa po tej zmianie bez różnicy.
-- Zmienia tylko wskazane fragmenty żywych funkcji; gdy któregoś nie ma dokładnie raz, nic nie zmienia. Test: scripts/tests/cuda-dzungla-sql.mjs
begin;
create or replace function exp1129.cuda() returns text[] language sql immutable set search_path='pg_catalog' as $cuda$
  select array[${CUDA.map((c) => `'${c.id}'`).join(',')}]
$cuda$;
revoke all on function exp1129.cuda() from public, anon, authenticated;
do $naprawa$
declare
  z record;
  d text;
begin
  for z in select * from (values
${wiersze}
  ) t(nr,f,stare,nowe) order by nr loop
    d:=pg_get_functiondef(z.f::regprocedure);
    if length(d)-length(replace(d,z.stare,''))<>length(z.stare) then
      raise exception 'Inna wersja funkcji % (zmiana %)',z.f,z.nr; end if;
    execute replace(d,z.stare,z.nowe);
  end loop;
end
$naprawa$;
insert into party_d02_private.combat_kind(kind,hp,speed,damage,resist,grade) values
${k.map((q) => `  ('${q.id}',${q.hp},${q.v},${q.dmg},'${J((ODPORNOSCI as Record<string, unknown>)[q.id] ?? {})}',${ELITY.includes(q.id) ? "'elita'" : 'null'})`).join(',\n')};
commit;
`);
console.log('docs/sql/cuda_dzungla_156.sql', J(k));
