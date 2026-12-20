(()=>{
  const byId=id=>document.getElementById(id);
  const check=byId('checkUpdates'),save=byId('saveUpdate'),status=byId('updateStatus');
  const badge=byId('updateBadge'),notes=byId('updateNotes'),version=byId('updateVersion');
  const bar=byId('updateProgress'),cancel=byId('cancelUpdate'),reveal=byId('revealUpdate');
  const mb=n=>(n/1048576).toFixed(1)+' MB';
  const instructions='Save edits and finish board programming. Prepare to restart shows Setup in Explorer. Quit when ready, then open Setup yourself. Interactive 0.17.5 Setup reopens StarPanel.';
  const finish=byId('finishUpdate'),later=byId('laterUpdate'),automatic=byId('stageUpdates');
  automatic.checked=localStorage.getItem('spStageUpdates')==='yes';
  automatic.onchange=()=>localStorage.setItem('spStageUpdates',automatic.checked?'yes':'no');
  const defer=()=>{status.textContent='Later · Update ready. Keep working and return here when convenient.';};
  later.onclick=defer;
  finish.onclick=()=>run('prepare');
  let busy=false;
  async function run(action){
    if(busy)return;
    busy=check.disabled=save.disabled=finish.disabled=later.disabled=reveal.disabled=true;
    bar.hidden=cancel.hidden=['reveal','prepare'].includes(action);
    bar.removeAttribute('value');
    cancel.disabled=false;
    status.textContent={check:'Checking GitHub Releases…',download:'Starting download…',prepare:'Rechecking installer…',reveal:'Rechecking installer…'}[action];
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
        if(result.invalid){finish.hidden=later.hidden=reveal.hidden=true;save.hidden=false;}
        if(action==='download'||result.invalid)save.textContent='Retry download';
        status.textContent=result.error||'Cancelled. You can retry when ready.';
        return;
      }
      if(result.deferred){defer();return;}
      if(result.revealed){status.textContent='Folder opened. '+instructions;return;}
      if(action==='check'){
        badge.hidden=notes.hidden=!result.version;
        version.textContent='Installed '+result.current+(result.version?' → '+result.version+' · '+mb(result.size):'');
        byId('updateBody').textContent=result.notes||'No release notes supplied.';
        save.textContent='Download unsigned installer';
      }
      finish.hidden=later.hidden=reveal.hidden=!result.saved;
      save.hidden=!result.version||result.saved;
      badge.textContent=result.saved?'Update ready':'Update available';
      status.textContent=result.saved?'Ready · SHA-256 matched. '+instructions:result.version?'Stable update available':'Up to date · Installed '+result.current;
    }catch{status.textContent='Update failed. Retry or restart StarPanel.';}
    finally{
      polling=false;clearInterval(timer);
      bar.hidden=cancel.hidden=true;
      busy=check.disabled=save.disabled=finish.disabled=later.disabled=reveal.disabled=false;
    }
  }
  check.onclick=()=>run('check');
  save.onclick=()=>run('download');
  reveal.onclick=()=>run('reveal');
  cancel.onclick=async()=>{cancel.disabled=true;await window.bridge.update('cancel');};
  const background=async()=>{
    if(!badge.hidden||busy)return;
    await run('check');
    if(automatic.checked&&!save.hidden&&!busy)await run('download');
  };
  setTimeout(background,15000);
  setInterval(background,6*60*60*1000);
})();
