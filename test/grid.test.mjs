import test from 'node:test';import assert from 'node:assert/strict';import {gridRect,cleanGrid,gridLayout,placeCard,overlaps} from '../src/tablet/grid-model.js';
import {instrumentPreferences} from '../src/tablet/tablet-layout.js';import {saveLayout,applyLayout} from '../src/tablet/named-layouts.js';
test('grid migration clamps malformed geometry, packs available cards and never creates overlaps',()=>{
 assert.equal(gridRect({x:'0',y:0,w:6,h:8}),null);assert.deepEqual(gridRect({x:999,y:-2,w:50,h:1}),{x:0,y:0,w:12,h:4});
 const ids=['flight','fuel','power','vitals'];const grid=gridLayout(ids,{},2);assert.deepEqual(Object.keys(grid),ids);for(const [a,rect]of Object.entries(grid))for(const [b,other]of Object.entries(grid))if(a!==b)assert.equal(overlaps(rect,other),false);
 assert.deepEqual(cleanGrid({unknown:{x:0,y:0,w:6,h:8}},ids),{});assert.deepEqual(instrumentPreferences().grid,{ship:{},foot:{}});
 const saved={fuel:{x:0,y:0,w:6,h:8}};assert.deepEqual(gridLayout(['flight','fuel'],saved).fuel,saved.fuel);
});
test('moving and resizing push collisions without mutating the original layout and survive named profile persistence',()=>{
 const grid=gridLayout(['flight','fuel','power'],{},2),before=JSON.stringify(grid),moved=placeCard(grid,'fuel',{x:0,y:0,w:6,h:10});assert.equal(JSON.stringify(grid),before);assert.equal(moved.fuel.y,0);assert.ok(moved.flight.y>=10);
 for(const [a,rect]of Object.entries(moved))for(const [b,other]of Object.entries(moved))if(a!==b)assert.equal(overlaps(rect,other),false);
 const prefs=instrumentPreferences();prefs.grid.ship=moved;const profile=saveLayout([],{id:'custom',name:'Custom cockpit',domain:'ship'},prefs)[0],loaded=applyLayout(instrumentPreferences(),JSON.parse(JSON.stringify(profile)),'ship');assert.deepEqual(loaded.grid.ship,moved);assert.deepEqual(loaded.grid.foot,{});
});
