const {createHash}=require('node:crypto');
const fs=require('node:fs/promises');
const path=require('node:path');
const repo='RogueTech1/starpanel-bridge';
const api='https://api.github.com/repos/'+repo+'/releases';
const web='https://github.com/'+repo+'/releases';
const stable=/^(0|[1-9]\d{0,14})\.(0|[1-9]\d{0,14})\.(0|[1-9]\d{0,14})$/;
function newer(a,b){
  const right=b.split('.').map(Number);
  for(const [i,n] of a.split('.').map(Number).entries())if(n!==right[i])return n>right[i];
  return false;
}
async function request(url,signal,transport,asset=false){
  for(let hops=0;hops<4;hops++){
    const response=await transport(url,{signal,redirect:'manual',headers:{'User-Agent':'StarPanel-Bridge'}});
    if(response.status===200)return response;
    await response.body?.cancel();
    if(!asset||![301,302,303,307,308].includes(response.status))throw Error('GitHub returned HTTP '+response.status+'. Try again later.');
    const target=new URL(response.headers.get('location'));
    if(target.origin!=='https://release-assets.githubusercontent.com'||target.username||target.password)throw Error('Untrusted download redirect. Check the official release.');
    url=target.href;
  }
  throw Error('Too many redirects. Try again later.');
}
async function check(current,transport=fetch,signal=AbortSignal.timeout(15000)){
  if(!stable.test(current))throw Error('Unknown installed version.');
  let best=current,release;
  for(let page=1;page<=10;page++){
    const response=await request(api+'?per_page=100&page='+page,signal,transport);
    const rows=await response.json();
    if(!Array.isArray(rows))throw Error('Invalid GitHub response. Retry later.');
    for(const row of rows){
      if(row?.draft!==false||row.prerelease!==false||typeof row.tag_name!=='string'||!row.tag_name.startsWith('v'))continue;
      const version=row.tag_name.slice(1);
      if(stable.test(version)&&newer(version,best)){best=version;release=row;}
    }
    if(rows.length<100)break;
    if(page===10)throw Error('Release history too large. Check GitHub manually.');
  }
  if(!release)return null;
  const name='StarPanel-Bridge-Setup-'+best+'.exe';
  const url=web+'/download/v'+best+'/'+name;
  const matches=Array.isArray(release.assets)?release.assets.filter(a=>a?.name===name):[];
  const asset=matches[0];
  if(matches.length!==1||asset.browser_download_url!==url||asset.state!=='uploaded'||
    !Number.isSafeInteger(asset.size)||asset.size<1||asset.size>512*1024*1024||
    typeof asset.digest!=='string'||!/^sha256:[a-f0-9]{64}$/.test(asset.digest))
    throw Error('Missing or untrusted installer for '+best+'. Retry after release assets are complete.');
  return {version:best,name,url,size:asset.size,digest:asset.digest,notes:typeof release.body==='string'?release.body.slice(0,12000):''};
}
// No execution path. A repository digest proves integrity, never publisher identity.
async function download(candidate,folder,transport=fetch,signal=AbortSignal.timeout(180000),progress=()=>{}){
  const response=await request(candidate.url,signal,transport,true);
  const dir=await fs.mkdtemp(path.join(folder,'StarPanel-'));
  const partial=path.join(dir,'installer.part'),dest=path.join(dir,candidate.name);
  try{
    const file=await fs.open(partial,'wx');
    const hash=createHash('sha256');
    let bytes=0;
    try{
      for await(const chunk of response.body){
        signal.throwIfAborted();
        bytes+=chunk.length;
        if(bytes>candidate.size)throw Error('Installer size mismatch. Retry the check.');
        hash.update(chunk);
        await file.writeFile(chunk);
        progress(bytes);
      }
    }finally{await file.close();}
    if(bytes!==candidate.size||'sha256:'+hash.digest('hex')!==candidate.digest)throw Error('Installer checksum mismatch. Retry the check.');
    // Preserve Windows Internet-zone protections even though fetch is outside the browser.
    if(process.platform==='win32')await fs.writeFile(partial+':Zone.Identifier','[ZoneTransfer]\r\nZoneId=3\r\nHostUrl='+candidate.url+'\r\n');
    signal.throwIfAborted();
    await fs.rename(partial,dest);
    return dest;
  }catch(error){
    await fs.unlink(partial).catch(()=>{});
    await fs.rmdir(dir).catch(()=>{});
    throw error;
  }
}
async function verifyFile(file,candidate){
  const stat=await fs.lstat(file);
  if(!stat.isFile()||stat.size!==candidate.size)throw Error('Installer changed');
  const hash=createHash('sha256');
  for await(const chunk of require('node:fs').createReadStream(file))hash.update(chunk);
  if('sha256:'+hash.digest('hex')!==candidate.digest)throw Error('Installer changed');
  if(process.platform==='win32'&&!/^ZoneId=3$/m.test(await fs.readFile(file+':Zone.Identifier','utf8')))throw Error('Internet zone missing');
}
module.exports={check,download,verifyFile};
