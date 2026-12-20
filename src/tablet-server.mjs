import http from 'node:http';
import fs from 'node:fs';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {station,manufacturerTheme,operation,controlDecks} from './tablet-model.mjs';
import {atPath} from './panel.mjs';
import {describeOutput,describeInput} from './io-descriptions.mjs';
const hazardous=/self_destruct|eject|jettison|emergency_exit/i;
const equal=(a,b)=>typeof a==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export class TabletServer {
 constructor({getBridge,getCatalog,token,port=2944,host='0.0.0.0',readOnlyOnly=false}){Object.assign(this,{getBridge,getCatalog,token,port,host,readOnlyOnly});this.sessions=new Map();this.invites=new Map();this.listening=false;}
 createInvite({readOnly=false}={}){const now=Date.now();for(const[id,expiry]of this.invites)if(expiry.expires<=now)this.invites.delete(id);if(this.invites.size>=16)this.invites.delete(this.invites.keys().next().value);const invite=randomBytes(24).toString('hex'),expires=now+5*60000;this.invites.set(invite,{expires,readOnly:readOnly||this.readOnlyOnly});return{invite,expires};}
 async start(){if(typeof this.token!=='string'||this.token.length<32)throw Error('Tablet pairing key unavailable');this.server=http.createServer((q,s)=>void this.handle(q,s).catch(()=>{if(!s.headersSent)this.json(s,500,{error:'Request failed'});else s.end();}));this.server.requestTimeout=5000;this.server.headersTimeout=6000;await new Promise((resolve,reject)=>{this.server.once('error',reject);this.server.listen(this.port,this.host,resolve);});this.port=this.server.address().port;this.listening=true;this.server.on('error',()=>{this.listening=false;});}
 json(s,status,data){s.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});s.end(JSON.stringify(data));}
 async body(q){let b='';for await(const c of q){b+=c;if(Buffer.byteLength(b)>8192)throw Error('Too large');}return JSON.parse(b||'{}');}
 async handle(q,s){
  s.setHeader('X-Content-Type-Options','nosniff');s.setHeader('Referrer-Policy','no-referrer');s.setHeader('X-Frame-Options','DENY');s.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const host=q.headers.host||'';if(!/^(localhost|127\.0\.0\.1|\d{1,3}(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?$/.test(host))return this.json(s,403,{error:'Use the PC IP address'});
  const origin=q.headers.origin;if(origin&&origin!=='http://'+host)return this.json(s,403,{error:'Origin refused'});
  const url=new URL(q.url,'http://'+host);
  if(q.method==='GET'&&url.pathname==='/replay-fixture'){
   // This is the curated public synthetic fixture, never a user recording path.
   const source=new URL('../data/scenarios/gear-cycle.ndjson',import.meta.url);
   const file=fs.existsSync(source)?source:process.resourcesPath+'/data/scenarios/gear-cycle.ndjson';
   s.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store'});return s.end(fs.readFileSync(file));
  }
  const assets={'/':['index.html','text/html'],'/replay':['replay.html','text/html'],'/replay-ui.js':['replay-ui.js','text/javascript'],'/replay.css':['replay.css','text/css'],'/replay-timeline.mjs':['../replay-timeline.mjs','text/javascript'],'/recordings.mjs':['../recordings.mjs','text/javascript'],'/app.js':['app.js','text/javascript'],'/cockpit.js':['cockpit.js','text/javascript'],'/screen':['display.html','text/html'],'/display.js':['display.js','text/javascript'],'/display-model.js':['display-model.js','text/javascript'],'/tablet-layout.js':['tablet-layout.js','text/javascript'],'/named-layouts.js':['named-layouts.js','text/javascript'],'/layout-library-ui.js':['layout-library-ui.js','text/javascript'],'/alerts.js':['alerts.js','text/javascript'],'/alert-ui.js':['alert-ui.js','text/javascript'],'/display.css':['display.css','text/css'],'/style.css':['style.css','text/css'],'/dashboard.css':['dashboard.css','text/css'],'/grid-model.js':['grid-model.js','text/javascript'],'/grid-ui.js':['grid-ui.js','text/javascript']};
  if(q.method==='GET'&&assets[url.pathname]){const[f,type]=assets[url.pathname];s.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});return s.end(fs.readFileSync(fileURLToPath(new URL('./tablet/'+f,import.meta.url))));}
  if(q.method==='POST'&&url.pathname==='/api/pair'){
   const now=Date.now();for(const[id,v]of this.sessions)if(v.expires<now)this.sessions.delete(id);
   const b=await this.body(q);const invitationData=typeof b.invite==='string'?this.invites.get(b.invite):null;const invitation=invitationData?.expires>now;if(!invitation&&!equal(b.token,this.token))return this.json(s,401,{error:'Pairing key or QR invitation expired; generate a new QR on the PC'});if(this.sessions.size>=16)return this.json(s,429,{error:'Too many paired sessions; restart tablet sharing'});
   if(invitation)this.invites.delete(b.invite);
   const id=randomBytes(32).toString('hex'),csrf=randomBytes(24).toString('hex');this.sessions.set(id,{csrf,readOnly:this.readOnlyOnly||invitationData?.readOnly===true||b.readOnly===true,expires:now+12*3600000,lastAction:0});s.setHeader('Set-Cookie',`sp_tablet=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200`);return this.json(s,200,{csrf});
  }
  const id=String(q.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('sp_tablet='))?.slice(10);const session=this.sessions.get(id);
  if(!session||session.expires<Date.now())return this.json(s,401,{error:'Pair this tablet from the PC'});
  if(q.method==='GET'&&url.pathname==='/api/state')return this.json(s,200,this.snapshot(session.csrf,session.readOnly));
  if(q.method==='POST'&&url.pathname==='/api/action'){
   // A display invitation remains read-only even if a client posts commands directly.
   if(session.readOnly)return this.json(s,403,{error:'This display is read-only'});
   if(!equal(q.headers['x-starpanel-csrf'],session.csrf))return this.json(s,403,{error:'Session refused'});
   const b=await this.body(q),bridge=this.getBridge(),panel=bridge.panel;
   if(Date.now()-session.lastAction<300)return this.json(s,429,{error:'Wait before another command'});session.lastAction=Date.now();
   if(b.session!==panel.session||!Number.isInteger(b.seq)||b.seq>panel.seq||b.seq<panel.seq-20)return this.json(s,409,{error:'Refresh the display before sending controls'});
   if(panel.received===null||Date.now()-panel.received>2000)return this.json(s,409,{error:'Telemetry stale'});
   if(!panel.allowActions||bridge.demo)return this.json(s,403,{error:'Enable controls in the desktop app; simulator controls are disabled on tablets'});
   if(typeof b.action!=='string'||!this.snapshot(session.csrf).actions.some(a=>a.name===b.action))return this.json(s,403,{error:'Action unavailable on this tablet'});
   if(hazardous.test(b.action)&&b.confirmed!==true)return this.json(s,403,{error:'Confirm this hazardous action before sending it'});
   if(b.hold_ms!==undefined&&!bridge.actionDetails?.some(a=>a.action_name===b.action&&a.holdable===true))return this.json(s,403,{error:'Action does not advertise hold support'});
   const result=await panel.perform(b.action,(ok,message)=>({ok,message}),{holdMs:b.hold_ms});return this.json(s,200,result);
  }
  return this.json(s,404,{error:'Not found'});
 }
 snapshot(csrf,readOnly=false){const b=this.getBridge(),p=b.panel,packet=p.packet(),frame=p.frame;const fields=this.getCatalog().filter(f=>!/(player_name|uec_balance|shard_name|contract_id|\.id$|vehicle\.state\.name$)/.test(f.path)).map(f=>({path:f.path,...describeOutput(f.path),value:packet.stale?null:atPath(frame,f.path),type:f.type}));return{csrf,readOnly,hitEvent:packet.stale?null:b.hits?.recent(Date.now())??null,session:packet.session,seq:packet.seq,stale:packet.stale,age:packet.age_ms,demo:b.demo,armed:!readOnly&&p.allowActions,ship:packet.stale?null:atPath(frame,'vehicle.state.class_name'),manufacturer:packet.stale?null:atPath(frame,'vehicle.state.manufacturer'),fields,context:station(frame),operation:operation(frame),decks:controlDecks(),theme:['on-foot','eva'].includes(station(frame))?'neutral':manufacturerTheme(atPath(frame,'vehicle.state.manufacturer')||atPath(frame,'vehicle.state.class_name')),actions:packet.stale?[]:[...p.actions].map(name=>({name,category:b.actionDetails?.find(a=>a.action_name===name)?.category||'other',holdable:b.actionDetails?.find(a=>a.action_name===name)?.holdable===true,hazardous:hazardous.test(name),...describeInput(name)})).sort((a,b)=>a.name.localeCompare(b.name)),observation:b.observation?.()??null};}
 status(){return{listening:this.listening,port:this.port,paired:this.sessions.size};}
 stop(){this.listening=false;this.sessions.clear();this.invites.clear();this.server?.closeAllConnections();this.server?.close();}
}
