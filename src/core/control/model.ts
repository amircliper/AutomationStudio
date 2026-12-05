import type { WatcherConfig } from '../monitoring/image-watcher.ts';
import { AppError, isErrorInfo, type ErrorInfo } from '../errors/app-error.ts';
import { parseRunConfig } from '../execution/config.ts';
import { admitted, terminal, type RunMode, type RunSummary } from '../execution/model.ts';
import { decodeRunSummary } from '../execution/transport.ts';
import type { RecordingSummary } from '../recording/model.ts';
import { copyValue, fields, identifier, integer, list, record, unique } from '../workflow/data.ts';
import type { Value } from '../workflow/model.ts';
export interface BrowserTab {id:number;windowId:number;title:string;origin:string|null;active:boolean;discarded:boolean;frozen:boolean;eligible:boolean}
export function describeTab(t:{id?:number;windowId:number;title?:string;url?:string;pendingUrl?:string;active:boolean;discarded:boolean;incognito:boolean;frozen?:boolean}):BrowserTab|null {
 if(t.id===undefined||t.id<0||t.incognito)return null;
 let origin:string|null=null;try{const u=new URL(t.url??'');if(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password)origin=u.origin;}catch{/* restricted or unavailable URL */}
 return {id:t.id,windowId:t.windowId,title:(t.title||`Tab ${t.id}`).slice(0,200),origin,active:t.active,discarded:t.discarded,frozen:t.frozen===true,eligible:origin!==null&&origin!=='https://chromewebstore.google.com'&&!(t.url??'').startsWith('https://chrome.google.com/webstore')&&!t.discarded&&!t.frozen&&!t.pendingUrl};
}
export function tabOwner(tabId:number,runs:RunSummary[],recordings:RecordingSummary[]){return {run:runs.find(r=>r.tabId===tabId&&!r.needsBinding&&!terminal(r.status)),recording:recordings.find(r=>r.tabId===tabId&&r.status==='recording')};}
export function latestTerminalRun(tabId:number,runs:RunSummary[]):RunSummary|undefined{return runs.filter(r=>r.tabId===tabId&&terminal(r.status)).sort((a,b)=>(b.endedAt??b.updatedAt)-(a.endedAt??a.updatedAt)||b.createdAt-a.createdAt)[0];}
export function runEndLabel(r:RunSummary):string {switch(r.endReason){case 'count-limit':return 'Iteration limit reached';case 'time-limit':return 'Time limit reached';case 'workflow-stop':return `Workflow stop${r.endStepName||r.endStepId?`: ${r.endStepName??r.endStepId}`:''}`;case 'manual-stop':return 'Stopped by user';case 'watcher-stop':return 'Image watcher stopped the run';case 'unknown-outcome':return 'Browser action outcome could not be confirmed';case 'error':return r.error?`Error: ${r.error.code}`:'Execution error';default:return r.status==='completed'?'Completed':r.status==='stopped'?'Stopped':r.error?`Error: ${r.error.code}`:'Unknown';}}
export interface BatchStart {projectId:string;expectedVersion:number;tabIds:number[];args:Record<string,Value>;mode:RunMode;iterationDelayMs:number;captureFailure?:boolean;watcher?:WatcherConfig}
export type BatchResult={tabId:number;ok:true;run:RunSummary}|{tabId:number;ok:false;error:ErrorInfo};
// A request size bound, not a limit on concurrent or total runs.
export const MAX_BATCH=50;
export function parseBatch(raw:unknown):BatchStart{const v=fields(copyValue(raw),['projectId','expectedVersion','tabIds','args','mode','iterationDelayMs'],['captureFailure','watcher']);const tabIds=list(v.tabIds,MAX_BATCH).map(t=>integer(t));if(!tabIds.length)throw new AppError('INVALID_REQUEST');unique(tabIds);const config=parseRunConfig({tabId:null,mode:v.mode,iterationDelayMs:v.iterationDelayMs,...(v.captureFailure===undefined?{}:{captureFailure:v.captureFailure}),...(v.watcher===undefined?{}:{watcher:v.watcher})});return {projectId:identifier(v.projectId),expectedVersion:integer(v.expectedVersion,1),tabIds,args:record(v.args) as Record<string,Value>,mode:config.mode,iterationDelayMs:config.iterationDelayMs,...(config.captureFailure===undefined?{}:{captureFailure:config.captureFailure}),...(config.watcher===undefined?{}:{watcher:config.watcher})};}
export function decodeBatch(raw:unknown):BatchResult[]{const rows=list(raw,MAX_BATCH).map((x):BatchResult=>{const v=record(x),tabId=integer(v.tabId);if(v.ok===true){fields(v,['tabId','ok','run']);const run=decodeRunSummary(v.run);if(run.tabId!==tabId)throw new AppError('MESSAGE_UNAVAILABLE');return {tabId,ok:true,run};}fields(v,['tabId','ok','error']);if(v.ok!==false||!isErrorInfo(v.error))throw new AppError('MESSAGE_UNAVAILABLE');return {tabId,ok:false,error:v.error};});unique(rows.map(r=>r.tabId));return rows;}
export function waitLabel(r:RunSummary):string {if(r.waitKind==='browser')return r.action==='waitUrl'?'Waiting for URL':r.action==='waitElement'?'Waiting for element':r.action==='waitImage'||r.action==='checkImage'?'Waiting for image':r.action==='waitImageAbsent'?'Waiting for image to disappear':r.action==='smartClick'?(r.effectInFlight?'Clicking image':'Waiting for image'):'Browser action';return ({delay:'Delay','after-action':'Delay after action',retry:'Retry delay',iteration:'Between iterations',signal:'Waiting for condition'} as const)[r.waitKind as 'delay'|'after-action'|'retry'|'iteration'|'signal']??'—';}
export function formatDuration(ms:number):string {const s=Math.floor(Math.max(0,ms)/1000);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');}
export interface RunProgress {percent:number|null;elapsedMs:number;remainingMs:number|null;averageMs:number|null}
export function runProgress(r:RunSummary,now:number):RunProgress {
 const elapsedMs=r.startedAt===null?0:Math.max(0,(terminal(r.status)?r.endedAt??r.updatedAt:now)-r.startedAt);
 const averageMs=r.completedIterations>0?elapsedMs/r.completedIterations:null;
 if(r.mode.kind==='count')return {percent:Math.min(100,Math.max(0,r.completedIterations/r.mode.count*100)),elapsedMs,remainingMs:null,averageMs};
 if(r.mode.kind==='forever')return {percent:null,elapsedMs,remainingMs:null,averageMs};
 const total=r.mode.durationMs;
 if(r.status==='completed')return {percent:100,elapsedMs,remainingMs:0,averageMs};
 if(r.runDeadline===null)return {percent:terminal(r.status)?null:0,elapsedMs,remainingMs:terminal(r.status)?null:total,averageMs};
 const remainingMs=Math.min(total,Math.max(0,admitted(r.status)?r.runDeadline-now:r.runDeadline));
 return {percent:(total-remainingMs)/total*100,elapsedMs,remainingMs,averageMs};
}
export function controls(r:RunSummary){return {pause:!r.effectInFlight&&['queued','running','waiting','retrying'].includes(r.status),resume:!r.needsBinding&&['paused','interrupted'].includes(r.status),skip:!r.needsBinding&&r.status==='paused'&&r.reason==='error',stop:!terminal(r.status),rebind:r.needsBinding&&['paused','interrupted'].includes(r.status)};}
