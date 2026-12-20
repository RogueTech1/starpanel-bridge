import {localPreferenceId} from './tablet-layout.js';
import {ALERT_METRICS,alertPreferences,evaluateAlerts} from './alerts.js';

export function mountAlerts(before) {
  const make=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
  let rules=[],signature='';
  try {rules=alertPreferences(JSON.parse(localStorage.getItem('spLocalAlerts')||'[]'));} catch {}
  const section=make('section');section.id='localAlerts';
  const status=make('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const details=make('details'),summary=make('summary','Local alerts · configure thresholds');details.append(summary);
  details.append(make('p','Visual alerts on this tablet only. No sounds, game commands or background notifications. Rules pause when readings are stale or unavailable.'));
  const form=make('form'),metric=make('select'),operator=make('select'),threshold=make('input'),unit=make('span'),error=make('p'),list=make('ul');
  metric.setAttribute('aria-label','Alert reading');operator.setAttribute('aria-label','Alert comparison');threshold.type='number';threshold.step='any';threshold.required=true;
  for(const item of ALERT_METRICS){const option=make('option',`${item.label} (${item.unit})`);option.value=item.id;metric.append(option);}
  for(const [value,text] of [['below','At or below'],['above','At or above']]){const option=make('option',text);option.value=value;operator.append(option);}
  const thresholdLabel=make('label','Threshold ');thresholdLabel.append(threshold,unit);
  function metricChanged(){const item=ALERT_METRICS.find(m=>m.id===metric.value);operator.value=item.id==='speed'?'above':'below';threshold.min=String(item.minimum);threshold.max=String(item.maximum??1e9);threshold.value=String(item.defaultThreshold);unit.textContent=item.unit;threshold.setAttribute('aria-label',`${item.label} threshold in ${item.unit}`);}
  metric.onchange=metricChanged;metricChanged();
  const add=make('button','Add alert');add.type='submit';form.append(metric,operator,thresholdLabel,add);error.setAttribute('role','alert');
  details.append(form,error,list);section.append(status,details);before.before(section);
  function save(){try{localStorage.setItem('spLocalAlerts',JSON.stringify(rules));error.textContent='';}catch{error.textContent='Browser storage unavailable. These rules will not survive refresh.';}signature='';}
  function renderRules(){list.replaceChildren();for(const rule of rules){
    const item=ALERT_METRICS.find(m=>m.id===rule.metric),row=make('li'),label=make('label'),enabled=make('input');enabled.type='checkbox';enabled.checked=rule.enabled;
    label.append(enabled,make('span',`${item.label} ${rule.operator==='below'?'at or below':'at or above'} ${rule.threshold} ${item.unit}`));
    const reading=make('span','Waiting for telemetry');reading.dataset.alertReading=rule.id;
    enabled.onchange=()=>{rule.enabled=enabled.checked;save();update(lastSnapshot);};
    const remove=make('button','Remove');remove.type='button';remove.setAttribute('aria-label',`Remove ${item.label} alert`);remove.onclick=()=>{rules=rules.filter(r=>r.id!==rule.id);save();renderRules();add.focus();update(lastSnapshot);};
    row.append(label,reading,remove);list.append(row);
  }add.disabled=rules.length>=8;}
  form.onsubmit=event=>{event.preventDefault();if(!form.reportValidity())return;const rule={id:localPreferenceId(),metric:metric.value,operator:operator.value,threshold:Number(threshold.value),enabled:true};if(!alertPreferences([rule]).length||rules.length>=8){error.textContent='Choose a valid threshold. Maximum eight rules.';return;}rules.push(rule);save();renderRules();update(lastSnapshot);};
  let lastSnapshot=null;
  function update(snapshot){lastSnapshot=snapshot;const results=evaluateAlerts(rules,snapshot),active=results.filter(r=>r.status==='active');
    // Announce state transitions, not every incoming numeric sample.
    const next=JSON.stringify(results.map(r=>[r.id,r.status]));if(next!==signature){signature=next;status.textContent=!rules.length?'No local alerts configured.':!snapshot||snapshot.stale?'Local alerts paused · no fresh telemetry.':active.length?`${snapshot.demo?'SIMULATED · ':''}${active.length} local alert(s): ${active.map(r=>r.metric.label).join(', ')}.`:'No active local alerts. Unavailable readings are not evaluated.';}
    section.classList.toggle('has-alerts',active.length>0);
    for(const result of results){const node=list.querySelector(`[data-alert-reading="${result.id}"]`);if(node)node.textContent=({active:'ALERT',normal:'Normal',paused:'Paused · signal lost','other-mode':'Waiting for ship mode',unavailable:'Reading unavailable',disabled:'Disabled'})[result.status]+(result.value===null?'':` · ${Number(result.value.toFixed(2))} ${result.metric.unit}`);}
  }
  renderRules();update(null);return {update};
}
