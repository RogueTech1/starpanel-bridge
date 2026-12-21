const {app, BrowserWindow, ipcMain, Tray, Menu, dialog, shell, clipboard, safeStorage} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const {randomBytes} = require('node:crypto');
const base = path.resolve(__dirname, '..');
let win, bridge, schema, Game, loadSchema, Bridge, NetworkPanels, network, catalog, ports, validateProfile, compileProfile, flashFirmware, logs = [];
const {gameRunning,sourceMonitor}=require('./source-monitor.cjs');
let sourceTimer,monitor;
function selectSource(demo){
  if(demo)monitor?.manualSimulator();
  start(demo);
  if(demo)void monitor?.poll();
}
let smokeActionCalls=0,programming=0;
let flashing=false, flashState={busy:false,log:[]},BOARDS,isAvr,ensureUniqueSlaveAddress,flashAvr,flashMaster,BIOS_FIELDS,localEndpoint;
const smoke = process.argv.includes('--smoke-test');
const liveCheck = process.argv.includes('--live-check');
const startHidden = process.argv.includes('--hidden');
let tray, trayMenu, quitting = false, trayTimer;
app.setName('StarPanel Bridge');
app.setAppUserModelId('net.nidavard.starcitizen-hardware-bridge');
app.setPath('userData', path.join(app.getPath('appData'), smoke ? 'StarCitizenHardwareBridge-Smoke' : liveCheck ? 'StarCitizenHardwareBridge-LiveCheck' : 'StarCitizenHardwareBridge'));
if (!app.requestSingleInstanceLock()) app.exit(0);
app.on('second-instance', () => {if (win) {win.show(); win.focus();}});
const userDir = app.getPath('userData');
fs.mkdirSync(userDir, {recursive: true});
const configPath = path.join(userDir, 'panel.json');
if (!fs.existsSync(configPath)) fs.copyFileSync(path.join(base, 'panel.json'), configPath);
const settingsPath = path.join(userDir, 'settings.json');
const panelsPath=path.join(userDir,'panels.json');
let panels=[];
try {panels=JSON.parse(fs.readFileSync(panelsPath));if(!Array.isArray(panels))panels=[];} catch {}
if(smoke)panels=[];
let settings = {demo: false, ports: []};
try {settings = {...settings, ...JSON.parse(fs.readFileSync(settingsPath))};} catch {}
if (!Array.isArray(settings.ports)) settings.ports = [];
if (typeof settings.networkToken !== 'string' || settings.networkToken.length !== 64) settings.networkToken = randomBytes(32).toString('hex');
let gamePassphrase='';
let tablet,TabletServer,displayServer,displayStart;
const displayWindows=new Set();
async function openDisplay(view){
 if(displayWindows.size>=8)throw Error('Close an existing telemetry screen before opening another');
 if(!['auto','ship','foot','replay'].includes(view))throw Error('Invalid screen view');
 if(!displayStart)displayStart=(async()=>{displayServer=new TabletServer({getBridge:()=>bridge,getCatalog:()=>catalog(schema),token:randomBytes(32).toString('hex'),host:'127.0.0.1',port:0,readOnlyOnly:true});await displayServer.start();})().catch(error=>{displayStart=null;throw error;});
 await displayStart;
 // CI viewport changes must not masquerade as an occluded/hidden live display.
 const screen=new BrowserWindow({width:1200,height:800,minWidth:640,minHeight:480,show:!smoke,title:'StarPanel Telemetry Screen',backgroundColor:'#101722',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:!smoke,partition:smoke?'starpanel-display-smoke':'persist:starpanel-displays'}});
 displayWindows.add(screen);screen.setMenuBarVisibility(false);screen.on('closed',()=>displayWindows.delete(screen));screen.webContents.setWindowOpenHandler(()=>({action:'deny'}));screen.webContents.on('will-navigate',event=>event.preventDefault());
 const {invite}=displayServer.createInvite({readOnly:true});await screen.loadURL('http://127.0.0.1:'+displayServer.port+(view==='replay'?'/replay':'/screen?view='+view+'#invite='+invite));
 return {readOnly:true,message:view==='replay'?'Read-only logbook opened. Load an example or sanitized recording.':'Screen opened. Move it to another monitor and choose Fullscreen.'};
}
async function restartTablet(){tablet?.stop();tablet=null;if(!settings.tabletEnabled)return;tablet=new TabletServer({getBridge:()=>bridge,getCatalog:()=>catalog(schema),token:settings.tabletToken});try{await tablet.start();}catch{log({message:'Tablet server could not start. Port 2944 may be in use.'});}}
let networkGeneration = 0, networkTask = Promise.resolve();
function restartNetwork() {
  const generation = ++networkGeneration;
  networkTask = networkTask.catch(() => {}).then(async () => {
    network?.stop(); network = null;
    if (!settings.networkEnabled || generation !== networkGeneration) return;
    const next = new NetworkPanels(bridge, {token: settings.networkToken}); network = next;
    try {await next.start();} catch (err) {next.stop(); log({time: new Date().toISOString(), message: `IP listener failed: ${err.message}`});}
  });
  return networkTask;
}
function saveSettings() {if (!smoke) fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));}
function openWindow() {if (win) {if (win.isMinimized()) win.restore(); win.show(); win.focus();}}
function updateTray() {
  if (!tray || tray.isDestroyed()) return;
  const fresh = bridge.panel.received !== null && Date.now() - bridge.panel.received <= 2000;
  const status = `${bridge.demo ? 'Simulator' : 'Live game'} · ${fresh ? 'Receiving' : 'Waiting for telemetry'}`;
  tray.setToolTip(`StarPanel Bridge\n${status}`);
  if (trayMenu?.items[0]?.label === status) return;
  trayMenu = Menu.buildFromTemplate([
    {label: status, enabled: false},
    {label: 'Open StarPanel Bridge', click: openWindow},
    {type: 'separator'},
    {label: 'Live game', type: 'radio', checked: !bridge.demo, click: () => start(false)},
    {label: 'Simulator', type: 'radio', checked: bridge.demo, click: () => selectSource(true)},
    {type: 'separator'},
    {label: 'Start with Windows', type: 'checkbox', enabled: app.isPackaged && !smoke,
      checked: app.isPackaged && app.getLoginItemSettings().openAtLogin,
      click: item => app.setLoginItemSettings({openAtLogin: item.checked, path: process.execPath, args: ['--hidden']})},
    {label: 'Quit', click: () => app.quit()}
  ]);
  tray.setContextMenu(trayMenu);
}
function log(entry) {logs.push(entry); logs = logs.slice(-80);}
function privateAddress(address){const parts=address.split('.').map(Number);return parts[0]===10||(parts[0]===192&&parts[1]===168)||(parts[0]===172&&parts[1]>=16&&parts[1]<=31);}
function start(demo) {
  if(flashing)return;
  bridge?.stop();
  const config = JSON.parse(fs.readFileSync(configPath));
  if(smoke)config.buttons={gear:'v_deploy_landing_system',lights:'v_lights',flashlight:'pl_toggle_flashlight'};
  const game=demo?{close(){}}:new Game(schema,localEndpoint(settings.telemetryPort??2942),gamePassphrase);
  const allowActions=!demo&&!smoke&&!liveCheck&&game.supports('TriggerGameAction');
  bridge = new Bridge({config, game, demo, allowActions});
  if(smoke){smokeActionCalls=0;const call=game.call.bind(game);game.call=(method,...args)=>{if(method==='TriggerGameAction')smokeActionCalls++;return call(method,...args);};}
  bridge.on('log', log);
  bridge.start();
  for (const port of settings.ports) {
    if (typeof port === 'string') bridge.attach(port);
    else if (port && typeof port.path === 'string') bridge.attach(port.path, ['dcsbios','dcsbios-master'].includes(port.protocol)?port.protocol:'json');
  }
  settings.demo = demo; saveSettings();
  trayMenu = null; updateTray();
  void restartNetwork();
  log({time: new Date().toISOString(), message: demo ? 'Simulator started. No game commands are sent.' : 'Connecting to local game API.'});
}
app.whenReady().then(async () => {
  ({Game, loadSchema} = await import('../src/game.mjs'));
  if(settings.gamePassphraseEncrypted){try{gamePassphrase=safeStorage.decryptString(Buffer.from(settings.gamePassphraseEncrypted,'base64'));}catch{log({message:'Saved game passphrase could not be decrypted. Enter it again.'});}}
  ({localEndpoint}=await import('../src/endpoint.mjs'));
  try{localEndpoint(settings.telemetryPort??2942);}catch{settings.telemetryPort=2942;}
  ({Bridge} = await import('../src/bridge.mjs'));
  ({TabletServer}=await import('../src/tablet-server.mjs'));
  if(typeof settings.tabletToken!=='string'||settings.tabletToken.length!==64)settings.tabletToken=randomBytes(32).toString('hex');
  ({NetworkPanels} = await import('../src/network.mjs'));
  ({validateProfile,compileProfile,BOARDS,isAvr,ensureUniqueSlaveAddress} = await import('../src/profiles.mjs'));
  ({flashAvr,flashMaster}=await import('../src/avr.mjs'));
  ({BIOS_FIELDS}=await import('../src/dcsbios.mjs'));
  ({flashFirmware} = await import('../src/flasher.mjs'));
  ({panelCatalog:catalog} = await import('../src/catalog.mjs'));
  const {describeOutput}=await import('../src/io-descriptions.mjs');
  const {assertApiAction}=await import('../src/api-only.mjs');
  ({SerialPort: ports} = await import('serialport'));
  // New installs target current LIVE; an explicitly saved legacy profile remains selectable.
  const profile5=settings.gameProfile!=='4.10.3';
  const local = (profile5&&!smoke)?(app.isPackaged?path.join(process.resourcesPath,'schema/ptu.desc'):path.join(base,'schema/local.desc')): smoke ? (app.isPackaged ? path.join(process.resourcesPath,'schema/ptu.desc') : path.join(base,'schema/local.desc')) : (app.isPackaged ? path.join(process.resourcesPath, 'schema/telemetry.desc') : path.join(base, 'schema/live/sc_extrait.desc'));
  schema = loadSchema(fs.existsSync(local) ? local : path.join(base, 'vendor/sc-telemetry-deck/schema/sc_extrait.desc'));
  const forceDemo=smoke||process.argv.includes('--demo');
  const automatic=!forceDemo&&!liveCheck&&process.platform==='win32';
  // Resolve saved Simulator mode before opening ports so a running game gets no synthetic frames.
  const alreadyPlaying=automatic&&settings.demo===true&&await gameRunning();
  start(smoke||(!liveCheck&&(forceDemo||(settings.demo===true&&!alreadyPlaying))));
  if(automatic){
    monitor=sourceMonitor({
      simulating:()=>bridge.demo,
      blocked:()=>quitting||flashing||flashState.busy||programming>0,
      switchLive:()=>start(false)
    });
    sourceTimer=setInterval(()=>void monitor.poll().catch(()=>log({time:new Date().toISOString(),message:'Automatic source switch failed. Choose Live game manually.'})),5000);
  }
  await restartTablet();
  tray = new Tray(path.join(__dirname, 'assets/icon.ico'));
  tray.on('double-click', openWindow); tray.on('click', openWindow);
  updateTray(); trayTimer = setInterval(updateTray, 1000);
  win = new BrowserWindow({width: 1220, height: 850, minWidth: 900, minHeight: 650, show: false,
    icon: path.join(__dirname, 'assets/icon.ico'),
    title: 'StarPanel Bridge', backgroundColor: '#101722',
    webPreferences: {preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true}});
  win.webContents.setWindowOpenHandler(() => ({action: 'deny'}));
  win.once('ready-to-show', () => {if (!smoke && !liveCheck && !startHidden) win.show();});
  win.on('close', event => {if (!quitting) {event.preventDefault(); win.hide();}});
  win.setMenuBarVisibility(false);
  win.webContents.on('will-navigate', event => event.preventDefault());
  require('./update-ipc.cjs')({app,ipcMain,win,shell,dialog,smoke,blocked:()=>flashing||flashState.busy||programming>0});
  win.loadFile(path.join(__dirname, 'index.html'));
  ipcMain.handle('snapshot', () => ({...bridge.status(), raw: bridge.panel.frame, logs,apiEndpoint:localEndpoint(settings.telemetryPort??2942),
    gameProfile:settings.gameProfile??'5.0',tablet:{...tablet?.status(),enabled:settings.tabletEnabled===true},observation:bridge.observation(),gamePassphraseSaved:Boolean(gamePassphrase),flash:flashState,
    network: {...(network?.status() ?? {listening: false, port: 2943, clients: []}), enabled: settings.networkEnabled === true,
      addresses: Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address).sort((a,b)=>Number(privateAddress(b))-Number(privateAddress(a)))}}));
  ipcMain.handle('network', async (_event, enabled) => {
    if (typeof enabled !== 'boolean') throw Error('Invalid network setting');
    settings.networkEnabled = enabled; saveSettings(); await restartNetwork();
  });
  ipcMain.handle('network-token', () => settings.networkToken);
  ipcMain.handle('telemetry-port',(_event,port)=>{if(flashing)throw Error('Wait for firmware upload to finish');const endpoint=localEndpoint(port);settings.telemetryPort=port;saveSettings();start(bridge.demo);return 'API client reconnected to '+endpoint+'. Game settings were not changed.';});
  ipcMain.handle('game-passphrase',(_event,value)=>{
    if(flashing)throw Error('Wait for firmware upload to finish');
    if(typeof value!=='string'||value.length>4096||/[^\x20-\x7e]/.test(value))throw Error('Enter a valid telemetry passphrase');
    const next=value.trim();
    if(next&&!safeStorage.isEncryptionAvailable())throw Error('Windows credential encryption is unavailable');
    const previous=settings.gamePassphraseEncrypted;
    if(next)settings.gamePassphraseEncrypted=safeStorage.encryptString(next).toString('base64');else delete settings.gamePassphraseEncrypted;
    try{saveSettings();}catch{if(previous)settings.gamePassphraseEncrypted=previous;else delete settings.gamePassphraseEncrypted;throw Error('Could not save the game passphrase');}
    gamePassphrase=next;start(bridge.demo);return next?'Passphrase saved securely. Game connection restarted.':'Passphrase removed. Game connection restarted.';
  });
  ipcMain.handle('open-display',(_event,view)=>openDisplay(view));
  ipcMain.handle('tablet-enable',async(_event,enabled)=>{if(typeof enabled!=='boolean')throw Error('Invalid setting');settings.tabletEnabled=enabled;saveSettings();await restartTablet();return tablet?.status()??{listening:false};});
  ipcMain.handle('tablet-qr',async(_event,address)=>{if(!tablet?.listening)throw Error('Enable local tablet sharing first');const addresses=Object.values(os.networkInterfaces()).flat().filter(a=>a&&a.family==='IPv4'&&!a.internal).map(a=>a.address);if(!addresses.includes(address))throw Error('Choose a current PC network address');const {invite,expires}=tablet.createInvite();const url='http://'+address+':'+tablet.port+'/#invite='+invite;const image=await require('qrcode').toDataURL(url,{width:360,margin:4,errorCorrectionLevel:'M'});return{image,expires,address:'http://'+address+':'+tablet.port};});
  ipcMain.handle('tablet-token',()=>settings.tabletToken);
  ipcMain.handle('tablet-reset',async()=>{settings.tabletToken=randomBytes(32).toString('hex');saveSettings();await restartTablet();return 'Pairing key rotated; existing tablet sessions revoked.';});
  ipcMain.handle('game-profile',(_event,value)=>{if(flashing)throw Error('Wait for upload');if(!['5.0','4.10.3'].includes(value))throw Error('Invalid schema profile');settings.gameProfile=value;const file=value==='5.0'?(app.isPackaged?path.join(process.resourcesPath,'schema/ptu.desc'):path.join(base,'schema/local.desc')):(app.isPackaged?path.join(process.resourcesPath,'schema/telemetry.desc'):path.join(base,'schema/live/sc_extrait.desc'));schema=loadSchema(file);saveSettings();start(bridge.demo);return 'Game schema changed; live controls enabled when supported.';});
  const {guidedDesign,reviewDesign}=await import('../src/guided-panel.mjs');
  ipcMain.handle('guided-preview',(_event,request)=>{if(!request||typeof request!=='object')throw Error('Choose a starter');const profile=request.profile??guidedDesign(request.board,request.template);if(JSON.stringify(profile).length>12000)throw Error('Design too large');return{profile,...reviewDesign(profile,new Set(catalog(schema).map(f=>f.path)),[...bridge.panel.actions])};});
  ipcMain.handle('panels',()=>panels);
  const {hardwareLibrary}=await import('../src/hardware-library.mjs');
  ipcMain.handle('hardware',()=>({boards:BOARDS,library:hardwareLibrary()}));
  ipcMain.handle('hardware-product',async(_event,id)=>{
    const item=hardwareLibrary().find(p=>p.id===id);if(!item?.url)throw Error('No vendor product link for this board');
    await shell.openExternal(item.url);
  });
  ipcMain.handle('share-panel',async(_event,id)=>{
    const p=panels.find(p=>p.id===id);if(!p)throw Error('Save the design first');
    const result=await dialog.showSaveDialog(win,{title:'Share panel design',defaultPath:`${p.name.replace(/[^a-zA-Z0-9-]/g,'-')}.starpanel.json`,filters:[{name:'StarPanel design',extensions:['json']}]});
    if(!result.canceled)fs.writeFileSync(result.filePath,JSON.stringify({format:'starpanel-1',panel:p},null,2));
  });
  ipcMain.handle('import-panel',async()=>{
    const result=await dialog.showOpenDialog(win,{title:'Import panel design',properties:['openFile'],filters:[{name:'StarPanel design',extensions:['json']}]});
    if(result.canceled)return null;if(fs.statSync(result.filePaths[0]).size>32000)throw Error('Design is too large');
    const data=JSON.parse(fs.readFileSync(result.filePaths[0]));if(data.format!=='starpanel-1')throw Error('Unsupported design format');
    validateProfile(data.panel,new Set(catalog(schema).map(f=>f.path)));return data.panel;
  });
  const links={citizenTelemetry:'https://github.com/sammgelfond/citizen-telemetry',tabletDeck:'https://nodiecode.github.io/tablet-deck/',bort:'https://github.com/charliefoxtwo/Bort',docs:'https://github.com/RogueTech1/starpanel-bridge#readme',issues:'https://github.com/RogueTech1/starpanel-bridge/issues',dcsbioskit:'https://dcsbioskit.com/',dcsbios:'https://github.com/DCS-Skunkworks/dcs-bios',releases:'https://github.com/RogueTech1/starpanel-bridge/releases'};
  ipcMain.handle('help',async(_event,key)=>{if(key==='offline'){await shell.openPath(app.isPackaged?path.join(process.resourcesPath,'docs'):path.join(base,'docs'));return;}if(!Object.hasOwn(links,key))throw Error('Unknown help link');await shell.openExternal(links[key]);});
  ipcMain.handle('enable-telemetry',async()=>{
    const {execFile}=require('node:child_process');
    await new Promise((resolve,reject)=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',"[Environment]::SetEnvironmentVariable('GRPC_CLIENT_SERVER_ENABLED','true','User')"],{windowsHide:true},e=>e?reject(e):resolve()));
    return 'Telemetry startup setting saved. Safely exit Star Citizen and fully quit RSI Launcher, then reopen the launcher and game. No restart is needed if already receiving.';
  });
  ipcMain.handle('save-panel',(_event,p)=>{
    validateProfile(p,new Set(catalog(schema).map(f=>f.path)));
    if(panels.length>=16&&!panels.some(old=>old.id===p.id))throw Error('Maximum 16 saved panels');
    const clean={id:p.id,name:p.name,board:p.board,address:p.address??1,components:p.components.map(c=>c.kind==='readout'?{id:c.id,kind:c.kind,label:c.label,path:c.path}:c.kind==='led'?{id:c.id,kind:c.kind,label:c.label,pin:c.pin,count:c.count??1,path:c.path,match:c.match,operator:c.operator??'equals',effect:c.effect??'pulse',color:c.color??'#ff0000',brightness:c.brightness??64,...(c.rules?{rules:c.rules.map(r=>({operator:r.operator??'equals',match:r.match,effect:r.effect??'solid',color:r.color??'#ff0000',brightness:r.brightness??64,periodMs:r.periodMs??2400}))}:{})}:{id:c.id,kind:c.kind,label:c.label,pin:c.pin,action:c.action,...(c.kind==='switch'?{path:c.path,onValue:c.onValue,offValue:c.offValue,offAction:c.offAction}:{})})};
    ensureUniqueSlaveAddress(clean,panels);
    panels=panels.filter(old=>old.id!==p.id);panels.push(clean);fs.writeFileSync(panelsPath,JSON.stringify(panels,null,2));return clean;
  });
  ipcMain.handle('program-panel',async(_event,id,port,wifi)=>{
    programming++;
    try{
    if(flashing)throw Error('Wait for firmware upload to finish');
    const p=panels.find(p=>p.id===id);if(!p)throw Error('Save the panel first');
    validateProfile(p,new Set(catalog(schema).map(f=>f.path)));
    const compiled=compileProfile(p,bridge.panel.config);
    compiled.device.transport=wifi?'wifi':'usb';
    if(wifi){
      if(typeof wifi.ssid!=='string'||!wifi.ssid.length||wifi.ssid.length>32||typeof wifi.password!=='string'||wifi.password.length>63||typeof wifi.host!=='string'||!/^([a-zA-Z0-9.-]){1,100}$/.test(wifi.host))throw Error('Enter a valid Wi-Fi SSID, password and PC address');
      compiled.device.wifi={ssid:wifi.ssid,password:wifi.password,host:wifi.host,port:2943,token:settings.networkToken};
      settings.networkEnabled=true;saveSettings();await restartNetwork();
      if(!network?.listening)throw Error('IP listener could not start. See connection log.');
    }
    const result=await bridge.program(port,compiled.device);
    bridge.panel.config=compiled.config;fs.writeFileSync(configPath,JSON.stringify(compiled.config,null,2));
    return result;
    }finally{programming--;}
  });
  ipcMain.handle('flash',async(_event,port,profile,confirmed)=>{
    if(confirmed!==true)throw Error('Confirm that replacing the board program is intended');
    if((settings.masterPorts??[]).includes(port))throw Error('This port is designated as a DCSBIOSKit master. Slave/panel firmware uploads are blocked. Use the separate slave programmer port.');
    if(flashing)throw Error('An upload is already running');
    const info=(await ports.list()).find(p=>p.path===port);if(!info)throw Error('Select a connected board');
    const design=panels.find(p=>p.id===profile);
    if(!design&&!['esp32s3','esp32','esp32c3','esp32c3supermini','esp32s2mini','esp32s3-wifi','esp32-wifi','esp32c3-wifi'].includes(profile))throw Error('Unsupported board target');
    if(design)validateProfile(design,new Set(catalog(schema).map(f=>f.path)));
    flashing=true;flashState={busy:true,log:['Connecting to the selected board…']};
    try {
      const serial=bridge.devices.get(port)?.port;
      const closed=serial?.isOpen?new Promise(resolve=>serial.once('close',resolve)):Promise.resolve();
      bridge.detach(port);await closed;
      const root=app.isPackaged?path.join(process.resourcesPath,'firmware-images'):path.join(base,'firmware-images');
      const progress=message=>{flashState.log.push(message);flashState.log=flashState.log.slice(-80);};
      const result=design&&isAvr(design.board)?await flashAvr({root,tools:app.isPackaged?path.join(process.resourcesPath,'tools/avrdude'):path.join(base,'tools/avrdude'),port,profile:design,progress}):await flashFirmware({info,root,profile,progress});
      if(design&&isAvr(design.board)){const compiled=compileProfile(design,bridge.panel.config);bridge.panel.config=compiled.config;fs.writeFileSync(configPath,JSON.stringify(compiled.config,null,2));}
      flashState.log.push(result.message);return result;
    }catch(err){flashState.log.push(err.message);throw err;}
    finally{flashing=false;flashState.busy=false;}
  });
  ipcMain.handle('flash-master',async(_event,port,confirmed)=>{
    if(confirmed!==true)throw Error('Confirm replacing the identified DCSBIOSKit Master firmware');
    if(flashing)throw Error('An upload is already running');
    if(!(settings.masterPorts??[]).includes(port))throw Error('Connect this port as DCSBIOSKit Main / Master Controller first');
    if(!(await ports.list()).some(p=>p.path===port))throw Error('Selected master port is disconnected');
    const controlsBeforeUpload=bridge.panel.allowActions;
    flashing=true;bridge.panel.allowActions=false;flashState={busy:true,log:['Uploading master routing firmware; live controls disabled.']};
    try{
      const serial=bridge.devices.get(port)?.port;
      const closed=serial?.isOpen?new Promise(resolve=>serial.once('close',resolve)):Promise.resolve();
      bridge.detach(port);await closed;
      const root=app.isPackaged?path.join(process.resourcesPath,'firmware-images'):path.join(base,'firmware-images');
      const tools=app.isPackaged?path.join(process.resourcesPath,'tools/avrdude'):path.join(base,'tools/avrdude');
      const result=await flashMaster({root,tools,port,confirmed:true,progress:message=>{flashState.log.push(message);flashState.log=flashState.log.slice(-80);}});
      await new Promise(resolve=>setTimeout(resolve,1200));bridge.attach(port,'dcsbios-master');flashState.log.push(result.message);return result;
    }catch(e){flashState.log.push(e.message);throw e;}finally{bridge.panel.allowActions=controlsBeforeUpload;flashing=false;flashState.busy=false;}
  });
  ipcMain.handle('ports', () => ports.list());
  ipcMain.handle('wifi-setup',(_event,port)=>{const d=bridge.devices.get(port);if(!d||d.protocol==='dcsbios'||!d.port?.isOpen)throw Error('Connect the ESP32 with USB JSON first');bridge.send(d,{v:1,type:'wifi_setup'});return 'Setup requested. Connect to the StarPanel Wi-Fi network (password StarPanel123), then open http://192.168.4.1/';});
  ipcMain.handle('catalog', () => catalog(schema).map(f=>({...f,...describeOutput(f.path),bios:BIOS_FIELDS[f.path]??null})));
  const {buildReference}=await import('../src/reference.mjs');
  const referenceSchema=file=>catalog(loadSchema(app.isPackaged?path.join(process.resourcesPath,'schema',file==='live'?'telemetry.desc':'ptu.desc'):path.join(base,'schema',file==='live'?'live/sc_extrait.desc':'local.desc')));
  const liveReferenceFields=referenceSchema('live'),ptuReferenceFields=referenceSchema('ptu');
  const referenceEntries=()=>buildReference({activeFields:catalog(schema),liveFields:liveReferenceFields,ptuFields:ptuReferenceFields,actions:JSON.parse(fs.readFileSync(path.join(__dirname,'assets/input-reference.json'))).actions,advertisedActions:[...bridge.panel.actions,...(bridge.actionDetails??[])],config:bridge.panel.config});
  ipcMain.handle('reference-data',()=>({entries:referenceEntries(),actionVersion:JSON.parse(fs.readFileSync(path.join(__dirname,'assets/input-reference.json'))).game_version}));
  ipcMain.handle('reference-copy',(_event,id,format)=>{
    if(!['mapping','component','arduino','key'].includes(format))throw Error('Unknown reference format');
    const entry=referenceEntries().find(e=>e.id===id);if(!entry)throw Error('Unknown reference entry');
    const text=format==='key'?entry.key:entry.snippets[format];if(!text)throw Error('No example available for this entry');
    clipboard.writeText(text);return 'Copied '+format+' to clipboard.';
  });
  ipcMain.handle('input-reference',()=>JSON.parse(fs.readFileSync(path.join(__dirname,'assets/input-reference.json'))));
  ipcMain.handle('mode', (_event, demo) => {if (typeof demo !== 'boolean') throw Error('Invalid mode'); selectSource(demo);});
  ipcMain.handle('arm', (_event, enabled) => {if(flashing)throw Error('Controls are temporarily paused during firmware upload');if (typeof enabled !== 'boolean') throw Error('Invalid state');if(enabled&&bridge.demo)throw Error('Simulator is read-only');if(enabled&&!bridge.status().inputsSupported)throw Error('This game version exposes read-only telemetry');bridge.panel.allowActions = enabled;});
  ipcMain.handle('device', async (_event, port, attach, protocol = 'json') => {
    if(flashing)throw Error('Wait for firmware upload to finish');
    if (typeof port !== 'string' || typeof attach !== 'boolean') throw Error('Invalid device');
    if (!['json', 'dcsbios','dcsbios-master'].includes(protocol)) throw Error('Invalid protocol');
    if (attach && !(await ports.list()).some(p => p.path === port)) throw Error('Select a detected port');
    const existing=bridge.devices.get(port);
    if(attach&&existing&&(existing.protocol??'json')!==protocol){
      const closed=existing.port?.isOpen?new Promise(resolve=>existing.port.once('close',resolve)):Promise.resolve();
      bridge.detach(port);await closed;
    }
    settings.ports = settings.ports.filter(p => typeof p === 'string' ? p !== port : p.path !== port);
    if (attach) {bridge.attach(port, protocol); settings.ports.push({path: port, protocol});}
    else bridge.detach(port);
    if(attach&&protocol==='dcsbios-master')settings.masterPorts=[...new Set([...(settings.masterPorts??[]),port])];
    saveSettings();
  });
  ipcMain.handle('press', (_event, button) => {if (typeof button !== 'string') throw Error('Invalid button');if(bridge.demo)return{ok:false,message:'Simulator is read-only; no game commands were sent'};return bridge.press(button);});
  ipcMain.handle('save-config', (_event, text) => {
    if (typeof text !== 'string' || text.length > 32000) throw Error('Configuration too large');
    const config = JSON.parse(text);
    for(const action of Object.values(config.buttons??{}))assertApiAction(action);
    for(const rule of Object.values(config.switches??{})){assertApiAction(rule.onAction);assertApiAction(rule.offAction);}
    for (const key of ['fields', 'buttons']) {
      if (!config[key] || Array.isArray(config[key]) || typeof config[key] !== 'object') throw Error(`Missing ${key} object`);
      if (Object.keys(config[key]).length > 32) throw Error('Maximum 32 fields/buttons');
      for (const [alias, value] of Object.entries(config[key])) {
        if (!/^[a-z][a-z0-9_]{0,31}$/.test(alias) || typeof value !== 'string' || value.length > 200) throw Error('Invalid mapping');
      }
    }
    const valid = new Set(catalog(schema).map(row => row.path));
    for (const value of Object.values(config.fields)) if (!valid.has(value)) throw Error(`Unknown schema path: ${value}`);
    // Keep serial packets within the starter firmware buffer; use multiple panels for larger layouts.
    if (JSON.stringify(config.fields).length > 3000) throw Error('Too many field mappings');
    fs.copyFileSync(configPath, `${configPath}.bak`);
    fs.writeFileSync(`${configPath}.tmp`, JSON.stringify(config, null, 2) + '\n');
    fs.renameSync(`${configPath}.tmp`, configPath);
    const demo = bridge.demo; start(demo);
    return config;
  });
  if(liveCheck){
    const timeout=setTimeout(()=>{console.error('LIVE_CHECK_FAILED: no telemetry frames');app.exit(1);},15000);
    let count=0,finished=false;const began=Date.now();
    bridge.on('raw',async()=>{
      if(finished||++count<30)return;finished=true;clearTimeout(timeout);
      const out=path.join(userDir,'validation');fs.mkdirSync(out,{recursive:true});const status=bridge.status();
      fs.writeFileSync(path.join(out,'live-app-check.json'),JSON.stringify({frames:count,elapsedMs:Date.now()-began,packaged:app.isPackaged,inputsSupported:status.inputsSupported,packet:status.packet,actor:bridge.panel.frame?.actor?.vitals,ship:bridge.panel.frame?.vehicle?.state?.class_name},null,2));
      if(status.packet.stale||status.rpcInputsSupported){console.error('LIVE_CHECK_FAILED: invalid live state');app.exit(1);return;}
      win.show();await new Promise(resolve=>setTimeout(resolve,400));fs.writeFileSync(path.join(out,'live-app.png'),(await win.webContents.capturePage()).toPNG());console.log('LIVE_CHECK_OK');app.exit(0);
    });
  }
  if (smoke) {
    win.webContents.once('did-finish-load', async () => {
      win.show();
      const out = app.isPackaged ? path.join(userDir, 'validation') : path.join(base, 'validation'); fs.mkdirSync(out, {recursive: true});
      fs.rmSync(path.join(out,'desktop-error.txt'),{force:true});
      const errors = [];
      try {
        win.webContents.on('console-message', event => {if (/Error|Uncaught/.test(event.message)) errors.push(event.message);});
        const result = await win.webContents.executeJavaScript(`(async () => {
          document.querySelector('[data-tab="about"]').click();
          const check=document.getElementById('checkUpdates');
          if(!check.getClientRects().length)throw Error('Update check inaccessible');
          await check.onclick();
          if(!document.getElementById('updateStatus').textContent.startsWith('Up to date')||
             !document.getElementById('saveUpdate').hidden)throw Error('Update smoke failed');
          await check.onclick();
          const download=document.getElementById('saveUpdate'),cancel=document.getElementById('cancelUpdate');
          if(download.hidden||document.getElementById('updateBody').textContent!=='Offline fixture')throw Error('Update offer missing');
          const active=download.onclick();
          if(cancel.hidden||document.getElementById('updateProgress').hidden)throw Error('Missing progress');
          await cancel.onclick();await active;
          if(download.textContent!=='Retry download')throw Error('Cancel failed');
          await download.onclick();
          if(document.getElementById('revealUpdate').hidden||!document.getElementById('updateStatus').textContent.startsWith('Ready'))throw Error('Update retry failed');
          if(document.getElementById('finishUpdate').hidden)throw Error('Restart handoff unavailable');
          document.getElementById('laterUpdate').click();
          if(document.getElementById('finishUpdate').hidden||!document.getElementById('updateStatus').textContent.includes('Later'))throw Error('Deferral failed');
          if(!(await window.bridge.update('prepare')).error)throw Error('Smoke allowed real handoff');
          if((await window.bridge.update('install')).error===undefined)throw Error('Unexpected installation route');
          document.querySelector('[data-tab="home"]').click();
          await window.bridge.mode(true);
          await new Promise(resolve => setTimeout(resolve, 700));
          for(const [id,title]of [['home','Overview'],['game','Game connection'],['tablet','Tablet cockpit'],['screens','Telemetry screens'],['panels','Devices & controls'],['raw','Diagnostics']]){document.querySelector('nav [data-tab="'+id+'"]').click();if(document.querySelectorAll('.tab:not(.hidden)').length!==1||document.getElementById(id).classList.contains('hidden')||document.getElementById('pageTitle').textContent!==title||document.querySelectorAll('nav [aria-current="page"]').length!==1)throw Error('Workbench navigation failed: '+id);}
          document.querySelector('nav [data-tab="home"]').click();document.querySelector('#home [data-go="tablet"]').click();if(document.getElementById('tablet').classList.contains('hidden'))throw Error('Home tablet shortcut failed');
          if(document.getElementById('gamePassphrase').closest('.tab').id!=='game'||document.getElementById('tabletQrGenerate').closest('.tab').id!=='tablet')throw Error('Setup tools are not in dedicated pages');
          document.dispatchEvent(new KeyboardEvent('keydown',{key:'1',ctrlKey:true,bubbles:true}));if(document.getElementById('home').classList.contains('hidden'))throw Error('Workbench shortcut failed');
          if(document.getElementById('homeNextAction').dataset.go!=='game')throw Error('Simulator next step should connect the game');
          const screenReply=await window.bridge.openDisplay('auto');if(!screenReply.readOnly)throw Error('Screen is not read-only');
          const before = await window.bridge.snapshot();
          const ack = await window.bridge.press('gear');
          await new Promise(resolve => setTimeout(resolve, 300));
          const after = await window.bridge.snapshot();
          const fields = await window.bridge.catalog();
          const ports = await window.bridge.ports();
          document.querySelector('[data-tab="live"]').click();
          await new Promise(resolve=>setTimeout(resolve,1200));
          const liveRows=document.querySelectorAll('#liveRows tr').length;
          if(liveRows<3)throw Error('Live Data view did not receive current telemetry');
          document.querySelector('[data-tab="editor"]').click();
          document.getElementById('guidedTemplate').value='instruments';await document.getElementById('guidedPreview').onclick();if(!document.getElementById('guidedResult').textContent.includes('WIRING CHECK PASSED')||document.getElementById('guidedSave').disabled)throw Error('Guided preview failed');await document.getElementById('guidedSave').onclick();const guided=(await window.bridge.panels()).find(p=>p.name==='Guided instruments');if(guided?.components.length!==4)throw Error('Guided save failed');
          document.getElementById('newPanel').click();
          document.getElementById('panelName').value='Tray smoke panel';
          document.getElementById('addButton').click();
          document.getElementById('componentLabel').value='Gear';
          document.getElementById('componentAction').value='v_deploy_landing_system';
          document.getElementById('addReadout').click();
          await document.getElementById('savePanel').onclick();
          const designs=await window.bridge.panels();
          const design=designs.filter(p=>p.name==='Tray smoke panel').at(-1);
          if(!design||design.components.length!==2||design.components[0].action!=='v_deploy_landing_system')throw Error('Panel designer save failed');
          document.getElementById('addLed').click();
          document.getElementById('ledCount').value='7';
          await document.getElementById('savePanel').onclick();
          const logic=(await window.bridge.panels()).find(p=>p.id===design.id).components.find(c=>c.kind==='led');
          if(logic?.count!==7||logic.rules?.length!==3)throw Error('Seven-pixel rule designer failed');
          document.getElementById('addSwitch').click();
          await document.getElementById('savePanel').onclick();
          const maintained=(await window.bridge.panels()).find(p=>p.id===design.id).components.find(c=>c.kind==='switch');
          if(maintained?.offAction!=='v_retract_landing_system'||!maintained.path)throw Error('Maintained switch designer failed');
          document.querySelector('[data-tab="reference"]').click();
          await new Promise(resolve=>setTimeout(resolve,700));
          const filter=(id,value)=>{const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event(id==='referenceSearch'?'input':'change'));};
          filter('referenceDirection','input');
          const inputRows=document.querySelectorAll('.reference-entry').length;
          filter('referenceDirection','output');
          const outputRows=document.querySelectorAll('.reference-entry').length;
          if(inputRows<100||outputRows!==179)throw Error('Unified input/output reference failed');
          filter('referenceScope','derived');
          if(document.querySelectorAll('.reference-entry').length!==5||!document.getElementById('referenceDetail').textContent.includes('not a game protobuf field')||!document.getElementById('referenceReading').textContent.includes('Simulator computed value'))throw Error('Computed API readout labeling failed');
          filter('referenceScope','all');
          filter('referenceSearch','Landing gear position');
          if(document.querySelectorAll('.reference-entry').length!==1||!document.getElementById('referenceDetail').textContent.includes('Moving toward the deployed position.')||!document.getElementById('referenceDetail').textContent.includes('Retracting'))throw Error('Friendly purpose/state lookup failed');
          filter('referenceSearch','');
          filter('referenceScope','ptu');
          if(document.querySelectorAll('.reference-entry').length!==50)throw Error('PTU reference separation failed');
          filter('referenceScope','bus');
          if(document.querySelectorAll('.reference-entry').length!==4)throw Error('RS485 address filter failed');
          filter('referenceSearch','0x5010');
          if(document.querySelectorAll('.reference-entry').length!==1||!document.getElementById('referenceDetail').textContent.includes('StringBuffer<7>'))throw Error('Address lookup/code example failed');
          [...document.querySelectorAll('#referenceDetail button')].find(b=>b.textContent==='Add to designer').click();
          await new Promise(resolve=>setTimeout(resolve,100));
          if(document.getElementById('editor').classList.contains('hidden')||document.getElementById('componentField').value!=='vehicle.state.flight.instruments.speed')throw Error('Reference to designer failed');
          await document.getElementById('savePanel').onclick();
          let referenceMutations=0;const observer=new MutationObserver(()=>referenceMutations++);observer.observe(document.getElementById('reference'),{subtree:true,childList:true,characterData:true});
          await new Promise(resolve=>setTimeout(resolve,1300));observer.disconnect();
          if(referenceMutations)throw Error('Hidden reference continued rendering');
          document.getElementById('newPanel').click();
          document.querySelector('[data-tab="library"]').click();
          document.getElementById('libraryVendor').value='DCSBIOSKit';document.getElementById('libraryVendor').dispatchEvent(new Event('change'));
          if(document.querySelectorAll('#libraryCards article').length!==16)throw Error('Incomplete vendor hardware library');
          if(document.querySelector('#libraryCards article').dataset.product!=='master')throw Error('Master card is not prominent');
          const devkit=document.querySelector('[data-product="devkit"]');
          if(devkit.querySelectorAll('li').length!==3||[...devkit.querySelectorAll('button')].some(b=>b.textContent==='Use in new panel'))throw Error('DevKit role protection failed');
          [...document.querySelectorAll('[data-product="nano-shield"] button')].find(b=>b.textContent==='Use in new panel').click();
          if(document.getElementById('panelBoard').value!=='dcs-nano-shield'||document.getElementById('addressRow').classList.contains('hidden'))throw Error('Shield designer selection failed');
          document.getElementById('addButton').click();
          const pins=[...document.getElementById('componentPin').options].map(o=>Number(o.value));
          if([2,5,6,13].some(pin=>pins.includes(pin)))throw Error('Reserved shield pins offered');
          document.getElementById('savedPanels').value=design.id;document.getElementById('savedPanels').dispatchEvent(new Event('change'));
          const previousBoard=document.getElementById('panelBoard').value;
          document.getElementById('panelBoard').value='@master';document.getElementById('panelBoard').dispatchEvent(new Event('change'));
          if(document.getElementById('master').classList.contains('hidden')||document.getElementById('panelBoard').value!==previousBoard||!document.getElementById('master').textContent.includes('D3 TX enable'))throw Error('Separate master role navigation failed');
          let refused=false;try{await window.bridge.telemetryPort(65536);}catch{refused=true;}
          if(!refused)throw Error('Invalid API endpoint accepted');
          return {before: before.packet, after: after.packet, ack, fieldCount: fields.length, portCount: ports.length,
            cards: document.querySelectorAll('.value').length, status: document.getElementById('status').textContent,designerSaved:true,inputRows,outputRows,liveRows};
        })()`);
        const display=[...displayWindows][0];display.webContents.on('console-message',event=>{if(/Error|Uncaught/.test(event.message))errors.push(event.message);});display.show();
        await new Promise(resolve=>setTimeout(resolve,1000));
        const screenCheck=await display.webContents.executeJavaScript(`({cards:document.querySelectorAll('.display-card').length,status:document.getElementById('screenStatus').textContent,controls:document.querySelectorAll('[data-action]').length})`);
        await display.webContents.executeJavaScript(`document.getElementById('editScreen').click();if(document.getElementById('screenOptions').classList.contains('hidden')||!document.querySelectorAll('#screenChecks input').length)throw Error('Screen card options missing');document.getElementById('screenColumns').value='2';document.getElementById('screenColumns').dispatchEvent(new Event('change'));if(document.getElementById('screenGroups').dataset.columns!=='2')throw Error('Screen column selection failed');document.getElementById('screenColumns').value='3';document.getElementById('screenColumns').dispatchEvent(new Event('change'));document.getElementById('editScreen').click();`);
        if(!screenCheck.cards||screenCheck.status!=='SIMULATOR'||screenCheck.controls)throw Error('Telemetry screen rendering failed: '+JSON.stringify(screenCheck));
        await display.webContents.executeJavaScript(`if(!document.getElementById('screenGroups').classList.contains('instrument-canvas'))throw Error('Desktop instrument canvas missing');document.querySelector('.edit-layout').click();const move=document.querySelector('.grid-move');move.focus();move.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));if(!JSON.parse(localStorage.getItem('spScreensV1')).grid.ship)throw Error('Desktop grid not saved');document.querySelector('.edit-layout').click();`);
        fs.writeFileSync(path.join(out,'desktop-screen.png'),(await display.webContents.capturePage()).toPNG());
        await display.loadURL('http://127.0.0.1:'+displayServer.port+'/');await new Promise(resolve=>setTimeout(resolve,900));
        const tabletCheck=await display.webContents.executeJavaScript(`(async()=>{if(!document.getElementById('pair').classList.contains('hidden'))throw Error('Tablet did not reuse read-only session');if(document.getElementById('age').textContent!=='Synthetic telemetry')throw Error('Simulator mislabeled as live API data');const controls=[...document.querySelectorAll('[data-action]')];if(!controls.length||controls.some(b=>!b.disabled))throw Error('Simulator/display controls must be disabled');document.getElementById('theme').value='rsi';document.getElementById('theme').dispatchEvent(new Event('change'));if(document.body.dataset.theme!=='rsi')throw Error('Theme selection failed');return{disabledControls:controls.length,themeOptions:document.getElementById('theme').options.length};})()`);
        await display.webContents.executeJavaScript(`document.getElementById('showInstruments').click();if(document.getElementById('flight').dataset.page!=='instruments'||!document.querySelectorAll('.tablet-instrument-grid [data-readout]').length)throw Error('Tablet instrument page missing');document.getElementById('instrumentColumns').value='1';document.getElementById('instrumentColumns').dispatchEvent(new Event('change'));if(document.getElementById('flight').dataset.columns!=='1')throw Error('Tablet instrument customization failed');`);fs.writeFileSync(path.join(out,'desktop-tablet-instruments.png'),(await display.webContents.capturePage()).toPNG());await display.webContents.executeJavaScript(`document.getElementById('showCockpit').click();if(document.getElementById('flight').dataset.page!=='cockpit')throw Error('Cockpit return failed');`);
        // Exercise local layout editing through the served frontend, never the action route.
        clearInterval(bridge.demoTimer);
        const shipFrame=structuredClone(bridge.panel.frame);
        const readOrder=()=>display.webContents.executeJavaScript(`JSON.parse(localStorage.getItem('spTabletInstruments')).order`);
        const tabletEval=async code=>{const failure=await display.webContents.executeJavaScript(`(async()=>{try{${code};return null;}catch(error){return error.message;}})()`);if(failure)throw Error('Tablet UI: '+failure);};
        await display.webContents.executeJavaScript(`document.getElementById('showInstruments').click();document.querySelector('#instrumentOptions details').open=true;for(let i=0;i<4;i++)document.querySelector('[data-group="weapons"] [data-move="-1"]').click();if(!document.activeElement.closest('[data-group="weapons"]'))throw Error('Move lost keyboard focus');if(document.querySelector('[data-instrument-group]').dataset.instrumentGroup!=='weapons')throw Error('Rendered card did not move');`);
        const shipOrder=await readOrder();if(shipOrder.ship[0]!=='weapons')throw Error('Ship order not saved');
        await tabletEval(`const chooser=document.getElementById('mfdPreset'),saved=localStorage.getItem('spTabletInstruments');
          for(const preset of ['flight','scm','scan','quantum','combat','mining','salvage','engineer','']){
            chooser.value=preset;chooser.dispatchEvent(new Event('change'));
            if(chooser.value!==preset||document.querySelector('#flight [data-action]'))throw Error('MFD selection failed');
          }
          if(saved!==localStorage.getItem('spTabletInstruments'))throw Error('Presets overwrote personal layout');`);
        // Exercise LAN browser limitations on trusted loopback.
        await tabletEval(`Object.defineProperty(crypto,'randomUUID',{value:undefined});`);
        await tabletEval(`const pin=document.querySelector('[data-pin-widget="shield"]');if(!pin.checked)pin.click();if(!document.querySelector('[data-widget="shield"]'))throw Error('Pin widget failed');document.getElementById('namedLayoutName').value='Landing view';document.getElementById('saveNamedLayout').click();if(document.getElementById('namedLayoutSelect').options.length!==2)throw Error('Named layout save failed');document.querySelector('[data-group="weapons"] [data-move="1"]').click();document.getElementById('instrumentColumns').value='3';document.getElementById('instrumentColumns').dispatchEvent(new Event('change'));document.getElementById('applyNamedLayout').click();if(document.querySelector('[data-instrument-group]').dataset.instrumentGroup!=='weapons'||document.getElementById('flight').dataset.columns!=='1'||document.activeElement.id!=='namedLayoutSelect')throw Error('Named apply or focus failed');document.getElementById('instrumentColumns').value='2';document.getElementById('instrumentColumns').dispatchEvent(new Event('change'));document.getElementById('updateNamedLayout').click();document.getElementById('namedLayoutName').value='Cruise view';document.getElementById('renameNamedLayout').click();if(!document.getElementById('namedLayoutSelect').selectedOptions[0].textContent.includes('Cruise'))throw Error('Named rename failed');document.getElementById('saveNamedLayout').click();if(!document.getElementById('namedLayoutStatus').textContent.includes('already used'))throw Error('Duplicate layout name not rejected');document.getElementById('resetInstrumentLayout').click();if(document.getElementById('namedLayoutSelect').options.length!==2)throw Error('Reset deleted saved layout');document.getElementById('applyNamedLayout').click();if(document.querySelector('[data-instrument-group]').dataset.instrumentGroup!=='weapons'||document.getElementById('flight').dataset.columns!=='2')throw Error('Named update/reset restore failed');`);
        await display.webContents.executeJavaScript(`const alertForm=document.querySelector('#localAlerts form');alertForm.querySelector('input[type=number]').value='150';alertForm.requestSubmit();if(!document.querySelector('#localAlerts>p').textContent.includes('SIMULATED'))throw Error('Synthetic alert not labeled');if(!document.querySelector('#localAlerts').classList.contains('has-alerts'))throw Error('Threshold alert did not activate');`);
        await display.reload();await new Promise(resolve=>setTimeout(resolve,900));
        await display.webContents.executeJavaScript(`document.getElementById('showInstruments').click();if(document.querySelector('[data-instrument-group]').dataset.instrumentGroup!=='weapons')throw Error('Reload lost card order');if(document.getElementById('namedLayoutSelect').options.length!==2||!document.getElementById('namedLayoutSelect').options[1].textContent.includes('Cruise'))throw Error('Reload lost named layout');if(document.querySelectorAll('#localAlerts li').length!==1||!document.querySelector('#localAlerts').classList.contains('has-alerts'))throw Error('Reload lost local alert');`);
        bridge.receive({actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_ON_FOOT'},vitals:{health:{current:90,max:100}}}});
        await new Promise(resolve=>setTimeout(resolve,700));
        await tabletEval(`if(document.querySelector('[data-group="fuel"]'))throw Error('Foot layout contains ship card');if(document.getElementById('namedLayoutSelect').options.length!==1)throw Error('Ship profile exposed in Foot mode');document.getElementById('namedLayoutName').value='Suit view';document.getElementById('saveNamedLayout').click();document.querySelector('[data-group="vitals"] [data-move="1"]').click();if(document.querySelector('#localAlerts').classList.contains('has-alerts')||!document.querySelector('[data-alert-reading]').textContent.includes('Waiting for ship'))throw Error('Ship alert remained active on foot');`);
        const footOrder=await readOrder();if(JSON.stringify(footOrder.ship)!==JSON.stringify(shipOrder.ship)||footOrder.foot[0]==='vitals')throw Error('Mode orders not independent');
        await display.webContents.executeJavaScript(`document.getElementById('resetInstrumentLayout').click();`);
        const resetOrder=await readOrder();if(resetOrder.foot[0]!=='vitals'||JSON.stringify(resetOrder.ship)!==JSON.stringify(shipOrder.ship))throw Error('Reset changed other mode');
        await tabletEval(`if(document.getElementById('namedLayoutSelect').options.length!==2)throw Error('Foot reset deleted profile');document.getElementById('deleteNamedLayout').click();if(document.getElementById('namedLayoutSelect').options.length!==1)throw Error('Profile deletion failed');const profiles=JSON.parse(localStorage.getItem('spNamedLayouts'));if(profiles.length!==1||profiles[0].domain!=='ship')throw Error('Delete changed other mode library');`);
        bridge.receive(shipFrame);await new Promise(resolve=>setTimeout(resolve,700));
        bridge.panel.disconnect('Synthetic disconnect test');await new Promise(resolve=>setTimeout(resolve,700));
        await display.webContents.executeJavaScript(`if(document.querySelector('#localAlerts').classList.contains('has-alerts')||!document.querySelector('#localAlerts>p').textContent.includes('paused'))throw Error('Disconnected alert not paused');`);
        bridge.receive(shipFrame);await new Promise(resolve=>setTimeout(resolve,700));
        await display.webContents.executeJavaScript(`if(!document.querySelector('#localAlerts').classList.contains('has-alerts'))throw Error('Fresh alert did not resume');const toggle=document.querySelector('#localAlerts li input');toggle.click();if(document.querySelector('#localAlerts').classList.contains('has-alerts'))throw Error('Disabled alert active');toggle.click();document.querySelector('#localAlerts details').open=true;`);
        await display.webContents.executeJavaScript(`if(document.querySelector('[data-instrument-group]').dataset.instrumentGroup!=='weapons')throw Error('Ship switch lost saved order');document.querySelector('#instrumentOptions details').open=true;window.scrollTo(0,0);`);
        display.setMinimumSize(390,480);display.setSize(600,900);await new Promise(resolve=>setTimeout(resolve,150));
        if(!await display.webContents.executeJavaScript('document.documentElement.scrollWidth<=innerWidth'))throw Error('Instrument editor overflows tablet');
        fs.writeFileSync(path.join(out,'desktop-tablet-order.png'),(await display.webContents.capturePage()).toPNG());
        tabletCheck.layout={reordered:true,reloaded:true,independentModes:true,reset:true,focusPreserved:true};
        tabletCheck.namedLayouts={saved:true,applied:true,updated:true,renamed:true,duplicateRejected:true,reloaded:true,modeIsolated:true,resetPreserved:true,deleteIsolated:true,focusPreserved:true};
        tabletCheck.alerts={persisted:true,threshold:true,simulationLabeled:true,modeGuard:true,disconnectPaused:true,recovered:true,disabled:true};
        bridge.demoTimer=setInterval(()=>bridge.receive(shipFrame),100);
        await display.webContents.executeJavaScript(`document.querySelector('#instrumentOptions details').open=false;document.querySelector('#localAlerts details').open=false;document.getElementById('instrumentView').value='ship';document.getElementById('instrumentView').dispatchEvent(new Event('change'));document.getElementById('instrumentView').value='auto';document.getElementById('instrumentView').dispatchEvent(new Event('change'));document.querySelector('#instrumentToolbar .edit-layout').click();const move=document.querySelector('[data-grid-card="weapons"] .grid-move');move.focus();move.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));document.querySelector('[data-grid-card="weapons"] .grid-resize').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));const rect=JSON.parse(localStorage.getItem('spTabletInstruments')).grid.ship.weapons;if(rect.y!==1||rect.w!==7)throw Error('Grid keyboard move/resize failed');`);
        display.setSize(1200,900);await new Promise(resolve=>setTimeout(resolve,150));
        const drag=async selector=>{const point=await display.webContents.executeJavaScript(`(()=>{const handle=document.querySelector(${JSON.stringify(selector)});handle.scrollIntoView({block:'center'});const r=handle.getBoundingClientRect();return{x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),step:Math.round((document.getElementById('flight').clientWidth+12)/12)};})()`);display.webContents.sendInputEvent({type:'mouseDown',x:point.x,y:point.y,button:'left',clickCount:1});await new Promise(resolve=>setTimeout(resolve,50));display.webContents.sendInputEvent({type:'mouseMove',x:point.x+point.step,y:point.y+44,button:'left'});await new Promise(resolve=>setTimeout(resolve,50));display.webContents.sendInputEvent({type:'mouseUp',x:point.x+point.step,y:point.y+44,button:'left',clickCount:1});await new Promise(resolve=>setTimeout(resolve,100));};
        await drag('[data-grid-card="weapons"] .grid-move');await drag('[data-grid-card="weapons"] .grid-resize');
        const canvasSaved=await display.webContents.executeJavaScript(`JSON.parse(localStorage.getItem('spTabletInstruments')).grid.ship`);if(canvasSaved.weapons.y<2||canvasSaved.weapons.w<8||canvasSaved.weapons.h<9)throw Error('Pointer move/resize failed');
        fs.writeFileSync(path.join(out,'desktop-tablet-grid-edit.png'),(await display.webContents.capturePage()).toPNG());
        display.reload();await new Promise(resolve=>setTimeout(resolve,700));await display.webContents.executeJavaScript(`document.getElementById('showInstruments').click();`);
        const restoredCanvas=await display.webContents.executeJavaScript(`JSON.parse(localStorage.getItem('spTabletInstruments')).grid.ship`);if(JSON.stringify(restoredCanvas)!==JSON.stringify(canvasSaved))throw Error('Canvas positions lost on reload');
        await display.webContents.executeJavaScript(`document.getElementById('resetInstrumentLayout').click();document.getElementById('instrumentColumns').value='3';document.getElementById('instrumentColumns').dispatchEvent(new Event('change'));document.getElementById('commandToast').textContent='';document.querySelector('#localAlerts details').open=false;window.scrollTo(0,0);`);display.setSize(1920,1080);await new Promise(resolve=>setTimeout(resolve,150));fs.writeFileSync(path.join(out,'desktop-dashboard-wide.png'),(await display.webContents.capturePage()).toPNG());
        display.setSize(1024,768);await new Promise(resolve=>setTimeout(resolve,150));fs.writeFileSync(path.join(out,'desktop-dashboard-landscape.png'),(await display.webContents.capturePage()).toPNG());display.setSize(600,900);await new Promise(resolve=>setTimeout(resolve,150));if(!await display.webContents.executeJavaScript('document.documentElement.scrollWidth<=innerWidth'))throw Error('Portrait dashboard overflows');fs.writeFileSync(path.join(out,'desktop-dashboard-portrait.png'),(await display.webContents.capturePage()).toPNG());
        if(!await display.webContents.executeJavaScript(`document.getElementById('ship').textContent!=='SIGNAL LOST'&&!document.getElementById('status').classList.contains('offline')`))throw Error('Dashboard screenshots lack fresh simulator data');
        tabletCheck.canvas={keyboard:true,pointerMove:true,pointerResize:true,persisted:true,viewSelection:true,portraitFits:true,freshSimulator:true};
        await display.webContents.executeJavaScript(`document.getElementById('showCockpit').click();`);
        for(const [width,height] of [[1280,800],[800,1280]]){
          display.setContentSize(width,height);
          await new Promise(resolve=>setTimeout(resolve,400));
          const valid=await display.webContents.executeJavaScript("document.documentElement.scrollWidth<=innerWidth && !!document.getElementById('signalStrip') && document.getElementById('status').textContent.includes('SIMULATOR')");
          if(!valid)throw Error('Cockpit viewport or simulator status failed');
          fs.writeFileSync(path.join(out,'desktop-cockpit-'+width+'x'+height+'.png'),(await display.webContents.capturePage()).toPNG());
        }
        if(tabletCheck.themeOptions<10)throw Error('Manufacturer choices missing');display.setSize(1024,768);await new Promise(resolve=>setTimeout(resolve,150));fs.writeFileSync(path.join(out,'desktop-tablet-cockpit.png'),(await display.webContents.capturePage()).toPNG());display.setSize(600,900);await new Promise(resolve=>setTimeout(resolve,150));const fits=await display.webContents.executeJavaScript('document.documentElement.scrollWidth<=innerWidth');if(!fits)throw Error('Tablet has horizontal overflow at 600px');fs.writeFileSync(path.join(out,'desktop-tablet-narrow.png'),(await display.webContents.capturePage()).toPNG());display.close();result.screenCheck=screenCheck;result.tabletCheck=tabletCheck;
        await win.webContents.executeJavaScript(`document.querySelector('nav [data-tab="screens"]').click();document.getElementById('displayView').value='replay';document.getElementById('openDisplay').click();`);
        await new Promise(resolve=>setTimeout(resolve,900));const replayWindow=[...displayWindows].at(-1);if(!replayWindow)throw Error('Replay entry point did not open');
        const replayEval=async code=>{const failure=await replayWindow.webContents.executeJavaScript(`(async()=>{try{${code};return null;}catch(error){return error.message;}})()`);if(failure)throw Error('Replay UI: '+failure);};
        const waitReplay=async predicate=>{for(let i=0;i<100;i++){if(await replayWindow.webContents.executeJavaScript(predicate))return;await new Promise(resolve=>setTimeout(resolve,50));}throw Error('Replay UI readiness timed out');};
        await waitReplay(`document.readyState==='complete'&&document.querySelector('#replayLibrary li')!==null`);
        await replayEval(`if(!document.getElementById('playReplay').disabled)throw Error('Replay empty state missing');document.getElementById('loadExample').click();`);
        await waitReplay(`document.getElementById('replaySource').textContent.includes('SYNTHETIC')`);
        await replayEval(`if(!document.getElementById('lastEvent').textContent.includes('REPLAY ONLY'))throw Error('Missing local recording card');if(!document.getElementById('replaySource').textContent.includes('SYNTHETIC'))throw Error('Replay source not labeled');const seek=document.getElementById('replaySeek');seek.value='1000';seek.dispatchEvent(new Event('input'));if(!document.getElementById('replayReadings').textContent.includes('RETRACTING'))throw Error('Seek did not render recorded gear');document.getElementById('playReplay').click();`);
        await new Promise(resolve=>setTimeout(resolve,250));
        await replayEval(`document.getElementById('playReplay').click();if(Number(document.getElementById('replaySeek').value)<=1000||document.getElementById('playReplay').textContent!=='Play')throw Error('Play/pause failed');document.getElementById('restartReplay').click();if(document.getElementById('replaySeek').value!=='0')throw Error('Restart failed');const seek=document.getElementById('replaySeek');seek.value='8501';seek.dispatchEvent(new Event('input'));if(!document.getElementById('replayStatus').textContent.includes('gap')||document.querySelectorAll('#replayReadings article').length)throw Error('Replay gap retained stale readings');document.getElementById('saveReplay').click();`);
        replayWindow.reload();await new Promise(resolve=>setTimeout(resolve,200));await waitReplay(`document.querySelectorAll('#replayLibrary button').length===2`);
        await replayEval(`const buttons=document.querySelectorAll('#replayLibrary button');if(buttons.length!==2)throw Error('Saved logbook not restored');buttons[0].click();if(!document.getElementById('replaySource').textContent.includes('Saved sanitized'))throw Error('Saved replay did not load');`);
        const exportPath=path.join(out,'replay-export.ndjson');fs.rmSync(exportPath,{force:true});
        const exported=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Replay export timed out')),5000);replayWindow.webContents.session.once('will-download',(_event,item)=>{item.setSavePath(exportPath);item.once('done',(_event,state)=>{clearTimeout(timeout);state==='completed'?resolve():reject(Error('Replay export failed'));});});});
        await replayEval(`document.getElementById('exportReplay').click();`);await exported;
        const exportedRows=fs.readFileSync(exportPath,'utf8').trim().split('\n').map(JSON.parse);if(exportedRows.length!==6||exportedRows.at(-1).offset_ms!==8501)throw Error('Replay export content mismatch');
        await replayEval(`const transfer=new DataTransfer();transfer.items.add(new File(['invalid json'],'invalid.ndjson'));document.getElementById('replayFile').files=transfer.files;document.getElementById('replayFile').dispatchEvent(new Event('change'));`);
        await new Promise(resolve=>setTimeout(resolve,100));
        await replayEval(`if(!document.getElementById('replayError').textContent.includes('Invalid'))throw Error('Import error not visible');document.querySelectorAll('#replayLibrary button')[1].click();if(document.querySelectorAll('#replayLibrary button').length)throw Error('Delete saved replay failed');if(document.querySelectorAll('[data-action]').length)throw Error('Replay contains game controls');document.getElementById('loadExample').click();`);
        await new Promise(resolve=>setTimeout(resolve,200));replayWindow.setMinimumSize(390,480);replayWindow.setSize(600,900);await new Promise(resolve=>setTimeout(resolve,150));
        if(!await replayWindow.webContents.executeJavaScript('document.documentElement.scrollWidth<=innerWidth'))throw Error('Replay overflows tablet');fs.writeFileSync(path.join(out,'desktop-replay.png'),(await replayWindow.webContents.capturePage()).toPNG());replayWindow.close();
        result.replayCheck={entryPoint:true,synthetic:true,seek:true,playPause:true,restart:true,gaps:true,savedReload:true,export:true,delete:true,importError:true,readOnly:true};
        if(smokeActionCalls!==0)throw Error('Layout, guided preview, replay or read-only view sent an unexpected command');result.nativeActionCalls=smokeActionCalls;
        // Authorized foreground press against an isolated mock, never the game.
        let mockTimer,mockWindow,mockServer;const mockCalls=[];
        try{
          const mockBridge=new Bridge({config:{fields:{},buttons:{}},game:{supports:()=>true,call:async(method,request)=>{mockCalls.push({method,request});return{status:'TRIGGER_GAME_ACTION_STATUS_OK'};}},allowActions:true});
          mockBridge.panel.actions=new Set(['v_invoke_ping']);mockBridge.actionDetails=[{action_name:'v_invoke_ping',category:'flight',holdable:true}];
          const mockFrame={actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED',crew_role:'ACTOR_CREW_ROLE_PILOT'}},vehicle:{state:{class_name:'SYNTHETIC_mock_transport',flight:{instruments:{speed:0}}}}};mockBridge.receive(mockFrame);mockTimer=setInterval(()=>mockBridge.receive(mockFrame),100);
          mockServer=new TabletServer({getBridge:()=>mockBridge,getCatalog:()=>[],token:randomBytes(32).toString('hex'),host:'127.0.0.1',port:0});await mockServer.start();
          mockWindow=new BrowserWindow({show:true,width:1024,height:768,title:'StarPanel isolated mock API test',webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
          await mockWindow.loadURL('http://127.0.0.1:'+mockServer.port+'/#invite='+mockServer.createInvite().invite);
          await new Promise(resolve=>setTimeout(resolve,3500));if(mockCalls.length)throw Error('Background tablet polling dispatched an action');
          await mockWindow.webContents.executeJavaScript(`if(document.getElementById('radarSchedule')||document.getElementById('pulseInterval'))throw Error('Scheduled radar UI still present');const ping=document.querySelector('[data-action="v_invoke_ping"]');if(!ping||ping.disabled)throw Error('Explicit ping unavailable in mock');ping.click();`);
          await new Promise(resolve=>setTimeout(resolve,3500));if(mockCalls.length!==1||mockCalls[0].method!=='TriggerGameAction'||mockCalls[0].request.action_name!=='v_invoke_ping')throw Error('Explicit ping was missing, repeated or replaced');
          // Simulate old browser preferences and a held key across multiple poll cycles.
          await mockWindow.webContents.executeJavaScript(`localStorage.setItem('pulseInterval','3');localStorage.setItem('radarRepeat','true');`);
          await mockWindow.loadURL('http://127.0.0.1:'+mockServer.port+'/');
          await new Promise(resolve=>setTimeout(resolve,900));
          await mockWindow.webContents.executeJavaScript(`(()=>{
            const button=document.querySelector('[data-action="v_invoke_ping"]');
            if(!button||button.disabled)throw Error('Missing manual control after reload');
            button.dispatchEvent(new PointerEvent('pointerdown'));
            if(button.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',repeat:true,cancelable:true})))throw Error('Repeated activation allowed');
          })()`);
          await new Promise(resolve=>setTimeout(resolve,3500));
          await mockWindow.webContents.executeJavaScript(`document.querySelector('[data-action="v_invoke_ping"]').dispatchEvent(new PointerEvent('pointerup'))`);
          clearInterval(mockTimer);
          const expectSignal=async label=>{
            const ok=await mockWindow.webContents.executeJavaScript(`document.getElementById('status').textContent===${JSON.stringify(label)} &&
              (document.querySelector('[data-action="v_invoke_ping"]:enabled')!==null)===${label==='LIVE'} &&
              document.getElementById('lastKnown').hidden===${label==='LIVE'}`);
            if(!ok)throw Error('Incorrect served cockpit status or controls: '+label);
          };
          await expectSignal('LIVE');
          await new Promise(resolve=>setTimeout(resolve,3000));
          await expectSignal('STALE');
          mockBridge.panel.disconnect('Synthetic connection lost');
          await new Promise(resolve=>setTimeout(resolve,900));
          await expectSignal('OFFLINE');
          mockBridge.panel.actions=new Set(['v_invoke_ping']);
          mockTimer=setInterval(()=>mockBridge.receive(mockFrame),100);
          await new Promise(resolve=>setTimeout(resolve,3500));
          if(mockCalls.length!==1)throw Error('Hold, release or reconnect dispatched a game request');
          await expectSignal('LIVE');
          for(const role of ['CREW','PILOT']){
            mockFrame.actor.state.crew_role='ACTOR_CREW_ROLE_'+role;
            await new Promise(resolve=>setTimeout(resolve,950));
            await expectSignal('LIVE');
          }
          mockFrame.vehicle.state.shields={faces:[1,1,1,1]};
          mockFrame.vehicle.state.annunciators={hit:'ANNUNCIATOR_STATE_NOMINAL'};
          await new Promise(resolve=>setTimeout(resolve,400));
          mockFrame.vehicle.state.shields.faces=[1,1,0,1];
          mockFrame.vehicle.state.annunciators.hit='ANNUNCIATOR_STATE_MAJOR_ON';
          await new Promise(resolve=>setTimeout(resolve,800));
          const splashOk=await mockWindow.webContents.executeJavaScript(`(()=>{
            const splash=document.getElementById('hitSplash');
            const ok=!splash.hidden&&splash.dataset.side==='left'&&splash.textContent.includes('estimated')&&getComputedStyle(splash).pointerEvents==='none';
            const preference=document.querySelector('.hit-preference input');
            preference.click();const hidden=splash.hidden;preference.click();
            return ok&&hidden;
          })()`);
          if(!splashOk)throw Error('Hit edge or opt-out failed');
          if(mockCalls.length!==1)throw Error('Station switch dispatched a game request');
          result.directActionCheck={transport:'isolated mock',backgroundCalls:0,explicitPresses:1,requests:1,noScheduledControl:true,reconnectChecked:true};
        }finally{clearInterval(mockTimer);mockServer?.stop();mockWindow?.destroy();}
        if (result.ack.ok || result.before.stale || result.after.values.gear !== 'VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED' || result.cards !== 8) throw Error(JSON.stringify(result));
        win.show(); win.close();
        const trayChecks = {created: !tray.isDestroyed(), closeHides: !win.isDestroyed() && !win.isVisible(), bridgeContinues: bridge.running};
        trayMenu.items.find(item => item.label === 'Open StarPanel Bridge').click();
        trayChecks.menuRestoresWindow = win.isVisible();
        if (Object.values(trayChecks).some(value => !value)) throw Error(JSON.stringify(trayChecks));
        fs.writeFileSync(path.join(out, 'desktop-smoke.json'), JSON.stringify({...result, trayChecks, updaterUiVersion:app.getVersion(), packaged: app.isPackaged, configPath, errors}, null, 2));
        await win.webContents.executeJavaScript(`document.getElementById('welcome').open=false;document.querySelector('[data-tab="editor"]').click();document.getElementById('componentList').children[2].click();window.scrollTo(0,0);`);
        await new Promise(resolve=>setTimeout(resolve,300));
        fs.writeFileSync(path.join(out, 'desktop-designer.png'), (await win.webContents.capturePage()).toPNG());
        await win.webContents.executeJavaScript(`(async()=>{
          document.getElementById('guidedBoard').value='esp32c3supermini';
          document.getElementById('guidedTemplate').value='gear-button';
          await document.getElementById('guidedPreview').onclick();
          const legend=document.getElementById('guidedLegend');
          legend.querySelector('button').click();
          if(!legend.textContent.includes('Nothing sent')||!legend.textContent.includes('v_deploy_landing_system'))throw Error('Dry-run legend failed');
          legend.closest('article').scrollIntoView({block:'center'});
        })()`);
        if(smokeActionCalls)throw Error('Dry run invoked a game action');
        await new Promise(resolve=>setTimeout(resolve,300));
        fs.writeFileSync(path.join(out,'desktop-guided-test.png'),(await win.webContents.capturePage()).toPNG());
        await win.webContents.executeJavaScript(`document.querySelector('[data-tab="panels"]').click();window.scrollTo(0,0);`);
        fs.writeFileSync(path.join(out, 'desktop-demo.png'), (await win.webContents.capturePage()).toPNG());
        await win.webContents.executeJavaScript(`document.querySelector('[data-tab="reference"]').click();document.getElementById('reference').scrollIntoView({block:'start'});`);
        await new Promise(resolve=>setTimeout(resolve,200));
        fs.writeFileSync(path.join(out,'desktop-reference.png'),(await win.webContents.capturePage()).toPNG());
        await win.webContents.executeJavaScript(`document.querySelector('[data-tab="library"]').click();document.getElementById('library').scrollIntoView({block:'start'});`);
        await new Promise(resolve=>setTimeout(resolve,250));
        fs.writeFileSync(path.join(out,'desktop-library.png'),(await win.webContents.capturePage()).toPNG());
        await win.webContents.executeJavaScript(`document.dispatchEvent(new Event('open-master'));`);
        await new Promise(resolve=>setTimeout(resolve,250));
        fs.writeFileSync(path.join(out,'desktop-master.png'),(await win.webContents.capturePage()).toPNG());
        for(const page of ['home','game','tablet','screens']){await win.webContents.executeJavaScript(`document.querySelector('nav [data-tab="${page}"]').click();window.scrollTo(0,0);`);await new Promise(resolve=>setTimeout(resolve,150));fs.writeFileSync(path.join(out,'desktop-'+page+'.png'),(await win.webContents.capturePage()).toPNG());}
        if (errors.length) throw Error(errors.join('\n'));
        console.log('DESKTOP_SMOKE_OK'); app.exit(0);
      } catch (err) {fs.writeFileSync(path.join(out, 'desktop-error.txt'), [err.stack,...errors].join('\n')); console.error(err); app.exit(1);}
    });
  }
});
app.on('before-quit', () => {quitting = true; monitor?.stop();clearInterval(sourceTimer); ++networkGeneration; network?.stop();tablet?.stop();displayServer?.stop(); clearInterval(trayTimer); bridge?.stop(); tray?.destroy();});
app.on('window-all-closed', () => {});
