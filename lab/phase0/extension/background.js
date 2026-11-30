import { matchImage, cropImage } from './vision.js';
const BASE='http://127.0.0.1:8765/fixture.html';
const terminal=new Set(['Completed','Stopped','Failed']);
const runs=new Map(), timers=new Map(), busy=new Set(), attached=new Set(), captures=new Set();
const key=id=>'run:'+id;
const now=()=>Date.now();
const target=r=>({tabId:r.tabId});
function isFixture(url){try{const u=new URL(url);return u.origin==='http://127.0.0.1:8765'&&u.pathname==='/fixture.html'}catch{return false}}
async function save(r){r.updatedAt=now();await chrome.storage.local.set({[key(r.id)]:structuredClone(r)});}
function log(r,message){r.logs.push({time:now(),message});r.logs=r.logs.slice(-50);}
async function checkTab(r){const t=await chrome.tabs.get(r.tabId);if(!isFixture(t.url))throw Error('Target is no longer the lab fixture');return t;}
async function attach(r){await checkTab(r);if(!attached.has(r.tabId)){await chrome.debugger.attach(target(r),'1.3');attached.add(r.tabId);}}
async function detach(r){if(attached.delete(r.tabId)){try{await chrome.debugger.detach(target(r));}catch{}}}
async function cmd(r,method,params={}){return chrome.debugger.sendCommand(target(r),method,params);}
async function locate(r,selector){const [res]=await chrome.scripting.executeScript({target:{tabId:r.tabId},func:s=>{const el=document.querySelector(s);if(!el)return null;const b=el.getBoundingClientRect();return b.width&&b.height?{x:b.x+b.width/2,y:b.y+b.height/2,left:b.x,top:b.y,width:b.width,height:b.height,viewportWidth:innerWidth,viewportHeight:innerHeight}:null;},args:[selector]});return res.result;}
async function screenshot(r){const result=await cmd(r,'Page.captureScreenshot',{format:'png',fromSurface:true});return result.data;}
async function click(r,x,y){await checkTab(r);await cmd(r,'Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await cmd(r,'Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});}
function schedule(r,delay=0){clearTimeout(timers.get(r.id));if(!['Running','Waiting'].includes(r.status))return;timers.set(r.id,setTimeout(()=>{timers.delete(r.id);void tick(r.id)},delay));}
async function finish(r,status,message){clearTimeout(timers.get(r.id));timers.delete(r.id);r.status=status;log(r,message);await save(r);await detach(r);}
async function interrupt(r,message){if(terminal.has(r.status))return;clearTimeout(timers.get(r.id));timers.delete(r.id);r.status='Interrupted';log(r,message);await save(r);await detach(r);}
async function tick(id){const r=runs.get(id);if(!r||busy.has(id)||!['Running','Waiting'].includes(r.status))return;busy.add(id);
 try{
  if(r.stopRequested){await finish(r,'Stopped','Stopped at a safe boundary');return;}
  if(r.pauseRequested){r.status='Paused';r.pausedAt=now();log(r,'Paused at a safe boundary');await save(r);await detach(r);return;}
  await attach(r);
  if(r.mode==='image'){
   if(r.deadline!==null&&now()>=r.deadline){r.outcome='timeout';await finish(r,'Completed','Search timed out; no click performed');return;}
   r.status='Waiting';r.checks++;r.nextCheckAt=now()+r.interval;await save(r);
   const png=await screenshot(r);const match=await matchImage(png,r.template,r.similarity);
   r.lastScore=match.score;r.lastCapture={width:match.width,height:match.height};
   if(r.stopRequested||r.pauseRequested||r.status==='Interrupted'){await save(r);return;}
   if(r.deadline!==null&&now()>=r.deadline){r.outcome='timeout';await finish(r,'Completed','Search timed out; no click performed');return;}
   if(match.ambiguous){await interrupt(r,'Multiple visual matches; no click performed');return;}
   if(match.found){
    const [v]=await chrome.scripting.executeScript({target:{tabId:r.tabId},func:()=>({width:innerWidth,height:innerHeight})});
    const x=match.x*v.result.width/match.width,y=match.y*v.result.height/match.height;
    if(r.stopRequested||r.pauseRequested||r.status==='Interrupted')return;
    r.inFlight=true;await save(r);await click(r,x,y);r.inFlight=false;r.completed=1;r.outcome='found';await finish(r,'Completed','Image found and clicked');return;
   }
   await save(r);
  }else{
   r.status='Running';const field=await locate(r,'#input'),button=await locate(r,'#count');if(!field||!button)throw Error('Fixture controls not found');
   if(r.stopRequested||r.pauseRequested||r.status==='Interrupted')return;
   r.inFlight=true;await save(r);
   await click(r,field.x,field.y);await checkTab(r);await cmd(r,'Input.insertText',{text:'x'});await click(r,button.x,button.y);
   r.inFlight=false;r.completed++;log(r,`Iteration ${r.completed}/${r.count}`);await save(r);
   if(r.completed>=r.count){await finish(r,'Completed','All iterations completed');return;}
  }
 }catch(e){if(!terminal.has(r.status))await interrupt(r,`${r.inFlight?'Outcome unknown — ':''}${e.message}`);}
 finally{busy.delete(id);if(['Running','Waiting'].includes(r.status))schedule(r,r.stopRequested||r.pauseRequested?0:Math.max(0,r.interval));}
}
const ready=(async()=>{const stored=await chrome.storage.local.get(null);for(const [k,r] of Object.entries(stored)){if(!k.startsWith('run:'))continue;runs.set(r.id,r);if(['Running','Waiting'].includes(r.status)){r.status='Interrupted';r.requiresRebind=true;log(r,r.inFlight?'Worker restarted; outcome unknown. Stop this run.':'Worker restarted; explicit resume required');await save(r);}}await chrome.alarms.create('lab-recovery',{periodInMinutes:0.5});})();
chrome.alarms.onAlarm.addListener(async()=>{await ready;for(const r of runs.values())if(['Running','Waiting'].includes(r.status)&&!busy.has(r.id)&&!timers.has(r.id))schedule(r);});
chrome.debugger.onDetach.addListener(async(source,reason)=>{await ready;if(!attached.delete(source.tabId))return;for(const r of runs.values())if(r.tabId===source.tabId&&!terminal.has(r.status)&&r.status!=='Paused'){r.status='Interrupted';log(r,`Debugger detached: ${reason}`);await save(r);}});
chrome.tabs.onRemoved.addListener(async tabId=>{await ready;for(const r of runs.values())if(r.tabId===tabId&&!terminal.has(r.status)){await interrupt(r,'Target tab closed; choose a replacement before resuming');}});
chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:chrome.runtime.getURL('dashboard.html')}));
function owns(tabId,except){return [...runs.values()].some(r=>r.tabId===tabId&&r.id!==except&&!terminal.has(r.status));}
async function handle(m){await ready;switch(m.type){
 case 'list':return {runs:[...runs.values()].map(({template,...r})=>({...r,hasTemplate:!!template})),tabs:(await chrome.tabs.query({})).filter(t=>isFixture(t.url)).map(t=>({id:t.id,title:t.title,url:t.url,active:t.active,windowId:t.windowId}))};
 case 'openFixture':return (await chrome.tabs.create({url:BASE})).id;
 case 'capture':{if(owns(m.tabId)||captures.has(m.tabId))throw Error('Tab already has a run or capture');captures.add(m.tabId);const r={tabId:m.tabId};try{await attach(r);const b=await locate(r,'#visual');if(!b)throw Error('Show the image target first');const png=await screenshot(r);const template=await cropImage(png,b);return {template,png};}finally{await detach(r);captures.delete(m.tabId);}}
 case 'start':{
  if(owns(m.tabId)||captures.has(m.tabId))throw Error('Tab already has a run or capture');if(!Number.isInteger(m.tabId)||!['repeat','image'].includes(m.mode))throw Error('Invalid run');const interval=Number(m.interval);if(!Number.isFinite(interval)||interval<250||interval>60000)throw Error('Interval must be 250–60000 ms');const count=Number(m.count);if(m.mode==='repeat'&&(!Number.isInteger(count)||count<1||count>10000))throw Error('Count must be 1–10000');const timeout=m.timeout===null?null:Number(m.timeout);if(m.mode==='image'&&timeout!==null&&(!Number.isFinite(timeout)||timeout<1||timeout>86400))throw Error('Timeout must be 1–86400 seconds');const similarity=Number(m.similarity);if(m.mode==='image'&&(!m.template||!Number.isFinite(similarity)||similarity<90||similarity>100))throw Error('Capture a template and set similarity 90–100');
  const r={id:crypto.randomUUID(),tabId:m.tabId,mode:m.mode,status:m.mode==='image'?'Waiting':'Running',interval,count,completed:0,checks:0,deadline:timeout===null?null:now()+timeout*1000,template:m.mode==='image'?m.template:null,similarity,startedAt:now(),logs:[],inFlight:false,stopRequested:false,pauseRequested:false};await checkTab(r);if(owns(m.tabId)||captures.has(m.tabId))throw Error('Tab already has a run or capture');runs.set(r.id,r);log(r,'Run created');await save(r);schedule(r);return r.id;}
 case 'control':{const r=runs.get(m.id);if(!r||terminal.has(r.status))throw Error('Run not active');if(m.action==='stop'){r.stopRequested=true;if(!busy.has(r.id))await finish(r,'Stopped','Stopped by user');else await save(r);return true;}if(m.action==='pause'){r.pauseRequested=true;if(!busy.has(r.id)&&['Running','Waiting'].includes(r.status)){r.status='Paused';r.pausedAt=now();clearTimeout(timers.get(r.id));await save(r);await detach(r);}else await save(r);return true;}if(m.action==='resume'){if(!['Paused','Interrupted'].includes(r.status)||busy.has(r.id))throw Error('Run is not ready to resume');if(r.inFlight)throw Error('Outcome unknown; stop this run instead of replaying');if(r.status==='Interrupted'&&!Number.isInteger(m.tabId))throw Error('Explicit replacement tab selection required');const newId=m.tabId??r.tabId;if(owns(newId,r.id)||captures.has(newId))throw Error('Replacement tab already owned');await checkTab({tabId:newId});if(r.deadline!==null&&r.pausedAt)r.deadline+=now()-r.pausedAt;r.tabId=newId;r.requiresRebind=false;r.stopRequested=false;r.pauseRequested=false;r.pausedAt=null;r.status=r.mode==='image'?'Waiting':'Running';log(r,'Explicit resume');await save(r);schedule(r);return true;}throw Error('Unknown control');}
 case 'stopAll':for(const r of runs.values())if(!terminal.has(r.status)){r.stopRequested=true;if(!busy.has(r.id))await finish(r,'Stopped','Emergency stop');else await save(r);}return true;
 default:throw Error('Unknown request');}}
chrome.runtime.onMessage.addListener((m,s,respond)=>{if(s.id!==chrome.runtime.id||!s.url?.startsWith(chrome.runtime.getURL('dashboard.html')))return false;handle(m).then(data=>respond({ok:true,data}),e=>respond({ok:false,error:e.message}));return true;});
