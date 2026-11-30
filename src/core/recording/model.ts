import { parseViewport, type ViewportPosition } from '../browser/viewport.ts';
import { AppError } from '../errors/app-error.ts';
import { parseTarget, httpUrl, type Target } from '../browser/model.ts';
import { fields, integer, identifier, oneOf, text, bool } from '../workflow/data.ts';
import type { Step, WorkflowBundle } from '../workflow/model.ts';
import { parseWorkflowBundle } from '../workflow/validation.ts';
export type RecordingMode='smart'|'exact';
export type RecordingStatus='recording'|'stopped'|'interrupted';
export type CaptureEvent={kind:'click'|'hover'|'scroll';target:Target}|{kind:'type'|'select';target:Target;value:string}|{kind:'setChecked';target:Target;checked:boolean}|({kind:'scrollViewport'} & ViewportPosition)|{kind:'navigation';url:string;direct:boolean}|{kind:'omitted';reason:'sensitive'|'unsupported'|'text-disabled'|'unsafe-url'};
export interface RecordingDraft {id:string;tabId:number;origin:string;mode:RecordingMode;captureText:boolean;status:RecordingStatus;createdAt:number;updatedAt:number;lastEventAt:number|null;lastKind:CaptureEvent['kind']|null;steps:Step[];omitted:number;reason?:string;documentId?:string;token:string;sequence:number;lastUrl:string}
export interface RecordingStore {list():Promise<RecordingDraft[]>;put(draft:RecordingDraft):Promise<void>}
export interface StartRecording {tabId:number;mode:RecordingMode;captureText:boolean}
export interface CaptureEnvelope {token:string;sequence:number;at:number;event:CaptureEvent}
export interface RecordingSummary {id:string;tabId:number;mode:RecordingMode;captureText:boolean;status:RecordingStatus;createdAt:number;updatedAt:number;stepCount:number;omitted:number;reason?:string}
export const recordingSummary=(d:RecordingDraft):RecordingSummary=>({id:d.id,tabId:d.tabId,mode:d.mode,captureText:d.captureText,status:d.status,createdAt:d.createdAt,updatedAt:d.updatedAt,stepCount:d.steps.length,omitted:d.omitted,...(d.reason?{reason:d.reason}:{})});
export function parseRecordingStart(raw:unknown):StartRecording{const v=fields(raw,['tabId','mode','captureText']);return {tabId:integer(v.tabId),mode:oneOf(v.mode,['smart','exact']),captureText:bool(v.captureText)};}
export function parseRecordingId(raw:unknown):{id:string}{const v=fields(raw,['id']);return {id:identifier(v.id)};}
// Do not persist query strings, fragments, credentials or unsupported schemes.
export function safePage(raw:unknown):string {const url=httpUrl(raw),u=new URL(url);if(u.search||u.hash)throw new AppError('RECORDING_UNSAFE_URL');return url;}
export function parseCapture(raw:unknown):CaptureEnvelope{const v=fields(raw,['token','sequence','at','event']), e=v.event as Record<string,unknown>;let event:CaptureEvent;
 switch(e?.kind){case 'scrollViewport':fields(e,['kind','origin','x','y']);event={kind:'scrollViewport',...parseViewport({origin:e.origin,x:e.x,y:e.y})};break;case 'click':case 'hover':case 'scroll':fields(e,['kind','target']);event={kind:e.kind,target:parseTarget(e.target)};break;case 'type':case 'select':fields(e,['kind','target','value']);event={kind:e.kind,target:parseTarget(e.target),value:text(e.value,10000,true)};break;case 'setChecked':fields(e,['kind','target','checked']);event={kind:'setChecked',target:parseTarget(e.target),checked:bool(e.checked)};break;case 'omitted':fields(e,['kind','reason']);event={kind:'omitted',reason:oneOf(e.reason,['sensitive','unsupported','text-disabled','unsafe-url'])};break;default:throw new AppError('INVALID_REQUEST');}
 return {token:identifier(v.token),sequence:integer(v.sequence,1),at:integer(v.at),event};}
export function draftBundle(d:RecordingDraft):WorkflowBundle{return parseWorkflowBundle({schemaVersion:1,entryWorkflowId:d.id,workflows:[{id:d.id,name:'Recorded workflow',revision:1,parameters:[],steps:d.steps,functions:[],onError:{mode:'pause'}}]});}
export function decodeRecordingSummary(raw:unknown):RecordingSummary{const v=fields(raw,['id','tabId','mode','captureText','status','createdAt','updatedAt','stepCount','omitted'],['reason']);return {id:identifier(v.id),tabId:integer(v.tabId),mode:oneOf(v.mode,['smart','exact']),captureText:bool(v.captureText),status:oneOf(v.status,['recording','stopped','interrupted']),createdAt:integer(v.createdAt),updatedAt:integer(v.updatedAt),stepCount:integer(v.stepCount),omitted:integer(v.omitted),...(v.reason===undefined?{}:{reason:text(v.reason,200)})};}
