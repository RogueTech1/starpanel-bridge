import test from 'node:test';
import assert from 'node:assert/strict';
import grpc from '@grpc/grpc-js';
import {Game,loadSchema,codec,SERVICE} from '../src/game.mjs';
test('passphrase authenticates stream and unary RPCs; rejection redacts secrets',async()=>{
 const root=loadSchema('schema/local.desc'),server=new grpc.Server();
 const method=(name,stream=false)=>({path:`/${SERVICE}/${name}`,requestStream:false,responseStream:stream,requestDeserialize:codec(root,name+'Request').deserialize,responseSerialize:codec(root,name+'Response').serialize});
 const seen=[];const check=call=>{seen.push(call.metadata.get('authorization')[0]);return seen.at(-1)==='Bearer fixture-passphrase';};
 server.addService({TelemetryStream:method('TelemetryStream',true),ListTriggerableActions:method('ListTriggerableActions'),TriggerGameAction:method('TriggerGameAction')},{TelemetryStream:call=>{if(check(call)){call.write({});call.end();}else call.destroy({code:16,details:'fixture-passphrase'});},ListTriggerableActions:(call,cb)=>check(call)?cb(null,{actions:[]}):cb({code:16,details:'fixture-passphrase'}),TriggerGameAction:(call,cb)=>check(call)?cb(null,{}):cb({code:16,details:'fixture-passphrase'})});
 const port=await new Promise((resolve,reject)=>server.bindAsync('127.0.0.1:0',grpc.ServerCredentials.createInsecure(),(e,p)=>e?reject(e):resolve(p)));
 const game=new Game(root,`127.0.0.1:${port}`,'fixture-passphrase'),wrong=new Game(root,`127.0.0.1:${port}`,'wrong');
 try{await game.call('ListTriggerableActions');await game.call('TriggerGameAction');await new Promise((resolve,reject)=>{const stop=game.stream(()=>{stop();resolve();},reject);});assert.equal(seen.length,3);assert.ok(seen.every(v=>v==='Bearer fixture-passphrase'));await assert.rejects(wrong.call('ListTriggerableActions'),e=>e.code===16&&!e.message.includes('fixture-passphrase'));assert.deepEqual(new Game(root).metadata().get('authorization'),[]);assert.throws(()=>new Game(root,undefined,'bad\nvalue'));}finally{game.close();wrong.close();server.forceShutdown();}
});
