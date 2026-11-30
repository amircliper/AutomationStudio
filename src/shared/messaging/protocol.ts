import { decodeFailureImage, type FailureImage } from '../../core/monitoring/failure-image.ts';
import { parseDebug, parseWatch, decodeDetail, decodeWatch, type DebugInput, type WatchInput, type RunDetail, type WatchResult } from '../../core/monitoring/model.ts';
import { parseScheduleInput, parseSchedules, type Schedule, type ScheduleInput } from '../../core/advanced/schedules.ts';
import { parseBatch, decodeBatch, type BatchStart, type BatchResult } from '../../core/control/model.ts';
import { parseTarget, type Target } from '../../core/browser/model.ts';
import { fields, integer, copyValue } from '../../core/workflow/data.ts';
import { parseProjectSave, decodeProject, decodeProjects, parseCopies, parseProjectId, parseRemove, type Project, type ProjectSave } from '../../core/studio/projects.ts';
import { parseRecordingStart, parseRecordingId, decodeRecordingSummary, type RecordingSummary, type StartRecording } from '../../core/recording/model.ts';
import { parseWorkflowBundle } from '../../core/workflow/validation.ts';
import type { WorkflowBundle, Value } from '../../core/workflow/model.ts';
import { parseStart, parseControl, parseRebind, decodeRunSummary, isRunSummary, type StartExecution } from '../../core/execution/transport.ts';
import type { ControlCommand, RunSummary } from '../../core/execution/model.ts';
import { AppError, isErrorInfo, type ErrorInfo } from '../../core/errors/app-error.ts';
import { isLogEntry, type LogEntry } from '../../core/logging/log.ts';
import { isRecord, parseSettings, type Settings } from '../../core/settings/settings.ts';
export const PROTOCOL_VERSION = 1;
export interface Health { phase: 14; database: 'ready'; automation: 'adapter-preview' }
export interface Commands {
  'schedule.list':{input:null;output:Schedule[]};
  'schedule.add':{input:ScheduleInput;output:Schedule};
  'schedule.remove':{input:{id:string};output:null};
  'picker.start': { input:{tabId:number}; output:null };
  'picker.read': { input:null; output:Target|null };
  'project.history': {input:{id:string};output:Project[]};
  'project.restoreCopies': {input:ProjectSave[];output:Project[]};
  'project.remove': {input:{id:string;expectedVersion:number};output:null};
  'project.list': { input:null; output:Project[] };
  'project.save': { input:ProjectSave; output:Project };
  'recording.start': { input: StartRecording; output: RecordingSummary };
  'recording.stop': { input: {id:string}; output: RecordingSummary };
  'recording.list': { input: null; output: RecordingSummary[] };
  'recording.export': { input: {id:string}; output: WorkflowBundle };
  'foundation.health': { input: null; output: Health };
  'settings.get': { input: null; output: Settings };
  'settings.save': { input: Settings; output: Settings };
  'logs.recent': { input: null; output: LogEntry[] };
  'execution.batchStart': { input: BatchStart; output: BatchResult[] };
  'execution.start': { input: StartExecution; output: RunSummary };
  'execution.failureImage':{input:{id:string};output:FailureImage|null};
  'execution.clearFailureImage':{input:{id:string};output:null};
  'execution.detail':{input:{id:string};output:RunDetail};
  'execution.watch':{input:WatchInput;output:WatchResult};
  'execution.debug':{input:DebugInput;output:RunSummary};
  'execution.result':{input:{id:string};output:Value};
  'execution.pruneHistory': { input: {cutoff:number}; output: number };
  'execution.list': { input: null; output: RunSummary[] };
  'execution.control': { input: {runId:string;operation:ControlCommand}; output: RunSummary };
  'execution.rebind': { input: {runId:string;tabId:number}; output: RunSummary };
  'execution.stopAll': { input: null; output: null };
}
export type Command = keyof Commands;
export type Request = { [K in Command]: { version: 1; id: string; command: K; payload: Commands[K]['input'] } }[Command];
export type Response<T = unknown> = { version: 1; id: string; ok: true; data: T } | { version: 1; id: string; ok: false; error: ErrorInfo };
export function parseRequest(value: unknown): Request {
  if (!isRecord(value) || Object.keys(value).length !== 4 || value.version !== PROTOCOL_VERSION || typeof value.id !== 'string' || value.id.length < 1 || value.id.length > 100) throw new AppError('INVALID_REQUEST');
  const { id, command, payload } = value;
  switch(command) {
    case 'schedule.add':return {version:1,id,command,payload:parseScheduleInput(payload)};
    case 'execution.pruneHistory':return {version:1,id,command,payload:{cutoff:integer(fields(payload,['cutoff']).cutoff)}};
    case 'execution.debug':return {version:1,id,command,payload:parseDebug(payload)};
    case 'execution.watch':return {version:1,id,command,payload:parseWatch(payload)};
    case 'execution.failureImage':case 'execution.clearFailureImage':case 'execution.detail':case 'execution.result':case 'schedule.remove':return {version:1,id,command,payload:parseProjectId(payload)};
    case 'picker.start': return {version:1,id,command,payload:{tabId:integer(fields(payload,['tabId']).tabId)}};
    case 'project.history': return {version:1,id,command,payload:parseProjectId(payload)};
    case 'project.restoreCopies': return {version:1,id,command,payload:parseCopies(payload)};
    case 'project.remove': return {version:1,id,command,payload:parseRemove(payload)};
    case 'project.save': return {version:1,id,command,payload:parseProjectSave(payload)};
    case 'schedule.list': case 'picker.read': case 'project.list': case 'recording.list': case 'foundation.health': case 'settings.get': case 'logs.recent': case 'execution.list': case 'execution.stopAll':
      if (payload !== null) throw new AppError('INVALID_REQUEST');
      return {version:1,id,command,payload:null};
    case 'recording.start': return {version:1,id,command,payload:parseRecordingStart(payload)};
    case 'recording.stop': case 'recording.export': return {version:1,id,command,payload:parseRecordingId(payload)};
    case 'execution.batchStart': return {version:1,id,command,payload:parseBatch(payload)};
    case 'execution.start': return {version:1,id,command,payload:parseStart(payload)};
    case 'execution.control': return {version:1,id,command,payload:parseControl(payload)};
    case 'execution.rebind': return {version:1,id,command,payload:parseRebind(payload)};
    case 'settings.save': return {version:1,id,command,payload:parseSettings(payload)};
    default: throw new AppError('INVALID_REQUEST');
  }
}
export function parseResponse<K extends Command>(command: K, id: string, value: unknown): Commands[K]['output'] {
  if (!isRecord(value) || value.version !== 1 || value.id !== id) throw new AppError('MESSAGE_UNAVAILABLE');
  if (value.ok === false && isErrorInfo(value.error)) throw new AppError(value.error.code);
  if (value.ok !== true) throw new AppError('MESSAGE_UNAVAILABLE');
  const data = value.data;
  let parsed: FailureImage | number | RunDetail | WatchResult | Value | Schedule | Schedule[] | BatchResult[] | Target | Project | Project[] | Health | Settings | LogEntry[] | RunSummary | RunSummary[] | RecordingSummary | RecordingSummary[] | WorkflowBundle | null;
  switch(command) {
    case 'execution.pruneHistory':parsed=integer(data);break;
    case 'execution.failureImage':parsed=decodeFailureImage(data);break;
    case 'execution.clearFailureImage':if(data!==null)throw new AppError('MESSAGE_UNAVAILABLE');parsed=null;break;
    case 'execution.detail':parsed=decodeDetail(data);break;
    case 'execution.watch':parsed=decodeWatch(data);break;
    case 'execution.debug':parsed=decodeRunSummary(data);break;
    case 'execution.result':parsed=copyValue(data);break;
    case 'schedule.list':parsed=parseSchedules(data);break;
    case 'schedule.add':parsed=parseSchedules([data])[0]!;break;
    case 'schedule.remove':if(data!==null)throw new AppError('MESSAGE_UNAVAILABLE');parsed=null;break;
    case 'picker.start': if(data!==null)throw new AppError('MESSAGE_UNAVAILABLE');parsed=null;break;
    case 'picker.read': parsed=data===null?null:parseTarget(data);break;
    case 'project.list': case 'project.history': case 'project.restoreCopies': parsed=decodeProjects(data);break;
    case 'project.remove': if(data!==null)throw new AppError('MESSAGE_UNAVAILABLE');parsed=null;break;
    case 'project.save': parsed=decodeProject(data);break;
    case 'recording.start': case 'recording.stop': parsed=decodeRecordingSummary(data); break;
    case 'recording.list': if(!Array.isArray(data))throw new AppError('MESSAGE_UNAVAILABLE');parsed=data.map(decodeRecordingSummary);break;
    case 'recording.export': parsed=parseWorkflowBundle(data);break;
    case 'foundation.health':
      if (!isRecord(data) || data.phase !== 14 || data.database !== 'ready' || data.automation !== 'adapter-preview') throw new AppError('MESSAGE_UNAVAILABLE');
      parsed = {phase:14,database:'ready',automation:'adapter-preview'}; break;
    case 'settings.get': case 'settings.save':
      try { parsed = parseSettings(data); } catch { throw new AppError('MESSAGE_UNAVAILABLE'); } break;
    case 'logs.recent':
      if (!Array.isArray(data) || !data.every(isLogEntry)) throw new AppError('MESSAGE_UNAVAILABLE');
      parsed = data; break;
    case 'execution.batchStart': parsed=decodeBatch(data);break;
    case 'execution.start': case 'execution.control': case 'execution.rebind': parsed=decodeRunSummary(data); break;
    case 'execution.list': if(!Array.isArray(data)||!data.every(isRunSummary))throw new AppError('MESSAGE_UNAVAILABLE');parsed=data;break;
    case 'execution.stopAll': if(data!==null)throw new AppError('MESSAGE_UNAVAILABLE');parsed=null;break;
    default: throw new AppError('MESSAGE_UNAVAILABLE');
  }
  return parsed as Commands[K]['output'];
}
export function isTrustedSender(sender: {id?: string; url?: string}, runtimeId: string, allowedUrls: readonly string[]): boolean {
  return sender.id === runtimeId && typeof sender.url === 'string' && allowedUrls.includes(sender.url);
}
