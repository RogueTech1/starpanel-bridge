const $ = id => document.getElementById(id);
let initial = true, tabletQrExpires=0, tabletQrLan='';
function hideTabletQr(){tabletQrExpires=0;tabletQrLan='';$('tabletQrImage').removeAttribute('src');$('tabletQrPanel').classList.add('hidden');}
const handle = fn => async () => {try {await fn();} catch (e) {$('result').textContent = e.message;$('appNoticeText').textContent=e.message;$('appNotice').classList.remove('hidden');}};
$('dismissNotice').onclick=()=>$('appNotice').classList.add('hidden');
document.addEventListener('page-change',()=>$('appNotice').classList.add('hidden'));
async function ports() {
  const list = await window.bridge.ports();
  for(const id of ['ports','masterPort']){const selected=$(id).value;$(id).replaceChildren();for(const p of list){const o=document.createElement('option');o.value=p.path;o.textContent=`${p.path} ${p.manufacturer??''}`;$(id).append(o);}if(list.some(p=>p.path===selected))$(id).value=selected;}
}
$('refresh').onclick = handle(ports);
$('connect').onclick = handle(async () => {if ($('ports').value) await window.bridge.device($('ports').value, true, $('protocol').value);});
$('refreshMasterPorts').onclick=async()=>{try{await ports();}catch(e){$('masterResult').textContent=e.message;}};
$('connectMaster').onclick=async()=>{try{if(!$('masterPort').value)throw Error('Select the identified master USB port');await window.bridge.device($('masterPort').value,true,'dcsbios-master');$('masterResult').textContent='Master connection requested at 250000 baud. This port is protected from panel firmware uploads.';}catch(e){$('masterResult').textContent=e.message;}};
document.addEventListener('open-master',()=>{document.querySelector('[data-tab="master"]').click();$('master').scrollIntoView({block:'start'});});
$('flashMaster').onclick=async()=>{try{
  if(!$('confirmMasterFlash').checked)throw Error('Confirm replacing the Master Controller routing firmware first');
  if(!$('masterPort').value)throw Error('Select and connect the identified master USB port first');
  $('flashMaster').disabled=true;
  try{$('masterResult').textContent=(await window.bridge.flashMaster($('masterPort').value,true)).message;}finally{$('flashMaster').disabled=false;$('confirmMasterFlash').checked=false;}
}catch(e){$('masterResult').textContent=e.message;}};
$('mode').onchange = handle(async () => {await window.bridge.mode($('mode').value === 'demo');});
$('arm').onchange = handle(() => window.bridge.arm($('arm').checked));
$('networkEnable').onchange = handle(() => window.bridge.network($('networkEnable').checked));
$('showToken').onclick = handle(async () => {
  const hidden = $('networkToken').classList.contains('hidden');
  $('networkToken').textContent = hidden ? await window.bridge.networkToken() : '';
  $('networkToken').classList.toggle('hidden', !hidden);
  $('showToken').textContent = hidden ? 'Hide pairing key' : 'Show pairing key';
});
$('save').onclick = async () => {try {await window.bridge.saveConfig($('config').value);  $('saveResult').textContent = 'Saved. Reconnect your panels.';} catch(e) {$('saveResult').textContent = e.message;}};
async function refresh() {
  if(document.hidden){setTimeout(refresh,1000);return;}
  try {
    const s = await window.bridge.snapshot(); const p = s.packet;
    $('tabletEnable').checked=s.tablet.enabled;$('tabletAddress').textContent=s.tablet.listening?s.network.addresses.map(a=>'http://'+a+':'+s.tablet.port).join('\n')+'\n'+s.tablet.paired+' paired sessions':'Tablet sharing disabled';
    const addressSelect=$('tabletQrAddress'),addressSignature=s.network.addresses.join('|');if(addressSelect.dataset.addresses!==addressSignature){const prior=addressSelect.value;addressSelect.replaceChildren(...s.network.addresses.map(address=>{const option=document.createElement('option');option.value=address;option.textContent=address;return option;}));if(s.network.addresses.includes(prior))addressSelect.value=prior;addressSelect.dataset.addresses=addressSignature;}
    $('tabletQrGenerate').disabled=!s.network.addresses.length;if(!s.tablet.listening||tabletQrExpires&&(!s.network.addresses.includes(tabletQrLan)||Date.now()>=tabletQrExpires))hideTabletQr();if(tabletQrExpires)$('tabletQrStatus').textContent='Scan to join · '+Math.ceil((tabletQrExpires-Date.now())/1000)+' seconds remaining';
    if(document.activeElement!==$('gameProfile'))$('gameProfile').value=s.gameProfile;
    $('observationStats').textContent=s.observation.frames+' received frames · '+s.observation.paths+' populated paths · '+s.observation.fps.toFixed(1)+' frames/s';
    document.dispatchEvent(new CustomEvent('bridge-snapshot',{detail:s}));
    if (initial) {$('config').value = JSON.stringify(s.config, null, 2); initial = false;}
    $('mode').value = s.demo ? 'demo' : 'live';
    $('networkEnable').checked = s.network.enabled;
    $('networkStatus').textContent = `${s.network.listening ? 'Listening' : 'Disabled or unavailable'} · TCP ${s.network.port}\nPC addresses: ${s.network.addresses.join(', ') || 'No LAN address detected'}`;
    $('networkClients').textContent = s.network.clients.map(c => `${c.name} · ${c.address} · ${c.fields.join(', ')}`).join('\n');
    const next=$('homeNextAction');next.dataset.go=s.demo||p.stale?'game':!s.tablet.listening?'tablet':'screens';next.textContent=s.demo?'Connect to live game ↗':p.stale?'Set up game connection ↗':!s.tablet.listening?'Connect a tablet ↗':'Open telemetry screen ↗';
    const ship=s.raw?.vehicle?.state?.class_name?.replaceAll('_',' ')||'No ship reported';
    $('status').textContent=s.demo?'Simulator running · Generated data; no game commands are sent.':p.stale?'Waiting for Star Citizen · Open Game connection to check your setup.':'Connected to Star Citizen · Live controls '+(s.allowActions?'on':'paused');
    $('gameConnectionState').textContent=s.demo?'Simulator is selected. Choose Live game now or start Star Citizen for automatic detection.':p.stale?(p.error||'Waiting for telemetry. Check the game version and passphrase below.'):'Connected · Receiving fresh game telemetry.';
    $('gameConnectionState').classList.toggle('connected',!s.demo&&!p.stale);
    $('homeGameState').classList.toggle('positive',!s.demo&&!p.stale);$('homeControlState').classList.toggle('positive',s.allowActions&&s.inputsSupported);$('homeTabletState').classList.toggle('positive',s.tablet.listening);
    $('homeGameState').textContent=s.demo?'Simulator':p.stale?'Waiting for game':'Connected';
    $('homeGameDetail').textContent=s.demo?'Preview panels with generated values.':'Star Citizen '+s.gameProfile+' · '+(p.stale?'No fresh telemetry':ship);
    $('homeControlState').textContent=s.demo?'Read-only':!s.inputsSupported?'Read-only':s.allowActions?'Enabled':'Paused';
    $('homeControlDetail').textContent=s.demo?'Simulator previews do not send commands.':!s.inputsSupported?'This game profile provides readouts only.':p.stale?'Commands wait for fresh game data.':s.actions.length+' API controls available.';
    $('homeTabletState').textContent=s.tablet.listening?'Ready to connect':'Not sharing';
    $('homeTabletDetail').textContent=s.tablet.listening?(s.tablet.paired||0)+' paired browser sessions.':'Show a QR to start your tablet cockpit.';
    const hardwareCount=s.devices.filter(d=>d.open).length+s.network.clients.length;
    $('homeHardwareState').textContent=hardwareCount+' connected';
    $('homeHardwareDetail').textContent=s.devices.length?'USB boards and Wi-Fi panels.':'No USB boards connected. Tablet use works without hardware.';
    $('mappingNotice').classList.toggle('hidden',!s.disabledLegacyInputs?.length);$('mappingNotice').textContent=s.disabledLegacyInputs?.length?s.disabledLegacyInputs.length+' legacy input mappings are disabled. Replace them with API actions in the panel designer.':'';
    if(!$('raw').classList.contains('hidden'))$('connectionDetail').textContent=(s.demo?'SIMULATOR':'LIVE GAME')+' · '+s.gameProfile+' · '+s.actions.length+' advertised API actions\n'+(p.stale?'Stale telemetry':'Frame age: '+p.age_ms+' ms')+'\n'+(p.error||'USB and IP publishing at 5 Hz.');
    $('arm').disabled=s.demo||!s.inputsSupported;
    $('status').classList.toggle('good', !p.stale); $('arm').checked = s.allowActions;
    $('values').replaceChildren();
    for (const [key, value] of Object.entries(p.values)) {
      const card = document.createElement('div'); card.className = 'value';
      const label = document.createElement('small'); label.textContent = key.replaceAll('_', ' ');
      const content = document.createElement('strong');
      content.textContent = value === null ? '—' : typeof value === 'number' ? String(Math.round(value * 100) / 100) : String(value).replace('VEHICLE_COMPONENT_DEPLOYMENT_STATE_', '');
      const gaugePath=s.config.fields[key];
      if(value!==null&&typeof gaugePath==='string'&&gaugePath.endsWith('.current')){
        let max=s.raw;for(const part of gaugePath.replace(/\.current$/,'.max').split('.'))max=max?.[part];
        if(typeof max==='number'&&max>0)content.textContent=`${value} / ${max}`;
      }
      card.append(label, content); $('values').append(card);
    }
    const deviceSignature=JSON.stringify(s.devices);if($('devices').dataset.signature!==deviceSignature){$('devices').dataset.signature=deviceSignature;
    $('devices').replaceChildren();$('masterDevices').replaceChildren();
    for (const d of s.devices) {
      const row = document.createElement('div'); row.className = 'device';
      const label = document.createElement('span'); label.textContent = `${d.name} · ${d.port} · ${d.open ? 'connected' : 'reconnecting'}${d.info?.board?' · '+d.info.board:''}${d.info?.setupActive?' · Wi-Fi setup: '+d.info.setupSsid+' / http://192.168.4.1/ (password StarPanel123)':''}`;
      const button = document.createElement('button'); button.textContent = 'Disconnect'; button.onclick = handle(() => window.bridge.device(d.port, false));
      row.append(label, button); $(d.role==='master'?'masterDevices':'devices').append(row);
    }
    if(!s.devices.some(d=>d.role!=='master')){const empty=document.createElement('p');empty.className='empty-state';empty.textContent='No USB panels connected. Select a port above, or create your first design.';$('devices').append(empty);}
    }
    // Preserve focused buttons across updates for keyboard and mouse operation.
    const signature = JSON.stringify([s.config.buttons, s.actions, p.stale, s.demo, s.allowActions]);
    if ($('controls').dataset.signature !== signature) {
      $('controls').dataset.signature = signature; $('controls').replaceChildren();
      for (const [name, action] of Object.entries(s.config.buttons)) {
        const b = document.createElement('button'); b.textContent = name; b.title = action;
        b.disabled = !!s.config.switches?.[name] || p.stale || !s.actions.includes(action) || s.demo || !s.allowActions;
        b.onclick = handle(async () => {$('result').textContent = JSON.stringify(await window.bridge.press(name), null, 2);});
        $('controls').append(b);
      }
    }
    $('switchStatus').textContent=Object.entries(s.switchStatus??{}).map(([name,status])=>`${name}: ${status}`).join('\n')||'No maintained-switch positions received.';
    if(!$('master').classList.contains('hidden'))$('masterFlashLog').textContent=s.flash.log.join('\n');
    if(document.activeElement!==$('apiPort'))$('apiPort').value=s.apiEndpoint.split(':').at(-1);$('apiEndpoint').textContent=s.apiEndpoint;$('passphraseStatus').textContent=s.packet?.error?.startsWith('Game access refused')?s.packet.error:s.gamePassphraseSaved?'A passphrase is saved.':'No passphrase saved.';
    if(!$('raw').classList.contains('hidden')){$('rawFrame').textContent = JSON.stringify(s.raw, null, 2); $('log').textContent = s.logs.map(l => `${l.time} ${l.message}`).join('\n');}
  } catch(e) {$('status').textContent = e.message;}
  setTimeout(refresh, 400);
}
void ports(); void refresh();
for(const button of document.querySelectorAll('[data-help]'))button.onclick=handle(()=>window.bridge.help(button.dataset.help));
$('enableTelemetry').onclick=handle(async()=>{$('setupResult').textContent=await window.bridge.enableTelemetry();});
$('saveApiPort').onclick=async()=>{try{$('apiPortResult').textContent=await window.bridge.telemetryPort(Number($('apiPort').value));}catch(e){$('apiPortResult').textContent=e.message;}};
if(localStorage.getItem('setupCollapsed')==='true')$('welcome').open=false;
$('welcome').addEventListener('toggle',()=>localStorage.setItem('setupCollapsed',String(!$('welcome').open)));

async function saveGamePassphrase(value){try{$('gamePassphrase').value='';$('passphraseResult').textContent=await window.bridge.gamePassphrase(value);}catch(e){$('passphraseResult').textContent=e.message;}}
$('saveGamePassphrase').onclick=()=>saveGamePassphrase($('gamePassphrase').value);
$('clearGamePassphrase').onclick=()=>saveGamePassphrase('');

$('tabletEnable').onchange=async()=>{try{await window.bridge.tabletEnable($('tabletEnable').checked);}catch(e){$('tabletResult').textContent=e.message;}};
$('tabletPairKey').onclick=async()=>{const hidden=$('tabletKey').classList.contains('hidden');$('tabletKey').textContent=hidden?await window.bridge.tabletToken():'';$('tabletKey').classList.toggle('hidden',!hidden);};
$('tabletReset').onclick=async()=>{hideTabletQr();$('tabletResult').textContent=await window.bridge.tabletReset();$('tabletKey').textContent='';$('tabletKey').classList.add('hidden');};
$('saveGameProfile').onclick=async()=>{try{$('gameProfileResult').textContent=await window.bridge.gameProfile($('gameProfile').value);initial=true;}catch(e){$('gameProfileResult').textContent=e.message;}};

$('tabletQrGenerate').onclick=async()=>{try{if(!$('tabletEnable').checked){await window.bridge.tabletEnable(true);$('tabletEnable').checked=true;}const address=$('tabletQrAddress').value;const qr=await window.bridge.tabletQr(address);tabletQrExpires=qr.expires;tabletQrLan=address;$('tabletQrImage').src=qr.image;$('tabletQrPanel').classList.remove('hidden');$('tabletQrStatus').textContent=qr.address+' · Scan to pair';}catch(e){$('tabletResult').textContent=e.message;}};
$('tabletQrHide').onclick=hideTabletQr;
$('tabletQrAddress').onchange=hideTabletQr;

document.getElementById('openDisplay').onclick=async()=>{const button=document.getElementById('openDisplay');button.disabled=true;try{const result=await window.bridge.openDisplay(document.getElementById('displayView').value);document.getElementById('displayResult').textContent=result.message;}catch(error){document.getElementById('displayResult').textContent=error.message;}finally{button.disabled=false;}};
