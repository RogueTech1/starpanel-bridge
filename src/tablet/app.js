import {SCREEN_GROUPS,screenGroups,instrumentFields} from './display-model.js';
import {instrumentPreferences,moveInstrument,widgets,widgetReading,mfdPresets,presetSettings,mfdFollower} from './tablet-layout.js';
import {mountAlerts} from './alert-ui.js';
import {mountLayoutLibrary} from './layout-library-ui.js';
import {createGridEditor} from './grid-ui.js';
import {availablePanels,stationChange,signalView,watchGear,gearOutcome,controlPresentation,gaugeFraction,locationText} from './cockpit.js';
const $=id=>document.getElementById(id);let state=null,csrf='',pending=false;
let signal=null,gearWatch=null;
const strip=document.createElement('div');
strip.id='signalStrip';
const source=document.createElement('strong'),station=document.createElement('span'),age=document.createElement('span');
strip.append(source,station,age);
document.querySelector('header').after(strip);
const historyLine=document.createElement('div');
historyLine.id='lastKnown';
historyLine.hidden=true;
$('status').setAttribute('role','status');
strip.after(historyLine);
// Local presentation only. Ignore events already visible when joining a session.
const splash=document.createElement('div');
splash.id='hitSplash';splash.hidden=true;splash.setAttribute('role','status');
const hitPreference=document.createElement('label'),hitEnabled=document.createElement('input');
hitPreference.className='hit-preference';hitEnabled.type='checkbox';hitEnabled.checked=localStorage.getItem('spHitEdges')!=='off';
hitPreference.append(hitEnabled,'Hit alerts');$('theme').before(hitPreference);document.body.append(splash);
let seenHit=0,hitSession='',hideSplash;
hitEnabled.onchange=()=>{splash.hidden=true;localStorage.setItem('spHitEdges',hitEnabled.checked?'on':'off');};
function renderHit(snapshot){
 const event=snapshot.hitEvent;
 const session=[snapshot.session,snapshot.demo,snapshot.context,snapshot.ship].join('|');
 if(snapshot.stale||hitSession!==session){
   splash.hidden=true;hitSession=snapshot.stale?'':session;seenHit=event?.id||0;return;
 }
 if(!event||event.id<=seenHit)return;
 seenHit=event.id;
 if(!hitEnabled.checked||document.hidden)return;
 const label=({front:'Front',back:'Rear',left:'Left',right:'Right'})[event.side];
 splash.dataset.side=label?event.side:'unknown';
 splash.textContent=(snapshot.demo?'SIMULATED · ':'')+(label?label+' shield hit · estimated':'Hit detected · direction unknown');
 splash.hidden=false;clearTimeout(hideSplash);
 hideSplash=setTimeout(()=>{splash.hidden=true;},1150);
}
const localAlerts=mountAlerts($('flight'));
const replayLink=document.createElement('a');replayLink.href='/replay';replayLink.textContent='Logbook / replay';replayLink.className='replay-link';$('showInstruments').after(replayLink);
const brands={origin:['ORIGIN JUMPWORKS','THE ART OF FLIGHT'],rsi:['ROBERTS SPACE INDUSTRIES','BEYOND THE HORIZON'],anvil:['ANVIL AEROSPACE','MISSION SYSTEMS'],aegis:['AEGIS DYNAMICS','TACTICAL OPERATIONS'],drake:['DRAKE INTERPLANETARY','BUILT TO WORK'],crusader:['CRUSADER INDUSTRIES','FLIGHT OPERATIONS'],misc:['MISC','INDUSTRIAL FLIGHT'],mirai:['MIRAI','PERFORMANCE SYSTEMS'],aopoa:['AOPOA','FLIGHT SYSTEMS'],banu:['BANU','TRADE SYSTEMS'],gatac:['GATAC MANUFACTURE','FLIGHT SYSTEMS'],esperia:['ESPERIA','RECONSTRUCTED FLIGHT'],vanduul:['VANDUUL','COMBAT SYSTEMS'],tumbril:['TUMBRIL','GROUND OPERATIONS'],greycat:['GREYCAT INDUSTRIAL','UTILITY SYSTEMS'],kruger:['KRUGER INTERGALACTIC','PRECISION SYSTEMS'],argo:['ARGO ASTRONAUTICS','WORKSITE OPERATIONS'],consolidated:['CONSOLIDATED OUTLAND','INDEPENDENT EXPLORATION'],alien:['XENO FLIGHT SYSTEMS','UNIVERSAL INTERFACE'],neutral:['STARPANEL','PERSONAL SYSTEMS']};
function value(path){return state?.fields.find(f=>f.path===path)?.value??null;}function clean(v){if(v===null||v===undefined)return'—';if(typeof v==='number')return Number.isInteger(v)?String(v):v.toFixed(2);if(typeof v==='boolean')return v?'ON':'OFF';if(Array.isArray(v))return v.length+' entries';if(typeof v==='object')return JSON.stringify(v);return String(v).replace(/^(VEHICLE_COMPONENT_DEPLOYMENT_STATE_|VEHICLE_[A-Z_]*_STATE_|GAME_STATE_|ACTOR_\w+_STATE_|ACTOR_CREW_ROLE_|ACTOR_OPERATOR_MODE_|VEHICLE_MASTER_MODE_)/,'').replaceAll('_',' ');}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function fieldsMatching(pattern){return state.fields.filter(f=>f.value!==null&&pattern.test(f.path));}
let cockpitSignature='',cockpitMode='',bankIds=['landing','systems'],bankPages=[0,0],cockpitAutomatic=true,displayDomain='';
let shipView={bankIds:['landing','systems'],automatic:true},footView={bankIds:['personal','suit'],automatic:true};
function validView(view){return view&&Array.isArray(view.bankIds)&&view.bankIds.length===2&&view.bankIds.every(id=>typeof id==='string');}
try{const saved=JSON.parse(localStorage.getItem('spCockpit')||'null');if(validView(saved?.ship))shipView=saved.ship;else if(validView(saved))shipView=saved;if(validView(saved?.foot))footView=saved.foot;}catch{}
function saveCockpit(){const view={bankIds:[...bankIds],automatic:cockpitAutomatic};if(displayDomain==='foot')footView=view;else shipView=view;localStorage.setItem('spCockpit',JSON.stringify({ship:shipView,foot:footView}));}
function followDisplayDomain(){if(state.stale||state.context==='unknown')return;const next=['on-foot','eva'].includes(state.context)?'foot':'ship';if(next===displayDomain)return;if(displayDomain)saveCockpit();displayDomain=next;const view=next==='foot'?footView:shipView;bankIds=[...view.bankIds];cockpitAutomatic=view.automatic!==false;bankPages=[0,0];cockpitMode='';cockpitSignature='';}

let tabletPage='cockpit',instrumentSignature='',instrumentDomain='';let instrumentSettings;try{instrumentSettings=instrumentPreferences(JSON.parse(localStorage.getItem('spTabletInstruments')||'null'));}catch{instrumentSettings=instrumentPreferences();}
let requestedInstrumentView='auto';try{const value=localStorage.getItem('spInstrumentView');if(['auto','ship','foot'].includes(value))requestedInstrumentView=value;}catch{}
const instrumentMode=()=>requestedInstrumentView==='auto'?(displayDomain||'ship'):requestedInstrumentView;
const instrumentToolbar=el('div',undefined,'instrument-toolbar');instrumentToolbar.id='instrumentToolbar';instrumentToolbar.hidden=true;$('instrumentOptions').before(instrumentToolbar);
const configuration=el('div',undefined,'instrument-configuration');instrumentToolbar.after(configuration);configuration.append($('instrumentOptions'),$('localAlerts'));
const viewLabel=el('label','View '),viewSelect=el('select');viewSelect.id='instrumentView';for(const [value,text]of [['auto','Auto · Ship / Foot'],['ship','Ship'],['foot','Foot / EVA']]){const option=el('option',text);option.value=value;viewSelect.append(option);}viewSelect.value=requestedInstrumentView;viewLabel.append(viewSelect);instrumentToolbar.append(viewLabel);
viewSelect.onchange=()=>{requestedInstrumentView=viewSelect.value;localStorage.setItem('spInstrumentView',requestedInstrumentView);instrumentDomain='';instrumentSignature='';render();};
const instrumentFull=el('button','Fullscreen');instrumentFull.type='button';instrumentFull.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{$('commandToast').textContent='Fullscreen is unavailable in this browser.';}};instrumentToolbar.append(instrumentFull);
const instrumentSource=el('span',undefined,'instrument-source');instrumentToolbar.append(instrumentSource);document.addEventListener('fullscreenchange',()=>{document.body.classList.toggle('dashboard-fullscreen',!!document.fullscreenElement);instrumentFull.textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';});
const gridEditor=createGridEditor({root:$('flight'),toolbar:instrumentToolbar,getSaved:()=>instrumentSettings.grid[instrumentMode()],getColumns:()=>instrumentSettings.modeColumns[instrumentMode()],onSave:layout=>{instrumentSettings.grid[instrumentMode()]={...instrumentSettings.grid[instrumentMode()],...layout};saveInstruments();},onReset:()=>{instrumentSettings.grid[instrumentMode()]={};saveInstruments();instrumentSignature='';render();}});
// Keep the existing layout and editable preset copies in separate browser slots.
const baselineKey='spTabletInstruments';
let slot='',mfdChoice=localStorage.getItem('spMfdChoice')||'';
if(mfdChoice!=='auto'&&!Object.hasOwn(mfdPresets,mfdChoice))mfdChoice='';
const followMfd=mfdFollower(),mfdLabel=el('label','MFD '),mfdSelect=el('select');
mfdSelect.id='mfdPreset';
for(const [id,title] of [['','My layout'],['auto','Follow station'],...Object.entries(mfdPresets).map(([key,v])=>[key,v[0]])]){
 const option=el('option',title);option.value=id;mfdSelect.append(option);
}
mfdSelect.value=mfdChoice;mfdLabel.append(mfdSelect);instrumentToolbar.insertBefore(mfdLabel,instrumentSource);
const storageKey=()=>slot?'spMfdLayout:'+slot:baselineKey;
function saveInstruments(){localStorage.setItem(storageKey(),JSON.stringify(instrumentSettings));}
function loadMfd(next){
 if(slot===next)return;
 gridEditor.stop();slot=next;
 let saved=null;try{saved=JSON.parse(localStorage.getItem(storageKey())||'null');}catch{}
 instrumentSettings=saved?instrumentPreferences(saved):presetSettings(slot);
 instrumentDomain='';instrumentSignature='';
}
mfdSelect.onchange=()=>{
 mfdChoice=mfdSelect.value;localStorage.setItem('spMfdChoice',mfdChoice);
 if(mfdChoice!=='auto')loadMfd(mfdChoice);
 render();
};
function syncMfd(){
 const ship=instrumentMode()==='ship';
 mfdLabel.hidden=!ship;
 const auto=followMfd(state,performance.now(),ship&&!gridEditor.editing&&mfdChoice==='auto'&&requestedInstrumentView==='auto'&&cockpitAutomatic);
 if(!ship)loadMfd('');
 else if(mfdChoice!=='auto')loadMfd(mfdChoice);
 else if(auto)loadMfd(auto);
}
const pinned=el('section',undefined,'pinned-widgets');
pinned.setAttribute('aria-label','Pinned instruments');
$('flight').before(pinned);
function drawWidgets(domain){
 const cards=[];
 for(const spec of widgets.filter(w=>instrumentSettings.widgets[domain].includes(w.id))){
   const reading=widgetReading(spec,state),card=el('article');
   card.dataset.widget=spec.id;
   card.append(el('small',spec.label),el('strong',reading.text));
   if(reading.fraction!==undefined){
     const meter=el('progress');meter.max=1;meter.value=reading.fraction;meter.setAttribute('aria-label',spec.label);card.append(meter);
   }
   cards.push(card);
 }
 if(domain==='ship'&&slot==='combat'&&!state.stale){
   const faces=value('vehicle.state.shields.faces');
   const names=Array.isArray(faces)?({1:['Bubble'],2:['Front','Rear'],4:['Front','Rear','Left','Right']})[faces.length]:null;
   if(names)names.forEach((name,i)=>{
     const level=faces[i];if(!Number.isFinite(level)||level<0||level>1)return;
     const card=el('article');card.append(el('small',name+' shield'),el('strong',Math.round(level*100)+'%'));cards.push(card);
   });
 }
 pinned.replaceChildren(...cards);
 pinned.hidden=!cards.length;
}
function instrumentOptions(){
 const domain=instrumentMode();if(domain===instrumentDomain)return;instrumentDomain=domain;$('instrumentColumns').value=instrumentSettings.modeColumns[domain];
 const root=$('instrumentChecks');root.replaceChildren();
 const heading=el('p',`${domain==='ship'?'Ship':'Foot / EVA'} layout · show cards here or use Edit Layout above. Move up/down restores automatic packing.`);root.append(heading);
 const picker=el('fieldset',undefined,'widget-picker');picker.append(el('legend','Pin individual instruments'));
 for(const spec of widgets.filter(w=>w.domain===domain)){
   const label=el('label',spec.label),box=el('input');
   box.type='checkbox';box.dataset.pinWidget=spec.id;box.checked=instrumentSettings.widgets[domain].includes(spec.id);
   box.onchange=()=>{
     instrumentSettings.widgets[domain]=Array.from(picker.querySelectorAll('input:checked'),node=>node.dataset.pinWidget);
     saveInstruments();drawWidgets(domain);
   };
   label.prepend(box);picker.append(label);
 }
 root.append(picker);
 mountLayoutLibrary(root,domain,()=>instrumentSettings,next=>{instrumentSettings=next;saveInstruments();instrumentDomain='';instrumentSignature='';render();});
 const list=el('ol');list.className='instrument-order';root.append(list);
 for(const [index,id] of instrumentSettings.order[domain].entries()){
  const group=SCREEN_GROUPS.find(g=>g.id===id),row=el('li'),label=el('label'),box=el('input');row.dataset.group=id;
  box.type='checkbox';box.checked=!instrumentSettings.hidden[domain].includes(id);
  box.onchange=()=>{instrumentSettings.hidden[domain]=box.checked?instrumentSettings.hidden[domain].filter(item=>item!==id):[...instrumentSettings.hidden[domain],id];saveInstruments();instrumentSignature='';render();};
  label.append(box,el('span',group.label));row.append(label);
  for(const [direction,text] of [[-1,'Move up'],[1,'Move down']]){
   const button=el('button',text);button.type='button';button.dataset.move=String(direction);button.setAttribute('aria-label',`${text}: ${group.label}`);
   button.disabled=direction===-1?index===0:index===instrumentSettings.order[domain].length-1;
   button.onclick=()=>{
    instrumentSettings=moveInstrument(instrumentSettings,domain,id,direction);saveInstruments();instrumentDomain='';instrumentSignature='';render();
    // Rebuilding preserves keyboard focus on the moved card, including at a boundary.
    const moved=root.querySelector(`[data-group="${id}"]`);(moved.querySelector(`button[data-move="${direction}"]:not(:disabled)`)||moved.querySelector('button:not(:disabled)')||moved.querySelector('input')).focus();
    $('commandToast').textContent=`${group.label} moved ${direction===-1?'up':'down'} in ${domain} layout.`;
   };row.append(button);
  }list.append(row);
 }
 const reset=el('button',`Reset ${domain==='ship'?'Ship':'Foot'} layout`);reset.type='button';reset.id='resetInstrumentLayout';
 reset.onclick=()=>{const defaults=instrumentPreferences();const base=slot?presetSettings(slot):defaults;instrumentSettings.widgets[domain]=base.widgets[domain];instrumentSettings.order[domain]=base.order[domain];instrumentSettings.hidden[domain]=base.hidden[domain];instrumentSettings.grid[domain]={};saveInstruments();instrumentDomain='';instrumentSignature='';render();$('resetInstrumentLayout').focus();$('commandToast').textContent='Current layout reset. Other mode unchanged.';};root.append(reset);
}
function renderInstruments(){
 instrumentOptions();const domain=instrumentMode(),groups=screenGroups(state,domain,instrumentSettings.hidden[domain]).sort((a,b)=>instrumentSettings.order[domain].indexOf(a.id)-instrumentSettings.order[domain].indexOf(b.id));
 const signature=JSON.stringify([domain,state.stale,instrumentSettings.modeColumns[domain],groups.map(g=>[g.id,g.fields.map(f=>[f.path,gaugeFraction(f,state.fields)!==null,typeof f.value])])]),root=$('flight');root.dataset.page='instruments';root.dataset.columns=instrumentSettings.modeColumns[domain];
 if(signature!==instrumentSignature){instrumentSignature=signature;root.replaceChildren();for(const group of groups){const section=el('section',undefined,'tablet-instrument-group');section.dataset.instrumentGroup=group.id;section.dataset.gridCard=group.id;section.append(el('h2',group.label));const grid=el('div',undefined,'tablet-instrument-grid');populateReadouts(grid,instrumentFields(group),100);section.append(grid);root.append(section);}if(!groups.length)root.append(el('p',state.stale?'Signal lost. Waiting for fresh telemetry.':'No populated readings in your selected groups. Customize instruments above.','notice'));gridEditor.sync(domain,groups.map(g=>g.id));}
 instrumentSource.textContent=(state.stale?'Signal lost':state.demo?'SIMULATOR · synthetic readings':'Received telemetry')+(slot?' · '+mfdPresets[slot][0]:'');
 for(const node of root.querySelectorAll('[data-readout]')){const field=state.fields.find(f=>f.path===node.dataset.readout),ratio=gaugeFraction(field,state.fields);node.querySelector('.reading-value').textContent=field.path.endsWith('location.hierarchy')?locationText(field.value):ratio!==null?Math.round(ratio*100)+'%':clean(field.value)+(field.unit?' '+field.unit:'');if(typeof field.value==='boolean')node.dataset.lamp=field.value?'on':'off';const meter=node.querySelector('progress');if(meter)meter.value=ratio??0;}
}
function chooseTabletPage(page){tabletPage=page;document.body.dataset.tabletPage=page;gridEditor.stop();instrumentToolbar.hidden=page!=='instruments';cockpitSignature='';instrumentSignature='';$('showCockpit').setAttribute('aria-pressed',String(page==='cockpit'));$('showInstruments').setAttribute('aria-pressed',String(page==='instruments'));$('instrumentOptions').classList.toggle('hidden',page!=='instruments');render();}
$('showCockpit').onclick=()=>chooseTabletPage('cockpit');$('showInstruments').onclick=()=>chooseTabletPage('instruments');$('instrumentColumns').value=instrumentSettings.columns;$('instrumentColumns').onchange=()=>{instrumentSettings.columns=$('instrumentColumns').value;instrumentSettings.modeColumns[instrumentMode()]=$('instrumentColumns').value;instrumentSettings.grid[instrumentMode()]={};saveInstruments();render();};
const glyphs={fuel:'M5 21V4h9v17M3 21h13M7 7h5v5H7zM14 9h3l3 4v5a2 2 0 0 1-4 0v-4M17 9V5l3 3v5',shield:'M12 2L3 6v6c0 5 9 10 9 10s9-5 9-10V6l-9-4zM12 6v11',thruster:'M7 3h10v12H7zM9 18l-2 4M12 18v4M15 18l2 4',landing:'M5 5v7l7 5 7-5V5M12 17v4M7 21h10M8 5h8',flight:'M3 14l9-11 9 11-9-4-9 4M12 10v11',power:'M12 2v10M6 5a9 9 0 1 0 12 0',systems:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',navigation:'M3 21L12 3l9 18-9-5-9 5zM12 16v-5',target:'M12 2v5M12 17v5M2 12h5M17 12h5M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0',mining:'M4 5l6-3 5 3-5 3-6-3zM10 8v7l-5 6M10 15l8 6M15 5l6 9',salvage:'M5 3l5 5-2 4-5-5M8 12l12 9M14 3l7 7-4 4-7-7z',scan:'M12 12l7-7M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5',crew:'M5 21V3h14v18M2 21h20M15 12h1',personal:'M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 22v-4a8 8 0 0 1 16 0v4',communication:'M3 4h18v13H9l-6 4V4zM7 8h10M7 12h7',view:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',light:'M8 16h8M9 20h6M12 2a7 7 0 0 1 4 13H8a7 7 0 0 1 4-13',warning:'M12 3L2 21h20L12 3zM12 9v5M12 17v1'};
function icon(name){const n=document.createElementNS('http://www.w3.org/2000/svg','svg');n.setAttribute('viewBox','0 0 24 24');n.setAttribute('aria-hidden','true');const path=document.createElementNS(n.namespaceURI,'path');path.setAttribute('d',glyphs[name]||glyphs.systems);n.append(path);return n;}
function cockpitButton(action){const button=el('button',undefined,'cockpit-control'+(action.hazardous?' hazardous':''));button.dataset.action=action.name;button.dataset.family=/weapons/.test(action.name)?'weapon':/thruster/.test(action.name)?'thruster':/shield/.test(action.name)?'shield':'system';if(/v_flightready|v_set_refuel_mode/.test(action.name))button.classList.add('hero-control');else if(/v_set_flight_mode|v_toggle_landing_system|v_vtol_toggle|v_master_mode_cycle|v_toggle_qdrive_engagement/.test(action.name))button.classList.add('wide-control');button.title=action.description+' ('+action.name+')';button.append(icon(button.dataset.family==='weapon'?'target':button.dataset.family==='thruster'?'thruster':button.dataset.family==='shield'?'shield':controlPresentation(action,state.fields).icon),el('strong','','control-label'),el('small','','control-feedback'));if(action.hazardous)button.append(el('span','CONFIRM','danger-tag'));button.onkeydown=e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();};button.onclick=()=>sendAction(action);return button;}
function populateReadouts(target,fields,limit=8){for(const f of fields.slice(0,limit)){const row=el('div',undefined,'deck-reading');row.dataset.readout=f.path;row.append(el('small',f.label,'eyebrow'),el('strong','','reading-value'));const ratio=gaugeFraction(f,state.fields);if(ratio!==null){const meter=el('progress');meter.max=1;meter.value=ratio;meter.setAttribute('aria-label',f.label);row.append(meter);}target.append(row);}}
let quickSignature='';
function renderQuickActions(){const foot=['on-foot','eva'].includes(state.context),quickNames=foot?['mobiglas','pc_pit_inventory','toggle_flashlight','toggleEquipHelmet']:['v_atc_request','v_starmap','v_toggle_all_doors','v_light_amplification_toggle','v_invoke_ping'],actions=state.actions.filter(a=>quickNames.includes(a.name)),refuelShip=!foot&&/MISC_(Starlite|Starfarer)/i.test(state.ship||'')&&state.actions.some(a=>a.name==='v_set_refuel_mode'),signature=actions.map(a=>a.name).join('|')+'|'+refuelShip+'|'+foot;if(signature===quickSignature)return;quickSignature=signature;$('quickActions').replaceChildren(...actions.map(a=>{const button=cockpitButton(a);button.className='cockpit-control quick-control';return button;}));if(refuelShip){const open=el('button',undefined,'cockpit-control quick-control');open.title='Open the refueling panel without sending a game command';open.append(icon('fuel'),el('strong','REFUEL PANEL','control-label'));open.onclick=()=>{bankIds[0]='refuel';bankPages[0]=0;cockpitAutomatic=false;saveCockpit();cockpitSignature='';renderStation();};$('quickActions').append(open);}}
function selfStatus(){const fields=state.fields.filter(f=>f.value!==null&&/^(vehicle\.state\.(health|shields\.level|flight\.instruments\.hydrogen_fuel)|actor\.vitals\.oxygen\.current)$/.test(f.path));if(!fields.length)return null;const frame=el('div',undefined,'self-status-mfd');const drawing=el('div',undefined,'ship-schematic');const svg=icon('flight');svg.querySelector('path').setAttribute('d','M12 1L8 8 3 12 1 19 8 17 10 23 12 21 14 23 16 17 23 19 21 12 16 8 12 1M12 1v20M8 8l2 9h4l2-9M3 12l7 5M21 12l-7 5M3 19l5-6M21 19l-5-6');drawing.append(svg,el('small','SHIP SCHEMATIC'));frame.append(drawing);const readings=el('div',undefined,'mfd-status-readings');populateReadouts(readings,fields,4);frame.append(readings);return frame;}
function renderStation(){followDisplayDomain();syncMfd();if(tabletPage==='instruments')drawWidgets(instrumentMode());else pinned.hidden=true;$('quickActions').classList.toggle('hidden',tabletPage==='instruments');if(tabletPage==='instruments'){renderInstruments();return;}$('flight').dataset.page='cockpit';$('flight').classList.remove('instrument-canvas','editing-layout');renderQuickActions();
 const panels=availablePanels(state.context==='unknown'&&displayDomain==='foot'?{...state,context:'on-foot'}:state);
 const change=stationChange(state,cockpitAutomatic,cockpitMode);if(change){bankIds=change.banks;bankPages=[0,0];cockpitMode=change.mode;}
 const metrics=fieldsMatching(['on-foot','eva'].includes(state.context)?/^actor\.vitals\.(health|oxygen|hunger|thirst)\.current$|^actor\.vitals\.heart_rate$|^actor\.environment\.(external_temperature|breathable_atmosphere)$/:/^vehicle\.state\.flight\.instruments\.(speed|altitude|radar_altitude|hydrogen_fuel|quantum_fuel)$|^vehicle\.state\.(health|shields\.level)$|^actor\.vitals\.oxygen\.current$/);
 const infoFields=fieldsMatching(/^actor\.state\.(location\.(hierarchy|jurisdiction\.display_name|armistice_zone)|tracked_contract\.details\.(title|current_objective\.text|objectives_completed|objectives_total)|crime_stat)$|^vehicle\.state\.quantum_travel\.(destination\.display_name|eta_seconds|remaining_distance_m)$/).filter(f=>!f.path.endsWith('objectives_total')||value('actor.state.tracked_contract.details.objectives_completed')===null);
 const warningFields=fieldsMatching(/^vehicle\.state\.annunciators\./).filter(f=>!/(?:UNSPECIFIED|OFF|NOMINAL|NONE)$/.test(String(f.value))&&f.value!==false&&f.value!==0);
 const signature=JSON.stringify([state.context,state.operation,state.stale,panels.map(p=>[p.id,p.actions.map(a=>[a.name,a.hazardous]),p.readouts.map(f=>f.path)]),metrics.map(f=>[f.path,gaugeFraction(f,state.fields)!==null]),infoFields.map(f=>f.path),warningFields.map(f=>f.path),bankIds,bankPages,cockpitAutomatic]);
 const root=$('flight');if(signature!==cockpitSignature){cockpitSignature=signature;root.replaceChildren();
 const bar=el('div',undefined,'cockpit-modebar');bar.append(el('span',(state.operation||state.context).replaceAll('-',' ').toUpperCase()+(['on-foot','eva'].includes(state.context)?' / PERSONAL SYSTEMS':' / SHIP INTERFACE'),'eyebrow'));const auto=el('button',cockpitAutomatic?'AUTO STATION · ON':'AUTO STATION · OFF','compact-button'+(cockpitAutomatic?' selected':''));auto.setAttribute('aria-pressed',String(cockpitAutomatic));auto.title='Follow station changes or pin these panels';auto.onclick=()=>{cockpitAutomatic=!cockpitAutomatic;saveCockpit();cockpitMode='';cockpitSignature='';renderStation();};bar.append(auto);root.append(bar);
 const strip=el('div',undefined,'instrument-strip');populateReadouts(strip,metrics);if(metrics.length)root.append(strip);
 const info=el('div',undefined,'game-information');for(const f of infoFields){const block=el('div',undefined,/current_objective|title|hierarchy/.test(f.path)?'info-item wide':'info-item');block.dataset.readout=f.path;const infoLabel=f.path.endsWith('hierarchy')?'LOCATION':f.path.endsWith('display_name')?'DESTINATION / REGION':f.path.endsWith('armistice_zone')?'ARMISTICE':f.path.endsWith('.title')?'CONTRACT':f.path.endsWith('.text')?'OBJECTIVE':f.path.endsWith('objectives_completed')?'PROGRESS':f.label;block.append(el('small',infoLabel,'eyebrow'),el('strong','','reading-value'));info.append(block);}
 if(warningFields.length){const warnings=el('div',undefined,'warning-strip');for(const f of warningFields){const item=el('span');item.dataset.readout=f.path;item.append(el('small',f.label),el('strong','','reading-value'));warnings.append(item);}root.append(warnings);}
 const banks=el('div',undefined,'control-banks');for(let side=0;side<2;side++){let selected=panels.find(p=>p.id===bankIds[side])||panels[side]||panels[0];const bank=el('article',undefined,'control-bank');const header=el('div',undefined,'bank-heading');header.append(icon(selected?.icon||'systems'));const select=el('select');select.setAttribute('aria-label',side===0?'Left control panel':'Right control panel');for(const panel of panels){const option=el('option',panel.title);option.value=panel.id;select.append(option);}if(selected)select.value=selected.id;select.onchange=()=>{bankIds[side]=select.value;bankPages[side]=0;cockpitAutomatic=false;saveCockpit();cockpitSignature='';renderStation();};header.append(select);bank.append(header);
 if(selected){if(selected.id==='refuel')bank.append(el('p','SHIP RESERVES · Fuel readouts are your ship tanks, not transferable pod stock.','bank-caption'));const pageCount=Math.max(1,Math.ceil(selected.actions.length/8));bankPages[side]=Math.min(bankPages[side],pageCount-1);const grid=el('div',undefined,'cockpit-buttons');for(const action of selected.actions.slice(bankPages[side]*8,bankPages[side]*8+8))grid.append(cockpitButton(action));if(!selected.actions.length)grid.append(el('p','Live information only. No matching API controls are advertised.','bank-empty'));bank.append(grid);
 const pager=el('div',undefined,'bank-pager');for(const[direction,label]of[[-1,'Previous'],[1,'Next']]){const button=el('button',direction<0?'‹':'›');button.setAttribute('aria-label',label+' '+(side===0?'left':'right')+' controls');button.disabled=pageCount===1;button.onclick=()=>{bankPages[side]=(bankPages[side]+direction+pageCount)%pageCount;cockpitSignature='';renderStation();};pager.append(button);if(direction<0){const label=el('span',selected.title,'pager-label'),dots=el('span',undefined,'page-dots');for(let i=0;i<pageCount;i++)dots.append(el('i',undefined,i===bankPages[side]?'current':''));label.append(dots);pager.append(label);}}
 const live=el('div',undefined,'bank-readouts');populateReadouts(live,selected.readouts.filter(f=>!f.path.endsWith('.max')&&!metrics.some(m=>m.path===f.path)),6);if(side===0&&['landing','power','gunnery'].includes(selected.id)){const status=selfStatus();if(status)bank.append(status);}else if(live.childElementCount)bank.append(live);bank.append(pager);
 }else bank.append(el('p','Waiting for the game API inventory and live station information.','bank-empty'));banks.append(bank);}root.append(banks);if(infoFields.length)root.append(info);
 const notice=el('p','','cockpit-guard');notice.id='cockpitGuard';root.append(notice);
 }
 for(const node of root.querySelectorAll('[data-readout]')){const f=state.fields.find(f=>f.path===node.dataset.readout);const fraction=f?gaugeFraction(f,state.fields):null;const text=f?.path.endsWith('.hierarchy')?locationText(f.value):f?.path.endsWith('objectives_completed')?clean(f.value)+' / '+clean(value('actor.state.tracked_contract.details.objectives_total')):fraction!==null?Math.round(fraction*100)+'%':clean(f?.value);node.querySelector('.reading-value').textContent=text+(fraction===null&&f?.unit?' '+f.unit:'');node.title=f?f.label+': '+clean(f.value)+(f.unit?' '+f.unit:''):'';const meter=node.querySelector('progress');if(meter)meter.value=gaugeFraction(f,state.fields)??0;}
 for(const button of document.querySelectorAll('[data-action]')){const action=state.actions.find(a=>a.name===button.dataset.action);if(!action){button.disabled=true;continue;}const presentation=controlPresentation(action,state.fields);button.querySelector('.control-label').textContent=({v_transform_cycle:'Transform',v_toggle_docking_request:'Docking',v_atc_request:'ATC request',v_light_amplification_toggle:'Night vision',v_power_toggle:'PWR',v_power_toggle_weapons:'WPN',v_power_toggle_thrusters:'THR',v_power_toggle_shields:'SHLD'})[action.name]||presentation.label;button.querySelector('.control-feedback').textContent=presentation.feedback?'STATE · '+clean(presentation.feedback.value):action.hazardous?'CONFIRM TO SEND':action.holdable?'HOLD SUPPORTED':'API COMMAND';button.classList.toggle('is-active',presentation.active);button.setAttribute('aria-label',presentation.label+' · '+button.querySelector('.control-feedback').textContent);const reason=state.stale?'Signal lost':state.demo?'Simulator':state.readOnly?'View only':!state.armed?'Controls paused':pending?'Sending':'';
 button.disabled=!!reason;
 if(reason){
   button.querySelector('.control-feedback').textContent=reason;
   button.setAttribute('aria-label',presentation.label+' · '+reason);
 }}
 $('cockpitGuard').textContent=state.readOnly?'READ-ONLY DISPLAY · Layout controls only.':state.stale?'SIGNAL LOST · Values unavailable. Controls paused.':state.demo?'SIMULATOR · Preview data. Tablet controls disabled.':!state.armed?'CONTROLS PAUSED · Check desktop Live controls and game API support.':'API CONTROLS READY · Indicators follow game telemetry.';
}

async function sendAction(action){if(pending||state.stale||!state.armed||state.demo||state.readOnly||!state.actions.some(a=>a.name===action.name))return{ok:false};const confirmNeeded=action.hazardous||/power.*off|open_all|unlock|toggle_all_door/.test(action.name);if(confirmNeeded&&!confirm((action.hazardous?'HAZARDOUS ACTION: ':'')+'Send '+action.label+' ('+action.name+') to Star Citizen?'))return;const observation=watchGear(action.name,state,performance.now());gearWatch=null;pending=true;renderStation();$('commandToast').textContent='Sending '+action.label+'…';try{const result=await api('/api/action',{action:action.name,confirmed:confirmNeeded,session:state.session,seq:state.seq});gearWatch=result.ok?observation:null;
$('commandToast').textContent=gearWatch?'Gear requested · Waiting for telemetry':action.label+': '+result.message;return result;}catch(e){$('commandToast').textContent=action.label+': '+e.message;return{ok:false};}finally{pending=false;renderStation();}}
function render(){if(!state)return;renderHit(state);localAlerts.update(state);const theme=$('theme').value==='auto'?state.theme:$('theme').value;document.body.dataset.theme=theme;const brand=brands[theme]||brands.neutral;$('brand').textContent=brand[0]+' / '+brand[1];$('interfaceLabel').textContent=['on-foot','eva'].includes(state.context)?'PERSONAL INTERFACE / SUIT':'FLIGHT INTERFACE / MFD';$('ship').textContent=state.stale?'SIGNAL LOST':['on-foot','eva'].includes(state.context)?(state.context==='eva'?'EVA / SUIT INTERFACE':'ON FOOT / PERSONAL INTERFACE'):state.ship?.replace(/_/g,' ').toUpperCase()||'COCKPIT INTERFACE';signal=signalView(state,signal);
if(gearWatch){
 const outcome=gearOutcome(gearWatch,state,performance.now());
 if(outcome){$('commandToast').textContent=outcome;gearWatch=null;}
}
source.textContent=signal.label;
strip.dataset.fresh=String(!state.stale);
station.textContent=state.stale?'Station unavailable':[state.context,state.operation].filter((s,i,a)=>s&&s!=='unknown'&&a.indexOf(s)===i).join(' / ').toUpperCase()||'Station unavailable';
age.textContent=signal.detail;
$('status').textContent=signal.label;
$('age').textContent=signal.detail;
historyLine.hidden=!signal.history;
historyLine.textContent=signal.history;
$('status').classList.toggle('offline',state.stale);renderStation();}
async function api(url,body){const r=await fetch(url,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json','X-StarPanel-CSRF':csrf}:{},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(2000)});const data=await r.json();if(!r.ok){if(r.status===401)$('pair').classList.remove('hidden');throw Error(data.error||'Connection failed');}return data;}
$('connect').onclick=async()=>{try{const result=await api('/api/pair',{token:$('key').value.trim()});csrf=result.csrf;$('key').value='';$('pair').classList.add('hidden');await pollOnce();}catch(e){$('pairError').textContent=e.message;}};
async function pollOnce(){state=await api('/api/state');csrf=state.csrf;$('pair').classList.add('hidden');render();}
let polling=false;async function tick(){if(!document.hidden&&!polling){polling=true;try{await pollOnce();}catch(e){if(state){state.stale=true;state.age=null;state.fields=state.fields.map(f=>({...f,value:null}));state.actions=[];render();}$('age').textContent='Bridge unavailable · Check pairing and Wi-Fi';}finally{polling=false;}}setTimeout(tick,500);}document.addEventListener('visibilitychange',()=>{if(document.hidden&&state){state.stale=true;state.fields=state.fields.map(f=>({...f,value:null}));state.actions=[];render();}});
$('theme').value=localStorage.getItem('spTheme')||'auto';$('theme').onchange=()=>{localStorage.setItem('spTheme',$('theme').value);render();};
async function acceptInvitation(refresh=false){const params=new URLSearchParams(location.hash.slice(1)),invite=params.get('invite');if(!invite)return;history.replaceState(null,'',location.pathname+location.search);try{const result=await api('/api/pair',{invite});csrf=result.csrf;$('pair').classList.add('hidden');if(refresh)await pollOnce();}catch(e){$('pairError').textContent=e.message;}}
window.addEventListener('hashchange',()=>void acceptInvitation(true));
async function start(){await acceptInvitation();tick();}start();
