import { resolveWatcher } from '../monitoring/image-watcher.ts';
import { readFailureImage } from '../monitoring/failure-image.ts';
import { appendEvent, recordCommit, detail, watch, nextStep, allSteps, type DebugInput, type WatchInput } from '../monitoring/model.ts';
import { BrowserPreconditionError } from '../browser/adapter.ts';
import { isReadOnly } from '../browser/model.ts';
import { AppError, toErrorInfo, type ErrorInfo } from '../errors/app-error.ts';
import { copyValue, integer, record } from '../workflow/data.ts';
import { WorkflowInterpreter } from '../workflow/interpreter.ts';
import { parseWorkflowBundle } from '../workflow/validation.ts';
import type { InterpreterEvent, Value } from '../workflow/model.ts';
import { parseRunConfig } from './config.ts';
import { admitted, summary, terminal, type ControlCommand, type FaultState, type RunInput, type RunRecord, type RunStore, type RunSummary, type SchedulerOptions } from './model.ts';
const deadline=(now:number,ms:number)=>Math.min(Number.MAX_SAFE_INTEGER,now+ms);
const clone=<T>(v:T):T=>structuredClone(v);
interface ProbeTask { expired?:boolean; tabId:number|null; effect:boolean; token:object; controller:AbortController; timer:ReturnType<typeof setTimeout>; }
// Single writer. No network, timer or probe is awaited while the command queue is held.
// A failed storage commit leaves the prior in-memory state authoritative.
export type TabInterruption='tab-closed'|'tab-frozen'|'tab-discarded'|'tab-replaced'|'debugger-detached'|'tab-unavailable';
export class ExecutionScheduler {
 private readonly runs=new Map<string,RunRecord>();
 private readonly recordingTabs=new Set<number>();
 private readonly probes=new Map<string,ProbeTask>();
 private readonly watcherTasks=new Map<string,ProbeTask>();
 private readonly tasks=new Set<ProbeTask>();
 private readonly pendingInterruptions=new Map<number,TabInterruption>();
 private stopPending=false;
 private activeTasks(){return [...this.tasks].filter(t=>!t.expired).length;}
 private tail:Promise<unknown>=Promise.resolve();
 private initialized=false;
 private maxRuns:number;private maxProbes:number;private lastProbeId:string|undefined;
 constructor(private readonly store:RunStore,private readonly opts:SchedulerOptions){this.maxRuns=integer(opts.maxConcurrentRuns,1);this.maxProbes=integer(opts.maxProbeTasks,1);integer(opts.probeTimeoutMs??10_000,1);integer(opts.effectTimeoutMs??30_000,1);}
 private serial<T>(work:()=>Promise<T>):Promise<T>{const next=this.tail.then(work);this.tail=next.catch(()=>{});return next;}
 private async commit(r:RunRecord){r.updatedAt=this.opts.now();recordCommit(r,this.runs.get(r.id),r.updatedAt);await this.store.put(clone(r));this.runs.set(r.id,r);if(!admitted(r.status)||r.tabNeedsBinding)this.cancelWatcher(r.id);try{this.opts.onChange?.();}catch{/* observer must not invalidate committed state */}}
 private get(id:string){const r=this.runs.get(id);if(!r)throw new AppError('RUN_NOT_FOUND');return clone(r);}
 private lockTab(tabId:number|null,id?:string){if(tabId!==null&&(this.pendingInterruptions.has(tabId)||this.recordingTabs.has(tabId)||[...this.runs.values()].some(r=>r.id!==id&&!r.tabNeedsBinding&&!terminal(r.status)&&r.config.tabId===tabId)||[...this.tasks].some(t=>t.tabId===tabId)))throw new AppError('TAB_BUSY');}
 assertTabAvailable(tabId:number):Promise<void>{return this.serial(async()=>{this.ensure();this.lockTab(tabId);});}
 reserveRecordingTab(tabId:number):Promise<void>{return this.serial(async()=>{this.ensure();this.lockTab(tabId);this.recordingTabs.add(tabId);});}
 releaseRecordingTab(tabId:number):Promise<void>{return this.serial(async()=>{this.recordingTabs.delete(tabId);});}
 private freeze(r:RunRecord,at:number){if(r.wait){r.wait.nextAt=Math.max(0,r.wait.nextAt-at);if(r.wait.deadline!==null)r.wait.deadline=Math.max(0,r.wait.deadline-at);}if(r.runDeadline!==null)r.runDeadline=Math.max(0,r.runDeadline-at);}
 private thaw(r:RunRecord,at:number){if(r.wait){r.wait.nextAt=deadline(at,r.wait.nextAt);if(r.wait.deadline!==null)r.wait.deadline=deadline(at,r.wait.deadline);}if(r.runDeadline!==null)r.runDeadline=deadline(at,r.runDeadline);}
 private finish(r:RunRecord,status:'completed'|'stopped'|'failed',reason?:RunRecord['endReason'],stepId?:string|null,stepName?:string|null){r.endedAt=this.opts.now();r.endReason=reason??(status==='completed'?(r.config.mode.kind==='count'?'count-limit':'time-limit'):status==='failed'?'error':'workflow-stop');r.endStepId=stepId??r.wait?.stepId??r.fault?.stepId??r.engine.currentStep?.id??null;r.endStepName=stepName??r.engine.currentStep?.name??null;r.status=status;if(r.debug){delete r.debug.plan;delete r.debug.bypass;delete r.debug.pausedAt;}r.wait=undefined;r.fault=undefined;r.resumeStatus=undefined;r.reason=undefined;r.runDeadline=null;r.tabNeedsBinding=false;}
 private unknown(r:RunRecord){r.error=toErrorInfo(new AppError('OUTCOME_UNKNOWN'));r.errorCount=(r.errorCount??0)+1;this.finish(r,'failed','unknown-outcome');}
 private cancelWatcher(id:string){const task=this.watcherTasks.get(id);if(task){this.watcherTasks.delete(id);task.controller.abort();}}
 private cancelProbe(id:string){const p=this.probes.get(id);if(p){this.probes.delete(id);p.controller.abort();/* retain capacity until adapter settles or bounded deadline */}}
 initialize(resumeLocalSession=false):Promise<void>{return this.serial(async()=>{if(this.initialized)return;for(const stored of await this.store.list()){
  const r=clone(stored);if(r.version!==1)throw new AppError('STORAGE_UNAVAILABLE');
  if(r.wait?.dispatched){this.unknown(r);await this.commit(r);continue;}
  if(!resumeLocalSession&&(admitted(r.status)||r.status==='queued')){if(r.status!=='queued'){r.resumeStatus=r.status;this.freeze(r,r.updatedAt);}else r.resumeStatus??='queued';r.status='interrupted';r.reason='worker-restarted';r.tabNeedsBinding=r.config.tabId!==null;await this.commit(r);}
  else if(!resumeLocalSession&&(r.status==='paused'||r.status==='interrupted')&&r.config.tabId!==null){r.tabNeedsBinding=true;await this.commit(r);}
  else this.runs.set(r.id,r);
 }this.initialized=true;});}
 private ensure(){if(!this.initialized)throw new AppError('RUN_STATE');}
 setCapacity(maxRuns:number,maxProbes:number):Promise<void>{return this.serial(async()=>{this.maxRuns=integer(maxRuns,1);this.maxProbes=integer(maxProbes,1);});}
 list():Promise<RunSummary[]>{return this.serial(async()=>{this.ensure();return [...this.runs.values()].map(summary);});}
 // Explicit history cleanup, serialized with all mutations. Never remove unfinished
 // runs, uncertain outcomes, or the record of an unsettled browser operation.
 pruneHistory(cutoff:number):Promise<number>{return this.serial(async()=>{this.ensure();integer(cutoff);const ids=[...this.runs.values()].filter(r=>terminal(r.status)&&r.updatedAt<cutoff&&r.error?.code!=='OUTCOME_UNKNOWN'&&!this.probes.has(r.id)&&![...this.tasks].some(t=>t.tabId!==null&&t.tabId===r.config.tabId)).map(r=>r.id);if(!ids.length)return 0;await this.store.removeTerminal(ids);for(const id of ids)this.runs.delete(id);try{this.opts.onChange?.();}catch{}return ids.length;});}
 inspect(id:string):Promise<RunRecord>{return this.serial(async()=>{this.ensure();return this.get(id);});}
 start(input:RunInput):Promise<RunSummary>{return this.serial(async()=>{this.ensure();if(this.stopPending)throw new AppError('RUN_STATE');const bundle=parseWorkflowBundle(input.workflow),args=record(copyValue(input.args)) as Record<string,Value>,config=parseRunConfig(input.config);if(config.watcher){if(config.tabId===null||!this.opts.browser)throw new AppError('INVALID_REQUEST');resolveWatcher(bundle,config.watcher);}this.lockTab(config.tabId);const now=this.opts.now(),id=this.opts.id();if(this.runs.has(id))throw new AppError('RUN_STATE');const r:RunRecord={version:1,id,bundle,args,config,status:'queued',createdAt:now,updatedAt:now,startedAt:null,errorCount:0,runDeadline:null,iteration:1,completedIterations:0,attempt:0,engine:new WorkflowInterpreter(bundle,args).checkpoint(),...(config.watcher?{watcher:{nextAt:now}}:{})};if(input.startPaused===true){r.status='paused';r.reason='manual';r.resumeStatus='queued';}await this.commit(r);return summary(r);});}
 failureImage(id:string){return this.serial(async()=>{this.ensure();return this.get(id).failureImage??null;});}
 clearFailureImage(id:string){return this.serial(async()=>{this.ensure();const r=this.get(id);delete r.failureImage;await this.commit(r);});}
 detail(id:string){return this.serial(async()=>{this.ensure();const r=this.get(id);return detail(r,summary(r));});}
 watch(input:WatchInput){return this.serial(async()=>{this.ensure();return watch(this.get(input.id),input);});}
 debug(input:DebugInput):Promise<RunSummary>{return this.serial(async()=>{this.ensure();const r=this.get(input.id);if(this.stopPending||r.status!=='paused'||r.tabNeedsBinding||r.fault||r.wait)throw new AppError('RUN_STATE');const d=r.debug??={breakpoints:[]};if(input.operation==='configure'){const ids=new Set(allSteps(r.bundle).map(s=>s.id));if(input.breakpoints.some(id=>!ids.has(id)))throw new AppError('INVALID_REQUEST');d.breakpoints=[...input.breakpoints];}else{d.plan={mode:input.operation,depth:r.engine.stack.length,advanced:false};d.bypass=nextStep(r.engine)?.id;delete d.pausedAt;r.status='queued';r.reason=undefined;}await this.commit(r);return summary(r);});}
 control(id:string,command:ControlCommand):Promise<RunSummary>{return this.serial(async()=>{this.ensure();const r=this.get(id),now=this.opts.now();
  if(terminal(r.status)||this.stopPending&&command!=='stop')throw new AppError('RUN_STATE');
  switch(command){
   case 'stop':if(r.wait?.dispatched)this.unknown(r);else this.finish(r,'stopped','manual-stop');await this.commit(r);this.cancelProbe(id);return summary(r);
   case 'pause':if(r.wait?.dispatched)throw new AppError('RUN_STATE');if(!admitted(r.status)&&r.status!=='queued')throw new AppError('RUN_STATE');if(r.status!=='queued'){r.resumeStatus=r.status;this.freeze(r,now);}else r.resumeStatus??='queued';r.status='paused';r.reason='manual';await this.commit(r);this.cancelProbe(id);return summary(r);
   case 'resume':if(r.status!=='paused'&&r.status!=='interrupted'||r.tabNeedsBinding)throw new AppError('RUN_STATE');
    // Re-admission always goes through queue so paused jobs cannot exceed the configured capacity.
    if(r.fault&&r.reason==='error'){r.engine=clone(r.fault.before);r.engine.transitions+=r.fault.consumed;r.attempt=r.fault.attempt+1;r.fault=undefined;r.error=undefined;r.wait=undefined;r.resumeStatus='running';}
    if(r.debug){delete r.debug.plan;r.debug.bypass=r.debug.pausedAt;delete r.debug.pausedAt;}r.status='queued';r.reason=undefined;break;
   case 'skip':if(r.status!=='paused'||!r.fault||r.tabNeedsBinding)throw new AppError('RUN_STATE');this.recover(r,[]);r.resumeStatus='running';r.status='queued';r.reason=undefined;break;
  }await this.commit(r);return summary(r);
 });}
 stopAll():Promise<void>{return this.serial(async()=>{this.ensure();this.stopPending=true;try{await this.applyStop();}finally{try{this.opts.onChange?.();}catch{}}});}
 private async applyStop(){if(!this.stopPending)return;for(const id of this.runs.keys()){this.cancelProbe(id);this.cancelWatcher(id);}for(const id of this.runs.keys()){const r=this.get(id);if(terminal(r.status))continue;if(r.wait?.dispatched)this.unknown(r);else this.finish(r,'stopped','manual-stop');await this.commit(r);}this.stopPending=false;}

 rebind(id:string,tabId:number):Promise<RunSummary>{return this.serial(async()=>{this.ensure();const r=this.get(id);if(this.stopPending||(r.status!=='paused'&&r.status!=='interrupted')||!r.tabNeedsBinding)throw new AppError('RUN_STATE');integer(tabId);this.lockTab(tabId,id);r.config.tabId=tabId;r.tabNeedsBinding=false;await this.commit(r);return summary(r);});}
 tabClosed(tabId:number):Promise<void>{return this.tabInterrupted(tabId,'tab-closed');}
 // The barrier remains until every interruption is persisted. A failed write must not permit dispatch.
 tabInterrupted(tabId:number,reason:TabInterruption):Promise<void>{return this.serial(async()=>{this.ensure();this.pendingInterruptions.set(tabId,reason);try{await this.applyInterruptions();}finally{try{this.opts.onChange?.();}catch{}}});}
 private async applyInterruptions(){for(const [tabId,reason] of this.pendingInterruptions){for(const id of this.runs.keys()){const r=this.get(id);if(r.config.tabId!==tabId||r.tabNeedsBinding||terminal(r.status))continue;
  if(r.wait?.dispatched){this.cancelProbe(id);this.cancelWatcher(id);this.unknown(r);await this.commit(r);continue;}
  if(admitted(r.status)||r.status==='queued'){if(r.status!=='queued'){r.resumeStatus=r.status;this.freeze(r,this.opts.now());}else r.resumeStatus??='queued';r.status='interrupted';}
  if(r.wait?.request?.operation==='smartClick')r.wait.visionReady=false;
  r.tabNeedsBinding=true;r.reason=r.status==='paused'&&r.fault?'error':reason;
  this.cancelProbe(id);this.cancelWatcher(id);await this.commit(r);
 }this.pendingInterruptions.delete(tabId);}}
 private recover(r:RunRecord,steps:import('../workflow/model.ts').Step[]){const f=r.fault;if(!f)throw new AppError('RUN_STATE');const engine=WorkflowInterpreter.restore(f.before);engine.recoverFault(f.stepId,steps,f.consumed);r.engine=engine.checkpoint();r.fault=undefined;r.error=undefined;r.attempt=0;r.wait=undefined;r.status='running';}
 private fault(r:RunRecord,f:FaultState){r.errorCount=(r.errorCount??0)+1;r.fault=f;r.error=f.error;r.wait=undefined;appendEvent(r,'fault',this.opts.now(),f.error);const p=f.policy;
  if(p.mode==='retry'&&f.attempt<p.maxRetries){r.status='retrying';r.wait={kind:'retry',nextAt:deadline(this.opts.now(),p.delayMs),deadline:null,stepId:f.stepId};return;}
  const mode=p.mode==='retry'?p.exhausted:p.mode;
  if(mode==='skip'||mode==='branch'){this.recover(r,p.mode==='branch'?p.steps:[]);return;}
  if(mode==='pause'){r.status='paused';r.reason='error';r.resumeStatus='running';this.freeze(r,this.opts.now());return;}
  this.finish(r,'failed');
 }
 private after(r:RunRecord,e:InterpreterEvent,now:number){r.attempt=0;r.error=undefined;r.fault=undefined;if(e.options?.delayAfterMs&&!e.skipped){r.status='waiting';r.wait={kind:'after-action',nextAt:deadline(now,e.options.delayAfterMs),deadline:null,stepId:e.stepId};}else{r.status='running';r.wait=undefined;}}
 private iterationDone(r:RunRecord,now:number){r.completedIterations++;const m=r.config.mode;if((m.kind==='count'&&r.completedIterations>=m.count)||(r.runDeadline!==null&&now>=r.runDeadline)){this.finish(r,'completed',m.kind==='count'&&r.completedIterations>=m.count?'count-limit':'time-limit');return;}
  r.iteration++;r.engine=new WorkflowInterpreter(r.bundle,r.args).checkpoint();r.attempt=0;r.status='waiting';r.wait={kind:'iteration',nextAt:deadline(now,r.config.iterationDelayMs),deadline:null};}
 private transition(r:RunRecord,now:number){const before=clone(r.engine),engine=WorkflowInterpreter.restore(before),e=engine.advance();r.engine=engine.checkpoint();if(r.debug?.plan&&e.type==='step'&&!e.skipped)r.debug.plan.advanced=true;if(r.debug?.bypass&&e.type==='step')delete r.debug.bypass;
  if(e.status==='failed'){const error=e.error??toErrorInfo(null);
   if(!e.stepId||!e.policy||error.code==='EXECUTION_LIMIT'){r.error=error;r.errorCount=(r.errorCount??0)+1;this.finish(r,'failed','error',e.stepId);return;}
   this.fault(r,{before,stepId:e.stepId,policy:e.policy,error,attempt:r.attempt,consumed:Math.max(1,r.engine.transitions-before.transitions)});return;}
  if(e.status==='stopped'){this.finish(r,'stopped','workflow-stop',e.stepId,allSteps(r.bundle).find(s=>s.id===e.stepId)?.name);return;}
  if(e.status==='completed'){this.iterationDone(r,now);return;}
  if(e.wait&&e.options&&e.stepId&&e.policy){const w=e.wait;r.status='waiting';if(w.kind==='delay'){r.wait={kind:'delay',nextAt:deadline(now,w.durationMs),deadline:null,stepId:e.stepId,options:e.options};}else{r.wait={kind:w.kind,...(w.kind==='signal'?{key:w.key}:{request:w.request}),nextAt:now,deadline:e.options.timeoutMs===null?null:deadline(now,e.options.timeoutMs),intervalMs:e.options.checkIntervalMs,stepId:e.stepId,options:e.options,policy:e.policy,before};}return;}
  this.after(r,e,now);
 }
 private waitFault(r:RunRecord,error:ErrorInfo){const w=r.wait;if(!w?.before||!w.stepId||!w.policy)throw new AppError('RUN_STATE');this.fault(r,{before:w.before,stepId:w.stepId,policy:w.policy,error,attempt:r.attempt,consumed:Math.max(1,r.engine.transitions-w.before.transitions)});}
 private imageCondition(r:RunRecord,found:boolean,now:number):boolean{const w=r.wait;if(r.engine.currentStep?.kind!=='vision.if'||!w?.stepId)return false;const engine=WorkflowInterpreter.restore(r.engine);engine.resolveImageCondition(w.stepId,found);r.engine=engine.checkpoint();this.after(r,{type:'step',status:'running',stepId:w.stepId,options:w.options},now);return true;}
 private imageTimeout(r:RunRecord,now:number):boolean{return r.engine.currentStep?.kind==='vision.if'&&r.engine.currentStep.input.within&&this.imageCondition(r,false,now);}
 private waitTick(r:RunRecord,now:number):'probe'|'noop'|'changed'{const w=r.wait;if(!w){r.status='running';return 'changed';}
  if((w.kind==='signal'||w.kind==='browser')&&w.deadline!==null&&now>=w.deadline){if(w.dispatched)this.unknown(r);else if(!this.imageTimeout(r,now))this.waitFault(r,toErrorInfo(new AppError('ACTION_TIMEOUT')));return 'changed';}
  if(now<w.nextAt)return 'noop';
  if(w.kind==='signal'||w.kind==='browser'){if(this.probes.has(r.id)||this.activeTasks()>=this.maxProbes||(w.kind==='browser'&&(this.watcherTasks.has(r.id)||[...this.tasks].some(t=>t.tabId===r.config.tabId))))return 'noop';if(w.kind==='browser'?(!this.opts.browser||r.config.tabId===null||!w.request):!this.opts.probe){this.waitFault(r,toErrorInfo(new AppError('PROBE_UNAVAILABLE')));return 'changed';}return 'probe';}
  if(w.kind==='retry'){const f=r.fault;if(!f)throw new AppError('RUN_STATE');r.engine=clone(f.before);r.engine.transitions+=f.consumed;r.attempt=f.attempt+1;r.fault=undefined;r.wait=undefined;r.status='running';return 'changed';}
  r.wait=undefined;r.status='running';if(w.kind==='delay')this.after(r,{type:'step',status:'running',stepId:w.stepId,options:w.options},now);return 'changed';
 }
 private launch(r:RunRecord){const w=r.wait;if(!w)return;const controller=new AbortController(),token={},effect=Boolean(w.dispatched);const timeout=Math.min(effect?(this.opts.effectTimeoutMs??30_000):(w.request?.operation==='readOcr'||w.request?.operation==='waitOcrText'||w.request?.operation==='checkOcrText'?60_000:(this.opts.probeTimeoutMs??10_000)),w.deadline===null?Number.MAX_SAFE_INTEGER:Math.max(1,w.deadline-this.opts.now()),2_147_483_647);
  let task:ProbeTask;let reported=false;
  const complete=(found:boolean,error?:ErrorInfo,settled=true,safeFailure=false,value?:Value,jpeg?:string)=>{if(settled){clearTimeout(task.timer);this.tasks.delete(task);}if(reported){try{this.opts.onChange?.();}catch{}return;}reported=true;
   void this.serial(async()=>{if(this.probes.get(r.id)?.token!==token){try{this.opts.onChange?.();}catch{}return;}const latest=this.get(r.id),now=this.opts.now();if(latest.status!=='waiting'||!latest.wait)return;const wait=latest.wait;
    if(error&&jpeg&&latest.config.captureFailure&&wait.stepId)latest.failureImage={jpeg,at:now,stepId:wait.stepId};
    if(effect){if(safeFailure&&error){if(wait.request?.operation==='smartClick'&&error.code==='IMAGE_NOT_FOUND'){wait.dispatched=false;wait.visionReady=false;wait.nextAt=deadline(now,wait.intervalMs??1000);}else this.waitFault(latest,error);}else if(error||!found|| (wait.deadline!==null&&now>=wait.deadline))this.unknown(latest);else {try{if(wait.request&&'result' in wait.request){if(value===undefined||!wait.stepId)throw new AppError('UNSUPPORTED_TARGET');const engine=WorkflowInterpreter.restore(latest.engine);engine.resolveBrowserValue(wait.stepId,value);latest.engine=engine.checkpoint();}this.after(latest,{type:'step',status:'running',stepId:wait.stepId,options:wait.options},now);}catch{this.unknown(latest);}}}
    else if(latest.runDeadline!==null&&now>=latest.runDeadline){this.finish(latest,'completed','time-limit');}
    else if(error&&error.code!=='ACTION_TIMEOUT'){this.waitFault(latest,error);}
    else if(wait.deadline!==null&&now>=wait.deadline){if(!this.imageTimeout(latest,now))this.waitFault(latest,toErrorInfo(new AppError('ACTION_TIMEOUT')));}
    else if(error?.code==='ACTION_TIMEOUT'&&wait.request&&isReadOnly(wait.request)){// A single stalled read probe is not the step deadline. Retry after it settles; never replay effects.
     wait.nextAt=deadline(now,wait.intervalMs??1000);
    }else if(error){this.waitFault(latest,error);}else if(wait.request&&'result' in wait.request&&found){try{const engine=WorkflowInterpreter.restore(latest.engine);if(value===undefined||!wait.stepId)throw new AppError('UNSUPPORTED_TARGET');engine.resolveBrowserValue(wait.stepId,value);latest.engine=engine.checkpoint();this.after(latest,{type:'step',status:'running',stepId:wait.stepId,options:wait.options},now);}catch(e){this.waitFault(latest,toErrorInfo(e));}}else if(wait.request?.operation==='checkImage'&&this.imageCondition(latest,found,now)){}else if(found){if(wait.request?.operation==='smartClick'){wait.visionReady=true;wait.nextAt=now;}else if(!this.imageCondition(latest,true,now))this.after(latest,{type:'step',status:'running',stepId:wait.stepId,options:wait.options},now);}else{wait.nextAt=deadline(now,wait.intervalMs??1000);}
    await this.commit(latest);this.probes.delete(r.id);
   }).catch(()=>{ // Keep the durable dispatch marker on storage failure; never replay an effect.
    this.probes.delete(r.id);try{this.opts.onChange?.();}catch{}
   });};
  const timer=setTimeout(()=>{task.expired=true;controller.abort();complete(false,toErrorInfo(new AppError('ACTION_TIMEOUT')),w.kind!=='browser');},timeout);task={token,controller,timer,tabId:r.config.tabId,effect};this.tasks.add(task);this.probes.set(r.id,task);
  void Promise.resolve().then(()=>{if(controller.signal.aborted)throw new AppError('RUN_STATE');return w.kind==='browser'?this.opts.browser!.execute({runId:r.id,tabId:r.config.tabId!,request:w.request?.operation==='smartClick'&&!w.visionReady?{operation:'waitImage',query:w.request.query}:w.request!,signal:controller.signal,...(r.config.captureFailure?{captureFailure:true}:{})}):this.opts.probe!({runId:r.id,tabId:r.config.tabId,key:w.key!,signal:controller.signal});}).then(found=>{if(typeof found==='object'&&found!==null){try{complete(true,undefined,true,false,copyValue(found.value));}catch(e){complete(false,toErrorInfo(e));}}else complete(found===true);},error=>complete(false,toErrorInfo(error),true,error instanceof BrowserPreconditionError,undefined,readFailureImage(error)));
 }
 // Independent observer; no concurrent browser commands on the same tab. Rearm only after confirmed absence.
 private watcherReady(r:RunRecord,at:number){return Boolean(r.config.watcher&&r.watcher&&(r.watcher.matchedAt===undefined||r.config.watcher.rearmOnAbsent===true)&&r.watcher.nextAt<=at&&(r.wait?.deadline==null||r.wait.deadline>at)&&!r.tabNeedsBinding&&!r.wait?.dispatched&&r.config.tabId!==null&&this.opts.browser&&!this.probes.has(r.id)&&!this.watcherTasks.has(r.id)&&this.activeTasks()<this.maxProbes&&![...this.tasks].some(t=>t.tabId===r.config.tabId));}
 private launchWatcher(r:RunRecord){
  const config=r.config.watcher!,tabId=r.config.tabId!,query=resolveWatcher(r.bundle,config),controller=new AbortController(),token={};let task:ProbeTask,reported=false;
  const complete=(found:boolean,error?:ErrorInfo,settled=true)=>{
   if(settled){clearTimeout(task.timer);this.tasks.delete(task);}
   if(reported){try{this.opts.onChange?.();}catch{}return;}reported=true;
   void this.serial(async()=>{if(this.watcherTasks.get(r.id)?.token!==token){try{this.opts.onChange?.();}catch{}return;}this.watcherTasks.delete(r.id);const latest=this.get(r.id);if(!admitted(latest.status)||latest.tabNeedsBinding||latest.config.tabId!==tabId||!latest.watcher||(latest.watcher.matchedAt!==undefined&&!config.rearmOnAbsent)||this.stopPending)return;
    const now=this.opts.now();latest.watcher.nextAt=deadline(now,config.intervalMs);if(error)latest.watcher.error=error;else delete latest.watcher.error;
    // Never replay or interrupt an effect in flight. Per-tab task ownership prevents new browser dispatch until this probe settles.
    if(latest.watcher.matchedAt!==undefined){if(!found&&!error)delete latest.watcher.matchedAt;await this.commit(latest);return;}
    if(found&&!error&&!latest.wait?.dispatched){latest.watcher.matchedAt=now;if(config.action==='stop'){this.finish(latest,'stopped','watcher-stop');}else{latest.resumeStatus=latest.status as 'running'|'waiting'|'retrying';latest.status='paused';latest.reason='watcher';this.freeze(latest,now);}await this.commit(latest);this.cancelProbe(latest.id);}else await this.commit(latest);
   }).catch(()=>{try{this.opts.onChange?.();}catch{}});
  };
  const timer=setTimeout(()=>{task.expired=true;controller.abort();complete(false,toErrorInfo(new AppError('ACTION_TIMEOUT')),false);},this.opts.probeTimeoutMs??10_000);task={token,controller,timer,tabId,effect:false};this.tasks.add(task);this.watcherTasks.set(r.id,task);
  void Promise.resolve().then(()=>{if(controller.signal.aborted)throw new AppError('RUN_STATE');return this.opts.browser!.execute({runId:r.id,tabId,request:{operation:'waitImage',query},signal:controller.signal});}).then(found=>typeof found==='boolean'?complete(found):complete(false,toErrorInfo(new AppError('VISION_UNAVAILABLE'))),e=>complete(false,toErrorInfo(e)));
 }
 tick():Promise<void>{return this.serial(async()=>{this.ensure();await this.applyStop();await this.applyInterruptions();let active=[...this.runs.values()].filter(r=>admitted(r.status)).length;const now=this.opts.now();
  for(const stored of this.runs.values()){if(stored.status!=='queued'||active>=this.maxRuns||stored.tabNeedsBinding)continue;const r=clone(stored);if(r.startedAt===null){r.startedAt=now;if(r.config.mode.kind==='duration')r.runDeadline=deadline(now,r.config.mode.durationMs);}else this.thaw(r,now);r.status=r.resumeStatus==='waiting'||r.resumeStatus==='retrying'?r.resumeStatus:'running';r.resumeStatus=undefined;await this.commit(r);active++;}
  const admittedRows=[...this.runs.values()].filter(r=>admitted(r.status));const pivot=admittedRows.findIndex(r=>r.id===this.lastProbeId)+1;
  for(const stored of [...admittedRows.slice(pivot),...admittedRows.slice(0,pivot)]){const r=clone(stored),id=r.id;const at=this.opts.now();if(r.wait?.dispatched&&!this.probes.has(id)){this.unknown(r);await this.commit(r);continue;}if(r.runDeadline!==null&&at>=r.runDeadline){if(r.wait?.dispatched)this.unknown(r);else this.finish(r,'completed','time-limit');await this.commit(r);this.cancelProbe(id);continue;}
   if(this.watcherReady(r,at)){r.watcher!.nextAt=deadline(at,r.config.watcher!.intervalMs);await this.commit(r);this.lastProbeId=id;this.launchWatcher(r);continue;}
   if(r.status==='waiting'||r.status==='retrying'){const outcome=this.waitTick(r,at);if(outcome==='changed'){await this.commit(r);if(r.wait?.kind!=='signal'&&r.wait?.kind!=='browser')this.cancelProbe(id);}else if(outcome==='probe'){// Durable intent must precede every effectful dispatch.
     if(r.wait?.request&&!isReadOnly(r.wait.request)&&(r.wait.request.operation!=='smartClick'||r.wait.visionReady))r.wait.dispatched=true;
     await this.commit(r);this.lastProbeId=id;this.launch(r);
    }continue;}
   const next=nextStep(r.engine),d=r.debug;if(next?.enabled&&d&&d.bypass!==next.id&&(d.breakpoints.includes(next.id)||(d.plan?.advanced&&(d.plan.mode==='into'||r.engine.stack.length<=d.plan.depth)))){r.status='paused';r.reason='manual';r.resumeStatus='running';d.pausedAt=next.id;delete d.plan;this.freeze(r,at);appendEvent(r,'breakpoint',at);await this.commit(r);continue;}
   this.transition(r,at);await this.commit(r);
  }
 });}
 hasActiveWork():Promise<boolean>{return this.serial(async()=>{this.ensure();return this.stopPending||this.pendingInterruptions.size>0||[...this.runs.values()].some(r=>admitted(r.status)||(r.status==='queued'&&!r.tabNeedsBinding));});}
 // Returns coarse next wake delay, not a guarantee of Chrome worker lifetime.
 nextWake():Promise<number|null>{return this.serial(async()=>{this.ensure();if(this.stopPending||this.pendingInterruptions.size)return 0;const now=this.opts.now(),active=[...this.runs.values()].filter(r=>admitted(r.status)).length;let next=Infinity;for(const r of this.runs.values()){
  if(r.status==='queued'&&!r.tabNeedsBinding&&active<this.maxRuns)next=0;
  if(!admitted(r.status))continue;if(r.config.watcher&&r.watcher&&(r.watcher.matchedAt===undefined||r.config.watcher.rearmOnAbsent===true)&&!r.tabNeedsBinding&&!r.wait?.dispatched&&r.config.tabId!==null&&this.opts.browser&&!this.probes.has(r.id)&&!this.watcherTasks.has(r.id)&&this.activeTasks()<this.maxProbes&&![...this.tasks].some(t=>t.tabId===r.config.tabId))next=Math.min(next,r.watcher.nextAt-now);if(r.runDeadline!==null)next=Math.min(next,r.runDeadline-now);if(r.status==='running'){next=0;continue;}const w=r.wait;if(!w){next=0;continue;}if(w.deadline!==null)next=Math.min(next,w.deadline-now);if((w.kind==='signal'||w.kind==='browser')&&(this.probes.has(r.id)||this.activeTasks()>=this.maxProbes||(w.kind==='browser'&&(this.watcherTasks.has(r.id)||[...this.tasks].some(t=>t.tabId===r.config.tabId)))))continue;next=Math.min(next,w.nextAt-now);
 }return Number.isFinite(next)?Math.max(0,next):null;});}
}
