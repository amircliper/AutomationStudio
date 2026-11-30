import { resolveShortcut } from '../core/control/shortcut.ts';
import { interruptionForTab } from '../core/control/recovery.ts';
import type { TabInterruption } from '../core/execution/scheduler.ts';
import { ScheduleManager } from '../core/advanced/schedules.ts';
import { processImage,processOcr } from '../orchestration/vision/client.ts';
import { describeTab } from '../core/control/model.ts';
import { Picker } from '../orchestration/browser/picker.ts';
import { parseRequest } from '../shared/messaging/protocol.ts';
import { toErrorInfo } from '../core/errors/app-error.ts';
import { RecordingController } from '../core/recording/controller.ts';
import { parseCapture } from '../core/recording/model.ts';
import { chromeRecorder } from '../orchestration/recording/chrome-recorder.ts';
import { CdpBrowserAdapter } from '../core/browser/adapter.ts';
import { chromeDebugTransport } from '../orchestration/browser/chrome-transport.ts';
import { defineBackground } from 'wxt/utils/define-background';
import { WorkspaceDatabase, DexieFoundationStore, DexieRunStore, DexieRecordingStore, DexieProjectStore } from '../persistence/database.ts';
import { FoundationService } from '../orchestration/foundation/service.ts';
import { isTrustedSender } from '../shared/messaging/protocol.ts';
import { ExecutionScheduler } from '../core/execution/scheduler.ts';
import { DEFAULT_SETTINGS } from '../core/settings/settings.ts';
import { AppError } from '../core/errors/app-error.ts';
const ALARM='automation-studio-scheduler';
const SCHEDULE_ALARM='automation-studio-schedules';
const SESSION_KEY='automationStudioPhase4Session';
const STOP_KEY='automationStudioEmergencyStopPending';
export default defineBackground(() => {
  const picker=new Picker();
  let launchQueue:Promise<unknown>=Promise.resolve();
  let stopEpoch=0, launchEpoch=0, stopRecoveryPending=false;
  function guardLaunch(){if(stopRecoveryPending||launchEpoch!==stopEpoch)throw new AppError('RUN_STATE');}
  function serializeLaunch<T>(task:()=>Promise<T>):Promise<T>{const next=launchQueue.then(task);launchQueue=next.catch(()=>{});return next;}
  const db=new WorkspaceDatabase(),store=new DexieFoundationStore(db);
  let timer:ReturnType<typeof setTimeout>|undefined,driving=false,requested=false,alarmKnown=false;
  let initialization:Promise<void>|undefined;
  const scheduler=new ExecutionScheduler(new DexieRunStore(db),{now:()=>Date.now(),id:()=>crypto.randomUUID(),maxConcurrentRuns:DEFAULT_SETTINGS.maxConcurrentRuns,maxProbeTasks:DEFAULT_SETTINGS.maxVisionTasks,browser:new CdpBrowserAdapter(chromeDebugTransport,processImage,processOcr),onChange:()=>kick()});
  const recorder=new RecordingController(new DexieRecordingStore(db),chromeRecorder(scheduler),{now:()=>Date.now(),id:()=>crypto.randomUUID()});
  function ready():Promise<void>{
    if(!initialization)initialization=(async()=>{
      await chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});
      const stop=await chrome.storage.local.get(STOP_KEY);
      const settings=await store.getSettings();await scheduler.setCapacity(settings.maxConcurrentRuns,settings.maxVisionTasks);
      const session=await chrome.storage.session.get(SESSION_KEY);
      // Scheduler rejects replay of any persisted unacknowledged effect.
      await scheduler.initialize(session[SESSION_KEY]===true);
      if(stop[STOP_KEY]===true){stopRecoveryPending=true;await scheduler.stopAll();await schedules.disableAll();await scheduleAlarm();await chrome.storage.local.remove(STOP_KEY);stopRecoveryPending=false;}
      await recorder.initialize(session[SESSION_KEY]===true);
      await chrome.storage.session.set({[SESSION_KEY]:true});
      const existing=await chrome.alarms.get(ALARM);alarmKnown=Boolean(existing);
      const current=await scheduler.list();for(const id of new Set(current.filter(r=>r.tabId!==null&&!r.needsBinding&&!['completed','failed','stopped'].includes(r.status)).map(r=>r.tabId!))){let tab;try{tab=await chrome.tabs.get(id);}catch{/* target disappeared */}const reason=interruptionForTab(tab);if(reason)await scheduler.tabInterrupted(id,reason);}
    })().catch(error=>{initialization=undefined;throw error;});
    return initialization;
  }
  function kick(){requested=true;if(timer!==undefined){clearTimeout(timer);timer=undefined;}if(!driving){driving=true;void drive();}}
  async function drive(){
    try{
      await ready();requested=false;await scheduler.tick();
      const active=await scheduler.hasActiveWork();
      if(active&&!alarmKnown){await chrome.alarms.create(ALARM,{periodInMinutes:0.5});alarmKnown=true;}
      if(!active&&alarmKnown){await chrome.alarms.clear(ALARM);alarmKnown=false;}
      const next=await scheduler.nextWake();
      const wake=requested?0:next;
      if(wake!==null)timer=setTimeout(()=>{timer=undefined;kick();},Math.min(2_147_483_647,Math.max(10,wake)));
    }catch{ // A storage failure never dispatches more work; retry later without a tight loop.
      console.warn('Automation Studio scheduler unavailable.');
      timer=setTimeout(()=>{timer=undefined;kick();},30_000);
    }finally{driving=false;if(requested&&timer===undefined)kick();}
  }
  const projects=new DexieProjectStore(db);
  let scheduleSession:Promise<string>|undefined;
  const schedules=new ScheduleManager({load:async()=>{await chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});const v=await chrome.storage.local.get('automationSchedules');return v.automationSchedules??[];},save:async rows=>{await chrome.storage.local.set({automationSchedules:rows});}},()=>scheduleSession??=(async()=>{const v=await chrome.storage.session.get('automationScheduleSession');if(typeof v.automationScheduleSession==='string')return v.automationScheduleSession;const id=crypto.randomUUID();await chrome.storage.session.set({automationScheduleSession:id});return id;})(),()=>Date.now(),()=>crypto.randomUUID(),async row=>{
    await ready();guardLaunch();const project=(await projects.list()).find(p=>p.id===row.projectId);if(!project||project.version!==row.expectedVersion)throw new AppError('PROJECT_CONFLICT');const tab=describeTab(await chrome.tabs.get(row.tabId));if(!tab?.eligible||tab.origin!==row.origin||await picker.busy(row.tabId))throw new AppError('UNSUPPORTED_TARGET');guardLaunch();await scheduler.start({workflow:project.bundle,args:row.args,config:{tabId:row.tabId,mode:{kind:'count',count:1},iterationDelayMs:0}});kick();
  });
  async function scheduleAlarm(){const rows=await schedules.list();const dates=rows.filter(r=>r.enabled&&r.nextAt!==null).map(r=>r.nextAt!);if(dates.length)await chrome.alarms.create(SCHEDULE_ALARM,{when:Math.max(Date.now()+1000,Math.min(...dates))});else await chrome.alarms.clear(SCHEDULE_ALARM);}
  function driveSchedules(){const epoch=stopEpoch;void serializeLaunch(async()=>{await ready();launchEpoch=epoch;guardLaunch();await schedules.tick();await scheduleAlarm();}).catch(()=>console.warn('Automation Studio scheduling unavailable.'));}
  const service=new FoundationService(store,{now:()=>Date.now(),id:()=>crypto.randomUUID()},{scheduler,ready,kick,guardLaunch,validateTab:async tabId=>{let tab;try{tab=describeTab(await chrome.tabs.get(tabId));}catch{throw new AppError('BROWSER_UNAVAILABLE');}if(!tab?.eligible)throw new AppError('UNSUPPORTED_TARGET');if(await picker.busy(tabId))throw new AppError('PICKER_BUSY');}},{controller:recorder,ready},new DexieProjectStore(db));
  function requestEmergencyStop(message:unknown){
    const req=parseRequest(message);if(req.command!=='execution.stopAll')throw new AppError('INVALID_REQUEST');
    stopEpoch++;stopRecoveryPending=true;
    return serializeLaunch(async()=>{
      let markerFailed=false;try{await chrome.storage.local.set({[STOP_KEY]:true});}catch{markerFailed=true;}
      const result=await service.handle(req);
      try{await schedules.disableAll();await scheduleAlarm();if(result.ok&&!markerFailed){await chrome.storage.local.remove(STOP_KEY);stopRecoveryPending=false;}else stopRecoveryPending=true;}
      catch(e){stopRecoveryPending=true;return {version:1 as const,id:req.id,ok:false as const,error:toErrorInfo(e)};}
      if(markerFailed)return {version:1 as const,id:req.id,ok:false as const,error:toErrorInfo(new AppError('STORAGE_UNAVAILABLE'))};
      return result;
    });
  }
  chrome.commands.onCommand.addListener((command,tab)=>{
    if(command==='open-workspace'){
      void chrome.tabs.create({url:chrome.runtime.getURL('dashboard.html')}).catch(()=>console.warn('Workspace shortcut unavailable.'));return;
    }
    if(command==='run-workflow'){
      const tabId=tab?.id,epoch=stopEpoch;
      void serializeLaunch(async()=>{await ready();launchEpoch=epoch;guardLaunch();if(tabId===undefined)throw new AppError('UNSUPPORTED_TARGET');const settings=await store.getSettings();if(!settings.shortcut)throw new AppError('INVALID_REQUEST');const rows=await projects.list();if(await picker.busy(tabId))throw new AppError('PICKER_BUSY');const current=describeTab(await chrome.tabs.get(tabId)),project=resolveShortcut(settings.shortcut,rows,current);guardLaunch();await scheduler.start({workflow:project.bundle,args:{},config:{tabId,mode:{kind:'count',count:1},iterationDelayMs:0}});kick();}).then(async()=>{if(!stopRecoveryPending){await chrome.action.setBadgeText({text:''});await chrome.action.setTitle({title:'Automation Studio'});}}).catch(async()=>{if(!stopRecoveryPending){await chrome.action.setBadgeBackgroundColor({color:'#b91c1c'});await chrome.action.setBadgeText({text:'!'});await chrome.action.setTitle({title:'Automation Studio — shortcut not started; verify project version, target and tab availability'});}}).catch(()=>console.warn('Automation Studio workflow shortcut unavailable.'));return;
    }
    if(command!=='emergency-stop')return;
    // No suggested key: users deliberately assign a shortcut in Chrome settings.
    void requestEmergencyStop({version:1,id:crypto.randomUUID(),command:'execution.stopAll',payload:null}).then(async result=>{
      if(!result.ok){await chrome.action.setBadgeBackgroundColor({color:'#b91c1c'});await chrome.action.setBadgeText({text:'!'});await chrome.action.setTitle({title:'Automation Studio — stop not confirmed; inspect Executions'});}
      else{await chrome.action.setBadgeText({text:''});await chrome.action.setTitle({title:'Automation Studio'});}
    }).catch(()=>console.warn('Automation Studio shortcut stop not confirmed. Inspect Executions.'));
  });
  // All listeners register synchronously. A normal worker suspension is allowed.
  const allowed=[chrome.runtime.getURL('popup.html'),chrome.runtime.getURL('dashboard.html'),chrome.runtime.getURL('sidepanel.html')];
  chrome.runtime.onMessage.addListener((message: unknown,sender,sendResponse)=>{
    if(!isTrustedSender(sender,chrome.runtime.id,allowed)){
      if(sender.id!==chrome.runtime.id||sender.tab?.id===undefined||sender.frameId!==0||!sender.documentId||!message||typeof message!=='object')return false;
      const m=message as Record<string,unknown>,tabId=sender.tab.id,doc=sender.documentId;
      if(m.picker==='result'){void picker.result(tabId,doc,m.token,m.target).then(sendResponse,()=>sendResponse(false));return true;}
      if(m.recorder==='capture'){try{const event=parseCapture(m.payload);void ready().then(()=>recorder.capture(tabId,doc,0,event)).then(sendResponse,()=>sendResponse(false));return true;}catch{sendResponse(false);return false;}}
      if(m.recorder==='fault'&&typeof m.token==='string'){const token=m.token;void ready().then(()=>recorder.fault(tabId,doc,token)).then(()=>sendResponse(true),()=>sendResponse(false));return true;}
      return false;
    }
    if((message as {command?:unknown}|null)?.command==='recording.start'&&sender.url!==allowed[0]){sendResponse({version:1,id:(message as {id?:unknown}).id,ok:false,error:{code:'RECORDING_ACCESS',message:new AppError('RECORDING_ACCESS').message}});return false;}
    const command=(message as {command?:unknown}|null)?.command;
    if(command==='execution.stopAll'){try{void requestEmergencyStop(message).then(sendResponse,e=>sendResponse({version:1,id:(message as {id?:unknown})?.id,ok:false,error:toErrorInfo(e)}));}catch{void service.handle(message).then(sendResponse);}return true;}
    if(command==='schedule.list'||command==='schedule.add'||command==='schedule.remove'){
      const epoch=stopEpoch;void serializeLaunch(async()=>{try{launchEpoch=epoch;guardLaunch();const req=parseRequest(message);let data:unknown;if(req.command==='schedule.list')data=await schedules.list();else if(req.command==='schedule.remove'){await schedules.remove(req.payload.id);data=null;}else if(req.command==='schedule.add'){const p=req.payload,project=(await projects.list()).find(x=>x.id===p.projectId);if(!project||project.version!==p.expectedVersion)throw new AppError('PROJECT_CONFLICT');const tab=describeTab(await chrome.tabs.get(p.tabId));if(!tab?.eligible||tab.origin!==p.origin)throw new AppError('UNSUPPORTED_TARGET');guardLaunch();data=await schedules.add(p);}else throw new AppError('INVALID_REQUEST');await scheduleAlarm();return {version:1,id:req.id,ok:true,data};}catch(e){return {version:1,id:(message as {id?:unknown}).id,ok:false,error:toErrorInfo(e)};}}).then(sendResponse);return true;
    }
    if(command==='execution.debug'||command==='execution.batchStart'||command==='execution.control'||command==='picker.start'||command==='picker.read'||command==='execution.start'||command==='execution.rebind'||command==='recording.start'){
      const epoch=stopEpoch;void serializeLaunch(async()=>{try{launchEpoch=epoch;guardLaunch();const req=parseRequest(message);await ready();if(req.command==='picker.start'){if(sender.url!==allowed[0])throw new AppError('FORBIDDEN');const data=await picker.start(req.payload.tabId,async()=>{try{await scheduler.assertTabAvailable(req.payload.tabId);return true;}catch{return false;}});return {version:1,id:req.id,ok:true,data};}if(req.command==='picker.read')return {version:1,id:req.id,ok:true,data:await picker.read()};const tabId=req.command==='execution.start'?req.payload.config.tabId:req.command==='execution.rebind'||req.command==='recording.start'?req.payload.tabId:null;if(tabId!==null&&await picker.busy(tabId))throw new AppError('PICKER_BUSY');return await service.handle(message);}catch(e){return {version:1,id:(message as {id?:unknown})?.id,ok:false,error:toErrorInfo(e)};}}).then(sendResponse);return true;
    }
    void service.handle(message).then(sendResponse);return true;
  });
  chrome.alarms.onAlarm.addListener(alarm=>{if(alarm.name===SCHEDULE_ALARM)driveSchedules();if(alarm.name===ALARM){alarmKnown=true;kick();}});
  function interruptTab(tabId:number,reason:TabInterruption,stopRecording=false){void ready().then(async()=>{await scheduler.tabInterrupted(tabId,reason);if(stopRecording)await recorder.closed(tabId);}).catch(()=>console.warn('Automation Studio tab state unavailable.')).finally(kick);}
  chrome.tabs.onRemoved.addListener(tabId=>interruptTab(tabId,'tab-closed',true));
  chrome.tabs.onReplaced.addListener((_added,removed)=>interruptTab(removed,'tab-replaced',true));
  chrome.tabs.onUpdated.addListener((tabId,change)=>{if(change.discarded===true)interruptTab(tabId,'tab-discarded',true);else if('frozen' in change&&change.frozen===true)interruptTab(tabId,'tab-frozen',true);});
  chrome.debugger.onDetach.addListener((source,reason)=>{if(source.tabId!==undefined&&reason==='canceled_by_user')interruptTab(source.tabId,'debugger-detached');});
  chrome.webNavigation.onCommitted.addListener(d=>{if(d.frameId===0)void ready().then(()=>recorder.navigate(d.tabId,d.url,d.documentId,['typed','auto_bookmark','generated','keyword','keyword_generated','reload'].includes(d.transitionType))).catch(()=>console.warn('Recording navigation unavailable.'));});
  chrome.webNavigation.onHistoryStateUpdated.addListener(d=>{if(d.frameId===0)void ready().then(()=>recorder.navigate(d.tabId,d.url,d.documentId,false,true)).catch(()=>console.warn('Recording navigation unavailable.'));});
  chrome.webNavigation.onReferenceFragmentUpdated.addListener(d=>{if(d.frameId===0)void ready().then(()=>recorder.navigate(d.tabId,d.url,d.documentId,false,true)).catch(()=>console.warn('Recording navigation unavailable.'));});
  chrome.runtime.onStartup.addListener(kick);
  chrome.runtime.onInstalled.addListener(kick);
  kick();
  driveSchedules();
});
