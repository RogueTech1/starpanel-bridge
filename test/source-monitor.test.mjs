import test from 'node:test';
import assert from 'node:assert/strict';
import monitor from '../desktop/source-monitor.cjs';
test('exact game image only, not launcher, similarly named apps or failed queries',async()=>{
 for(const [name,expected] of [['StarCitizen.exe',true],['STARCITIZEN.EXE',true],['RSI Launcher.exe',false],['StarCitizen.exe.old',false]]){
  assert.equal(await monitor.gameRunning((exe,args,options,done)=>{
    assert.ok(options.windowsHide);assert.ok(args.includes('IMAGENAME eq StarCitizen.exe'));
    done(null,'"'+name+'","123","Console"');
  }),expected);
 }
 assert.equal(await monitor.gameRunning((a,b,c,done)=>done(Error('timeout'))),null);
});
test('switch once, defer during programming and never restart live on disconnect',async()=>{
 let demo=true,busy=false,game=false,calls=0,checks=0;
 const m=monitor.sourceMonitor({detect:async()=>{checks++;return game;},simulating:()=>demo,blocked:()=>busy,switchLive:()=>{calls++;demo=false;}});
 await m.poll();game=true;busy=true;await m.poll();assert.equal(calls,0);
 busy=false;await m.poll();await m.poll();game=false;await m.poll();
 assert.equal(calls,1);assert.equal(checks,2);
 demo=true;game=true;m.manualSimulator();await m.poll();game=null;await m.poll();game=true;await m.poll();assert.equal(calls,1);
 game=false;await m.poll();game=true;await m.poll();assert.equal(calls,2);
});
test('pending detection cannot override manual selection, programming or shutdown',async()=>{
 for(const action of ['manualSimulator','busy','stop']){
  let release,count=0,busy=false;
  const m=monitor.sourceMonitor({detect:()=>new Promise(resolve=>{release=resolve;count++;}),simulating:()=>true,blocked:()=>busy,switchLive:()=>assert.fail('unexpected switch')});
  const p=m.poll();await m.poll();assert.equal(count,1);
  if(action==='busy')busy=true;else m[action]();
  release(true);await p;
 }
});
