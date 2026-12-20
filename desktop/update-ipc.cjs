const updates=require('./updates.cjs');
const path=require('node:path');
const fs=require('node:fs/promises');

module.exports=function registerUpdates({app,ipcMain,win,shell,dialog,smoke,blocked=()=>false}){
  const current=app.getVersion();
  let candidate,ready,controller,received=0,checks=0;
  // Offline UI acceptance never touches GitHub, Explorer or a real installer.
  const sample=Buffer.from('Synthetic update UI test only');
  const fixture=async(url,{signal})=>{
    if(url.startsWith('https://api.github.com/')){
      const name='StarPanel-Bridge-Setup-99.0.0.exe';
      return Response.json(++checks===1?[]:[{tag_name:'v99.0.0',draft:false,prerelease:false,body:'Offline fixture',
        assets:[{name,size:sample.length,state:'uploaded',digest:'sha256:'+require('node:crypto').createHash('sha256').update(sample).digest('hex'),
          browser_download_url:'https://github.com/RogueTech1/starpanel-bridge/releases/download/v99.0.0/'+name}]}]);
    }
    await require('node:timers/promises').setTimeout(450,null,{signal});
    return new Response(sample);
  };
  const transport=smoke?fixture:fetch;
  const stage=path.join(app.getPath('userData'),'updates');
  ipcMain.handle('desktop-update',async(event,action)=>{
    if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)throw Error('Desktop only');
    if(action==='progress')return {received,size:candidate?.size};
    if(action==='cancel'){controller?.abort();return {};}
    if(controller)return {error:'Update already in progress.'};
    controller=new AbortController();
    const signal=ms=>AbortSignal.any([controller.signal,AbortSignal.timeout(ms)]);
    try{
      if(action==='check'){
        const next=await updates.check(current,transport,signal(15000));
        if(next?.digest!==candidate?.digest||next?.version!==candidate?.version)ready=null;
        candidate=next;
        // Recover a known release only after a fresh GitHub check. Never trust a saved path.
        if(candidate&&!ready&&!smoke){
          const entries=await fs.readdir(stage,{withFileTypes:true}).catch(()=>[]);
          for(const entry of entries){
            if(!entry.isDirectory()||!/^StarPanel-[a-zA-Z0-9]{6}$/.test(entry.name))continue;
            const file=path.join(stage,entry.name,candidate.name);
            try{await updates.verifyFile(file,candidate);ready=file;break;}catch{/* Missing or changed copy. */}
          }
        }
        return {current,version:candidate?.version,notes:candidate?.notes,size:candidate?.size,saved:!!ready};
      }
      if(blocked())return {error:'Finish programming the board before continuing.'};
      if(action==='download'&&candidate){
        received=0;
        if(!ready){
          await fs.mkdir(stage,{recursive:true});
          ready=await updates.download(candidate,stage,transport,signal(180000),n=>{received=n;});
        }
        if(smoke){
          await updates.verifyFile(ready,candidate);
          await fs.unlink(ready);
          await fs.rmdir(path.dirname(ready));
        }
        return {saved:true,version:candidate.version};
      }
      // The renderer cannot choose a file or execute it. Only a native confirmation can quit.
      if(['reveal','prepare'].includes(action)&&ready&&!smoke){
        try{await updates.verifyFile(ready,candidate);}
        catch{ready=null;return {invalid:true,error:'Staged file missing or changed. Download again.'};}
        if(blocked())return {error:'Finish programming the board first.'};
        shell.showItemInFolder(ready);
        if(action==='prepare'){
          const answer=await dialog.showMessageBox(win,{
            type:'question',buttons:['Later','Quit StarPanel'],defaultId:0,cancelId:0,
            title:'Finish update',message:'Ready to close StarPanel?',
            detail:'Make sure the installer is visible in Explorer and your edits are saved. Quitting disconnects panels. Open '+candidate.name+' yourself after StarPanel exits. Setup is unsigned. Keep Windows protections enabled. Interactive Setup will reopen StarPanel.'
          });
          if(answer.response!==1)return {deferred:true};
          if(blocked())return {error:'Finish programming the board first.'};
          app.quit();
        }
        return {revealed:true};
      }
      return {error:'Check for updates first.'};
    }catch(error){
      if(controller.signal.aborted)return {cancelled:true};
      if(error.name==='TimeoutError')return {error:'GitHub timed out. Check your connection and retry.'};
      if(error.code)return {error:'Check free space and permissions in the app data folder, then retry.'};
      return {error:/^(GitHub returned|Untrusted|Installer |Missing or untrusted|Invalid GitHub)/.test(error.message)?error.message:'Unable to reach GitHub. Check your connection and retry.'};
    }finally{controller=null;}
  });
};
