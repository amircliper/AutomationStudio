import { validWatcherSummary } from '../monitoring/image-watcher.ts';
import { AppError, isErrorInfo } from '../errors/app-error.ts';
import { isRecord } from '../settings/settings.ts';
import { copyValue, fields, identifier, integer, oneOf, record } from '../workflow/data.ts';
import type { Value, WorkflowBundle } from '../workflow/model.ts';
import { parseWorkflowBundle } from '../workflow/validation.ts';
import { parseRunConfig } from './config.ts';
import type { ControlCommand, RunConfig, RunSummary } from './model.ts';
export interface StartExecution { workflow:WorkflowBundle; args:Record<string,Value>; config:RunConfig; startPaused?:boolean }
export function parseStart(raw:unknown):StartExecution{const v=fields(copyValue(raw),['workflow','args','config'],['startPaused']);if(v.startPaused!==undefined&&typeof v.startPaused!=='boolean')throw new AppError('INVALID_REQUEST');return {workflow:parseWorkflowBundle(v.workflow),args:record(v.args) as Record<string,Value>,config:parseRunConfig(v.config),...(v.startPaused===true?{startPaused:true}:{})};}
export function parseControl(raw:unknown):{runId:string;operation:ControlCommand}{const v=fields(raw,['runId','operation']);return {runId:identifier(v.runId),operation:oneOf(v.operation,['pause','resume','stop','skip'])};}
export function parseRebind(raw:unknown):{runId:string;tabId:number}{const v=fields(raw,['runId','tabId']);return {runId:identifier(v.runId),tabId:integer(v.tabId)};}
const statuses=['queued','running','waiting','retrying','paused','interrupted','completed','stopped','failed'];
const endReasons=['count-limit','time-limit','workflow-stop','manual-stop','watcher-stop','error','unknown-outcome'];
const nullableNumber=(v:unknown)=>v===null||(typeof v==='number'&&Number.isSafeInteger(v)&&v>=0);
export function isRunSummary(v:unknown):v is RunSummary {if(!isRecord(v))return false;try{parseRunConfig({tabId:null,mode:v.mode,iterationDelayMs:0});}catch{return false;}return (v.watcher===undefined||validWatcherSummary(v.watcher))&&typeof v.workflowName==='string'&&nullableNumber(v.workflowRevision)&&v.workflowRevision!==null&&typeof v.needsBinding==='boolean'&&typeof v.effectInFlight==='boolean'&&(v.action===null||typeof v.action==='string')&&(v.stepName===null||typeof v.stepName==='string')&&typeof v.id==='string'&&typeof v.workflowId==='string'&&nullableNumber(v.tabId)&&typeof v.status==='string'&&statuses.includes(v.status)&&['createdAt','updatedAt','iteration','completedIterations','attempt','errorCount'].every(k=>typeof v[k]==='number'&&nullableNumber(v[k]))&&['startedAt','endedAt','runDeadline','nextAt','deadline','frozenWaitMs'].every(k=>nullableNumber(v[k]))&&(v.endReason===undefined||endReasons.includes(String(v.endReason)))&&(v.endStepId===null||typeof v.endStepId==='string')&&(v.endStepName===null||typeof v.endStepName==='string')&&(v.stepId===null||typeof v.stepId==='string')&&(v.waitKind===null||['delay','after-action','retry','iteration','signal','browser'].includes(String(v.waitKind)))&&(v.reason===undefined||['manual','watcher','error','worker-restarted','tab-closed','tab-frozen','tab-discarded','tab-replaced','debugger-detached','tab-unavailable'].includes(String(v.reason)))&&(v.error===undefined||isErrorInfo(v.error));}
export function decodeRunSummary(v:unknown):RunSummary{if(!isRunSummary(v))throw new AppError('MESSAGE_UNAVAILABLE');return v;}
