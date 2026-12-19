const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
// Keep end-user guides offline. Source/developer links open the exact public commit
// instead of leaving broken filesystem links into files intentionally not packaged.
module.exports=async function packageDocs(context){
 const root=path.join(context.appOutDir,'resources');
 const commit=process.env.GITHUB_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 if(!/^[a-f0-9]{40}$/.test(commit))throw Error('Invalid source commit for packaged documentation');
 function walk(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,item.name);if(item.isDirectory()){if(item.name==='docs')walk(file);continue;}if(!item.name.endsWith('.md'))continue;const text=fs.readFileSync(file,'utf8');const output=text.replace(/\]\(([^)]+)\)/g,(match,target)=>{if(/^(?:https?:|mailto:|#)/.test(target))return match;const [relative,anchor]=target.split('#');if(!relative||fs.existsSync(path.resolve(path.dirname(file),relative)))return match;const sourcePath=path.relative(root,path.resolve(path.dirname(file),relative)).replaceAll('\\','/');if(sourcePath.startsWith('../')||path.isAbsolute(sourcePath))throw Error('Documentation link escapes resource root');return ']('+'https://github.com/RogueTech1/starpanel-bridge/blob/'+commit+'/'+sourcePath+(anchor?'#'+anchor:'')+')';});if(output!==text)fs.writeFileSync(file,output);}}
 walk(root);
};
