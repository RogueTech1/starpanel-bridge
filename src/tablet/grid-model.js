// Independent 12-column presentation model. No telemetry values or actions persist.
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function gridRect(value){
 if(!value||!['x','y','w','h'].every(key=>Number.isInteger(value[key])))return null;
 const w=clamp(value.w,3,12),h=clamp(value.h,4,20);
 return{x:clamp(value.x,0,12-w),y:clamp(value.y,0,256-h),w,h};
}
export function cleanGrid(saved,ids){return Object.fromEntries(ids.filter(id=>gridRect(saved?.[id])).map(id=>[id,gridRect(saved[id])]));}
export const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
export function gridLayout(ids,saved={},columns=2){
 const width=12/clamp(Number(columns)||2,1,4),out={};
 for(const id of [...ids.filter(id=>gridRect(saved[id])),...ids.filter(id=>!gridRect(saved[id]))]){let rect=gridRect(saved[id]);
  if(!rect){rect={x:0,y:0,w:Math.max(3,Math.round(width)),h:id==='flight'?11:['fuel','performance'].includes(id)?5:id==='vitals'?7:9};
   while(Object.values(out).some(other=>overlaps(rect,other))){rect.x+=rect.w;if(rect.x+rect.w>12){rect.x=0;rect.y++;}}
  }else while(Object.values(out).some(other=>overlaps(rect,other)))rect.y++;
  if(rect.y+rect.h>256){rect.y=0;while(Object.values(out).some(other=>overlaps(rect,other)))rect.y++;}out[id]=rect;
 }return Object.fromEntries(ids.map(id=>[id,out[id]]));
}
export function placeCard(layout,id,wanted){
 if(!Object.hasOwn(layout,id))return layout;const selected=gridRect(wanted);if(!selected)return layout;
 // Keep the selected card under the pointer; gently push collisions downward.
 const out={[id]:selected};for(const [key,value]of Object.entries(layout)){if(key===id)continue;const rect=gridRect(value);if(!rect)continue;
  let collisions;while((collisions=Object.values(out).filter(other=>overlaps(rect,other))).length)rect.y=Math.max(...collisions.map(other=>other.y+other.h));
  if(rect.y+rect.h>256)throw Error('No room for this move. Reduce card heights or reset positions.');out[key]=rect;
 }return out;
}
