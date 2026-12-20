(()=>{
  const byId=id=>document.getElementById(id);
  const check=byId('checkUpdates'),save=byId('saveUpdate'),status=byId('updateStatus');
  const badge=byId('updateBadge'),notes=byId('updateNotes');
  async function run(action){
    if(check.disabled)return;
    check.disabled=save.disabled=true;
    status.textContent=action==='check'?'Checking GitHub Releases…':'Downloading and checking SHA-256…';
    try{
      const result=await window.bridge.update(action);
      if(result.error){
        if(action==='check')badge.hidden=save.hidden=notes.hidden=true;
        status.textContent=result.error;
        return;
      }
      if(result.saved){
        save.hidden=true;
        status.textContent='SHA-256 matched. Find the unsigned installer in Downloads. Quit StarPanel from the tray before running Setup. Keep Windows security checks enabled.';
        return;
      }
      badge.hidden=save.hidden=notes.hidden=!result.version;
      byId('updateBody').textContent=result.notes||'No release notes supplied.';
      status.textContent=result.version?'Version '+result.version+' available · Installed '+result.current:'Up to date · Installed '+result.current;
    }catch{status.textContent='Update check failed. Retry or restart StarPanel.';}
    finally{check.disabled=save.disabled=false;}
  }
  check.onclick=()=>run('check');
  save.onclick=()=>run('download');
  const background=()=>{if(save.hidden&&!check.disabled)run('check');};
  setTimeout(background,15000);
  setInterval(background,6*60*60*1000);
})();
