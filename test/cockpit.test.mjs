import test from 'node:test';
import assert from 'node:assert/strict';
import {availablePanels,automaticBanks,controlPresentation,gaugeFraction,locationText} from '../src/tablet/cockpit.js';
const action=(name,category='spaceship_general')=>({name,category,label:name,description:'Fixture command'});
test('cockpit intersects all panel controls with the advertised inventory and selects context without issuing commands',()=>{
 const snapshot={context:'pilot',operation:'mining',actions:[action('v_set_mining_mode'),action('v_mining_use_consumable1','spaceship_mining'),action('v_invoke_ping','spaceship_radar')],fields:[]};
 assert.deepEqual(automaticBanks(snapshot),['mining','scanning']);assert.deepEqual(automaticBanks({...snapshot,context:'on-foot'}),['personal','suit']);
 for(const panel of availablePanels(snapshot))for(const a of panel.actions)assert.ok(snapshot.actions.includes(a));
 assert.equal(availablePanels(snapshot).find(p=>p.id==='mining').actions.length,2);assert.equal(availablePanels(snapshot).some(p=>p.id==='power'),false);
 const readoutOnly=availablePanels({actions:[],fields:[{path:'vehicle.state.power.weapons',value:false}]});assert.equal(readoutOnly.find(p=>p.id==='power').readouts[0].value,false);
});
test('cockpit button indicators use real feedback, keep false, and do not invent a state for main power or a missing subsystem',()=>{
 const fields=[{path:'vehicle.state.lights_enabled',value:false},{path:'vehicle.state.flight.state.gear',value:'VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED'}];
 const lights=controlPresentation(action('v_lights'),fields);assert.equal(lights.feedback.value,false);assert.equal(lights.active,false);
 assert.equal(controlPresentation(action('v_lights_off'),fields).active,true);assert.equal(controlPresentation(action('v_deploy_landing_system'),fields).active,true);assert.equal(controlPresentation(action('v_retract_landing_system'),fields).active,false);
 assert.equal(controlPresentation(action('v_power_toggle'),fields).feedback,null);assert.equal(controlPresentation(action('v_toggle_landing_system'),[]).feedback,null);
});
test('cockpit gauges require a real maximum or a reviewed normalized field; location presentation excludes object identifiers',()=>{
 const health={path:'actor.vitals.health.current',value:40};assert.equal(gaugeFraction(health,[health]),null);assert.equal(gaugeFraction(health,[health,{path:'actor.vitals.health.max',value:80}]),.5);
 assert.equal(gaugeFraction({...health,value:0},[health,{path:'actor.vitals.health.max',value:80}]),0);assert.equal(gaugeFraction(health,[{path:'actor.vitals.health.max',value:0}]),null);
 assert.equal(gaugeFraction({path:'vehicle.state.shields.level',value:.6},[]),.6);assert.equal(gaugeFraction({path:'vehicle.state.flight.instruments.quantum_fuel',value:.6},[]),null);
 assert.equal(locationText([{display_name:'Example system',id:'private-id'},{name:'Example station'},{id:'never-display'}]),'Example system / Example station');
});

test('tablet exposes cockpit controls without personal emotes or diagnostic pages',()=>{const available=availablePanels({actions:[action('emote_wave','player_emotes'),action('mobiglas','player'),action('v_lights','lights_controller'),action('new_ship_action','spaceship_general')],fields:[]});assert.equal(available.some(p=>['personal','emotes','view'].includes(p.id)),false);assert.deepEqual(available.find(p=>p.id==='all').actions.map(a=>a.name),['new_ship_action','v_lights']);});

test('refueling panel uses advertised mode and docking commands without inventing boom or camera controls',()=>{const fields=[{path:'actor.state.operator_mode',value:'ACTOR_OPERATOR_MODE_REFUEL'},{path:'vehicle.state.flight.instruments.hydrogen_fuel',value:0}];const snapshot={context:'pilot',operation:'refuel',fields,actions:[action('v_set_refuel_mode'),action('v_set_flight_mode'),action('v_toggle_docking_request'),action('v_target_hail')]};const panel=availablePanels(snapshot).find(p=>p.id==='refuel');assert.equal(panel.actions.length,4);assert.deepEqual(automaticBanks(snapshot),['refuel','systems']);assert.equal(panel.readouts.find(f=>f.path.endsWith('hydrogen_fuel')).value,0);assert.equal(controlPresentation(action('v_set_refuel_mode'),fields).active,true);assert.equal(controlPresentation(action('v_set_flight_mode'),fields).active,false);assert.ok(!panel.actions.some(a=>/retract|camera|nozzle/.test(a.name)));const future=availablePanels({...snapshot,actions:[action('v_refuel_camera')]});assert.equal(future.find(p=>p.id==='refuel').actions[0].name,'v_refuel_camera');});

test('foot and EVA views exclude ship commands despite a cached ship frame and complete shared action inventory',()=>{const snapshot={context:'on-foot',operation:'on-foot',actions:[action('v_eject','seat_general'),action('v_set_refuel_mode','seat_general'),action('mobiglas','player'),action('toggle_flashlight','player'),action('emote_wave','player_emotes')],fields:[{path:'vehicle.state.shields.level',value:1},{path:'actor.vitals.oxygen.current',value:0}]};for(const context of ['on-foot','eva']){const panels=availablePanels({...snapshot,context});assert.ok(panels.find(p=>p.id==='personal'));assert.ok(panels.find(p=>p.id==='suit'));assert.ok(panels.every(p=>p.domain==='foot'));assert.ok(panels.flatMap(p=>p.actions).every(a=>!['v_eject','v_set_refuel_mode'].includes(a.name)));assert.deepEqual(automaticBanks({...snapshot,context}),['personal','suit']);}assert.equal(availablePanels({...snapshot,context:'pilot'}).some(p=>p.domain==='foot'),false);});
