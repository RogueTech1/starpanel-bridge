import test from 'node:test';
import assert from 'node:assert/strict';
import {HitMonitor} from '../src/hit-monitor.mjs';
const sample={role:'pilot',ship:'fixture',session:'a',source:'demo',now:0,hit:'ANNUNCIATOR_STATE_NOMINAL',faces:[1,1,1,1]};
const hit={...sample,now:50,hit:'ANNUNCIATOR_STATE_MAJOR_FLASHING',faces:[0,1,1,1]};
function event(a,b){const monitor=new HitMonitor();monitor.sample(a);monitor.sample(b);return monitor.recent(b.now);}
test('front, back, left, right and two-face shields include exact zero',()=>{
 for(const n of [2,4])for(let i=0;i<n;i++){
  const faces=Array(n).fill(1),next=faces.slice();next[i]=0;
  assert.equal(event({...sample,faces},{...hit,faces:next}).side,['front','back','left','right'][i]);
 }
});
test('bubble, missing, invalid, shape change and simultaneous loss stay neutral',()=>{
 for(const faces of [[0],undefined,[1,1,1,1],[0,0,1,1],[NaN,1,1,1],[Infinity,1,1,1],[0,1],[-1,1,1,1]]){
   assert.equal(event(sample,{...hit,faces}).side,'unknown');
 }
 assert.equal(event({...sample,faces:[1]},{...hit,faces:[0]}).side,'unknown');
 assert.equal(event(sample,{...hit,now:600}).side,'unknown');
});
test('a drop alone, missing indicator or changed context never triggers a direction',()=>{
 for(const patch of [{hit:sample.hit},{hit:'ANNUNCIATOR_STATE_OFF'},{hit:'ANNUNCIATOR_STATE_UNSPECIFIED'},{hit:undefined},{session:'b'},{ship:'other'},{role:'crew'},{role:'unknown'},{source:'game'},{now:2100}]){
   assert.equal(event(sample,{...hit,...patch}),null);
 }
 assert.equal(event({...sample,hit:undefined},hit),null);
});
test('sustained hit is one event, expires, resets and can rearm after a fresh nominal frame',()=>{
 const m=new HitMonitor();m.sample(sample);m.sample(hit);
 m.sample({...hit,now:300,hit:'ANNUNCIATOR_STATE_MINOR_ON'});
 assert.equal(m.recent(300).id,1);assert.equal(m.recent(1300),null);
 m.reset();m.sample({...hit,now:1500});assert.equal(m.recent(1500),null);
 m.sample({...sample,now:1600});m.sample({...hit,now:1700});assert.equal(m.recent(1700).id,2);
});
