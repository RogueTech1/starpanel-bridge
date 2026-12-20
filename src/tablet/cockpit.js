// Original cockpit presentation model. Actions always intersect the live API inventory.
const panels=[
 {id:'landing',title:'Landing & flight',icon:'landing',names:['v_toggle_landing_system','v_vtol_toggle','v_atc_request','v_toggle_docking_request','v_transform_cycle','v_lights'],fields:/flight\.(state|instruments\.(speed|altitude|radar_altitude|vertical_speed_indicator))|master_mode/},
 {id:'assists',title:'Flight assists',icon:'flight',match:/ifcs|flight_advanced_hud|flight_light/,fields:/flight\.settings/},
 {id:'power',title:'Power & shields',icon:'power',match:/power|shield|capacitor/,fields:/vehicle\.state\.(power|shields|health)/},
 {id:'systems',title:'Ship systems',icon:'systems',names:['v_power_toggle','v_power_toggle_weapons','v_power_toggle_thrusters','v_power_toggle_shields','v_flightready','v_master_mode_cycle','v_toggle_qdrive_engagement'],fields:/vehicle\.state\.(power|shields|health|lights_enabled|master_mode)/},
 {id:'navigation',title:'Quantum & navigation',icon:'navigation',match:/quantum|qdrive|master_mode|starmap/,fields:/quantum_travel|flight\.instruments\.(hydrogen_fuel|quantum_fuel)|master_mode/},
 {id:'refuel',title:'Refueling & docking',icon:'fuel',order:['v_set_refuel_mode','v_set_flight_mode','v_toggle_docking_request','v_target_hail','v_atc_request','v_lights'],match:/refuel|fuel_(?:boom|nozzle)|v_set_flight_mode\b|v_toggle_docking_request\b|v_target_hail\b|v_atc_request\b|v_lights\b/,fields:/^vehicle\.state\.flight\.instruments\.(hydrogen_fuel|quantum_fuel)$|^actor\.state\.(operator_mode|crew_role|seat_name)$/},
 {id:'modes',title:'Operator modes',icon:'systems',match:/operator_mode|v_set_.*_mode\b/,fields:/actor\.state\.(operator_mode|crew_role|seat_name)|master_mode/},
 {id:'gunnery',title:'Gunnery & targeting',icon:'target',match:/weapon|target|turret|gimbal|countermeasure|decoy|noise/,fields:/^(weapons|turret|derived)\.|vehicle\.state\.(shields|health)/},
 {id:'mining',title:'Mining operations',icon:'mining',match:/mining|mine|consumable|jettison/,fields:/mining|scan/},
 {id:'salvage',title:'Salvage & tractor',icon:'salvage',match:/salvage|tractor/,fields:/salvage|tractor/},
 {id:'scanning',title:'Radar & scanning',icon:'scan',match:/scan|radar|ping|target_hail/,fields:/scan|radar|quantum_travel\.destination/},
 {id:'crew',title:'Doors & crew',icon:'crew',match:/door|portlock|all_ports|docking|remote_turret|seat|emergency_exit|eject/,fields:/doors|actor\.state\.(crew_role|seat_name)|lights_enabled/},
 {id:'personal',title:'Personal equipment',icon:'personal',domain:'foot',names:['mobiglas','pc_pit_inventory','v_starmap','toggle_flashlight','toggleEquipHelmet','visor_wipe'],fields:/^actor\.state\.(locomotion|crime_stat)|^actor\.environment/},
 {id:'suit',title:'Suit & environment',icon:'personal',domain:'foot',names:['toggleEquipHelmet','visor_wipe','toggle_flashlight'],fields:/^actor\.(vitals|environment)/},
 {id:'emotes',title:'Emotes & communication',icon:'communication',domain:'foot',match:/emote|foip|communication|chat/,fields:/^actor\.state\.locomotion/},
 {id:'all',title:'All cockpit controls',icon:'systems',match:/^v_|^tractor_beam_vehicle_|spaceship_|seat_general|lights_controller/,fields:/vehicle\.state\.(power|master_mode)|actor\.state\.(crew_role|seat_name)/},
 {id:'emergency',title:'Emergency systems',icon:'warning',match:/self_destruct|eject|emergency_exit|jettison/,fields:/annunciators|health|shields/}
];
function actionOrder(panel,action){const index=(panel.order||panel.names||[]).indexOf(action.name);return index<0?999:index;}
export function availablePanels(snapshot){return panels.filter(panel=>['on-foot','eva'].includes(snapshot.context)?panel.domain==='foot':panel.domain!=='foot').map(panel=>({...panel,actions:(snapshot.actions||[]).filter(a=>panel.names?panel.names.includes(a.name):panel.match.test(a.name+' '+a.category)).sort((a,b)=>panel.names||panel.order?actionOrder(panel,a)-actionOrder(panel,b)||a.name.localeCompare(b.name):a.name.localeCompare(b.name)),readouts:(snapshot.fields||[]).filter(f=>f.value!==null&&f.value!==undefined&&panel.fields.test(f.path))})).filter(panel=>panel.actions.length||panel.readouts.length);}
export function automaticBanks(snapshot){if(['on-foot','eva'].includes(snapshot.context))return['personal','suit'];return({flight:['landing','systems'],combat:['gunnery','power'],turret:['gunnery','crew'],mining:['mining','scanning'],salvage:['salvage','crew'],scanning:['scanning','navigation'],quantum:['navigation','systems'],refuel:['refuel','systems'],hauling:['crew','navigation'],crew:['crew','systems']})[snapshot.operation]||['landing','systems'];}
const exact={v_set_refuel_mode:['actor.state.operator_mode','Enter refueling','fuel','REFUEL'],v_set_flight_mode:['actor.state.operator_mode','Return to flight','flight','FLIGHT'],v_toggle_landing_system:['vehicle.state.flight.state.gear','Landing gear','landing'],v_deploy_landing_system:['vehicle.state.flight.state.gear','Deploy gear','landing','DEPLOYED'],v_retract_landing_system:['vehicle.state.flight.state.gear','Retract gear','landing','RETRACTED'],v_lights:['vehicle.state.lights_enabled','Exterior lights','light'],v_lights_on:['vehicle.state.lights_enabled','Lights on','light',true],v_lights_off:['vehicle.state.lights_enabled','Lights off','light',false],v_master_mode_cycle:['vehicle.state.master_mode.mode','SCM / NAV','navigation'],v_master_mode_set_nav:['vehicle.state.master_mode.mode','Select NAV','navigation','NAV'],v_master_mode_set_scm:['vehicle.state.master_mode.mode','Select SCM','navigation','SCM'],v_toggle_qdrive_engagement:['vehicle.state.quantum_travel.state','Engage quantum','navigation'],v_open_all_doors:['vehicle.state.doors.open_state','Open doors','crew','OPENED'],v_close_all_doors:['vehicle.state.doors.open_state','Close doors','crew','CLOSED'],v_toggle_all_doors:['vehicle.state.doors.open_state','Doors','crew'],v_lock_all_doors:['vehicle.state.doors.lock_state','Lock doors','crew','LOCKED'],v_unlock_all_doors:['vehicle.state.doors.lock_state','Unlock doors','crew','UNLOCKED'],v_toggle_all_doorlocks:['vehicle.state.doors.lock_state','Door locks','crew']};
const compact={v_flightready:['Flight ready','power'],v_power_toggle:['Main power','power'],v_atc_request:['Request ATC','communication'],v_atc_loading_area_request:['Loading area','crew'],v_toggle_docking_request:['Docking request','landing'],v_starmap:['Star map','navigation'],mobiglas:['mobiGlas','personal'],pc_pit_inventory:['Inventory','personal'],toggle_flashlight:['Flashlight','light'],toggleEquipHelmet:['Equip helmet','personal'],visor_wipe:['Wipe visor','personal'],v_invoke_ping:['Radar ping','scan']};
export function controlPresentation(action,fields){let spec=exact[action.name],match;if(!spec&&(match=action.name.match(/^v_vtol_(on|off|toggle)$/)))spec=['vehicle.state.flight.state.vtol','VTOL'+(match[1]==='toggle'?'':' '+match[1]),'landing',match[1]==='toggle'?undefined:match[1]==='on'?'DEPLOYED':'RETRACTED'];if(!spec&&(match=action.name.match(/^v_power_(?:toggle|set)_(weapons|thrusters|shields)(?:_(on|off))?$/)))spec=['vehicle.state.power.'+({weapons:'weapons',thrusters:'engines',shields:'shield_generators'})[match[1]],match[1][0].toUpperCase()+match[1].slice(1)+(match[2]?' '+match[2]:''),'power',match[2]?match[2]==='on':undefined];if(!spec&&(match=action.name.match(/^v_ifcs_(.+)_(on|off|toggle)$/))){const key=({gsafe:'g_safe',vector_decoupling:'coupled'})[match[1]]||match[1];if(match[1]!=='vector_decoupling')spec=['vehicle.state.flight.settings.ifcs_'+key+'.active',action.label.replace(/^Toggle /,''),'flight',match[2]==='toggle'?undefined:match[2]==='on'];}
const feedback=spec?(fields.find(f=>f.path===spec[0]&&f.value!==null&&f.value!==undefined)??null):null;let active=false;if(feedback){const actual=typeof feedback.value==='boolean'?feedback.value:String(feedback.value).split('_').at(-1);active=spec[3]===undefined?(actual===true||['DEPLOYED','OPENED','LOCKED'].includes(actual)):actual===spec[3];}return{label:spec?.[1]||compact[action.name]?.[0]||action.label,icon:spec?.[2]||compact[action.name]?.[1]||(/emote/.test(action.name)?'personal':/mining/.test(action.name)?'mining':/salvage|tractor/.test(action.name)?'salvage':/weapon/.test(action.name)?'target':'systems'),feedback,active};}
export function gaugeFraction(field,fields){if(typeof field.value!=='number'||!Number.isFinite(field.value))return null;const maximum=fields.find(f=>f.path===field.path.replace(/\.current$/,'.max'))?.value;if(/^actor\.vitals\.(health|oxygen|hunger|thirst)\.current$/.test(field.path)&&typeof maximum==='number'&&Number.isFinite(maximum)&&maximum>0)return Math.max(0,Math.min(1,field.value/maximum));if(/^(vehicle\.state\.(shields\.level|health|flight\.instruments\.(hydrogen_fuel|quantum_fuel))|derived\.weapon_ready_fraction)$/.test(field.path)&&field.value>=0&&field.value<=1)return field.value;return null;}
export function locationText(value){if(!Array.isArray(value))return typeof value==='string'?value:'';return value.map(item=>typeof item==='string'?item:item?.display_name||item?.name||'').filter(Boolean).join(' / ');}

// Presentation only. Last-known readings never enter the live fields or action list.
export function signalView(snapshot,previous=null){
  const live=!snapshot.stale;
  const same=previous && previous.session===snapshot.session && previous.demo===snapshot.demo;
  const status=live?'LIVE':snapshot.age==null?'OFFLINE':'STALE';
  const keys=['vehicle.state.flight.instruments.speed','vehicle.state.flight.instruments.altitude','actor.vitals.heart_rate'];
  const labels=['Speed','Altitude','Heart rate'],units=['m/s','m','bpm'];
  const readings=live?keys.flatMap((key,i)=>{
    const value=snapshot.fields.find(f=>f.path===key)?.value;
    return Number.isFinite(value)?[labels[i]+' '+Math.round(value)+' '+units[i]]:[];
  }):same?previous.readings:[];
  const label=snapshot.demo?'SIMULATOR'+(live?'':' · '+status):status+(snapshot.readOnly?' · VIEW ONLY':'');
  const age=Number.isFinite(snapshot.age)?Math.max(0,snapshot.age):null;
  return {session:snapshot.session,demo:snapshot.demo,readings,label,
    detail:snapshot.demo&&live?'Synthetic telemetry':age===null?'No signal':age<1000?age+' ms':(age/1000).toFixed(1)+' s since frame',
    history:live?'':readings.length?'Last known · '+readings.join(' · '):'Readings unavailable'};
}

export function stationChange(snapshot,automatic,previous){
  if(!automatic||snapshot.stale||!['pilot','crew','turret','on-foot','eva'].includes(snapshot.context))return null;
  const mode=snapshot.context+':'+snapshot.operation;
  return mode===previous?null:{mode,banks:automaticBanks(snapshot)};
}

// Observe an endpoint transition only. A successful RPC is not gear feedback.
function gearState(snapshot){
  const raw=snapshot.fields.find(f=>f.path==='vehicle.state.flight.state.gear')?.value;
  return typeof raw==='string'?raw.split('_').at(-1):null;
}
export function watchGear(action,snapshot,now){
  const before=gearState(snapshot);
  if(snapshot.stale||snapshot.demo||snapshot.readOnly||!snapshot.ship||!['DEPLOYED','RETRACTED'].includes(before))return null;
  const target=({v_deploy_landing_system:'DEPLOYED',v_retract_landing_system:'RETRACTED',
    v_toggle_landing_system:before==='DEPLOYED'?'RETRACTED':'DEPLOYED'})[action];
  if(!target||target===before)return null;
  return {session:snapshot.session,ship:snapshot.ship,seq:snapshot.seq,target,deadline:now+10000};
}
export function gearOutcome(watch,snapshot,now){
  if(snapshot.stale||snapshot.demo||snapshot.readOnly||snapshot.session!==watch.session||snapshot.ship!==watch.ship)
    return 'Gear feedback unavailable · Signal or ship changed';
  if(now>=watch.deadline)return 'No change observed';
  if(snapshot.seq>watch.seq&&gearState(snapshot)===watch.target)return 'Observed · Gear '+watch.target.toLowerCase();
  return null;
}
