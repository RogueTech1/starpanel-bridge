import {gridLayout,placeCard} from './grid-model.js';
export function createGridEditor({root,toolbar,getSaved,getColumns,onSave,onReset}){
 let editing=false,layout={},lastMode='',pointer=null;
 const button=document.createElement('button');button.type='button';button.className='edit-layout';button.textContent='Edit Layout';button.setAttribute('aria-pressed','false');
 const reset=document.createElement('button');reset.type='button';reset.textContent='Reset positions';reset.hidden=true;
 const help=document.createElement('p');help.className='grid-editor-help';help.id=root.id+'-edit-help';help.textContent='Drag a title to move; drag its corner to resize. Keyboard: focus Move or Resize, then arrow keys. Esc cancels a drag. Changes save locally.';help.hidden=true;
 const status=document.createElement('span');status.className='grid-editor-status';status.setAttribute('role','status');toolbar.append(button,reset,status,help);
 function setEditing(value){editing=value;root.classList.toggle('editing-layout',value);button.textContent=value?'Done editing':'Edit Layout';button.setAttribute('aria-pressed',String(value));reset.hidden=help.hidden=!value;for(const control of root.querySelectorAll('.grid-move,.grid-resize'))control.hidden=!value;}
 button.onclick=()=>setEditing(!editing);reset.onclick=()=>{onReset();status.textContent='Current mode positions reset. Saved profiles unchanged.';};
 function apply(){const active=document.activeElement;for(const [id,rect]of Object.entries(layout)){const card=[...root.children].find(n=>n.dataset.gridCard===id);if(card){card.style.gridColumn=`${rect.x+1} / span ${rect.w}`;card.style.gridRow=`${rect.y+1} / span ${rect.h}`;card.dataset.gridSize=`${rect.w} × ${rect.h}`;}}
  if(!pointer){const nodes=[...root.children].filter(n=>layout[n.dataset.gridCard]);nodes.sort((a,b)=>{const aa=layout[a.dataset.gridCard],bb=layout[b.dataset.gridCard];return aa.y-bb.y||aa.x-bb.x;});for(const node of nodes)root.append(node);if(active?.isConnected&&root.contains(active))active.focus({preventScroll:true});}
 }
 function commit(id,wanted){try{layout=placeCard(layout,id,wanted);apply();onSave(layout);status.textContent=`Layout saved. ${id}: column ${layout[id].x+1}, row ${layout[id].y+1}, size ${layout[id].w} by ${layout[id].h}.`;}catch(error){status.textContent=error.message;}}
 function controls(card,id){if(card.querySelector('.grid-move'))return;const title=card.querySelector('h2'),header=document.createElement('div');header.className='module-heading';if(title){title.before(header);header.append(title);}else card.prepend(header);
  for(const kind of ['move','resize']){const control=document.createElement('button');control.type='button';control.className='grid-'+kind;control.textContent=kind==='move'?'↔ Move':'↘ Resize';control.setAttribute('aria-label',`${kind==='move'?'Move':'Resize'} ${title?.textContent||id}`);control.setAttribute('aria-describedby',help.id);control.hidden=!editing;(kind==='move'?header:card).append(control);
   control.onkeydown=event=>{const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];if(event.key==='Escape'&&pointer){layout=pointer.before;pointer=null;apply();status.textContent='Drag canceled.';return;}if(!editing||!step)return;event.preventDefault();const rect={...layout[id]};if(kind==='move'){rect.x+=step[0];rect.y+=step[1];}else{rect.w+=step[0];rect.h+=step[1];}commit(id,rect);};
   control.onpointerdown=event=>{if(!editing||event.button!==0)return;event.preventDefault();control.focus({preventScroll:true});control.setPointerCapture(event.pointerId);pointer={id,kind,x:event.clientX,y:event.clientY,rect:{...layout[id]},before:structuredClone(layout)};};
   if(kind==='move')header.onpointerdown=event=>{if(event.target===header||event.target===title)control.onpointerdown(event);};
   control.onpointermove=event=>{if(!pointer||pointer.id!==id)return;const dx=Math.round((event.clientX-pointer.x)/((root.clientWidth+12)/12)),dy=Math.round((event.clientY-pointer.y)/44),rect={...pointer.rect};if(kind==='move'){rect.x+=dx;rect.y+=dy;}else{rect.w+=dx;rect.h+=dy;}try{layout=placeCard(pointer.before,id,rect);apply();}catch{}};
   control.onpointerup=()=>{if(!pointer)return;pointer=null;apply();onSave(layout);status.textContent='Layout saved.';};control.onpointercancel=()=>{if(pointer){layout=pointer.before;pointer=null;apply();}};
  }
 }
 return{stop(){setEditing(false);},sync(mode,ids){if(mode!==lastMode){setEditing(false);lastMode=mode;}layout=gridLayout(ids,getSaved(),getColumns());root.classList.add('instrument-canvas');for(const card of root.children)if(ids.includes(card.dataset.gridCard))controls(card,card.dataset.gridCard);apply();},get editing(){return editing;}};
}
