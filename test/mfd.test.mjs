import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestedMfd,mfdFollower,presetSettings,mfdPresets} from '../src/tablet/tablet-layout.js';
const snapshot=(operator='FLIGHT',mode='SCM',quantum='IDLE')=>({ship:'mock',context:'pilot',session:'one',fields:[
 {path:'actor.state.operator_mode',value:'ACTOR_OPERATOR_MODE_'+operator},
 {path:'vehicle.state.master_mode.mode',value:'VEHICLE_MASTER_MODE_'+mode},
 {path:'vehicle.state.quantum_travel.state',value:'QUANTUM_TRAVEL_STATE_'+quantum}
]});
test('explicit activity precedes master mode, SCM never guesses combat',()=>{
 assert.equal(suggestedMfd(snapshot()),'scm');
 assert.equal(suggestedMfd(snapshot('MINING','SCM','TRAVELING')),'quantum');
 assert.equal(suggestedMfd(snapshot('MINING')),'mining');
 assert.equal(suggestedMfd(snapshot('SALVAGE')),'salvage');
 assert.equal(suggestedMfd(snapshot('SCANNING')),'scan');
 assert.equal(suggestedMfd(snapshot('COMBAT')),null);
 assert.equal(suggestedMfd({...snapshot(),context:'turret'}),'combat');
 assert.equal(suggestedMfd({...snapshot(),context:'unknown'}),null);
});
test('MFD debounce resets on pin, ship, session and stale state',()=>{
 const follow=mfdFollower(),s=snapshot();
 assert.equal(follow(s,0,true),null);
 assert.equal(follow(s,800,true),'scm');
 assert.equal(follow(s,850,false),null);
 assert.equal(follow(s,950,true),null);
 assert.equal(follow({...s,ship:'other'},1900,true),null);
 assert.equal(follow({...s,stale:true},3000,true),null);
 assert.equal(follow(s,4000,true),null);
 assert.equal(follow({...s,session:'new'},5000,true),null);
});
test('all presets create isolated editable copies and keep Foot defaults',()=>{
 for(const key of Object.keys(mfdPresets)){
  const prefs=presetSettings(key);
  assert.equal(prefs.order.ship[0],mfdPresets[key][1]);
  assert.deepEqual(prefs.order.foot,presetSettings('').order.foot);
  prefs.order.ship.shift();
  assert.equal(presetSettings(key).order.ship[0],mfdPresets[key][1]);
 }
});
