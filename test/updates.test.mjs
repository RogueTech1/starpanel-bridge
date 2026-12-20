import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import updates from '../desktop/updates.cjs';
import register from '../desktop/update-ipc.cjs';

const bytes='unsigned fixture';
function release(version='1.10.0'){
  const name='StarPanel-Bridge-Setup-'+version+'.exe';
  const browser_download_url='https://github.com/RogueTech1/starpanel-bridge/releases/download/v'+version+'/'+name;
  return {tag_name:'v'+version,draft:false,prerelease:false,assets:[{name,browser_download_url,state:'uploaded',size:bytes.length,digest:'sha256:'+createHash('sha256').update(bytes).digest('hex')}]};
}
const feed=(...rows)=>async()=>Response.json(rows);
async function temp(t){
  const folder=await fs.mkdtemp(path.join(os.tmpdir(),'sp-update-'));
  t.after(()=>fs.rm(folder,{recursive:true,force:true}));
  return folder;
}
test('select highest stable numeric tag, regardless of publication order',async()=>{
  const rows=[release('1.10.0'),release('1.9.9'),release('3.0.0-beta'),release('03.1.0'),
    {...release('4.0.0'),draft:true},{...release('5.0.0'),prerelease:true}];
  assert.equal((await updates.check('1.9.0',feed(...rows))).version,'1.10.0');
  assert.equal(await updates.check('1.10.0',feed(...rows)),null);
});
test('malformed feed, external asset and absent digest fail closed',async()=>{
  await assert.rejects(updates.check('1.0.0',async()=>Response.json({})),/Invalid/);
  for(const patch of [{browser_download_url:'https://example.org/setup.exe'},{digest:null},{size:-1}]){
    const row=release();Object.assign(row.assets[0],patch);
    await assert.rejects(updates.check('1.0.0',feed(row)),/untrusted/);
  }
});
test('timeout terminates a pending background request',async()=>{
  const transport=(_,opts)=>new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(opts.signal.reason)));
  const keepAlive=setTimeout(()=>{},1000);
  try{await assert.rejects(updates.check('1.0.0',transport,AbortSignal.timeout(10)),{name:'TimeoutError'});}
  finally{clearTimeout(keepAlive);}
});
test('untrusted redirect is never followed and tampered bytes are discarded',async t=>{
  const folder=await temp(t),candidate=await updates.check('1.0.0',feed(release()));
  let calls=0;
  await assert.rejects(updates.download(candidate,folder,async()=>{calls++;return Response.redirect('https://release-assets.githubusercontent.com.example.org/');}),/Untrusted/);
  assert.equal(calls,1);
  await assert.rejects(updates.download(candidate,folder,async()=>new Response(bytes.toUpperCase())),/checksum/);
  assert.deepEqual(await fs.readdir(folder),[]);
});
test('unsigned download only reveals file, install IPC denied even with valid digest',async t=>{
  const folder=await temp(t),win={webContents:{mainFrame:{}}};
  let invoke,revealed;
  const event={sender:win.webContents,senderFrame:win.webContents.mainFrame};
  t.mock.method(globalThis,'fetch',async url=>url.startsWith('https://api.github.com/')?Response.json([release()]):new Response(bytes));
  register({app:{getVersion:()=>'1.0.0',getPath:()=>folder},win,ipcMain:{handle:(_,fn)=>invoke=fn},shell:{showItemInFolder:f=>revealed=f}});
  await assert.rejects(invoke({...event,senderFrame:{}},'check'),/Desktop only/);
  assert.equal((await invoke(event,'check')).version,'1.10.0');
  assert.equal(revealed,undefined);
  assert.equal((await invoke(event,'download')).saved,true);
  assert.equal(revealed,undefined);
  assert.equal((await invoke(event,'reveal')).revealed,true);
  assert.equal(await fs.readFile(revealed,'utf8'),bytes);
  if(process.platform==='win32')assert.match(await fs.readFile(revealed+':Zone.Identifier','utf8'),/ZoneId=3/);
  assert.ok((await invoke(event,'install')).error);
  await fs.writeFile(revealed,bytes.toUpperCase());
  assert.equal((await invoke(event,'reveal')).invalid,true);
});
test('truncation and cancel clean partial staging, retry reports progress',async t=>{
  const folder=await temp(t),candidate=await updates.check('1.0.0',feed(release()));
  await assert.rejects(updates.download(candidate,folder,async()=>new Response('short')),/checksum/);
  const controller=new AbortController();
  const transport=async()=>new Response(bytes);
  await assert.rejects(updates.download(candidate,folder,transport,controller.signal,()=>controller.abort()),{name:'AbortError'});
  assert.deepEqual(await fs.readdir(folder),[]);
  const progress=[];
  const file=await updates.download(candidate,folder,transport,undefined,n=>progress.push(n));
  assert.equal(progress.at(-1),bytes.length);
  await updates.verifyFile(file,candidate);
});
test('restart handoff recovers staged file, waits for consent and checks board activity twice',async t=>{
  const folder=await temp(t),win={webContents:{mainFrame:{}}};
  const event={sender:win.webContents,senderFrame:win.webContents.mainFrame};
  let invoke,answer=0,quit=0,reveals=0,busy=false,startUpload=false,downloads=0;
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.startsWith('https://api.github.com/'))return Response.json([release()]);
    downloads++;return new Response(bytes);
  });
  const boot=()=>register({win,app:{getVersion:()=>'1.0.0',getPath:()=>folder,quit:()=>quit++},
    ipcMain:{handle:(_,fn)=>invoke=fn},blocked:()=>busy,
    dialog:{showMessageBox:async()=>{busy=startUpload;return {response:answer};}},
    shell:{showItemInFolder:()=>reveals++}});
  boot();await invoke(event,'check');await invoke(event,'download');
  boot();assert.equal((await invoke(event,'check')).saved,true);
  assert.equal(downloads,1);assert.equal(reveals,0);
  busy=true;assert.ok((await invoke(event,'prepare')).error);assert.equal(reveals,0);
  busy=false;assert.ok((await invoke(event,'prepare')).deferred);
  answer=1;startUpload=true;assert.ok((await invoke(event,'prepare')).error);
  assert.equal(quit,0);
  busy=startUpload=false;await invoke(event,'prepare');assert.equal(quit,1);
});
