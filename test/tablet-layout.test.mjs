import test from 'node:test';import assert from 'node:assert/strict';import {instrumentPreferences,instrumentOrder,moveInstrument} from '../src/tablet/tablet-layout.js';
test('tablet instruments preserve independent ship/foot choices and reject malformed local settings',()=>{const p=instrumentPreferences({columns:'3',hidden:{ship:['fuel','fuel','personal','bogus'],foot:['vitals']}});assert.equal(p.columns,'3');assert.deepEqual(p.hidden.ship,['fuel']);assert.deepEqual(p.hidden.foot,['vitals']);assert.equal(instrumentPreferences({columns:'99'}).columns,'2');assert.ok(instrumentPreferences().hidden.ship.includes('performance'));});
test('instrument order migrates old preferences and rejects cross-mode, duplicate and unknown cards',()=>{
 const old=instrumentPreferences({hidden:{ship:['fuel'],foot:[]}});
 assert.deepEqual(old.order.ship,instrumentOrder('ship'));
 const saved=instrumentPreferences({order:{ship:['fuel','personal','fuel','missing'],foot:['personal','flight','vitals']}});
 assert.equal(saved.order.ship[0],'fuel');assert.equal(saved.order.foot[0],'personal');
 assert.deepEqual([...saved.order.ship].sort(),instrumentOrder('ship').sort());
 assert.ok(!saved.order.foot.includes('flight'));
 assert.deepEqual(instrumentPreferences({order:{ship:'bad',foot:null}}).order,old.order);
});
test('moving cards preserves independent modes, hidden choices and input immutability across persistence',()=>{
 const original=instrumentPreferences(),before=JSON.stringify(original);
 const moved=moveInstrument(original,'ship','fuel',-1);
 assert.equal(moved.order.ship[0],'fuel');assert.deepEqual(moved.order.foot,original.order.foot);
 assert.deepEqual(moved.hidden,original.hidden);assert.equal(JSON.stringify(original),before);
 assert.deepEqual(instrumentPreferences(JSON.parse(JSON.stringify(moved))),moved);
 assert.deepEqual(moveInstrument(moved,'ship','fuel',-1),moved);
 assert.deepEqual(moveInstrument(moved,'foot','flight',1),moved);
 assert.deepEqual(moveInstrument(moved,'ship','fuel',99),moved);
});
