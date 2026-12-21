const {execFile}=require('node:child_process');
const path=require('node:path');

// Filter at the OS boundary. No process inventory or command lines are stored.
function gameRunning(run=execFile){
  if(process.platform!=='win32'&&run===execFile)return Promise.resolve(null);
  return new Promise(resolve=>{
    run(path.join(process.env.SystemRoot||'C:/Windows','System32','tasklist.exe'),
      ['/FI','IMAGENAME eq StarCitizen.exe','/FO','CSV','/NH'],
      {windowsHide:true,timeout:3000,maxBuffer:65536},(error,output)=>{
        resolve(error?null:/^"StarCitizen\.exe","[0-9]+"/im.test(output));
      });
  });
}

function sourceMonitor({detect=gameRunning,simulating,blocked,switchLive}){
  let generation=0,pending=false,manual=false,stopped=false;
  return {
    // An explicit Simulator selection while already playing lasts until game exit.
    manualSimulator(){generation++;manual=true;},
    stop(){stopped=true;generation++;},
    async poll(){
      if(stopped||pending||!simulating()||blocked())return;
      pending=true;
      const token=generation;
      try{
        const running=await detect();
        if(stopped||token!==generation||running===null||!simulating())return;
        if(!running){manual=false;return;}
        if(!manual&&!blocked())switchLive();
      }finally{pending=false;}
    }
  };
}
module.exports={gameRunning,sourceMonitor};
