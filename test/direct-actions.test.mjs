import test from 'node:test';import assert from 'node:assert/strict';import {Panel} from '../src/panel.mjs';
test('one explicit supported ping makes at most one request; feedback and position reports make none',async()=>{
 let now=10000,calls=[];const panel=new Panel({config:{fields:{},buttons:{ping:'v_invoke_ping'},switches:{power:{path:'vehicle.state.power.powerplants',onValue:true,offValue:false,onAction:'v_power_toggle',offAction:'v_power_toggle'}}},game:{call:async(method,request)=>{calls.push({method,request});return{status:'TRIGGER_GAME_ACTION_STATUS_OK'};}},allowActions:true,now:()=>now});panel.actions=new Set(['v_invoke_ping','v_power_toggle']);
 const frame={vehicle:{state:{power:{powerplants:true}}}};panel.update(frame);
 const cmd={v:1,type:'press',id:'explicit-ping',session:panel.session,seq:panel.seq,button:'ping'};
 assert.equal((await panel.command(cmd)).ok,true);assert.equal(calls.length,1);assert.equal(calls[0].request.action_name,'v_invoke_ping');
 await panel.command(cmd);assert.equal(calls.length,1);
 for(let i=0;i<50;i++){now+=1000;panel.update(frame);await panel.command({...cmd,type:'switch',id:'periodic-'+i,button:'power',state:false});await panel.reconcile();}assert.equal(calls.length,1);
});
test('simulator action guard refuses direct calls before invoking any transport',async()=>{
 let calls=0;const panel=new Panel({config:{fields:{},buttons:{ping:'v_invoke_ping'}},game:{call:async()=>{calls++;}},demo:true,allowActions:true});panel.actions.add('v_invoke_ping');panel.update({actor:{}});panel.packet();
 const ack=await panel.command({v:1,type:'press',id:'simulator-press',session:panel.session,seq:panel.seq,button:'ping'});assert.equal(ack.ok,false);assert.equal(calls,0);
 const direct=await panel.perform('v_invoke_ping',(ok,message)=>({ok,message}));assert.equal(direct.ok,false);assert.equal(calls,0);
});
