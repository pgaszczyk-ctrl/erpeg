// Reguły i zestawy z EXP-LORE_Generator_imion.html. Dwukropek oddziela rdzenie od końcówek.
export const MAKS_NAZWY_POSTACI = 20;
type Plec = 'm' | 'k';
type Part = { name: string; key: string };
type Pack = { first: Part[][]; last: Part[][] };

export function imieWDialogu(nazwa: string): string {
  return nazwa.trim().split(/\s+/u, 1)[0];
}

const words = (s: string) => s.trim().split(/\s+/);
const fold = (s: string) => s.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '');
const blocked = new Set(words('Radek Jarek Mirek Marek Mirka Tomek Witek Ostek Borek Dobek Dobko Witbor Jarbor Gniewyn Radna Boryna Witna Weska Wesuna Władan Milka Jagna Jagka Żywna Boryn Boran Jarosz Brankina Jasna Jasenka Witrina Jagnina Jaran Radon Darwin Karen Wilwin Orwin Nerek Gawek Wieryna Wierena Merka Wila Tawena Tawina Milyna Witka Arena Nerdan Elvisa Koran Cawan Roran Lovin Linia Seria Linena Arira Alvin Finen Finic Garden Kelvin Syria Syna Lenina Lysina Valvin Valven Rorion Valven Renis Kaelon Lysessa Elven Kelven Radven Jara Armir Rodan Elra Serora Marora Sarora Nyrora Veyin Veyor Veyron'));

function build(spec: string, first: boolean): Part[] {
  const out = new Map<string, Part>();
  for (const rule of spec.split('|')) {
    const [roots, endings = '_'] = rule.split(':');
    for (const root of words(roots)) for (const tail of words(endings)) {
      const name = root + (tail === '_' ? '' : tail);
      if (first && (name.length < 3 || name.length > 9)) continue;
      if (out.has(name) || blocked.has(name) || /(.)\1\1|(.{2,})\2/i.test(name)) continue;
      const key = fold(name);
      if (/(kurw|pierd|chuj|huj|cip[aey]|gown|dupa|kutas|sran|jeb|shit|fuck|dick|anal)/.test(key)) continue;
      out.set(name, { name, key });
    }
  }
  return [...out.values()];
}

const tradM='Gniewko Borun Jarko Sambryk Witran Dobran Branko Radwan Witosz Ostyn Jarew|Bor Rad Wit Jar Dob:an ek ko|Gniew Rad Bor Jar:un yn|Dal Sam Wit Jar:bor|Bor Wit Rad Mir:osz an ek|Mil Rad Jar Wład:ko an';
const tradF='Wesna Jaryna Żywka Mirena Nawra Jaruna Zorena Borena Runa Witra Dagna Zarna Dalia|Mir Jar Bor Zor Rad Mil:ena una yna|Wit Żyw Rad Jag Mir:ka na|Wes Jas Ros Zor:na enka|Nawr Jagn Witr Brank:a ina';
const midM='Weler Jaren Gniewan Ostyn Dalbor Karsen Radwan Tewik|Jar Bor Rad Dar Mir Kar:en win el|Wit Rad Bor Ost:an yn ek|Mir Rad Dar Tew Jar:ik an on|Wil Or Dal Ar:win den|Gaw Jor Ner Rad:ek an';
const midF='Nawra Vesna Jaryna Liwra Saryna Lirena Zorena Witra Rilena|Mir Jar Lir Sar Wier Zor:ena yna a|El Al Li Sil:wira wena|Ner Sor Wil Taw:ina ena a|Mer Wes Jar Mil:una ka|Witr Nawr:a';
const wildM='Aren Torwin Varen Erywin Keldan Ordan Rovan Telmir Edryn Nerwin Korven|Ar Tor Var Ner Dar Kel:en an is|Tor Dar Ner Kel Ed Or:win dan|Ro Ko Ta Da:ven ran lin|Tel Ar Kel Rad:mir ven|Eld Tew Kor Sor:an in';
const wildF='Elvara Nerysa Alwena Meruna Velina Sorena Arlena Liwena Taryna Mireya Rilena|Lir Elv Ner Vel Sor Tar:ena a isa|Liw Al Ar El:ena ina ara|Mir Sar Mer Nir:una ela eya|Al El Nar Tor:wena vina|Ve Li Mi Ta:rina rena lora';
const ep='Miedzianook~ Wilcz~ Bystrook~ Srebrnowłos~ Złotook~ Kruczowłos~ Szaropiór~ Miedzian~ Żelaznoręk~ Cichostop~ Sokolook~ Srebrzyst~ Burzow~ Szronowłos~ Białowłos~ Ostrook~ Bezsenn~ Rudowłos~ Złotoust~ Mroźn~ Szarook~ Cich~ Krucz~ Rdzaw~ Złotowłos~ Długoręk~ Szybkoręk~ Bystr~ Czarnopiór~ Siwook~';
const nick=(f:boolean)=>ep.replace(/([a-zł])~/g,(_,ch)=>ch+(f?'a':/[kg]/.test(ch)?'i':'y'));
const pl='Wroniec Krzemień Kraska Szelest Żmij Tarn Krogulec Drozd Wrzosiec Skowron Cierń Kruk Szron Wicher Wrzos Żar Popiołek Sokół Sowa Iskra Jawor Rdest Brzask Sowik Puchacz Głóg Ryś Kłos Jarząb Kos Czapla Zawiejka Jastrząb Tarnina Zadra Kania Korzeń Wydra Wiąz Lis Płomień Szczygieł Kora Zawisza Ostróg Szeląg';
const rod=(f:boolean)=>'Tarn Brzez Bor Rad Dęb Jawor Głog Wron Drozd Wilk Sarn Kruk:'+(f?'owska':'owski')+'|Rudz Ostrows Brzezińs Lipows Zales:'+(f?'ka':'ki');
const westM='Aldren Rowan Garren Corvin Darian Edric Toren Brenn Cedran Eldan Finric Alwyn Kieran Rendal|Ald Garr Tor Cor Bren Ced Eld Fin Hal:en an ic|Ed Al Fen Hal Os Ber:ric wyn don|Ro Da Ca Lo:wan ren vin|Ash West Hart Bran:ley on';
const westF='Elara Lyra Seren Evelyn Alenna Veyra Myra Linnea Rivena Neris Selene Ceryn|El Ly Ser Al Lin Mir Ros:ara ena ia|Eve Ros Mari Ade Car:lyn line na|Ari Se Li El:na ra ora|Vey Lyr Alv Nerr:in a en|Ir Mar Mer Is:elle ana';
const westS='Blackthorn Ashford Greylock Redbrook Hawthorne Foxglove Crowley Ravenshaw Westfall|Ash Black West Grey Red Thorn Oak Iron Elm Silver Gold Raven Hawke:ford wood brook hill vale|Frost Wind Night Dusk Storm Snow Wolf Fox:mere fall dale crest|Stone Fair Green Alder Rose Briar:bridge field ward well|Iron Oak Wolf Hart Silver:heart';
const highM='Kaelen Arven Rendal Tarven Eldric Kieran Rovan Zaren Therin Lorcan Veyron|Kael Dar Ar Ren Tar Eld Kier Rov Zar Ther Lor:en an is on|Ar Tor Eri Cal Kor Val El Or Kel Nar:ven dan vin|Ren Tar Vor Ael Mor Fen Gar Hal Tal:dal ric den|Ko Va Ro El Ar Ta Da:lan ran rion|Kel Var Kael Nor Tor Vey:in or';
const highF='Sylena Lyrena Elaris Nerissa Alira Isara Teryn Velora Miriel Alessa Nerys|Syl Lyr El Ner Al Is Vel Mir Tir Sel Aur:ena ia ara is|Ser Vel Mar Lor Riv Nyr Tal Sar Mel:ora iel ana yn|Aly Ily Ly Sy Ve Ta Ka:ra na ria|Mer Lys El Ar Len Ser Val:essa ina eth';
const highS='Vortan Velmor Kelmar Torvik Aldar Varro Voss Keld Delmar Volker Vayle Veyris Corval Venna Valen Meren Lorne Sarn Doran Vellis Renwick Calden|Vor Vel Kel Tor Al Kor Del Mor Var Cal Mer Val Ren Nor:tan mar den vik ris ven|Ar Bel Dar El Lor Or Rav Sel Tal Wey:mont mor val wick dor|Kell Venn Tarn Dorr Senn Pell:ar is';

// Każdy region ma własne nazwiska. Obie części losujemy z jednego zestawu.
const packs: Pack[][] = Array.from({ length: 6 }, () => []);
function add(style: number, _region: string, m: string, f: string, s: string, t = s) {
  const last = build(s, false);
  packs[style].push({ first: [build(m, true), build(f, true)], last: [last, t === s ? last : build(t, false)] });
}
add(0,'',tradM,tradF,nick(false),nick(true));
add(1,'',midM,midF,pl+'|'+rod(false),pl+'|'+rod(true));
add(2,'',wildM,wildF,pl+'|'+nick(false),pl+'|'+nick(true));
add(3,'',westM,westF,westS);
add(4,'',highM,highF,highS);
add(5,'Północ', 'Eirik Halvar Hakon Leif Rune Soren Ivar Sigurd|Arn Tor Hal Ing:ar vid var','Ylva Astrid Freya Signe Liv Tove Eira Runa Sigrid|Alv Bryn Tor:a dis','Storm Frost Sol Hald Skar Vest Dal:gard vik heim|Skeld Vang Bjornsen');
add(5,'Wyspy','Caelan Ronan Finn Lorcan Ciaran Ewan Niall Aedan Bran|Carr Ron Keel:an in','Elwyn Nessa Maeve Aine Orla Riona Enya Brina|Ken Mir Eil:a ena','Dun Glen Kil Ard:more wyn ross vale|Briar Keldrick Rowan Doyle');
add(5,'Francuskie','Luceran Bastien Remi Armand Jules Etienne Lucien Sylvain|Mar Val Lor:ien an','Aveline Lisette Celine Adele Sabine Elise Leonie|Ros Mar Ev:elle ine','Val Bel Clair Beau:mont ville cour fort|Dorne Morel Lenoir Aubert');
add(5,'Południe','Ezran Dario Mateo Elio Nilo Silvio Renzo Dante|Luc Mar Val:io ino','Fiora Solena Alba Lucia Siena Lara Ornella Serena|Mar Ren Liv:ia ina','Bell Ver Ros Cort Marin:ori ini elli|Valera Arcos Soria Moretti');
add(5,'Bliski Wschód','Azran Ramin Farid Nadim Amir Samir Zahir Nadir Kamil Arman|Zay Kam:an ir','Nayra Amira Leila Yasmin Soraya Nura Zahra Sahar|Sam Nad:ira ia','Kadir Sahir Zarif Nassar Razi Halim Khalil Zaman Aziz Rahman Darwish Hamdan Faris');
add(5,'Japońskie','Renji Harun Akio Kaito Ren Hiro Sora Jun|Haru Aki Nao:to ki','Akari Sayuri Yuna Hana Kaori Yui Rin Aoi|Haru Natsu Aki:mi ka','Kurogane Mizuno Saitori Kazane|Yama Mori Kawa Shiro Naka:da mura moto');
add(5,'Afrykańskie','Kayan Kofi Jabari Chidi Zane Tayo Amadi Sekou Kwame Ayo Kalon','Zaria Nia Eshe Adira Makena Aya Zuri Amina Amara Sade Imani','Azoro Nembé Okoro Mensa Kone Kamara Diallo Mensah Abara Kabila Sow Adeyemi');
add(5,'Indyjskie','Arven Dev Arjun Ravi Kiran Rajan Nalin Rohan Vikram Adil Arav','Nayali Meera Anika Kavya Tara Lila Priya Indira Diya Riya Nalini','Devraj Varen Rao Sen Kapoor Mehra Patel Sharma Iyer Desai Anand Roy Nair');

function fits(a: Part, b: Part) {
  return a.name.length + b.name.length + 1 <= MAKS_NAZWY_POSTACI
    && a.key.slice(0, 3) !== b.key.slice(0, 3) && a.key.slice(-3) !== b.key.slice(-3)
    && !a.key.includes(b.key) && !b.key.includes(a.key);
}

// PL: słowiańskie, rodowe, fantasy. Świat: zachodnie, fantasy, regionalne.
export function stylImienia(lang: 'pl' | 'en', pool: number, style: number) {
  if (pool < (lang === 'pl' ? 0.8 : 0.1)) return style < 0.30 ? 0 : style < 0.75 ? 1 : 2;
  return style < 0.32 ? 3 : style < 0.80 ? 4 : 5;
}

export function generatorImion(random = Math.random) {
  const pick = <T>(xs: T[]) => xs[Math.floor(random() * xs.length)];
  const recent: string[] = [];
  const used = new Set<string>();

  return (lang: 'pl' | 'en', plec: Plec): string => {
    // Odrzucenie pary nie może zmieniać szans puli, stylu ani płci.
    const style = stylImienia(lang, random(), random());
    const places = packs[style];
    const f = plec === 'k' ? 1 : 0;
    function accept(a: Part, b: Part) {
      if (!fits(a, b)) return;
      const name = a.name + ' ' + b.name;
      if (used.has(name)) return;
      used.add(name);
      recent.push(a.name, b.name);
      if (recent.length > 16) recent.splice(0, 2);
      return name;
    }
    for (let i = 0; i < 140; i++) {
      const p = pick(places);
      const a = pick(p.first[f]), b = pick(p.last[f]);
      if (i < 65 && (recent.includes(a.name) || recent.includes(b.name))) continue;
      const name = accept(a, b);
      if (name) return name;
    }
    // Po wyczerpaniu wszystkich par tego stylu i płci rozpocznij kolejny cykl.
    function remaining() {
      for (const p of places) for (const a of p.first[f]) for (const b of p.last[f]) {
        const name = accept(a, b);
        if (name) return name;
      }
    }
    const next = remaining();
    if (next) return next;
    for (const p of places) for (const a of p.first[f]) for (const b of p.last[f]) {
      used.delete(a.name + ' ' + b.name);
    }
    const restart = remaining();
    if (!restart) throw new Error('Empty name pool');
    return restart;
  };
}
