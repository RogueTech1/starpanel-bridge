import assert from 'node:assert/strict';
import test from 'node:test';
import {signalView,stationChange} from '../src/tablet/cockpit.js';
import {Bridge} from '../src/bridge.mjs';

test('signal history is separate, scoped to one session and never invents missing readings',()=>{
  const fresh={session:'A',age:35,fields:[{path:'vehicle.state.flight.instruments.speed',value:0}]};
  const live=signalView(fresh);
  assert.equal(live.label,'LIVE');
  const stale=signalView({...fresh,stale:true,age:2500,fields:[]},live);
  assert.equal(stale.label,'STALE');
  assert.equal(stale.history,'Last known · Speed 0 m/s');
  const offline=signalView({...fresh,stale:true,age:null},stale);
  assert.equal(offline.label,'OFFLINE');
  assert.equal(signalView({...fresh,session:'B',stale:true},offline).history,'Readings unavailable');
  assert.equal(signalView({...fresh,fields:[]},offline).history,'');
  assert.equal(signalView({...fresh,demo:true}).label,'SIMULATOR');
  assert.match(signalView({...fresh,readOnly:true}).label,/VIEW ONLY/);
});
test('manual pin, stale frames and unknown roles do not select a cockpit',()=>{
  for(const context of ['pilot','crew','turret','on-foot','eva']){
    const state={context,operation:context};
    const next=stationChange(state,true,'');
    assert.ok(next.banks.length===2);
    assert.equal(stationChange(state,false,''),null);
    assert.equal(stationChange(state,true,next.mode),null);
    assert.equal(stationChange({...state,stale:true},true,''),null);
  }
  assert.equal(stationChange({context:'unknown'},true,''),null);
});
test('rejected credentials pause stream retries while temporary errors recover',()=>{
  for(const code of [16,7,14]){
    let disconnect;
    const game={supports:()=>false,stream:(_,end)=>{disconnect=end;return ()=>{};},close(){}};
    const bridge=new Bridge({game,config:{fields:{},buttons:{}}});
    try{
      bridge.start();disconnect({code,message:'refused'});
      assert.equal(Boolean(bridge.retry),code===14);
      if(code!==14)assert.match(bridge.panel.error,/passphrase/);
    }finally{bridge.stop();}
  }
});
import {watchGear,gearOutcome} from '../src/tablet/cockpit.js';
test('gear requires later fresh same-ship feedback, never just a request or an elapsed timer',()=>{
  const sample=(seq,value)=>({session:'a',ship:'synthetic',seq,fields:[{path:'vehicle.state.flight.state.gear',value}]});
  const initial=sample(2,'RETRACTED'),later=sample(3,'DEPLOYED');
  const watch=watchGear('v_deploy_landing_system',initial,0);
  assert.equal(gearOutcome(watch,sample(2,'DEPLOYED'),100),null);
  assert.equal(gearOutcome(watch,sample(3,'DEPLOYING'),200),null);
  assert.equal(gearOutcome(watch,later,300),'Observed · Gear deployed');
  assert.equal(gearOutcome(watch,initial,10000),'No change observed');
  for(const patch of [{ship:'new'},{session:'b'},{stale:true},{readOnly:true},{demo:true}]){
    assert.match(gearOutcome(watch,{...later,...patch},100),/unavailable/);
  }
  assert.equal(watchGear('v_deploy_landing_system',later,0),null);
  assert.equal(watchGear('v_invoke_ping',initial,0),null);
});
