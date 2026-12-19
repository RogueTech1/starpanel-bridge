import {atPath} from './panel.mjs';
export function station(frame){const locomotion=atPath(frame,'actor.state.locomotion')||'',role=atPath(frame,'actor.state.crew_role')||'',mode=atPath(frame,'actor.state.operator_mode')||'';if(/ON_FOOT$/.test(locomotion))return'on-foot';if(/EVA$/.test(locomotion))return'eva';if(/TURRET$/.test(mode)||/GUNNER$/.test(role))return'turret';if(/PILOT$/.test(role))return'pilot';if(/SEATED$/.test(locomotion))return'crew';return'unknown';}
export function manufacturerTheme(value){const v=String(value||'').toLowerCase();for(const [key,re]of Object.entries({origin:/origin|orig_/,rsi:/roberts|rsi_/,anvil:/anvil|anvl_/,aegis:/aegis|aegs_/,drake:/drake|drak_/,crusader:/crusader|crus_/,misc:/misc/,mirai:/mirai/,argo:/argo/,consolidated:/consolidated|cnou_/,aopoa:/aopoa/,banu:/banu/,gatac:/gatac/,esperia:/esperia|espr_/,vanduul:/vanduul/,tumbril:/tumbril|tmbl_/,greycat:/greycat|grin_/,kruger:/kruger|krig_/}))if(re.test(v))return key;return'neutral';}

// Suggested decks organize the advertised API inventory; they never authorize commands.
export function operation(frame){const context=station(frame);if(['on-foot','eva','turret'].includes(context))return context;const mode=String(atPath(frame,'actor.state.operator_mode')||'').replace(/^ACTOR_OPERATOR_MODE_/,'');return({MINING:'mining',SALVAGE:'salvage',SCANNING:'scanning',QUANTUM_NAVIGATION:'quantum',REFUEL:'refuel',COMBAT:'combat',MISSILE:'combat',FLIGHT:'flight'})[mode]||(context==='pilot'?'flight':context);}
export function controlDecks(){return[
 {id:'all',label:'All API controls',summary:'Every currently advertised action, including controls with no hardware mapping.',match:'.*'},
 {id:'flight',label:'Flight & landing',summary:'Flight readiness, gear, VTOL, flight assists and ship configuration.',match:'flight|landing|gear|vtol|ifcs|boost|brake|speed|cruise|decouple|engine|power|ready|transformation|master_mode|operator_mode'},
 {id:'combat',label:'Combat & targeting',summary:'Weapons, missiles, targeting, shields and countermeasures.',match:'weapon|fire|missile|target|shield|countermeasure|decoy|noise|gimbal|aim|combat|capacitor|power'},
 {id:'turret',label:'Turret & gunnery',summary:'Turret configuration, weapons, aiming, targeting and station exit.',match:'turret|weapon|fire|target|gimbal|aim|convergence|pip|stagger|seat|exit'},
 {id:'mining',label:'Mining',summary:'Advertised mining, extraction, scanning, laser and module actions.',match:'mining|mine|fractur|extract|laser|mineral|scan|ping|operator_mode'},
 {id:'salvage',label:'Salvage',summary:'Advertised salvage, scraping, structural and tractor actions.',match:'salvage|scrap|fractur|disintegrat|tractor|operator_mode'},
 {id:'scanning',label:'Scanning',summary:'Sensor, radar, scanning, ping and contact selection.',match:'scan|radar|ping|sensor|target|operator_mode'},
 {id:'quantum',label:'Quantum & navigation',summary:'Quantum, NAV modes, routes and supported map actions.',match:'quantum|navigation|starmap|star_map|route|master_mode|operator_mode'},
 {id:'refuel',label:'Refueling & docking',summary:'Advertised refueling mode, return-to-flight, docking and hailing controls. No inferred nozzle or camera command.',match:'refuel|fuel_(boom|nozzle)|set_flight_mode|docking|target_hail'},
 {id:'hauling',label:'Hauling & exploration',summary:'Cargo access, doors, docking, refuel, lighting and travel.',match:'cargo|door|lock|dock|refuel|light|quantum|landing|gear|vtol|tractor'},
 {id:'power',label:'Power & shields',summary:'Power allocation, engines, shields and ship system management.',match:'power|shield|engine|capacitor|cooler|life_support'},
 {id:'on-foot',label:'On foot',summary:'Personal interaction, equipment, weapons, suit and communications.',match:'actor|player|fps|on_foot|inventory|mobiglas|helmet|visor|interaction|interact|emote|communication|chat'},
 {id:'eva',label:'EVA & suit',summary:'Personal movement, suit, helmet and interaction actions.',match:'eva|suit|helmet|visor|actor|player|oxygen|interaction|interact'},
 {id:'crew',label:'Crew & ship access',summary:'Seats, ship doors, locks, lights, interaction and communications.',match:'seat|exit|door|lock|light|interaction|interact|communication|chat|emote'},
 {id:'unknown',label:'General station',summary:'All advertised actions while the station is unidentified.',match:'.*'}
];}
