const updates=require('./updates.cjs');

module.exports=function registerUpdates({app,ipcMain,win,shell,smoke}){
  const current=app.getVersion();
  let candidate,busy=false;
  ipcMain.handle('desktop-update',async(event,action)=>{
    if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)throw Error('Desktop only');
    if(busy)return {error:'Update already in progress.'};
    busy=true;
    try{
      if(action==='check'){
        candidate=null;
        // Installed smoke is offline and must never retrieve or launch an installer.
        candidate=await updates.check(current,smoke?async()=>Response.json([]):fetch);
        return {current,version:candidate?.version,notes:candidate?.notes};
      }
      if(action==='download'&&candidate&&!smoke){
        const file=await updates.download(candidate,app.getPath('downloads'));
        shell.showItemInFolder(file);
        return {saved:true};
      }
      return {error:'Check for updates first.'};
    }catch(error){
      if(error.name==='TimeoutError')return {error:'GitHub timed out. Check your connection and retry.'};
      if(error.code)return {error:'Check free space and permissions in Downloads, then retry.'};
      return {error:/^(GitHub returned|Untrusted|Installer |Missing or untrusted|Invalid GitHub)/.test(error.message)?error.message:'Unable to reach GitHub. Check your connection and retry.'};
    }finally{busy=false;}
  });
};
