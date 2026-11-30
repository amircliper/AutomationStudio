import { AppError, toErrorInfo } from '../errors/app-error.ts';
import { copyValue, integer, invalid, record, variableName } from './data.ts';
import { evaluate, requireBoolean } from './expressions.ts';
import { executeAction, type ActionContext, type Loop } from './registry.ts';
import { parseWorkflowBundle } from './validation.ts';
import type { Expression, FunctionDefinition, InterpreterEvent, InterpreterSnapshot, RunStatus, Step, Value, VariableScope, WorkflowDefinition, WaitRequest } from './model.ts';
interface Scope { workflow:WorkflowDefinition; variables:Map<string,Value>; globals:Map<string,Value> }
type Frame = { kind:'block'; steps:Step[]; index:number; scope:Scope } | {kind:'loop'; loop:Loop; steps:Step[]; scope:Scope; owner:Step} | {kind:'call'; scope:Scope; caller:Scope; result?:string};
// Internal structured-clone checkpoint, never accepted as imported workflow data.
export interface InterpreterCheckpoint { version:1; workflows:Map<string,WorkflowDefinition>; root:Scope; stack:Frame[]; maxTransitions:number; maxCallDepth:number; status:RunStatus; transitions:number; result:Value; currentStep:Step|null; error?:InterpreterSnapshot['error'] }
export interface InterpreterLimits { maxTransitions?:number; maxCallDepth?:number }
// Each advance performs exactly one bounded transition; there is no internal polling or timer.
// Phase 4 owns scheduling, retry, timing and persistent checkpoint restore.
export class WorkflowInterpreter {
 private workflows:Map<string,WorkflowDefinition>;
 private root:Scope;
 private readonly stack:Frame[]=[];
 private maxTransitions:number;
 private maxCallDepth:number;
 private status:RunStatus='running';
 private transitions=0;
 private result:Value=null;
 private currentStep:Step|null=null;
 private error?:InterpreterSnapshot['error'];
 private pendingWait?:WaitRequest;
 constructor(raw:unknown,rawArgs:unknown={},limits:InterpreterLimits={}){
  const bundle=parseWorkflowBundle(raw);this.workflows=new Map(bundle.workflows.map(w=>[w.id,w]));
  const entry=this.workflows.get(bundle.entryWorkflowId);if(!entry)throw new AppError('INVALID_WORKFLOW');
  this.maxTransitions=integer(limits.maxTransitions??1_000_000,1);this.maxCallDepth=integer(limits.maxCallDepth??64,1);
  const args=record(copyValue(rawArgs));if(Object.keys(args).length!==entry.parameters.length||entry.parameters.some(p=>!Object.hasOwn(args,p)))invalid();
  const variables=new Map(entry.parameters.map(p=>[p,copyValue(args[p])]));this.root={workflow:entry,variables,globals:variables};this.pushBlock(entry.steps,this.root);
 }
 private pushBlock(steps:Step[],scope:Scope){this.stack.push({kind:'block',steps,index:0,scope});}
 private set(scope:Scope,name:string,value:Value,mode:VariableScope='local'){variableName(name);const target=mode==='workflow'?scope.globals:scope.variables;if(!target.has(name)&&target.size>=10_000)throw new AppError('EXECUTION_LIMIT');target.set(name,copyValue(value));}
 private eval(scope:Scope,e:Expression):Value{return evaluate(e,(n,mode)=>{const value=(mode==='workflow'?scope.globals:scope.variables).get(n);if(value===undefined)throw new AppError('VARIABLE_NOT_FOUND');return value;});}
 private callDepth(){return this.stack.filter(f=>f.kind==='call').length;}
 private activeScope():Scope{return this.stack.at(-1)?.scope??this.root;}
 private call(scope:Scope,kind:'function'|'workflow',id:string,args:Record<string,Expression>,result?:string){
  if(this.callDepth()>=this.maxCallDepth)throw new AppError('CALL_DEPTH_EXCEEDED');
  const workflow=kind==='workflow'?this.workflows.get(id):scope.workflow;
  const definition:FunctionDefinition|undefined=kind==='workflow'?workflow:workflow?.functions.find(f=>f.id===id);
  if(!workflow||!definition)invalid();
  const variables=new Map<string,Value>();for(const p of definition.parameters){const e=args[p];if(!e)invalid();variables.set(p,this.eval(scope,e));}
  const local:Scope={workflow,variables,globals:kind==='workflow'?variables:scope.globals};this.stack.push({kind:'call',scope:local,caller:scope,result});this.pushBlock(definition.steps,local);
 }
 private finishCall(frame:Extract<Frame,{kind:'call'}>,value:Value){if(frame.result!==undefined)this.set(frame.caller,frame.result,value);}
 private return(value:Value){
  for(let i=this.stack.length-1;i>=0;i--){const f=this.stack[i];if(f?.kind==='call'){this.stack.length=i;this.finishCall(f,value);return;}}
  this.result=copyValue(value);this.stack.length=0;this.status='completed';
 }
 private control(operation:'break'|'continue'){
  for(let i=this.stack.length-1;i>=0;i--){const f=this.stack[i];if(f?.kind==='call')break;if(f?.kind==='loop'){this.stack.length=operation==='break'?i:i+1;return;}}
  invalid();
 }
 private context(scope:Scope,owner:Step):ActionContext{return {
  evaluate:e=>this.eval(scope,e),set:(n,v,mode)=>this.set(scope,n,v,mode),block:s=>this.pushBlock(s,scope),loop:(loop,steps)=>this.stack.push({kind:'loop',loop,steps,scope,owner}),control:o=>this.control(o),call:(k,id,args,result)=>this.call(scope,k,id,args,result),return:v=>this.return(v),stop:()=>{this.status='stopped';this.stack.length=0;},wait:request=>{this.pendingWait=request;},
 };}
 private iterate(frame:Extract<Frame,{kind:'loop'}>){
  const l=frame.loop,s=frame.scope;
  let proceed=false;
  switch(l.mode){
   case 'repeat':proceed=l.remaining>0;if(proceed)l.remaining--;break;
   case 'while':proceed=requireBoolean(this.eval(s,l.condition));break;
   case 'for':proceed=l.increment>0?l.next<l.endExclusive:l.next>l.endExclusive;if(proceed){this.set(s,l.variable,l.next);const next=BigInt(l.next)+BigInt(l.increment);const end=BigInt(l.endExclusive);l.next=(l.increment>0?next>=end:next<=end)?l.endExclusive:Number(next);}break;
   case 'each':{const item=l.items[l.index];proceed=l.index<l.items.length;if(proceed){if(item===undefined)invalid();this.set(s,l.variable,item);l.index++;}break;}
  }
  if(proceed)this.pushBlock(frame.steps,s);else this.stack.pop();
 }
 checkpoint():InterpreterCheckpoint{return structuredClone({version:1,workflows:this.workflows,root:this.root,stack:this.stack,maxTransitions:this.maxTransitions,maxCallDepth:this.maxCallDepth,status:this.status,transitions:this.transitions,result:this.result,currentStep:this.currentStep,error:this.error});}
 static restore(checkpoint:InterpreterCheckpoint):WorkflowInterpreter{
  if(checkpoint.version!==1)invalid();
  const c=structuredClone(checkpoint);
  // Reconstruct from trusted local storage; preserve shared scope/map identities.
  const engine=Object.create(WorkflowInterpreter.prototype) as WorkflowInterpreter;
  Object.assign(engine,{workflows:c.workflows,root:c.root,stack:c.stack,maxTransitions:c.maxTransitions,maxCallDepth:c.maxCallDepth,status:c.status,transitions:c.transitions,result:c.result,currentStep:c.currentStep,error:c.error,pendingWait:undefined});return engine;
 }
 // Called on the BEFORE checkpoint after a recoverable fault. Skip a failed loop
 // transition by exiting that loop, rather than silently restarting its body.
 recoverFault(stepId:string,branch:Step[]=[],consumedTransitions=1):void{
  const frame=this.stack.at(-1);if(!frame)invalid();
  if(frame.kind==='block'&&frame.steps[frame.index]?.id===stepId)frame.index++;
  else if(frame.kind==='loop'&&frame.owner.id===stepId)this.stack.pop();
  else invalid();
  this.transitions+=consumedTransitions;this.currentStep=null;this.error=undefined;
  if(branch.length)this.pushBlock(branch,frame.scope);
 }
 resolveBrowserValue(stepId:string,value:Value):void{const step=this.currentStep;if(this.status!=='running'||step?.id!==stepId||step.kind!=='browser.action'||!('result' in step.input))invalid();this.set(this.activeScope(),step.input.result,copyValue(value));}
 resolveImageCondition(stepId:string,found:boolean):void{const step=this.currentStep;if(this.status!=='running'||step?.id!==stepId||step.kind!=='vision.if')invalid();this.pushBlock(found?step.input.then:step.input.else,this.activeScope());}
 snapshot():InterpreterSnapshot{return {status:this.status,transitions:this.transitions,variables:Object.fromEntries([...this.root.variables].map(([n,v])=>[n,structuredClone(v)])),result:structuredClone(this.result),activeWorkflowId:this.activeScope().workflow.id,callDepth:this.callDepth(),currentStepId:this.currentStep?.id??null,...(this.error?{error:{...this.error}}:{})};}
 advance(signal?:AbortSignal):InterpreterEvent{
  if(this.status!=='running')return {type:'terminal',status:this.status,...(this.error?{error:{...this.error}}:{})};
  if(signal?.aborted){this.status='stopped';this.stack.length=0;return {type:'terminal',status:this.status};}
  this.currentStep=null;this.pendingWait=undefined;let scope=this.activeScope();
  try{
   if(this.transitions>=this.maxTransitions)throw new AppError('EXECUTION_LIMIT');this.transitions++;
   const frame=this.stack.at(-1);
   if(!frame){this.status='completed';return {type:'terminal',status:this.status};}
   scope=frame.scope;
   if(frame.kind==='call'){this.stack.pop();this.finishCall(frame,null);return {type:'transition',status:this.status};}
   if(frame.kind==='loop'){this.currentStep=frame.owner;this.iterate(frame);return {type:'transition',status:this.status,stepId:frame.owner.id,action:frame.owner.kind};}
   const step=frame.steps[frame.index++];if(!step){this.stack.pop();return {type:'transition',status:this.status};}
   this.currentStep=step;
   if(step.enabled)executeAction(step,this.context(scope,step));
   return {type:'step',status:this.status,stepId:step.id,action:step.kind,skipped:!step.enabled,options:structuredClone(step.options),policy:structuredClone(step.options.onError??scope.workflow.onError),...(this.pendingWait?{wait:structuredClone(this.pendingWait)}:{})};
  }catch(error){this.error=toErrorInfo(error);this.status='failed';return {type:'terminal',status:this.status,stepId:this.currentStep?.id,action:this.currentStep?.kind,error:{...this.error},policy:structuredClone(this.currentStep?.options.onError??scope.workflow.onError)};}
 }
}
