import assert from 'node:assert/strict';
import {gear, item, skladnikiCiosu, konfliktRak, fits, specjalnyBroni} from '../../src/inventory';
import {setLanguage} from '../../src/i18n';
setLanguage('pl');
gear.magic=true;
gear.skills.magia=10000;
for (const id of ['rozdzka_rosy','rozdzka_serca','kostur_opiekuna','kostur_jutrzenki']) {
 const staff=id.startsWith('kostur');
 gear.equip.bron=id;
 gear.equip.dystans='kula';
 assert.equal(specjalnyBroni(), 'uzdrowienie');
 assert.equal(!!konfliktRak(id),staff);
 assert.equal(!!konfliktRak('kula'),staff);
 assert.equal(fits(id,'dystans'),!staff);
 assert.equal(skladnikiCiosu(item(id),true,false).druga?.baza[0]??0,staff?0:4.5*1.15);
 gear.equip.dystans=null;
 assert(!konfliktRak(id));
 assert.equal(skladnikiCiosu(item(id),true,false).druga,undefined);
 console.log('PASS',id,'orb, hand restrictions, heal');
}
