import test from 'node:test';import assert from 'node:assert/strict';
import {instrumentPreferences,moveInstrument} from '../src/tablet/tablet-layout.js';
import {layoutLibrary,saveLayout,applyLayout,renameLayout} from '../src/tablet/named-layouts.js';
test('named layouts migrate existing preferences, sanitize library data and preserve current mode isolation',()=>{
 const original=instrumentPreferences({columns:'3',hidden:{ship:['fuel'],foot:['performance']}}),snapshot=JSON.stringify(original);
 assert.deepEqual(original.modeColumns,{ship:'3',foot:'3'});
 const changed=moveInstrument(original,'ship','fuel',-1);changed.modeColumns.ship='1';
 const library=saveLayout([],{id:'landing',name:'  Landing view  ',domain:'ship'},changed);
 assert.equal(library[0].name,'Landing view');assert.deepEqual(layoutLibrary(JSON.parse(JSON.stringify(library))),library);
 const applied=applyLayout(original,library[0],'ship');assert.equal(applied.order.ship[0],'fuel');assert.equal(applied.modeColumns.ship,'1');assert.equal(applied.modeColumns.foot,'3');assert.deepEqual(applied.hidden.foot,original.hidden.foot);assert.deepEqual(applied.order.foot,original.order.foot);assert.equal(JSON.stringify(original),snapshot);
 assert.deepEqual(applyLayout(original,library[0],'foot'),original);
 assert.deepEqual(layoutLibrary([{...library[0],domain:'bad'},{...library[0],id:'<bad>'}]),[]);
 assert.equal(Object.hasOwn(layoutLibrary([{...library[0],action:'v_lights',craft:'private'}])[0],'action'),false);
});
test('named layouts support explicit update/rename, reject duplicate names per mode and bound storage',()=>{
 const prefs=instrumentPreferences();let library=saveLayout([],{id:'ship',name:'Cruise',domain:'ship'},prefs);
 library=saveLayout(library,{id:'foot',name:'Cruise',domain:'foot'},prefs);assert.equal(library.length,2);
 assert.throws(()=>saveLayout(library,{id:'duplicate',name:'cruise',domain:'ship'},prefs),/already used/);
 assert.throws(()=>saveLayout(library,{id:'invalid',name:' ',domain:'ship'},prefs),/name/);
 assert.throws(()=>saveLayout(library,{id:'ship',name:'Other',domain:'foot'},prefs),/current mode/);
 const changed=moveInstrument(prefs,'ship','fuel',-1);const updated=saveLayout(library,{id:'ship',name:'Cruise',domain:'ship'},changed);assert.equal(updated[0].order[0],'fuel');assert.deepEqual(updated[1],library[1]);
 const renamed=renameLayout(updated,'ship','Landing');assert.equal(renamed[0].name,'Landing');assert.deepEqual(renamed[0].order,updated[0].order);assert.equal(library[0].name,'Cruise');
 for(let i=library.length;i<12;i++)library=saveLayout(library,{id:'layout-'+i,name:'View '+i,domain:'ship'},prefs);
 assert.throws(()=>saveLayout(library,{id:'overflow',name:'More',domain:'ship'},prefs),/Twelve/);
});
import {widgetReading,widgets} from '../src/tablet/tablet-layout.js';
test('named profiles retain only known widget IDs for the active domain',()=>{
  const prefs=instrumentPreferences({widgets:{ship:['gear','shield','gear','heart','bad'],foot:['oxygen']}});
  const [profile]=saveLayout([],{domain:'ship',name:'Landing',id:'one'},prefs);
  const copy=applyLayout(instrumentPreferences(),profile,'ship');
  assert.deepEqual(copy.widgets,{ship:['shield','gear'],foot:[]});
  assert.deepEqual(instrumentPreferences().widgets,{ship:[],foot:[]});
});
test('pinned readings keep zero distinct from missing, stale and invalid data',()=>{
  for(const spec of widgets){
    const sample={fields:[{path:spec.path,value:0},{path:spec.max,value:100}]};
    assert.equal(widgetReading(spec,{fields:[]}).text,'Unavailable');
    assert.equal(widgetReading(spec,{...sample,stale:true}).text,'Unavailable');
    if(spec.type==='annunciator')sample.fields[0].value='VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED';
    assert.notEqual(widgetReading(spec,sample).text,'Unavailable');
    if(spec.type==='gauge'){
      assert.equal(widgetReading(spec,sample).fraction,0);
      sample.fields[0].value=101;
      assert.equal(widgetReading(spec,sample).text,'Unavailable');
    }
  }
});
