import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Bridge} from '../src/bridge.mjs';import {TabletServer} from '../src/tablet-server.mjs';import {screenView,screenGroups} from '../src/tablet/display-model.js';
test('synthetic stream replay reaches HTTP screens through merge, foot/EVA, subsystem expiry and reconnect',async()=>{
 const rows=fs.readFileSync(new URL('../data/scenarios/flight-foot-reconnect.ndjson',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);let receive,onError,clock=0,calls=0,streams=0;
 const game={supports:()=>false,stream:(next,error)=>{receive=next;onError=error;streams++;return()=>{};},close(){},call:async()=>{calls++;throw Error('Replay must never send game controls');}};
 const bridge=new Bridge({config:{buttons:{},fields:{gear:'vehicle.state.flight.state.gear',speed:'vehicle.state.flight.instruments.speed'}},game,allowActions:false});bridge.panel.now=()=>clock;
 const paths=['vehicle.state.flight.state.gear','vehicle.state.flight.instruments.speed','vehicle.state.flight.instruments.altitude','actor.vitals.health.current'];
 const server=new TabletServer({getBridge:()=>bridge,getCatalog:()=>paths.map(path=>({path,type:'fixture'})),token:'a'.repeat(64),host:'127.0.0.1',port:0,readOnlyOnly:true});
 bridge.start();await server.start();const base='http://127.0.0.1:'+server.port;
 try{const pair=await fetch(base+'/api/pair',{method:'POST',body:JSON.stringify({invite:server.createInvite().invite})}),cookie=pair.headers.get('set-cookie').split(';')[0];let view='ship';
 for(const row of rows){clock=row.offset_ms;if(row.disconnect){onError(Error('Synthetic disconnect'));}else{if(row.reconnect){bridge.stop();bridge.start();}receive(row.frame);}
 const response=await fetch(base+'/api/state',{headers:{cookie}});assert.equal(response.status,200);const state=await response.json();view=screenView(state,'auto',view);assert.equal(state.readOnly,true);
 if(clock===0){assert.equal(view,'ship');assert.equal(state.fields.find(f=>f.path.endsWith('.speed')).value,0);assert.equal(state.fields.find(f=>f.path.endsWith('.altitude')).value,null);}
 if(clock===200)assert.ok(state.fields.find(f=>f.path.endsWith('.gear')).value.endsWith('RETRACTING'));
 if(clock===400)assert.equal(view,'foot');
 if(clock===2600){assert.equal(state.context,'eva');assert.equal(state.stale,false);assert.equal(state.fields.find(f=>f.path.endsWith('.speed')).value,null);assert.ok(screenGroups(state,'foot').length);}
 if(row.disconnect){assert.equal(state.stale,true);assert.equal(screenGroups(state,view).length,0);}
 if(row.reconnect){assert.equal(view,'ship');assert.ok(state.fields.find(f=>f.path.endsWith('.gear')).value.endsWith('RETRACTED'));}}
 assert.equal(calls,0);assert.equal(streams,2);
 }finally{server.stop();bridge.stop();}
});
