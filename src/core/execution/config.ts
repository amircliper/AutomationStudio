import { parseWatcher } from '../monitoring/image-watcher.ts';
import { fields, integer, invalid, record, bool } from '../workflow/data.ts';
import type { RunConfig, RunMode } from './model.ts';
export function parseRunConfig(raw:unknown):RunConfig {
 const v=fields(raw,['tabId','mode','iterationDelayMs'],['captureFailure','watcher']);const m=record(v.mode);let mode:RunMode;
 switch(m.kind){
  case 'count':fields(m,['kind','count']);mode={kind:'count',count:integer(m.count,1)};break;
  case 'duration':fields(m,['kind','durationMs']);mode={kind:'duration',durationMs:integer(m.durationMs,1)};break;
  case 'forever':fields(m,['kind']);mode={kind:'forever'};break;
  default:return invalid();
 }
 return {tabId:v.tabId===null?null:integer(v.tabId),mode,iterationDelayMs:integer(v.iterationDelayMs),...(v.captureFailure===undefined?{}:{captureFailure:bool(v.captureFailure)}),...(v.watcher===undefined?{}:{watcher:parseWatcher(v.watcher)})};
}
