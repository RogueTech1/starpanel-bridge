// Independent screen definitions. Inspiration credits are in THIRD-PARTY-NOTICES.md.
export const SCREEN_GROUPS=[
 {id:'flight',label:'Flight instruments',domain:'ship',match:/^vehicle\.state\.flight\.(instruments|state)\./,exclude:/fuel/},
 {id:'fuel',label:'Ship fuel reserves',domain:'ship',match:/^vehicle\.state\.flight\.instruments\.(hydrogen_fuel|quantum_fuel)$/},
 {id:'power',label:'Power, shields & hull',domain:'ship',match:/^vehicle\.state\.(power|shields\.level|health)/},
 {id:'navigation',label:'Navigation',domain:'ship',match:/^vehicle\.state\.(quantum_travel|master_mode)/},
 {id:'weapons',label:'Weapons & countermeasures',domain:'ship',match:/^derived\.|^weapons\.(preset_name|preset_index)$/},
 {id:'assists',label:'Flight assists',domain:'ship',match:/^vehicle\.state\.flight\.settings\./,optional:true},
 {id:'vitals',label:'Crew / personal vitals',domain:'both',match:/^actor\.vitals\./},
 {id:'environment',label:'Suit & environment',domain:'foot',match:/^actor\.environment\./},
 {id:'location',label:'Location & mission',domain:'both',match:/^actor\.state\.(location|tracked_contract|crime_stat)/,exclude:/\.id$|contract_id|revision|ends_at/},
 {id:'personal',label:'Personal state',domain:'foot',match:/^actor\.state\.(locomotion|operator_mode|crew_role)$/},
 {id:'systems',label:'Mode & warnings',domain:'ship',match:/^actor\.state\.operator_mode$|^vehicle\.state\.(annunciators\.|master_mode\.mode$)/},
 {id:'performance',label:'Game performance',domain:'both',match:/^game\.debug\./,exclude:/shard/,optional:true}
];
export function instrumentFields(group){if(group.id!=='flight')return group.fields;const priority=['speed','heading','altitude','radar_altitude','vertical_speed_indicator','gear'];return [...group.fields].sort((a,b)=>{const rank=path=>{const i=priority.indexOf(path.split('.').at(-1));return i<0?99:i;};return rank(a.path)-rank(b.path);});}
export function screenView(snapshot,requested='auto',previous='ship'){if(['ship','foot'].includes(requested))return requested;if(['on-foot','eva'].includes(snapshot.context))return'foot';if(['pilot','turret','crew'].includes(snapshot.context))return'ship';return previous;}
export function screenGroups(snapshot,view,hidden=[]){if(snapshot.stale)return[];return SCREEN_GROUPS.filter(g=>(g.domain===view||g.domain==='both')&&!hidden.includes(g.id)).map(group=>({...group,fields:snapshot.fields.filter(f=>f.value!==null&&f.value!==undefined&&(typeof f.value!=='object'||f.path.endsWith('location.hierarchy'))&&group.match.test(f.path)&&!group.exclude?.test(f.path)&&!f.path.endsWith('.max'))})).filter(group=>group.fields.length);}
