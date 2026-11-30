import { fields, identifier, integer, oneOf, invalid, bool } from '../workflow/data.ts';
import type { WorkflowBundle, Step } from '../workflow/model.ts';
import { allSteps } from './model.ts';
import type { ImageQuery } from '../vision/model.ts';
import { isErrorInfo, type ErrorInfo } from '../errors/app-error.ts';
export interface WatcherConfig { stepId:string; intervalMs:number; action:'pause'|'stop'; rearmOnAbsent?:boolean }
export interface WatcherState { nextAt:number; matchedAt?:number; error?:ErrorInfo }
export interface WatcherSummary extends WatcherConfig,WatcherState {}
export function parseWatcher(raw:unknown):WatcherConfig {const v=fields(raw,['stepId','intervalMs','action'],['rearmOnAbsent']);const intervalMs=integer(v.intervalMs,500);if(intervalMs>3600000)invalid();const action=oneOf(v.action,['pause','stop']),rearmOnAbsent=v.rearmOnAbsent===undefined?undefined:bool(v.rearmOnAbsent);if(action==='stop'&&rearmOnAbsent)invalid();return {stepId:identifier(v.stepId),intervalMs,action,...(rearmOnAbsent===undefined?{}:{rearmOnAbsent})};}
export function watcherQuery(s:Step):ImageQuery|undefined {return s.kind==='vision.if'?s.input.query:s.kind==='browser.action'&&'query' in s.input?s.input.query:undefined;}
export function watcherSources(bundle:WorkflowBundle):Step[]{const steps=allSteps(bundle),counts=new Map<string,number>();for(const s of steps)counts.set(s.id,(counts.get(s.id)??0)+1);return steps.filter(s=>watcherQuery(s)!==undefined&&counts.get(s.id)===1);}
export function resolveWatcher(bundle:WorkflowBundle,config:WatcherConfig):ImageQuery {const match=watcherSources(bundle).find(s=>s.id===config.stepId);if(!match)return invalid();return watcherQuery(match)!;}
export function validWatcherSummary(raw:unknown):boolean {try{const v=fields(raw,['stepId','intervalMs','action','nextAt'],['matchedAt','error','rearmOnAbsent']);parseWatcher({stepId:v.stepId,intervalMs:v.intervalMs,action:v.action,...(v.rearmOnAbsent===undefined?{}:{rearmOnAbsent:v.rearmOnAbsent})});integer(v.nextAt);if(v.matchedAt!==undefined)integer(v.matchedAt);return v.error===undefined||isErrorInfo(v.error);}catch{return false;}}
