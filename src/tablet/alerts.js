// Local display rules only. This module has no transport or action dependency.
export const ALERT_METRICS = [
  {id:'radar-altitude',label:'Radar altitude',unit:'m',path:'vehicle.state.flight.instruments.radar_altitude',domain:'ship',minimum:0,defaultThreshold:100},
  {id:'speed',label:'Ship speed',unit:'m/s',path:'vehicle.state.flight.instruments.speed',domain:'ship',minimum:0,defaultThreshold:300},
  {id:'hydrogen',label:'Hydrogen fuel',unit:'%',path:'vehicle.state.flight.instruments.hydrogen_fuel',domain:'ship',minimum:0,maximum:100,fraction:true,defaultThreshold:20},
  {id:'oxygen',label:'Oxygen',unit:'%',path:'actor.vitals.oxygen.current',maximumPath:'actor.vitals.oxygen.max',minimum:0,maximum:100,defaultThreshold:20}
];

export function alertPreferences(saved) {
  if (!Array.isArray(saved)) return [];
  const ids=new Set();
  return saved.slice(0,8).filter(rule=>{
    const metric=ALERT_METRICS.find(m=>m.id===rule?.metric);
    if (!metric || !['below','above'].includes(rule.operator) || typeof rule.threshold!=='number' || !Number.isFinite(rule.threshold) || rule.threshold<metric.minimum || rule.threshold>(metric.maximum??1e9) || typeof rule.id!=='string' || !/^[a-zA-Z0-9-]{1,64}$/.test(rule.id) || ids.has(rule.id)) return false;
    ids.add(rule.id);return true;
  }).map(rule=>({id:rule.id,metric:rule.metric,operator:rule.operator,threshold:rule.threshold,enabled:rule.enabled===true}));
}

export function evaluateAlerts(rules,snapshot) {
  return alertPreferences(rules).map(rule=>{
    const metric=ALERT_METRICS.find(m=>m.id===rule.metric);
    let status='unavailable',value=null;
    if (!rule.enabled) status='disabled';
    else if (!snapshot || snapshot.stale) status='paused';
    else if (metric.domain==='ship' && !['pilot','turret','crew'].includes(snapshot.context)) status='other-mode';
    else {
      const raw=snapshot.fields?.find(f=>f.path===metric.path)?.value;
      if (typeof raw==='number' && Number.isFinite(raw) && raw>=0 && raw<1e30) {
        value=raw;
        if (metric.fraction) value=raw<=1?raw*100:null;
        if (metric.maximumPath) {
          const maximum=snapshot.fields?.find(f=>f.path===metric.maximumPath)?.value;
          value=typeof maximum==='number'&&Number.isFinite(maximum)&&maximum>0&&maximum<1e30&&raw<=maximum?raw/maximum*100:null;
        }
        if (value!==null) status=(rule.operator==='below'?value<=rule.threshold:value>=rule.threshold)?'active':'normal';
      }
    }
    return {...rule,metric,status,value};
  });
}
