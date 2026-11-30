import { fields, identifier, integer, list, text, unique, bool, oneOf, copyValue, record } from '../workflow/data.ts';
import { AppError } from '../errors/app-error.ts';
import type { Value } from '../workflow/model.ts';
export interface ScheduleInput {projectId:string;expectedVersion:number;tabId:number;origin:string;firstAt:number;intervalMinutes:number|null;args:Record<string,Value>}
export interface Schedule extends ScheduleInput {id:string;session:string;enabled:boolean;nextAt:number|null;lastAt:number|null;lastResult:'pending'|'started'|'skipped'|'failed'|'unknown'|null}
export const MAX_SCHEDULES=100;
export function parseScheduleInput(raw:unknown):ScheduleInput{
 const v=fields(copyValue(raw),['projectId','expectedVersion','tabId','origin','firstAt','intervalMinutes','args']);const origin=text(v.origin,2048);let u:URL;try{u=new URL(origin);}catch{throw new AppError('INVALID_REQUEST');}if(!['http:','https:'].includes(u.protocol)||origin!==u.origin)throw new AppError('INVALID_REQUEST');const intervalMinutes=v.intervalMinutes===null?null:integer(v.intervalMinutes,1);if(intervalMinutes!==null&&intervalMinutes>525600)throw new AppError('INVALID_REQUEST');const firstAt=integer(v.firstAt,1);if(firstAt>8.64e15)throw new AppError('INVALID_REQUEST');return {projectId:identifier(v.projectId),expectedVersion:integer(v.expectedVersion,1),tabId:integer(v.tabId),origin,firstAt,intervalMinutes,args:record(v.args) as Record<string,Value>};
}
export function parseSchedules(raw:unknown):Schedule[]{const rows=list(raw,MAX_SCHEDULES).map(x=>{const v=fields(x,['id','session','enabled','nextAt','lastAt','lastResult','projectId','expectedVersion','tabId','origin','firstAt','intervalMinutes','args']);const {id,session,enabled,nextAt,lastAt,lastResult,...input}=v;return {...parseScheduleInput(input),id:identifier(id),session:identifier(session),enabled:bool(enabled),nextAt:nextAt===null?null:integer(nextAt),lastAt:lastAt===null?null:integer(lastAt),lastResult:lastResult===null?null:oneOf(lastResult,['pending','started','skipped','failed','unknown'] as const)};});unique(rows.map(x=>x.id));return rows;}
export interface ScheduleStore {load():Promise<Schedule[]>;save(rows:Schedule[]):Promise<void>}
export class ScheduleManager{
 private queue:Promise<unknown>=Promise.resolve();
 constructor(private store:ScheduleStore,private session:()=>Promise<string>,private now:()=>number,private id:()=>string,private start:(schedule:Schedule)=>Promise<void>){}
 private serial<T>(fn:()=>Promise<T>):Promise<T>{const task=this.queue.then(fn);this.queue=task.catch(()=>{});return task;}
 private async load(){const rows=parseSchedules(await this.store.load());const session=await this.session();let changed=false;for(const row of rows){if(row.session!==session&&row.enabled){row.enabled=false;row.nextAt=null;changed=true;}if(row.lastResult==='pending'){row.lastResult='unknown';row.enabled=false;row.nextAt=null;changed=true;}}if(changed)await this.store.save(rows);return rows;}
 list(){return this.serial(()=>this.load());}
 add(raw:ScheduleInput){return this.serial(async()=>{const v=parseScheduleInput(raw),rows=await this.load();if(rows.length>=MAX_SCHEDULES||v.firstAt<this.now()+1000)throw new AppError('INVALID_REQUEST');const row:Schedule={...v,id:this.id(),session:await this.session(),enabled:true,nextAt:v.firstAt,lastAt:null,lastResult:null};rows.push(row);await this.store.save(rows);return row;});}
 remove(id:string){return this.serial(async()=>{const rows=await this.load();await this.store.save(rows.filter(x=>x.id!==id));});}
 disableAll(){return this.serial(async()=>{const rows=await this.load();for(const row of rows){row.enabled=false;row.nextAt=null;}await this.store.save(rows);});}
 tick(){return this.serial(async()=>{const rows=await this.load();for(const row of rows){const now=this.now();if(!row.enabled||row.nextAt===null||row.nextAt>now)continue;const due=row.nextAt,period=(row.intervalMinutes??0)*60000;row.nextAt=period?due+(Math.floor((now-due)/period)+1)*period:null;row.enabled=row.nextAt!==null;row.lastAt=now;
  // Missed executions are not replayed. A launch is allowed within the one-minute grace window.
  if(now-due>=60000){row.lastResult='skipped';await this.store.save(rows);continue;}
  // Persist the claim before starting; a crash between these writes must not start another run.
  row.lastResult='pending';await this.store.save(rows);try{await this.start(structuredClone(row));row.lastResult='started';}catch{row.lastResult='failed';row.enabled=false;row.nextAt=null;}await this.store.save(rows);
 }});}
}
