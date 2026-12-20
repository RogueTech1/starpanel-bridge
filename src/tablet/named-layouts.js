import {instrumentPreferences,instrumentOrder,widgetKeys} from './tablet-layout.js';
import {cleanGrid} from './grid-model.js';
const nameOf=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,40):'';
const validDomain=domain=>['ship','foot'].includes(domain);

// Profiles contain presentation only, never live craft identity or API actions.
export function layoutLibrary(saved){
 if(!Array.isArray(saved))return[];const ids=new Set(),names=new Set(),out=[];
 for(const entry of saved){
  if(out.length===12)break;const name=nameOf(entry?.name),key=entry?.domain+':'+name.toLowerCase();
  if(!entry||!validDomain(entry.domain)||typeof entry.id!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(entry.id)||!name||ids.has(entry.id)||names.has(key))continue;
  const domain=entry.domain,defaults=instrumentPreferences(),columns=['1','2','3'].includes(entry.columns)?entry.columns:'2';
  out.push({id:entry.id,name,domain,columns,widgets:widgetKeys(domain,entry.widgets),order:instrumentOrder(domain,entry.order),hidden:Array.isArray(entry.hidden)?[...new Set(entry.hidden.filter(id=>instrumentOrder(domain).includes(id)))]:defaults.hidden[domain],grid:cleanGrid(entry.grid,instrumentOrder(domain))});ids.add(entry.id);names.add(key);
 }return out;
}
export function saveLayout(library,{id,name,domain},settings){
 const next=layoutLibrary(library),title=nameOf(name),existing=next.find(p=>p.id===id);
 if(!validDomain(domain)||typeof id!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(id)||!title)throw Error('Enter a layout name (1–40 characters).');
 if(existing&&existing.domain!==domain)throw Error('Choose a layout from the current mode.');
 if(next.some(p=>p.id!==id&&p.domain===domain&&p.name.toLowerCase()===title.toLowerCase()))throw Error('That name is already used in this mode.');
 if(!existing&&next.length>=12)throw Error('Twelve layouts already saved. Delete one first.');
 const prefs=instrumentPreferences(settings),profile={id,name:title,domain,widgets:prefs.widgets[domain],columns:prefs.modeColumns[domain],order:[...prefs.order[domain]],hidden:[...prefs.hidden[domain]],grid:structuredClone(prefs.grid[domain])};
 return existing?next.map(p=>p.id===id?profile:p):[...next,profile];
}
export function applyLayout(settings,profile,domain){
 const next=instrumentPreferences(settings),valid=layoutLibrary([profile])[0];
 if(!valid||valid.domain!==domain)return next;
 next.widgets[domain]=valid.widgets;next.order[domain]=[...valid.order];next.hidden[domain]=[...valid.hidden];next.modeColumns[domain]=valid.columns;next.grid[domain]=structuredClone(valid.grid);return next;
}
export function renameLayout(library,id,name){
 const next=layoutLibrary(library),profile=next.find(p=>p.id===id);if(!profile)throw Error('Choose a saved layout first.');
 return saveLayout(next,{id,name,domain:profile.domain},applyLayout(instrumentPreferences(),profile,profile.domain));
}
