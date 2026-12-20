(() => {
 const $=id=>document.getElementById(id),uid=n=>crypto.randomUUID().replaceAll('-','').slice(0,n);
 const gear='vehicle.state.flight.state.gear',prefix='VEHICLE_COMPONENT_DEPLOYMENT_STATE_';
 let model,selected=-1,saved=[],fields=[],boards={},actionLabels=new Map();
 const avr=()=>boards[model.board]?.avr===true;
 const safely=fn=>async()=>{try{await fn();}catch(e){$('programResult').textContent=e.message;}};
 function options(id,rows,value){const node=$(id);node.replaceChildren();for(const [v,label,title]of rows){const o=document.createElement('option');o.value=v;o.textContent=label;if(title)o.title=title;node.append(o);}if(value!==undefined)node.value=value;}
 const fieldOptions=list=>list.map(f=>[f.path,f.label?`${f.label} · ${f.path}`:f.path,f.description]);
 const feedback=()=>fields.filter(f=>!f.repeated&&(f.type==='bool'||f.enums));
 const choices=path=>{const f=fields.find(f=>f.path===path);return f?.enums?Object.keys(f.enums):f?.type==='bool'?['true','false']:[];};
 function switchValues(on,off){const values=choices($('switchField').value);options('switchOn',values.map(v=>[v,v]),on??values[0]);options('switchOff',values.map(v=>[v,v]),off??values[1]);}
 function commit(){
  if(!model)return;model.name=$('panelName').value;model.board=$('panelBoard').value;model.address=Number($('slaveAddress').value)||1;const c=model.components[selected];if(!c)return;c.label=$('componentLabel').value;
  if(['button','switch'].includes(c.kind)){c.pin=Number($('componentPin').value);c.action=$('componentAction').value;if(c.kind==='switch'){c.path=$('switchField').value;c.onValue=$('switchOn').value;c.offValue=$('switchOff').value;c.offAction=$('offAction').value;}}
  else if(c.kind==='readout')c.path=$('componentField').value;
  else {c.pin=Number($('ledPin').value);c.count=Number($('ledCount').value);c.path=$('ledField').value;const rule={operator:$('ledOperator').value,match:$('ledMatch').value,effect:$('ledEffect').value,color:$('ledColor').value,brightness:Number($('ledBrightness').value),periodMs:Number($('ledPeriod').value)};const index=Number($('ledCase').value)||0;c.rules??=[rule];c.rules[index]=rule;c.match=c.rules[0].match;}
 }
 function list(){ $('componentList').replaceChildren();model.components.forEach((c,i)=>{const b=document.createElement('button');b.className='component'+(selected===i?' active':'');b.textContent=`${c.kind}: ${c.label}`;b.onclick=()=>{commit();selected=i;list();properties();};$('componentList').append(b);});}
 function ruleProperties(index=0){const c=model.components[selected],r=c.rules?.[index]??c;options('ledCase',(c.rules??[c]).map((r,i)=>[i,`Rule ${i+1}: ${r.match}`]),index);$('ledOperator').value=r.operator??'equals';$('ledMatch').value=r.match??prefix+'DEPLOYED';$('ledEffect').value=r.effect??'pulse';$('ledColor').value=r.color??'#ff0000';$('ledBrightness').value=r.brightness??64;$('ledPeriod').value=r.periodMs??2400;options('logicValues',choices(c.path).map(v=>[v,v]));}
 function properties(){
  const c=model.components[selected],b=boards[model.board];$('wiringHint').textContent=`OLED: SDA ${b.sda} / SCL ${b.scl}, SSD1306 128×64 0x3C. Buttons and maintained switches connect GPIO to GND. ${b.notes??''}`;$('addressRow').classList.toggle('hidden',!b.slave);$('panelTransport').disabled=avr();$('addLed').disabled=avr();$('programPanel').textContent=avr()?'Upload saved Arduino design':'Send interface to board';
  $('componentTitle').textContent=c?`${c.kind} properties`:'Select or add a component';$('componentLabel').value=c?.label??'';$('componentLabel').disabled=!c;$('removeComponent').disabled=!c;
  $('buttonProperties').classList.toggle('hidden',!c||!['button','switch'].includes(c.kind));$('switchProperties').classList.toggle('hidden',c?.kind!=='switch');$('readoutProperties').classList.toggle('hidden',c?.kind!=='readout');$('ledProperties').classList.toggle('hidden',c?.kind!=='led');if(!c)return;
  if(['button','switch'].includes(c.kind)){options('componentPin',b.pins.map(p=>[p,`GPIO ${p}`]),c.pin);$('componentAction').value=c.action??'';if(c.kind==='switch'){options('switchField',fieldOptions(feedback()),c.path);switchValues(String(c.onValue),String(c.offValue));$('offAction').value=c.offAction??c.action??'';}}
  else if(c.kind==='readout'){const allowed=['vehicle.state.flight.instruments.speed','vehicle.state.flight.instruments.altitude',gear,'actor.vitals.oxygen.current'];options('componentField',fieldOptions(fields.filter(f=>!avr()||allowed.includes(f.path))),c.path);}
  else{options('ledPin',b.pins.map(p=>[p,`GPIO ${p}`]),c.pin);$('ledCount').value=c.count??1;options('ledField',fieldOptions(fields.filter(f=>!f.repeated)),c.path);ruleProperties();}
 }
 function load(p){model=structuredClone(p);selected=model.components.length?0:-1;$('panelName').value=model.name;$('panelBoard').value=model.board;$('slaveAddress').value=model.address??1;list();properties();}
 const fresh=()=>load({id:uid(8),name:'My flight panel',board:'esp32c3supermini',address:1,components:[]});
 async function savedList(){saved=await window.bridge.panels();options('savedPanels',[['','Saved panel designs'],...saved.map(p=>[p.id,p.name])],model?.id);}
 async function portList(){const old=$('programPort').value;options('programPort',(await window.bridge.ports()).map(p=>[p.path,`${p.path} ${p.manufacturer??''}`]),old||undefined);}
 async function save(){commit();model=await window.bridge.savePanel(model);await savedList();$('programResult').textContent='Design saved.';}
 function add(kind){commit();const used=new Set(model.components.map(c=>c.pin));const pin=boards[model.board].pins.find(p=>!used.has(p));const c={id:uid(6),kind,label:kind==='readout'?'Speed':kind==='led'?'Gear lamp':kind==='switch'?'Gear switch':'Button'};if(kind==='readout')c.path='vehicle.state.flight.instruments.speed';else if(kind==='led')Object.assign(c,{pin:!used.has(3)&&boards[model.board].pins.includes(3)?3:pin,path:gear,match:prefix+'DEPLOYED',rules:[{operator:'equals',match:prefix+'DEPLOYED',effect:'pulse',color:'#ff0000',brightness:64,periodMs:2400},{operator:'contains',match:'ING',effect:'blink',color:'#ffff00',brightness:64,periodMs:2000},{operator:'equals',match:prefix+'RETRACTED',effect:'solid',color:'#00ff00',brightness:64,periodMs:2400}]});else{Object.assign(c,{pin,action:'v_deploy_landing_system'});if(kind==='switch')Object.assign(c,{path:gear,onValue:prefix+'DEPLOYED',offValue:prefix+'RETRACTED',offAction:'v_retract_landing_system'});}model.components.push(c);selected=model.components.length-1;list();properties();}
 document.addEventListener('reference-use',async event=>{
  try{
   if(!model)throw Error('Panel designer is still loading');
   const {kind,key}=event.detail;const output=kind==='output',f=fields.find(f=>f.path===key);
   if(output&&(!f||f.repeated))throw Error('This output is not a scalar field in the active schema');
   if(output&&avr()&&!f.bios)throw Error('This Arduino design supports only the four RS485 readouts. Choose an ESP32 design for other fields.');
   if(!output){const s=await window.bridge.snapshot();if(!s.actions.includes(key))throw Error('This action is reference-only for the current source');}
   commit();
   if(model.components.length>=15||model.components.filter(c=>output?c.kind==='readout':['button','switch'].includes(c.kind)).length>=(output?6:8))throw Error('This design has reached its component limit');
   if(!output&&!boards[model.board].pins.some(pin=>!model.components.some(c=>c.pin===pin)))throw Error('No free GPIO remains in this design');
   add(output?'readout':'button');const c=model.components[selected];c.label=(output?key.split('.').at(-1):key.replace(/^v_/, '').replaceAll('_',' ')).slice(0,16);if(output)c.path=key;else c.action=key;
   list();properties();document.querySelector('[data-tab="editor"]').click();$('programResult').textContent='Added from I/O Reference. Review label/GPIO and save the design before programming.';$('referenceResult').textContent='Added to the current unsaved design.';
  }catch(err){$('referenceResult').textContent=err.message;}
 });
 document.addEventListener('hardware-use',event=>{
  const board=event.detail;if(!boards[board])return;
  if(model?.components.length){$('libraryResult').textContent='Your current design has components. Save it if needed, then click New panel before choosing a library board.';return;}
  fresh();model.board=board;$('panelBoard').value=board;list();properties();document.querySelector('[data-tab="editor"]').click();$('programResult').textContent='Board selected from the library. Add components and review the wiring before saving.';
 });

 let guidedDraft=null;
 function showLegend(result){
   const root=$('guidedLegend');
   root.replaceChildren();
   if(!result.valid)return;
   const table=document.createElement('table'),status=document.createElement('p');
   status.setAttribute('role','status');
   const header=table.createTHead().insertRow();
   for(const text of ['Pin','Panel legend','Mapping','Dry run']){
     const th=document.createElement('th');th.textContent=text;th.scope='col';header.append(th);
   }
   const rows=table.createTBody();
   for(const part of result.profile.components){
     const row=rows.insertRow();
     for(const text of [part.pin===undefined?'I²C':'GPIO '+part.pin,part.label,part.path||part.action])row.insertCell().textContent=text;
     const cell=row.insertCell();
     if(part.kind!=='button'){cell.textContent=part.kind==='switch'?'Diagnostic only':'Readout';continue;}
     const button=document.createElement('button');
     button.type='button';button.textContent='Test press';
     button.setAttribute('aria-label','Test '+part.label+' offline');
     // A dry run is a local legend lookup. Never invoke bridge IPC or a device.
     button.onclick=()=>{
       const mapped=result.preview.find(item=>item.action===part.action);
       status.textContent='SIMULATION · GPIO '+part.pin+' → '+part.action+' · '+(mapped?.available?'Advertised by current source':'Reference only')+' · Nothing sent';
     };
     cell.append(button);
   }
   root.append(table,status);
 }
 function showGuided(result){showLegend(result);$('guidedResult').textContent=[result.board,result.valid?'WIRING CHECK PASSED':'FIX WIRING BEFORE PROGRAMMING',...result.errors.map(e=>'Error: '+e),...result.warnings.map(e=>'Note: '+e),'','WIRING',...result.wiring.map(w=>w.part+': '+w.connection),'','SYNTHETIC PREVIEW',...result.preview.map(p=>p.label+': '+(p.action?p.action+' · '+(p.available?'advertised':'reference only'):(p.value===null?'Unavailable':String(p.value)))),result.note].join('\n');}
 $('guidedPreview').onclick=async()=>{$('guidedLegend').replaceChildren();try{const result=await window.bridge.guidedPreview({board:$('guidedBoard').value,template:$('guidedTemplate').value});guidedDraft=result.valid?result.profile:null;showGuided(result);$('guidedSave').disabled=!guidedDraft;}catch(error){guidedDraft=null;$('guidedSave').disabled=true;$('guidedResult').textContent=error.message;}};
 for(const id of ['guidedBoard','guidedTemplate'])$(id).onchange=()=>{$('guidedLegend').replaceChildren();guidedDraft=null;$('guidedSave').disabled=true;$('guidedResult').textContent='Selection changed. Preview the starter to review its wiring.';};
 $('guidedReview').onclick=async()=>{$('guidedLegend').replaceChildren();try{commit();const result=await window.bridge.guidedPreview({profile:model});showGuided(result);guidedDraft=null;$('guidedSave').disabled=true;}catch(error){$('guidedResult').textContent=error.message;}};
 $('guidedSave').onclick=async()=>{if(!guidedDraft)return;try{load(structuredClone(guidedDraft));await save();guidedDraft=null;$('guidedSave').disabled=true;$('guidedResult').textContent='Saved as a new design. Review the advanced editor and wiring, then program when ready. No board or game commands were sent.';}catch(error){$('guidedResult').textContent=error.message;}};
 $('newPanel').onclick=fresh;$('savePanel').onclick=safely(save);$('sharePanel').onclick=safely(async()=>{await save();await window.bridge.sharePanel(model.id);});$('importPanel').onclick=safely(async()=>{const p=await window.bridge.importPanel();if(p)load(p);});$('savedPanels').onchange=()=>{const p=saved.find(p=>p.id===$('savedPanels').value);if(p)load(p);};
 for(const kind of ['button','switch','readout','led'])$('add'+kind[0].toUpperCase()+kind.slice(1)).onclick=safely(()=>add(kind));
 $('starterPanel').onclick=()=>{fresh();for(const [label,path]of [['Speed','vehicle.state.flight.instruments.speed'],['Radar alt','vehicle.state.flight.instruments.radar_altitude'],['Gear',gear],['Health','actor.vitals.health.current']])model.components.push({id:uid(6),kind:'readout',label,path});selected=0;list();properties();};
 $('removeComponent').onclick=()=>{model.components.splice(selected,1);selected=Math.min(selected,model.components.length-1);list();properties();};
 for(const name of ['componentLabel','componentPin','componentAction','componentField','switchOn','switchOff','offAction','ledPin','ledField','ledOperator','ledMatch','ledEffect','ledColor','ledBrightness','ledPeriod'])$(name).onchange=()=>{commit();list();};
 $('ledCase').onchange=()=>ruleProperties(Number($('ledCase').value));$('addRule').onclick=()=>{commit();const c=model.components[selected];if(c.rules.length>=4)return;$('programResult').textContent='Added rule. Earlier matching rules take priority.';c.rules.push({operator:'equals',match:'true',effect:'solid',color:'#ffffff',brightness:64,periodMs:2400});ruleProperties(c.rules.length-1);};$('removeRule').onclick=()=>{const c=model.components[selected];if(c.rules.length>1)c.rules.splice(Number($('ledCase').value),1);ruleProperties();};
 $('switchField').onchange=()=>{switchValues();commit();};
 $('panelBoard').onchange=()=>{if($('panelBoard').value==='@master'){$('panelBoard').value=model.board;document.dispatchEvent(new Event('open-master'));return;}model.board=$('panelBoard').value;let n=0;for(const c of model.components)if(c.pin!==undefined)c.pin=boards[model.board].pins[n++];list();properties();};$('panelTransport').onchange=()=>$('wifiFields').classList.toggle('hidden',$('panelTransport').value!=='wifi');$('refreshProgramPorts').onclick=safely(portList);
 async function upload(){await save();const port=$('programPort').value;if(!port)throw Error('Choose a COM port');if(!$('confirmFlash').checked)throw Error('Check Replace the selected board program first');const canonical=boards[model.board].firmware??model.board;const target=avr()?model.id:['esp32c3supermini','esp32s2mini'].includes(canonical)?canonical:canonical+($('panelTransport').value==='wifi'?'-wifi':'');$('programResult').textContent='Uploading. Keep the board connected.';$('flashBoard').disabled=true;try{const result=await window.bridge.flash(port,target,true);$('programResult').textContent=result.message;}finally{$('flashBoard').disabled=false;$('confirmFlash').checked=false;}}
 $('flashBoard').onclick=safely(upload);$('programPanel').onclick=safely(async()=>{if(avr()){await upload();return;}await save();const port=$('programPort').value;if(!port)throw Error('Choose a COM port');await window.bridge.device(port,true,'json');await new Promise(r=>setTimeout(r,2000));const wifi=$('panelTransport').value==='wifi'?{ssid:$('wifiSsid').value,password:$('wifiPassword').value,host:$('wifiHost').value}:null;const ack=await window.bridge.programPanel(model.id,port,wifi);$('programResult').textContent=ack.message;$('wifiPassword').value='';$('config').value=JSON.stringify((await window.bridge.snapshot()).config,null,2);});
 async function update(){if(document.hidden||document.getElementById("editor").classList.contains("hidden")){setTimeout(update,1000);return;}try{const s=await window.bridge.snapshot();$('flashLog').textContent=s.flash.log.join('\n');if(!$('wifiHost').value&&s.network.addresses.length)$('wifiHost').value=s.network.addresses[0];if($('gameActionChoices').dataset.sig!==JSON.stringify(s.actions)){$('gameActionChoices').dataset.sig=JSON.stringify(s.actions);options('gameActionChoices',s.actions.map(a=>[a,actionLabels.get(a)?.label??a,actionLabels.get(a)?.description]));}}catch{}setTimeout(update,700);}
 void Promise.all([window.bridge.hardware(),window.bridge.catalog(),window.bridge.reference()]).then(([h,f,r])=>{actionLabels=new Map(r.entries.filter(e=>e.kind==='input').map(e=>[e.key,e]));boards=h.boards;fields=f;options('guidedBoard',Object.entries(boards).map(([key,b])=>[key,b.label]));options('panelBoard',Object.entries(boards).map(([key,b])=>[key,b.label]));const masterGroup=document.createElement('optgroup');masterGroup.label='Master controller — separate routing firmware';masterGroup.append(new Option('DCSBIOSKit DCS-BIOS Master Controller · setup / I/O','@master'));$('panelBoard').append(masterGroup);fresh();void savedList();});void portList();void update();
})();

document.getElementById('openWifiSetup').onclick=async()=>{try{const p=document.getElementById('programPort').value;await window.bridge.device(p,true,'json');await new Promise(r=>setTimeout(r,500));document.getElementById('programResult').textContent=await window.bridge.wifiSetup(p);}catch(e){document.getElementById('programResult').textContent=e.message;}};
