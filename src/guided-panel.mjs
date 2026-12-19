import {randomBytes} from 'node:crypto';
import {BOARDS,BIOS_OUTPUTS,validateProfile} from './profiles.mjs';
import {atPath} from './panel.mjs';
import {describeInput,describeOutput} from './io-descriptions.mjs';
const gear='vehicle.state.flight.state.gear',prefix='VEHICLE_COMPONENT_DEPLOYMENT_STATE_';
// Preview uses fixed synthetic values and has no access to a game client or board transport.
const synthetic={vehicle:{state:{flight:{state:{gear:prefix+'RETRACTED'},instruments:{speed:0,altitude:1200}}}},actor:{vitals:{oxygen:{current:100}}}};
export function guidedDesign(board,template){
 const b=BOARDS[board];if(!b)throw Error('Choose a supported panel board; the master uses its separate routing workflow');
 const profile={id:randomBytes(4).toString('hex'),name:'Guided '+({instruments:'instruments','gear-button':'gear button','gear-lamp':'gear lamp'})[template],board,address:1,components:[]};
 const component=c=>profile.components.push({id:randomBytes(3).toString('hex'),...c});
 if(template==='instruments')for(const path of BIOS_OUTPUTS)component({kind:'readout',label:({'vehicle.state.flight.instruments.speed':'Speed','vehicle.state.flight.instruments.altitude':'Altitude',[gear]:'Gear','actor.vitals.oxygen.current':'Oxygen'})[path],path});
 else if(template==='gear-button'){component({kind:'button',label:'Deploy gear',pin:b.pins[0],action:'v_deploy_landing_system'});component({kind:'readout',label:'Gear',path:gear});}
 else if(template==='gear-lamp'){
  if(b.avr)throw Error('The WS2812 starter requires an ESP32; choose instruments or gear button for Arduino');
  component({kind:'led',label:'Gear status',pin:b.pins.includes(3)?3:b.pins[0],count:7,path:gear,match:prefix+'DEPLOYED',rules:[{match:prefix+'DEPLOYED',operator:'equals',effect:'pulse',color:'#ff0000',brightness:64,periodMs:2400},{match:prefix+'RETRACTING',operator:'equals',effect:'blink',color:'#ffff00',brightness:64,periodMs:2400},{match:prefix+'RETRACTED',operator:'equals',effect:'solid',color:'#00ff00',brightness:64,periodMs:2400}]});
 }else throw Error('Choose a starter template');return profile;
}
export function reviewDesign(profile,paths,actions=[]){
 const errors=[],warnings=[],wiring=[],preview=[];const b=BOARDS[profile?.board];
 try{validateProfile(profile,paths);}catch(error){errors.push(error.message);}
 if(!b)return{valid:false,errors,warnings,wiring,preview,simulation:true};
 const used=new Map();for(const c of profile.components??[]){
  if(c.pin!==undefined){if(used.has(c.pin))errors.push('GPIO '+c.pin+' is shared by '+used.get(c.pin)+' and '+c.label);used.set(c.pin,c.label);}
  if(c.kind==='readout'||c.kind==='led')preview.push({label:c.label,path:c.path,value:atPath(synthetic,c.path),description:describeOutput(c.path).description});
  if(c.kind==='button'||c.kind==='switch'){
   wiring.push({part:c.label,connection:'GPIO '+c.pin+' to switch/button, other terminal to GND (internal pull-up)'});
   for(const action of new Set([c.action,...(c.offAction?[c.offAction]:[])])){const supported=actions.includes(action);preview.push({label:describeInput(action).label,action,available:supported,description:'Mapping only; no command is executed'});if(!supported)warnings.push(action+' is not advertised by the current source. Save offline, then verify availability before physical use.');}
  }
  if(c.kind==='led')wiring.push({part:c.label,connection:'GPIO '+c.pin+' → level shifter → WS2812 DIN; '+(c.count??1)+' pixels. External 5 V supply, common GND; do not power the chain from a GPIO.'});
 }
 if((profile.components??[]).some(c=>c.kind==='readout')){wiring.push({part:'SSD1306 OLED · 128×64 · 0x3C',connection:'SDA '+b.sda+' / SCL '+b.scl+'; common GND; verify module supply and logic voltage'});for(const pin of [b.sda,b.scl])if(used.has(pin))errors.push('GPIO '+pin+' conflicts with the OLED bus');}
 if(b.slave)warnings.push('Vendor slave: choose a unique bus address and program through its programmer. The master is configured separately.');
 return{valid:errors.length===0,errors:[...new Set(errors)],warnings:[...new Set(warnings)],wiring,preview,simulation:true,board:b.label,note:'Synthetic readout preview. No USB, Wi-Fi, board upload or game action is performed.'};
}
