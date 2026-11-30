import type { ProjectStore } from '../../core/studio/projects.ts';
import type { RecordingController } from '../../core/recording/controller.ts';
import type { ExecutionScheduler } from '../../core/execution/scheduler.ts';
import { AppError, toErrorInfo } from '../../core/errors/app-error.ts';
import type { LogEntry, LogEvent } from '../../core/logging/log.ts';
import { isRecord } from '../../core/settings/settings.ts';
import type { FoundationStore } from '../../persistence/contracts.ts';
import { parseRequest, type Response } from '../../shared/messaging/protocol.ts';
export interface Clock { now(): number; id(): string }
export class FoundationService {
  constructor(private readonly store: FoundationStore, private readonly clock: Clock, private readonly execution?: {scheduler:ExecutionScheduler; ready():Promise<void>; validateTab(tabId:number):Promise<void>; guardLaunch?():void; kick():void}, private readonly recording?:{controller:RecordingController;ready():Promise<void>}, private readonly projects?:ProjectStore) {}
  private event(event: LogEvent, level: LogEntry['level']='info'): LogEntry { return {id:this.clock.id(), at:this.clock.now(), event, level}; }
  async handle(raw: unknown): Promise<Response> {
    const id = isRecord(raw) && typeof raw.id === 'string' && raw.id.length <= 100 ? raw.id : '';
    try {
      const req = parseRequest(raw);
      let data: unknown;
      if(req.command==='project.history'||req.command==='project.restoreCopies'||req.command==='project.remove'){
        const p=this.projects;if(!p)throw new AppError('STORAGE_UNAVAILABLE');
        if(req.command==='project.history'){if(!p.history)throw new AppError('STORAGE_UNAVAILABLE');data=await p.history(req.payload.id);}
        else if(req.command==='project.restoreCopies'){if(!p.restoreCopies)throw new AppError('STORAGE_UNAVAILABLE');data=await p.restoreCopies(req.payload,this.clock.now());}
        else {if(!p.remove)throw new AppError('STORAGE_UNAVAILABLE');await p.remove(req.payload.id,req.payload.expectedVersion);data=null;}
        return {version:1,id:req.id,ok:true,data};
      }
      if(req.command==='project.list'||req.command==='project.save'){if(!this.projects)throw new AppError('STORAGE_UNAVAILABLE');data=req.command==='project.list'?await this.projects.list():await this.projects.save(req.payload,this.clock.now());return {version:1,id:req.id,ok:true,data};}
      if(req.command==='recording.start'||req.command==='recording.stop'||req.command==='recording.list'||req.command==='recording.export'){
        const r=this.recording;if(!r)throw new AppError('RECORDING_STATE');await r.ready();
        switch(req.command){case 'recording.start':data=await r.controller.start(req.payload);break;case 'recording.stop':data=await r.controller.stop(req.payload.id);break;case 'recording.list':data=await r.controller.list();break;case 'recording.export':data=await r.controller.export(req.payload.id);break;}
        return {version:1,id:req.id,ok:true,data};
      }
      if(req.command==='execution.failureImage'||req.command==='execution.clearFailureImage'||req.command==='execution.pruneHistory'||req.command==='execution.detail'||req.command==='execution.watch'||req.command==='execution.debug'||req.command==='execution.result'||req.command==='execution.batchStart'||req.command==='execution.start'||req.command==='execution.list'||req.command==='execution.control'||req.command==='execution.rebind'||req.command==='execution.stopAll'){
        const e=this.execution;if(!e)throw new AppError('RUN_STATE');await e.ready();
        switch(req.command){
          case 'execution.batchStart': {
            const project=(await this.projects?.list())?.find(p=>p.id===req.payload.projectId);if(!project||project.version!==req.payload.expectedVersion)throw new AppError('PROJECT_CONFLICT');
            const results:import('../../core/control/model.ts').BatchResult[]=[];
            for(const tabId of req.payload.tabIds){try{e.guardLaunch?.();await e.validateTab(tabId);e.guardLaunch?.();const run=await e.scheduler.start({workflow:project.bundle,args:req.payload.args,config:{tabId,mode:req.payload.mode,iterationDelayMs:req.payload.iterationDelayMs,...(req.payload.captureFailure===undefined?{}:{captureFailure:req.payload.captureFailure}),...(req.payload.watcher===undefined?{}:{watcher:req.payload.watcher})}});results.push({tabId,ok:true,run});}catch(error){results.push({tabId,ok:false,error:toErrorInfo(error)});}}data=results;break;
          }
          case 'execution.start': if(req.payload.config.tabId!==null)await e.validateTab(req.payload.config.tabId);e.guardLaunch?.();data=await e.scheduler.start(req.payload);break;
          case 'execution.pruneHistory':data=await e.scheduler.pruneHistory(Math.min(req.payload.cutoff,this.clock.now()));break;
          case 'execution.failureImage':data=await e.scheduler.failureImage(req.payload.id);break;
          case 'execution.clearFailureImage':await e.scheduler.clearFailureImage(req.payload.id);data=null;break;
          case 'execution.detail':data=await e.scheduler.detail(req.payload.id);break;
          case 'execution.watch':data=await e.scheduler.watch(req.payload);break;
          case 'execution.debug':{if(req.payload.operation!=='configure'){const r=await e.scheduler.inspect(req.payload.id);if(r.config.tabId!==null)await e.validateTab(r.config.tabId);}e.guardLaunch?.();data=await e.scheduler.debug(req.payload);break;}
          case 'execution.result':{const r=await e.scheduler.inspect(req.payload.id);if(r.status!=='completed'||r.engine.status!=='completed')throw new AppError('RUN_STATE');data=r.engine.result;break;}
          case 'execution.list':data=await e.scheduler.list();break;
          case 'execution.control':if(req.payload.operation==='resume'||req.payload.operation==='skip'){const r=await e.scheduler.inspect(req.payload.runId);if(r.config.tabId!==null)await e.validateTab(r.config.tabId);e.guardLaunch?.();}data=await e.scheduler.control(req.payload.runId,req.payload.operation);break;
          case 'execution.rebind':await e.validateTab(req.payload.tabId);e.guardLaunch?.();data=await e.scheduler.rebind(req.payload.runId,req.payload.tabId);break;
          case 'execution.stopAll':await e.scheduler.stopAll();data=null;break;
        }
        if(req.command!=='execution.list'&&req.command!=='execution.detail'&&req.command!=='execution.watch'&&req.command!=='execution.failureImage')e.kick();return {version:1,id:req.id,ok:true,data};
      }
      try {
        switch(req.command) {
          case 'foundation.health': await this.store.getSettings(); await this.store.appendLog(this.event('FOUNDATION_READY')); data={phase:14,database:'ready',automation:'adapter-preview'}; break;
          case 'settings.get': data=await this.store.getSettings(); break;
          case 'settings.save': await this.store.saveSettings(req.payload,this.event('SETTINGS_UPDATED')); data=req.payload; if(this.execution){await this.execution.scheduler.setCapacity(req.payload.maxConcurrentRuns,req.payload.maxVisionTasks);this.execution.kick();} break;
          case 'logs.recent': data=await this.store.recentLogs(); break;
        }
      } catch { throw new AppError('STORAGE_UNAVAILABLE'); }
      return {version:1,id:req.id,ok:true,data};
    } catch(error) {
      const info=toErrorInfo(error);
      if (info.code !== 'INVALID_REQUEST') { try { await this.store.appendLog(this.event('REQUEST_FAILED','error')); } catch { /* storage failure must not mask original error */ } }
      return {version:1,id,ok:false,error:info};
    }
  }
}
