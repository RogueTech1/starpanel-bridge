// Browser-local cadence; the server remains authoritative for every command.
export class RadarRepeater {
 constructor(now=Date.now){this.now=now;this.seconds=0;this.next=0;this.identity='';this.paused=false;}
 configure(seconds,state){if(![0,3,5,10,15,20].includes(seconds))throw Error('Unsupported radar repeat interval');this.seconds=seconds;this.next=this.now()+seconds*1000;this.identity=this.key(state);this.paused=false;}
 key(state){return (state?.session||'')+'|'+(state?.ship||'');}
 stop(){this.seconds=0;this.next=0;this.paused=false;}
 due(state,{visible=true,busy=false}={}){if(!this.seconds)return false;if(!visible||this.identity!==this.key(state)){this.stop();return false;}this.paused=state.stale||!state.armed||state.demo||state.readOnly||!['pilot','turret','crew'].includes(state.context)||!state.actions.some(a=>a.name==='v_invoke_ping');if(this.paused||busy){this.next=this.now()+this.seconds*1000;return false;}if(this.now()<this.next)return false;this.next=this.now()+this.seconds*1000;return true;}
}
