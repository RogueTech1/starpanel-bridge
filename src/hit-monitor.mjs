// Observe stream frames before the slower tablet polling interval can miss a short HIT.
// The shield side is an estimate, never an attacker bearing or a gameplay command.
const sides=['front','back','left','right'];
const active=new Set(['MINOR_FLASHING','MINOR_ON','MAJOR_FLASHING','MAJOR_ON']);
const validFace=x=>Number.isFinite(x)&&x>=0&&x<=1;
function sideOfLoss(before,after){
  if(![2,4].includes(after.length)||before.length!==after.length||
    !before.every(validFace)||!after.every(validFace))return 'unknown';
  const loss=before.map((v,i)=>v-after[i]);
  const changed=loss.filter(delta=>delta>0.00001);
  return changed.length===1&&changed[0]>=0.001?sides[loss.indexOf(changed[0])]:'unknown';
}
export class HitMonitor {
  serial=0;
  reset(){this.previous=null;this.event=null;}
  sample({session,source,ship,role,hit,faces,now}){
    const status=typeof hit==='string'?hit.replace(/^ANNUNCIATOR_STATE_/,''):'';
    if(!ship||!['pilot','crew','turret'].includes(role)||(!active.has(status)&&!['NOMINAL','OFF'].includes(status))){
      this.reset();return;
    }
    const key=JSON.stringify([session,source,ship,role]);
    const old=this.previous;
    const next={key,active:active.has(status),faces:Array.isArray(faces)?faces.slice(0,5):[],now};
    this.previous=next;
    if(!old||old.key!==key||now<old.now||now-old.now>2000){
      this.event=null;return;
    }
    if(old.faces.length!==next.faces.length)this.event=null;
    if(!old.active&&next.active){
      const side=now-old.now<=500?sideOfLoss(old.faces,next.faces):'unknown';
      this.event={id:++this.serial,side,at:now};
    }
  }
  recent(now){
    const e=this.event;
    return e&&now>=e.at&&now-e.at<1250?{id:e.id,side:e.side}:null;
  }
}
