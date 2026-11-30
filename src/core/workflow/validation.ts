import { bool, copyValue, fields, identifier, integer, invalid, list, oneOf, record, text, unique, variableName } from './data.ts';
import type { ErrorPolicy, FunctionDefinition, Step, StepBase, StepOptions, WorkflowBundle, WorkflowDefinition } from './model.ts';
import { ACTION_REGISTRY, isActionKind } from './registry.ts';
export const SCHEMA_VERSION=1;
export const DEFAULT_STEP_OPTIONS:Readonly<StepOptions>=Object.freeze({timeoutMs:30_000,checkIntervalMs:1000,delayAfterMs:0});
export function parseWorkflowBundle(raw:unknown):WorkflowBundle {
 const root=fields(copyValue(raw),['schemaVersion','entryWorkflowId','workflows']);
 if(root.schemaVersion!==SCHEMA_VERSION)invalid();
 const entryWorkflowId=identifier(root.entryWorkflowId);
 const ids=new Set<string>(); let stepCount=0;
 function block(rawSteps:unknown,inLoop=false,depth=0):Step[]{
  if(depth>32)invalid();
  return list(rawSteps).map(rawStep=>{
   if(++stepCount>10_000)invalid();
   const v=fields(rawStep,['id','kind','input'],['name','comment','enabled','options']);
   const id=identifier(v.id);if(ids.has(id))invalid();ids.add(id);
   const kind=v.kind;if(!isActionKind(kind))return invalid();
   const base:StepBase={id,enabled:v.enabled===undefined?true:bool(v.enabled),options:options(v.options,inLoop,depth),...(v.name===undefined?{}:{name:text(v.name)}),...(v.comment===undefined?{}:{comment:text(v.comment,4000,true)})};
   // The discriminator is checked against the exact registry key before parsing its paired payload.
   return {...base,kind,input:ACTION_REGISTRY[kind].parse(v.input,{inLoop,block:(r,l=inLoop)=>block(r,l,depth+1)})} as Step;
  });
 }
 function policy(rawPolicy:unknown,inLoop:boolean,depth:number):ErrorPolicy{
  const v=record(rawPolicy);
  switch(v.mode){
   case 'stop':case 'pause':case 'skip':fields(v,['mode']);return {mode:v.mode};
   case 'retry':fields(v,['mode','maxRetries','delayMs','exhausted']);return {mode:v.mode,maxRetries:integer(v.maxRetries,1),delayMs:integer(v.delayMs),exhausted:oneOf(v.exhausted,['stop','pause','skip'])};
   case 'branch':fields(v,['mode','steps']);return {mode:v.mode,steps:block(v.steps,inLoop,depth+1)};
   default:return invalid();
  }
 }
 function options(rawOptions:unknown,inLoop:boolean,depth:number):StepOptions{
  if(rawOptions===undefined)return {...DEFAULT_STEP_OPTIONS};
  const v=fields(rawOptions,[],['timeoutMs','checkIntervalMs','delayAfterMs','onError']);
  return {timeoutMs:v.timeoutMs===null?null:v.timeoutMs===undefined?DEFAULT_STEP_OPTIONS.timeoutMs:integer(v.timeoutMs,1),checkIntervalMs:v.checkIntervalMs===undefined?DEFAULT_STEP_OPTIONS.checkIntervalMs:integer(v.checkIntervalMs,1),delayAfterMs:v.delayAfterMs===undefined?0:integer(v.delayAfterMs),...(v.onError===undefined?{}:{onError:policy(v.onError,inLoop,depth)})};
 }
 function common(v:Record<string,unknown>):FunctionDefinition{
  const parameters=list(v.parameters,128).map(variableName);unique(parameters);
  return {id:identifier(v.id),name:text(v.name),parameters,steps:block(v.steps)};
 }
 const workflows:WorkflowDefinition[]=list(root.workflows,128).map(rawWorkflow=>{
  const v=fields(rawWorkflow,['id','name','revision','parameters','steps'],['functions','onError']);
  const functions=list(v.functions===undefined?[]:v.functions,128).map(f=>common(fields(f,['id','name','parameters','steps'])));unique(functions.map(f=>f.id));
  return {...common(v),revision:integer(v.revision,1),functions,onError:v.onError===undefined?{mode:'pause'}:policy(v.onError,false,0)};
 });
 unique(workflows.map(w=>w.id));if(!workflows.some(w=>w.id===entryWorkflowId))invalid();
 function checkCall(params:string[],args:Record<string,unknown>){if(Object.keys(args).length!==params.length||params.some(p=>!Object.hasOwn(args,p)))invalid();}
 function checkPolicy(p:ErrorPolicy|undefined,w:WorkflowDefinition){if(p?.mode==='branch')checkSteps(p.steps,w);}
 function checkSteps(steps:Step[],w:WorkflowDefinition):void{
  for(const s of steps){checkPolicy(s.options.onError,w);switch(s.kind){
   case 'logic.callFunction':{const target=w.functions.find(f=>f.id===s.input.functionId);if(!target)return invalid();checkCall(target.parameters,s.input.args);break;}
   case 'logic.callWorkflow':{const target=workflows.find(f=>f.id===s.input.workflowId);if(!target)return invalid();checkCall(target.parameters,s.input.args);break;}
   case 'vision.if':case 'logic.if':checkSteps(s.input.then,w);checkSteps(s.input.else,w);break;
   case 'logic.switch':s.input.cases.forEach(c=>checkSteps(c.steps,w));checkSteps(s.input.default,w);break;
   case 'logic.repeat':case 'logic.for':case 'logic.while':case 'logic.forEach':checkSteps(s.input.steps,w);break;
  }}
 }
 for(const w of workflows){checkSteps(w.steps,w);for(const f of w.functions)checkSteps(f.steps,w);checkPolicy(w.onError,w);}
 return {schemaVersion:1,entryWorkflowId,workflows};
}
