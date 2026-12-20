import {localPreferenceId} from './tablet-layout.js';
import {layoutLibrary,saveLayout,applyLayout,renameLayout} from './named-layouts.js';
const selected={ship:'',foot:''},messages={ship:'',foot:''};
export function mountLayoutLibrary(root,domain,getSettings,onApply){
 const make=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 let profiles=[];try{profiles=layoutLibrary(JSON.parse(localStorage.getItem('spNamedLayouts')||'[]'));}catch{messages[domain]='Saved layouts could not be read. Current instruments are unchanged.';}
 const section=make('section');section.className='named-layouts';section.append(make('h3',`Saved ${domain==='ship'?'Ship':'Foot / EVA'} layouts`),make('p','Saved for this mode on this tablet. Select a layout, then Apply to use it.'));
 const select=make('select');select.id='namedLayoutSelect';select.setAttribute('aria-label',`Saved ${domain} instrument layout`);
 const name=make('input');name.id='namedLayoutName';name.type='text';name.maxLength=40;name.placeholder='e.g. Landing view';const label=make('label','Layout name ');label.append(name);
 const status=make('p',messages[domain]);status.id='namedLayoutStatus';status.setAttribute('role','status');
 const buttons=make('div');buttons.className='named-layout-buttons';section.append(select,label,buttons,status);root.append(section);
 const current=()=>profiles.find(p=>p.id===select.value&&p.domain===domain);
 function refresh(){select.replaceChildren();const empty=make('option','Choose a saved layout');empty.value='';select.append(empty);for(const p of profiles.filter(p=>p.domain===domain)){const option=make('option',p.name);option.value=p.id;select.append(option);}select.value=profiles.some(p=>p.domain===domain&&p.id===selected[domain])?selected[domain]:'';name.value=current()?.name||'';for(const button of buttons.querySelectorAll('[data-requires-selection]'))button.disabled=!current();}
 function store(next){localStorage.setItem('spNamedLayouts',JSON.stringify(next));profiles=next;}
 function action(id,text,requires,fn){const button=make('button',text);button.type='button';button.id=id;if(requires)button.dataset.requiresSelection='true';button.onclick=()=>{try{fn();}catch(error){messages[domain]=error.name==='QuotaExceededError'?'Browser storage is full. Delete an unused layout.':error.message;status.textContent=messages[domain];}};buttons.append(button);}
 function say(text){messages[domain]=text;status.textContent=text;}
 select.onchange=()=>{selected[domain]=select.value;refresh();say('Selection only. Choose Apply to use this layout.');};
 action('saveNamedLayout','Save new layout',false,()=>{const id=localPreferenceId();store(saveLayout(profiles,{id,name:name.value,domain},getSettings()));selected[domain]=id;refresh();say('Current mode saved as a new layout.');});
 action('applyNamedLayout','Apply selected',true,()=>{const profile=current();selected[domain]=profile.id;messages[domain]='Layout applied to this mode only.';onApply(applyLayout(getSettings(),profile,domain));document.getElementById('namedLayoutSelect').focus();});
 action('updateNamedLayout','Update selected from current',true,()=>{const profile=current();store(saveLayout(profiles,profile,getSettings()));refresh();say('Saved layout updated from current instruments. Other layouts unchanged.');});
 action('renameNamedLayout','Rename selected',true,()=>{store(renameLayout(profiles,current().id,name.value));refresh();say('Saved layout renamed. Current instruments unchanged.');});
 action('deleteNamedLayout','Delete selected',true,()=>{const id=current().id;store(profiles.filter(p=>p.id!==id));selected[domain]='';refresh();say('Saved layout deleted. Current instruments unchanged.');select.focus();});
 refresh();
}
