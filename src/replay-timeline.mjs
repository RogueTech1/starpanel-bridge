import {sanitizeFrame,RECORDING_FIELDS} from './recordings.mjs';

export function parseReplay(text) {
  if(typeof text!=='string'||new TextEncoder().encode(text).length>2*1024*1024)throw Error('Choose a sanitized recording smaller than 2 MB.');
  let rows;try{const trimmed=text.trim();rows=trimmed.startsWith('[')?JSON.parse(trimmed):trimmed.split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line));}catch{throw Error('Invalid JSON/NDJSON recording.');}
  if(!Array.isArray(rows)||!rows.length||rows.length>10000)throw Error('Recording needs 1–10000 records.');
  let previous=-1;
  return rows.map((row,index)=>{
    if(!row||!Number.isInteger(row.offset_ms)||row.offset_ms<0||row.offset_ms>86400000||row.offset_ms<previous)throw Error(`Record ${index+1}: offsets must be ordered milliseconds within 24 hours.`);
    previous=row.offset_ms;
    if(Object.hasOwn(row,'frame')&&(!row.frame||typeof row.frame!=='object'||Array.isArray(row.frame)))throw Error(`Record ${index+1}: invalid frame.`);
    // Imported files never retain identity, credentials, filenames or unknown fields.
    return {offset_ms:row.offset_ms,...(Object.hasOwn(row,'frame')?{frame:sanitizeFrame(row.frame)}:{}),...(row.disconnect===true?{disconnect:true}:{})};
  });
}

export function replayAt(rows,offset) {
  let frame={},received=null,sections={},index=-1;
  const at=Math.max(0,Math.min(rows.at(-1)?.offset_ms??0,Number.isFinite(offset)?offset:0));
  for(const [i,row]of rows.entries()){
    if(row.offset_ms>at)break;index=i;
    if(row.disconnect){frame={};sections={};received=null;}
    if(row.frame){
      frame=Object.fromEntries(Object.entries(frame).filter(([key])=>row.offset_ms-sections[key]<=2000));
      frame={...frame,...row.frame};for(const key of Object.keys(row.frame))sections[key]=row.offset_ms;received=row.offset_ms;
    }
  }
  const stale=received===null||at-received>2000;
  frame=stale?{}:Object.fromEntries(Object.entries(frame).filter(([key])=>at-sections[key]<=2000));
  const fields=Object.keys(RECORDING_FIELDS).map(path=>{let value=frame;for(const key of path.split('.'))value=value?.[key];if(typeof value==='number'&&Math.abs(value)>=3.402823e38)value=null;return{path,value:value??null};});
  return {offset_ms:at,index,stale,fields};
}
