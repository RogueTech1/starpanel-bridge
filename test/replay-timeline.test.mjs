import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {parseReplay,replayAt} from '../src/replay-timeline.mjs';import {replayRecords} from '../src/replay.mjs';
const text=fs.readFileSync(new URL('../data/scenarios/gear-cycle.ndjson',import.meta.url),'utf8');
test('browser replay matches established offline gear replay, including gaps, seeking and zero values',()=>{
 const rows=parseReplay(text),path='vehicle.state.flight.state.gear';const old=replayRecords(rows,{fields:{gear:path},buttons:{}});
 for(const [i,row]of rows.entries()){const at=replayAt(rows,row.offset_ms);assert.equal(at.stale,old[i].packet.stale);assert.equal(at.fields.find(f=>f.path===path).value,old[i].packet.values.gear);}
 assert.equal(replayAt(rows,1500).fields.find(f=>f.path===path).value,'VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTING');
 assert.equal(replayAt(rows,0).index,0);assert.equal(replayAt(rows,99999).offset_ms,8501);
 const zero=parseReplay(JSON.stringify([{offset_ms:0,frame:{vehicle:{state:{power:{powerplants:false},flight:{instruments:{speed:0}}}}}}]));
 assert.equal(replayAt(zero,0).fields.find(f=>f.path.endsWith('.speed')).value,0);assert.equal(replayAt(zero,0).fields.find(f=>f.path.endsWith('.powerplants')).value,false);
});
test('replay parsing strips private context and rejects malformed, oversized and unordered recordings',()=>{
 const safe=parseReplay(JSON.stringify([{offset_ms:0,time:'PRIVATE',frame:{actor:{name:'PRIVATE'},wifi:{password:'PRIVATE'},vehicle:{state:{flight:{instruments:{speed:1}}}}}}]));assert.doesNotMatch(JSON.stringify(safe),/PRIVATE|password|time/);
 for(const invalid of ['', 'bad', '[]', '[{"offset_ms":-1}]','[{"offset_ms":3},{"offset_ms":2}]','[{"offset_ms":0,"frame":[]}]','[{"offset_ms":86400001}]'])assert.throws(()=>parseReplay(invalid));
 assert.throws(()=>parseReplay(' '.repeat(2*1024*1024+1)),/2 MB/);
 const disconnected=parseReplay('[{"offset_ms":0,"frame":{}},{"offset_ms":1,"disconnect":true}]');assert.equal(replayAt(disconnected,1).stale,true);
});
