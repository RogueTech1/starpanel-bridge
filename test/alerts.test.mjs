import test from 'node:test';
import assert from 'node:assert/strict';
import {alertPreferences,evaluateAlerts} from '../src/tablet/alerts.js';
const rule=(metric='radar-altitude',threshold=100)=>({id:'test-rule',metric,threshold,operator:'below',enabled:true});
const frame=(fields,extra={})=>({context:'pilot',stale:false,fields:Object.entries(fields).map(([path,value])=>({path,value})),...extra});
const altitude='vehicle.state.flight.instruments.radar_altitude';
test('local alert defaults are empty and saved rules reject invalid units, bounds and duplicate identities',()=>{
 assert.deepEqual(alertPreferences(null),[]);
 const valid=rule();assert.deepEqual(alertPreferences(JSON.parse(JSON.stringify([valid]))),[valid]);
 for(const invalid of [{...valid,metric:'unknown'},{...valid,threshold:'100'},{...valid,threshold:Infinity},{...valid,threshold:-1},{...valid,operator:'run'},{...valid,id:'<script>'},rule('hydrogen',101)])assert.deepEqual(alertPreferences([invalid]),[]);
 assert.equal(alertPreferences([valid,valid]).length,1);
 assert.equal(alertPreferences(Array.from({length:10},(_,i)=>({...valid,id:'rule-'+i}))).length,8);
});
test('local alerts evaluate inclusive thresholds and clear immediately on recovery, stale or disabled state',()=>{
 const rules=[rule()];
 assert.equal(evaluateAlerts(rules,frame({[altitude]:100}))[0].status,'active');
 assert.equal(evaluateAlerts(rules,frame({[altitude]:101}))[0].status,'normal');
 assert.equal(evaluateAlerts([{...rule(),operator:'above'}],frame({[altitude]:100}))[0].status,'active');
 for(const snapshot of [null,frame({[altitude]:10},{stale:true})])assert.equal(evaluateAlerts(rules,snapshot)[0].status,'paused');
 assert.equal(evaluateAlerts([{...rule(),enabled:false}],frame({[altitude]:0}))[0].status,'disabled');
 assert.equal(evaluateAlerts(rules,frame({[altitude]:10},{context:'on-foot'}))[0].status,'other-mode');
 for(const value of [null,undefined,'10',NaN,Infinity,-1,3.4e38])assert.equal(evaluateAlerts(rules,frame({[altitude]:value}))[0].status,'unavailable');
});
test('percentage alerts normalize only valid received fractions or explicit maxima, including simulation',()=>{
 const fuel='vehicle.state.flight.instruments.hydrogen_fuel',oxygen='actor.vitals.oxygen.current',max='actor.vitals.oxygen.max';
 assert.equal(evaluateAlerts([rule('hydrogen',20)],frame({[fuel]:.15},{demo:true}))[0].value,15);
 assert.equal(evaluateAlerts([rule('hydrogen',20)],frame({[fuel]:20}))[0].status,'unavailable');
 assert.equal(evaluateAlerts([rule('oxygen',20)],frame({[oxygen]:10,[max]:50},{context:'on-foot'}))[0].status,'active');
 for(const fields of [{[oxygen]:10},{[oxygen]:10,[max]:0},{[oxygen]:60,[max]:50},{[oxygen]:10,[max]:3.4e38}])assert.equal(evaluateAlerts([rule('oxygen',20)],frame(fields))[0].status,'unavailable');
});
