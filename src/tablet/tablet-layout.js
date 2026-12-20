import {SCREEN_GROUPS} from './display-model.js';
import {cleanGrid} from './grid-model.js';
// LAN HTTP may lack randomUUID. These local keys never authenticate a session.
export function localPreferenceId(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte=>byte.toString(16).padStart(2,'0')).join('');
}

export function instrumentOrder(domain, saved = []) {
  const ids = SCREEN_GROUPS.filter(g => g.domain === domain || g.domain === 'both').map(g => g.id);
  // Append newly introduced groups without losing an older tablet's saved order.
  return [...new Set([...(Array.isArray(saved) ? saved : []).filter(id => ids.includes(id)), ...ids])];
}

// Only local presentation preferences are persisted here, never commands or credentials.
export function instrumentPreferences(saved) {
  const defaults = {columns: '2', hidden: {ship: ['assists', 'performance'], foot: ['performance']}};
  const source = saved && typeof saved === 'object' ? saved : {};
  return {
    columns: ['1', '2', '3'].includes(source.columns) ? source.columns : defaults.columns,
    modeColumns: Object.fromEntries(['ship','foot'].map(domain=>[domain,['1','2','3'].includes(source.modeColumns?.[domain])?source.modeColumns[domain]:['1','2','3'].includes(source.columns)?source.columns:defaults.columns])),
    widgets: Object.fromEntries(['ship','foot'].map(domain=>[domain,widgetKeys(domain,source.widgets?.[domain])])),
    grid: Object.fromEntries(['ship','foot'].map(domain=>[domain,cleanGrid(source.grid?.[domain],instrumentOrder(domain))])),
    hidden: Object.fromEntries(['ship', 'foot'].map(domain => [domain,
      Array.isArray(source.hidden?.[domain])
        ? [...new Set(source.hidden[domain].filter(id => instrumentOrder(domain).includes(id)))]
        : [...defaults.hidden[domain]]])),
    order: Object.fromEntries(['ship', 'foot'].map(domain => [domain, instrumentOrder(domain, source.order?.[domain])]))
  };
}

export function moveInstrument(settings, domain, id, direction) {
  const next = instrumentPreferences(settings);
  if (!['ship', 'foot'].includes(domain) || ![-1, 1].includes(direction)) return next;
  const order = next.order[domain], from = order.indexOf(id), to = from + direction;
  if (from >= 0 && to >= 0 && to < order.length) {[order[from], order[to]] = [order[to], order[from]];next.grid[domain]={};}
  return next;
}

// Persist only allowlisted widget keys, never values, user-provided paths or commands.
export const widgets=[
  {id:'shield',domain:'ship',label:'Shield level',path:'vehicle.state.shields.level',type:'gauge'},
  {id:'gear',domain:'ship',label:'Landing gear',path:'vehicle.state.flight.state.gear',type:'annunciator'},
  {id:'radar',domain:'ship',label:'Radar altitude',path:'vehicle.state.flight.instruments.radar_altitude',unit:'m'},
  {id:'heart',domain:'foot',label:'Heart rate',path:'actor.vitals.heart_rate',unit:'bpm'},
  {id:'oxygen',domain:'foot',label:'Oxygen',path:'actor.vitals.oxygen.current',max:'actor.vitals.oxygen.max',type:'gauge'}
];
export function widgetKeys(domain,ids){
  return widgets.filter(w=>w.domain===domain&&Array.isArray(ids)&&ids.includes(w.id)).map(w=>w.id);
}
export function widgetReading(spec,snapshot){
  const get=path=>snapshot.fields.find(f=>f.path===path)?.value;
  const raw=get(spec.path),missing={text:'Unavailable'};
  if(snapshot.stale)return missing;
  if(spec.type==='annunciator'){
    const state=String(raw).replace(/^VEHICLE_COMPONENT_DEPLOYMENT_STATE_/,'');
    return ['DEPLOYED','RETRACTED','DEPLOYING','RETRACTING'].includes(state)?{text:state}:missing;
  }
  if(!Number.isFinite(raw)||Math.abs(raw)>=3.402823e38)return missing;
  if(spec.type!=='gauge')return {text:Math.round(raw)+' '+spec.unit};
  const max=spec.max?get(spec.max):1;
  if(!Number.isFinite(max)||max<=0||raw<0||raw>max)return missing;
  return {text:Math.round(raw/max*100)+'%',fraction:raw/max};
}

export const mfdPresets={
 flight:['Flight / landing','flight','fuel','systems','power'],
 scm:['SCM','flight','systems','power','navigation'],
 scan:['Scan','systems','flight','power'],
 quantum:['NAV / quantum','navigation','fuel','systems','power'],
 combat:['Combat / turret','power','systems','weapons'],
 mining:['Mining','systems','power','flight','fuel'],
 salvage:['Salvage','systems','flight','power','vitals'],
 engineer:['Engineering','power','systems','fuel','flight']
};
export function presetSettings(id){
 const preset=mfdPresets[id],settings=instrumentPreferences();
 if(!preset)return settings;
 const order=preset.slice(1);
 settings.order.ship=instrumentOrder('ship',order);
 settings.hidden.ship=settings.order.ship.filter(key=>!order.includes(key));
 settings.widgets.ship=({flight:['gear','radar'],scm:['shield'],scan:['radar'],combat:['shield'],mining:['shield']})[id]||[];
 return settings;
}
// Opt-in following never selects Combat from SCM, a weapon list or a generic seat.
export function suggestedMfd(snapshot){
 if(snapshot.stale||!snapshot.ship||!['pilot','crew','turret'].includes(snapshot.context))return null;
 const value=path=>snapshot.fields.find(f=>f.path===path)?.value;
 if(['QUANTUM_TRAVEL_STATE_ALIGNING','QUANTUM_TRAVEL_STATE_TRAVELING'].includes(value('vehicle.state.quantum_travel.state')))return 'quantum';
 const operator=value('actor.state.operator_mode');
 const explicit=({ACTOR_OPERATOR_MODE_MINING:'mining',ACTOR_OPERATOR_MODE_SALVAGE:'salvage',ACTOR_OPERATOR_MODE_SCANNING:'scan',ACTOR_OPERATOR_MODE_QUANTUM_NAVIGATION:'quantum'})[operator];
 if(explicit)return explicit;
 if(snapshot.context==='turret')return 'combat';
 if(operator&&!['ACTOR_OPERATOR_MODE_FLIGHT','ACTOR_OPERATOR_MODE_INACTIVE'].includes(operator))return null;
 const master=value('vehicle.state.master_mode.mode');
 if(master==='VEHICLE_MASTER_MODE_SCM')return 'scm';
 if(master==='VEHICLE_MASTER_MODE_NAVIGATION')return 'quantum';
 if(master&&master!=='VEHICLE_MASTER_MODE_STEALTH')return null;
 return snapshot.context==='crew'?'engineer':'flight';
}
export function mfdFollower(){
 let previous='',since=0;
 return (snapshot,now,enabled)=>{
   const next=enabled?suggestedMfd(snapshot):null;
   if(!next){previous='';return null;}
   const key=JSON.stringify([snapshot.session,snapshot.ship,snapshot.context,next]);
   if(previous!==key){previous=key;since=now;return null;}
   return now-since>=750?next:null;
 };
}
