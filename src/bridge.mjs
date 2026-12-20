import {HitMonitor} from './hit-monitor.mjs';
import {station} from './tablet-model.mjs';
import {EventEmitter} from 'node:events';
import {randomUUID} from 'node:crypto';
import {SerialPort} from 'serialport';
import {Panel, Lines} from './panel.mjs';
import {DcsBiosPanel} from './dcsbios.mjs';
import {isApiAction} from './api-only.mjs';
// Reviewed action names for read-only cockpit previews, never live permissions.
const DEMO_ACTIONS=['v_toggle_landing_system','v_deploy_landing_system','v_retract_landing_system','v_lights','v_vtol_toggle','v_atc_request','v_power_toggle','v_power_toggle_shields','v_toggle_all_doors','v_invoke_ping','v_set_refuel_mode','v_set_flight_mode'];

export class Bridge extends EventEmitter {
  constructor({config, game, demo = false, allowActions = false, Serial = SerialPort}) {
    super();
    this.panel = new Panel({config, game, demo, allowActions});
    this.game = game; this.demo = demo; this.Serial = Serial; this.devices = new Map(); this.running = false;
    this.hits=new HitMonitor();this.observedFrames=0;this.observedPaths=new Map();this.observedSince=Date.now();
    this.demoGear = false; this.demoLights = false;
    if (demo) this.game.call = async (method, req) => {
      if (method === 'ListTriggerableActions') return {actions: [...new Set([...DEMO_ACTIONS,...Object.values(this.panel.config.buttons),...Object.values(this.panel.config.switches??{}).flatMap(r=>[r.onAction,r.offAction])])].filter(isApiAction).map(action_name=>({action_name}))};
      throw Error('Simulator is read-only; action dispatch is disabled');
    };
  }
  log(message) { this.emit('log', {time: new Date().toISOString(), message}); }
  async refreshActions() {
    if(this.game.supports&&!this.game.supports('ListTriggerableActions')){this.actionDetails=[];this.panel.actions.clear();return;}
    try {
      const actions = await this.game.call('ListTriggerableActions');
      if (this.running) {this.actionDetails=(actions.actions??[]).filter(a=>isApiAction(a.action_name));this.panel.actions = new Set(this.actionDetails.map(a => a.action_name));}
    } catch (err) { this.actionDetails=[];this.panel.actions.clear(); this.log(`Actions unavailable: ${err.message}`); }
  }
  observation(){const seconds=(Date.now()-this.observedSince)/1000;return{frames:this.observedFrames,fps:seconds>0?this.observedFrames/seconds:0,paths:this.observedPaths.size,sections:[...new Set([...this.observedPaths.keys()].map(p=>p.split('.')[0]))]};}
  receive(frame) { this.observedFrames++;const walk=(v,p='')=>{if(v&&typeof v==='object'&&!Array.isArray(v)){for(const[k,x]of Object.entries(v))walk(x,p?p+'.'+k:k);}else if(this.observedPaths.size<2048||this.observedPaths.has(p))this.observedPaths.set(p,{type:Array.isArray(v)?'array':typeof v});};walk(frame);if(this.panel.received===null)this.hits.reset();
    this.panel.update(frame);
    const current=this.panel.frame,role=station(current);
    if(frame.vehicle){
      const v=frame.vehicle.state;
      this.hits.sample({session:this.panel.session,source:this.demo?'demo':'game',role,ship:v?.class_name,
        hit:v?.annunciators?.hit,faces:v?.shields?.faces,now:this.panel.received});
    }else if(this.hits.role!==role)this.hits.reset();
    this.hits.role=role;
    this.emit('raw', frame); }
  start() {
    this.running = true;
    const connect = () => {
      if (!this.running) return;
      this.panel.disconnect('Connecting to game');
      this.cancelStream = this.game.stream(frame => this.receive(frame), err => {
        const message=err?.message??'Disconnected';
        this.panel.disconnect(message.includes('ECONNREFUSED') ? `No local telemetry server on ${this.game.address??'127.0.0.1:2942'}. Enable startup settings and restart both RSI Launcher and the game. This PTU build may disable the service.` : message);
        this.log(`Game disconnected: ${message}`);
        // Authentication requires user intervention. Reconnecting with the same secret cannot repair it.
        if (err?.code===16 || err?.code===7) {
          this.panel.disconnect('Game access refused. Check permissions and save the current passphrase in Game connection.');
          return;
        }
        if (this.running) this.retry = setTimeout(connect, 3000);
      });
      void this.refreshActions();
    };
    if (!this.demo) connect();
    else {
      let t = 0;
      this.demoTimer = setInterval(() => {
        t += 0.1;
        this.receive({vehicle: {state: {class_name:'STARPANEL_SIMULATOR',health:0.96,shields:{level:0.84},power:{powerplants:true,engines:true,shield_generators:true,weapons:false},lights_enabled: this.demoLights, flight: {
          state: {gear: this.demoGear ? 'VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED' : 'VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED'},
          instruments: {speed: Math.round(120 + 40 * Math.sin(t)), altitude: Math.round(800 + 50 * Math.sin(t / 3)), radar_altitude: 120,heading:128,vertical_speed_indicator:-2.4,hydrogen_fuel:0.68,quantum_fuel:0.42}
        }}}, weapons:{weapons:[{name:'Simulator weapon A',ready_to_fire:true},{name:'Simulator weapon B',ready_to_fire:Math.sin(t)>0}],countermeasures:[{type:'COUNTERMEASURE_TYPE_DECOY',amount:32},{type:'COUNTERMEASURE_TYPE_NOISE',amount:3}]}, actor: {state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED',crew_role:'ACTOR_CREW_ROLE_PILOT',operator_mode:'ACTOR_OPERATOR_MODE_FLIGHT'},vitals: {health: {current: 100,max:100}, oxygen: {current: 85,max:100},hunger:{current:76,max:100},thirst:{current:65,max:100}}}});
      }, 100);
      void this.refreshActions();
    }
    // Inventory refresh is read-only; never schedule TriggerGameAction here.
    this.actionTimer = setInterval(() => {if (this.panel.frame) void this.refreshActions();}, 10000);
    this.publishTimer = setInterval(() => {
      const packet = this.panel.packet(); this.emit('telemetry', packet);
      for (const d of this.devices.values()) {
        if (d.protocol === 'dcsbios') d.send(packet);
        else {this.send(d, d.fields ? {...packet,
          values: Object.fromEntries(Object.entries(packet.values).filter(([key]) => d.fields.includes(key)))} : packet);
          if(!d.lastIdentify||Date.now()-d.lastIdentify>5000){d.lastIdentify=Date.now();this.send(d,{v:1,type:'identify'});}
        }
      }
    }, 200);
  }
  status() {
    return {demo: this.demo, inputsSupported:this.demo||!this.game.supports||this.game.supports('TriggerGameAction'), rpcInputsSupported:this.demo||!this.game.supports||this.game.supports('TriggerGameAction'), disabledLegacyInputs:this.panel.disabledLegacyInputs, allowActions: this.panel.allowActions, actions: [...this.panel.actions], actionDetails:this.actionDetails??[], config: this.panel.config,
      switchStatus:this.panel.switchStatus,
      devices: [...this.devices.values()].map(d => ({port: d.path, open: d.port?.isOpen ?? false, fields: d.fields, name: d.name, role:d.role,info:d.info,protocol: d.protocol ?? 'json'})),
      packet: this.panel.packet()};
  }
  press(button) {return this.panel.command({v: 1, type: 'press', id: randomUUID(), session: this.panel.session, seq: this.panel.seq, button});}
  attach(path, protocol = 'json') {
    if (this.devices.has(path)) return;
    if (protocol === 'dcsbios'||protocol==='dcsbios-master') {const d=new DcsBiosPanel(this,path,this.Serial);if(protocol==='dcsbios-master'){d.role='master';d.name='DCSBIOSKit Master Controller';}this.devices.set(path,d);return;}
    const d = {path, name: path, wanted: true, busy: false, fields: null, acks: []};
    this.devices.set(path, d);
    const open = () => {
      if (!this.running || !d.wanted) return;
      d.busy = false; d.acks = [];
      const lines = new Lines(line => {
        let cmd;
        try {cmd = JSON.parse(line);} catch {this.log(`${path}: malformed JSON ignored`); return;}
        if (!cmd || typeof cmd !== 'object' || Array.isArray(cmd)) {this.log(`${path}: invalid command ignored`); return;}
        if (cmd.type === 'config_ack' && cmd.v === 1) {this.emit('config-ack', {port:path,...cmd}); return;}
        if (cmd.type === 'device_info' && cmd.v === 1) {d.info={board:cmd.board,firmware:cmd.firmware,setupActive:cmd.setupActive,setupSsid:cmd.setupSsid,ip:cmd.ip,transport:cmd.transport,fresh:cmd.fresh,activeRule:cmd.activeRule};return;}
        if (cmd.v === 1 && cmd.type === 'subscribe' && Array.isArray(cmd.fields) && cmd.fields.length <= 64) {
          d.fields = cmd.fields.filter(key => typeof key === 'string' && Object.hasOwn(this.panel.config.fields, key));
          d.name = typeof cmd.name === 'string' ? cmd.name.slice(0, 48) : path;
          this.log(`${path}: subscribed to ${d.fields.join(', ')}`); return;
        }
        void this.panel.command(cmd).then(ack => {this.log(`${path}: ${ack.message}`); this.send(d, ack);});
      });
      const port = new this.Serial({path, baudRate: 115200, autoOpen: false}); d.port = port;
      const retry = () => {if (this.running && d.wanted && !d.retry) d.retry = setTimeout(() => {d.retry = null; open();}, 3000);};
      port.on('data', chunk => lines.feed(chunk));
      port.on('error', err => this.log(`${path}: ${err.message}`)); port.on('close', retry);
      port.open(err => {if (err) {this.log(`${path}: ${err.message}`); retry();} else {port.set?.({dtr:true,rts:false},e=>{if(e)this.log(`${path}: ${e.message}`);});this.log(`${path}: connected at 115200 baud`);}});
    };
    open();
  }
  send(d, packet) {
    if (!d.port?.isOpen) return;
    if (packet.type !== 'telemetry' && packet.type !== 'flush' && d.acks.length < 16) d.acks.push(packet);
    if (d.busy) return;
    const next = d.acks.shift() ?? packet; d.busy = true;
    d.port.write(JSON.stringify(next) + '\n', err => {
      if (err) {d.busy = false; this.log(`${d.path}: ${err.message}`);}
      else d.port.drain(() => {d.busy = false; if (d.acks.length) this.send(d, {type: 'flush'});});
    });
  }
  detach(path) {
    const d = this.devices.get(path); if (!d) return;
    if (d.protocol === 'dcsbios') {d.stop(); this.devices.delete(path); return;}
    d.wanted = false; clearTimeout(d.retry);
    if (d.port?.isOpen) d.port.close();
    else if (d.port?.opening) d.port.once('open', () => d.port.close());
    this.devices.delete(path);
  }
  async program(path, profile) {
    const d=this.devices.get(path);
    if(!d || d.protocol==='dcsbios' || !d.port?.isOpen)throw Error('Connect the board using USB JSON first');
    const id=randomUUID();
    const packet={v:1,type:'configure',id,profile};
    if(Buffer.byteLength(JSON.stringify(packet))>3500)throw Error('Panel configuration is too large');
    return new Promise((resolve,reject)=>{
      const handler=ack=>{if(ack.port===path&&ack.id===id){clearTimeout(timer);this.off('config-ack',handler);ack.ok?resolve(ack):reject(Error(ack.message??'Board rejected configuration'));}};
      const timer=setTimeout(()=>{this.off('config-ack',handler);reject(Error('Board did not acknowledge configuration. Upload supported firmware first.'));},5000);
      this.on('config-ack',handler);this.send(d,packet);
    });
  }
  stop() {
    this.running = false; clearTimeout(this.retry); this.cancelStream?.();
    clearInterval(this.publishTimer); clearInterval(this.actionTimer); clearInterval(this.demoTimer);
    for (const path of [...this.devices.keys()]) this.detach(path);
    this.game.close();
  }
}
