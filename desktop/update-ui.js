(()=>{
  const byId=id=>document.getElementById(id);
  const check=byId('checkUpdates'),save=byId('saveUpdate'),status=byId('updateStatus');
  const badge=byId('updateBadge'),notes=byId('updateNotes'),version=byId('updateVersion');
  const bar=byId('updateProgress'),cancel=byId('cancelUpdate'),reveal=byId('revealUpdate');
  const mb=n=>(n/1048576).toFixed(1)+' MB';
  const instructions='Save edits and finish board programming. Quit StarPanel from the tray, run the unsigned Setup file manually, then reopen StarPanel.';
  let busy=false;
  async function run(action){
    if(busy)return;
    busy=check.disabled=save.disabled=reveal.disabled=true;
    bar.hidden=cancel.hidden=action==='reveal';
    bar.removeAttribute('value');
    cancel.disabled=false;
    status.textContent={check:'Checking GitHub Releases…',download:'Starting download…',reveal:'Rechecking installer…'}[action];
    let polling=true;
    const timer=action==='download'?setInterval(async()=>{
      try{
        const {received,size}=await window.bridge.update('progress');
        if(!polling||!size)return;
        bar.max=size;bar.value=received;
        status.textContent=received===size?'Checking SHA-256…':mb(received)+' of '+mb(size)+' · '+Math.floor(100*received/size)+'%';
      }catch{/* The download result reports transport errors. */}
    },300):null;
    try{
      const result=await window.bridge.update(action);
      if(result.error||result.cancelled){
        if(result.invalid){reveal.hidden=true;save.hidden=false;}
        if(action==='download'||result.invalid)save.textContent='Retry download';
        status.textContent=result.error||'Cancelled. You can retry when ready.';
        return;
      }
      if(result.revealed){status.textContent='Folder opened. '+instructions;return;}
      if(action==='check'){
        badge.hidden=notes.hidden=!result.version;
        version.textContent='Installed '+result.current+(result.version?' → '+result.version+' · '+mb(result.size):'');
        byId('updateBody').textContent=result.notes||'No release notes supplied.';
        save.textContent='Download unsigned installer';
      }
      reveal.hidden=!result.saved;
      save.hidden=!result.version||result.saved;
      badge.textContent=result.saved?'Update ready':'Update available';
      status.textContent=result.saved?'Ready · SHA-256 matched. '+instructions:result.version?'Stable update available':'Up to date · Installed '+result.current;
    }catch{status.textContent='Update failed. Retry or restart StarPanel.';}
    finally{
      polling=false;clearInterval(timer);
      bar.hidden=cancel.hidden=true;
      busy=check.disabled=save.disabled=reveal.disabled=false;
    }
  }
  check.onclick=()=>run('check');
  save.onclick=()=>run('download');
  reveal.onclick=()=>run('reveal');
  cancel.onclick=async()=>{cancel.disabled=true;await window.bridge.update('cancel');};
  const background=()=>{if(badge.hidden&&save.hidden&&reveal.hidden&&!busy)run('check');};
  setTimeout(background,15000);
  setInterval(background,6*60*60*1000);
})();
