import {parseReplay,replayAt} from '/replay-timeline.mjs';
// Standalone read-only surface: only the public synthetic fixture is fetched.
// Imports, playback and exports never use live telemetry or game-action routes.
const $=id=>document.getElementById(id),make=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
let rows=[],source='',position=0,playing=false,lastTick=0,library=[];
const labels={gear:'Landing gear',vtol:'VTOL',is_landed:'Landed',speed:'Ship speed (m/s)',altitude:'Altitude (m)',radar_altitude:'Radar altitude (m)',vertical_speed_indicator:'Vertical speed (m/s)',hydrogen_fuel:'Hydrogen fuel (fraction)'};
try{const saved=JSON.parse(localStorage.getItem('spReplayLibrary')||'[]');if(Array.isArray(saved))library=saved.slice(0,3).map(entry=>({rows:parseReplay(JSON.stringify(entry.rows))}));}catch{$('replayError').textContent='Saved logbook could not be read. Open a recording again.';}
function pause(){playing=false;$('playReplay').textContent='Play';}
function load(next,label){pause();rows=next;source=label;position=0;$('replayError').textContent='';$('replaySeek').max=String(rows.at(-1).offset_ms);for(const id of ['playReplay','restartReplay','replaySeek','saveReplay','exportReplay'])$(id).disabled=false;render();$('replaySource').tabIndex=-1;$('replaySource').focus();$('replaySource').scrollIntoView({block:'start'});}
function render(){if(!rows.length)return;const view=replayAt(rows,position),duration=rows.at(-1).offset_ms;
 $('replaySource').textContent=source+' · READ-ONLY REPLAY';const status=view.stale?'Replay signal gap · readings unavailable.':'Recorded readings · not live game state.';if($('replayStatus').textContent!==status)$('replayStatus').textContent=status;$('replaySeek').value=String(Math.round(position));$('replayTime').textContent=`${(position/1000).toFixed(2)} / ${(duration/1000).toFixed(2)} seconds`;
 // Source rows have already passed the recording allowlist. Never carry an event into a live view.
 const card=$('lastEvent');
 let index=view.index;
 while(index>=0&&!rows[index].frame)index--;
 card.hidden=index<0;
 if(index>=0){
   const row=rows[index],recorded=replayAt(rows,row.offset_ms);
   const summary=recorded.fields.filter(f=>f.value!==null).slice(0,3).map(f=>
     (labels[f.path.split('.').at(-1)]||f.path.split('.').at(-1))+' · '+String(f.value).replace('VEHICLE_COMPONENT_DEPLOYMENT_STATE_',''));
   card.replaceChildren(make('small','LAST RECORDED FRAME · REPLAY ONLY · '+(row.offset_ms/1000).toFixed(2)+' s'),make('p',summary.join(' / ')||'Readings unavailable'));
 }
 const readings=$('replayReadings');readings.replaceChildren();for(const field of view.fields.filter(f=>f.value!==null)){const card=make('article'),label=labels[field.path.split('.').at(-1)]||field.path.replace('vehicle.state.flight.','').replace('actor.vitals.','').replaceAll('_',' ');card.append(make('small',label),make('strong',String(field.value).replace('VEHICLE_COMPONENT_DEPLOYMENT_STATE_','')));readings.append(card);}if(!readings.childElementCount)readings.append(make('p','No allowlisted readings at this position.'));
 const events=$('replayEvents');events.replaceChildren();const start=Math.max(0,view.index-4),slice=rows.slice(start,start+10);for(const [i,row]of slice.entries()){const item=make('li'),button=make('button',`${(row.offset_ms/1000).toFixed(2)} s · ${row.disconnect?'Disconnect':row.frame?'Frame':'Freshness checkpoint'}`);button.type='button';if(start+i===view.index)button.setAttribute('aria-current','step');button.onclick=()=>{pause();position=row.offset_ms;render();};item.append(button);events.append(item);}
}
function renderLibrary(){const root=$('replayLibrary');root.replaceChildren();if(!library.length)root.append(make('li','No saved recordings.'));library.forEach((entry,index)=>{const item=make('li'),open=make('button',`Open saved replay ${index+1} · ${entry.rows.length} records`),remove=make('button','Delete');open.onclick=()=>load(entry.rows,'Saved sanitized recording');remove.setAttribute('aria-label',`Delete saved replay ${index+1}`);remove.onclick=()=>{const next=library.filter((_,i)=>i!==index);if(store(next)){library=next;renderLibrary();$('saveReplay').focus();}};item.append(open,remove);root.append(item);});}
function store(next){try{const text=JSON.stringify(next);if(new TextEncoder().encode(text).length>2*1024*1024)throw Error();localStorage.setItem('spReplayLibrary',text);return true;}catch{$('replayError').textContent='Cannot save logbook: browser storage unavailable or 2 MB limit exceeded. Delete a saved replay or use a smaller recording.';return false;}}
$('saveReplay').onclick=()=>{if(library.length>=3){$('replayError').textContent='Three recordings already saved. Delete one before saving another.';return;}const next=[...library,{rows:parseReplay(JSON.stringify(rows))}];if(store(next)){library=next;renderLibrary();$('replayError').textContent='';}};
$('exportReplay').onclick=()=>{const blob=new Blob([parseReplay(JSON.stringify(rows)).map(row=>JSON.stringify(row)).join('\n')+'\n'],{type:'application/x-ndjson'}),url=URL.createObjectURL(blob),link=make('a');link.href=url;link.download='starpanel-sanitized-replay.ndjson';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('loadExample').onclick=async()=>{try{const response=await fetch('/replay-fixture',{cache:'no-store'});if(!response.ok)throw Error('Bundled example unavailable.');load(parseReplay(await response.text()),'SYNTHETIC gear-cycle example');}catch(error){pause();$('replayError').textContent=error.message;}};
$('replayFile').onchange=async()=>{try{const file=$('replayFile').files[0];if(!file)return;if(file.size>2*1024*1024)throw Error('Choose a recording smaller than 2 MB.');load(parseReplay(await file.text()),'Imported sanitized recording');}catch(error){pause();$('replayError').textContent=error.message;}finally{$('replayFile').value='';}};
$('playReplay').onclick=()=>{if(playing){pause();return;}if(position>=rows.at(-1).offset_ms)position=0;playing=true;lastTick=performance.now();$('playReplay').textContent='Pause';};
$('restartReplay').onclick=()=>{pause();position=0;render();};$('replaySeek').oninput=()=>{pause();position=Number($('replaySeek').value);render();};
setInterval(()=>{if(!playing)return;const now=performance.now();position=Math.min(rows.at(-1).offset_ms,position+now-lastTick);lastTick=now;if(position>=rows.at(-1).offset_ms)pause();render();},100);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});renderLibrary();
