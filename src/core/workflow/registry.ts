import { parseImageQuery } from '../vision/model.ts';
import { parseBrowserRequest } from '../browser/model.ts';
import { AppError } from '../errors/app-error.ts';
import { fields, identifier, list, oneOf, record, text, variableName, invalid, integer, bool } from './data.ts';
import { equalValues, parseExpression, requireBoolean, requireInteger } from './expressions.ts';
import type { ActionInputs, ActionKind, BrowserActionInput, Expression, Step, Value, VariableScope, WaitRequest } from './model.ts';
export type Loop =
 | { mode:'repeat'; remaining:number }
 | { mode:'while'; condition:Expression }
 | { mode:'for'; variable:string; next:number; endExclusive:number; increment:number }
 | { mode:'each'; variable:string; items:Value[]; index:number };
export interface ActionContext {
 evaluate(expression:Expression):Value;
 set(name:string,value:Value,scope?:VariableScope):void;
 block(steps:Step[]):void;
 loop(loop:Loop,steps:Step[]):void;
 control(operation:'break'|'continue'):void;
 call(kind:'function'|'workflow',id:string,args:Record<string,Expression>,result?:string):void;
 return(value:Value):void;
 stop():void;
 wait(request:WaitRequest):void;
}
export interface ParseContext { inLoop:boolean; block(raw:unknown,inLoop?:boolean):Step[] }
interface ActionDefinition<K extends ActionKind> {
 label:string; group:'Variables'|'Conditions'|'Loops'|'Functions'|'Control'|'Timing'|'Browser'|'Vision'; sideEffect:'none'|'browser'; permissions:readonly string[];
 parse(raw:unknown,context:ParseContext):ActionInputs[K];
 execute(input:ActionInputs[K],context:ActionContext):void;
}
type Registry = { [K in ActionKind]:ActionDefinition<K> };
function action<K extends ActionKind>(label: string,group:ActionDefinition<K>['group'],parse:ActionDefinition<K>['parse'],execute:ActionDefinition<K>['execute']):ActionDefinition<K>{return {label,group,sideEffect:'none',permissions:[],parse,execute};}
const expression=parseExpression;
const empty=(v:unknown):Record<string,never>=>{fields(v,[]);return {};};
function args(raw:unknown):Record<string,Expression>{const result:Record<string,Expression>=Object.create(null);for(const [k,v] of Object.entries(record(raw))){result[variableName(k)]=expression(v);}return result;}
function browserInput(raw:unknown):BrowserActionInput{
 const v=record(raw);
 if(v.operation==='type'&&Object.hasOwn(v,'textExpression')){
  const t=fields(v,['operation','target','textExpression'],['mode']);
  const parsed=parseBrowserRequest({operation:'type',target:t.target,text:'',...(t.mode===undefined?{}:{mode:t.mode})});
  if(parsed.operation!=='type')return invalid();
  return {operation:'type',target:parsed.target,mode:parsed.mode,textExpression:expression(t.textExpression)};
 }
 return parseBrowserRequest(raw);
}
export const ACTION_REGISTRY:Registry = {
 'vision.if':{...action<'vision.if'>('If image exists','Vision',(raw,c)=>{const v=fields(raw,['query','within','then','else']);return {query:parseImageQuery(v.query),within:bool(v.within),then:c.block(v.then),else:c.block(v.else)};},(v,c)=>c.wait({kind:'browser',request:{operation:v.within?'waitImage':'checkImage',query:v.query}})),permissions:['debugger','offscreen']},
 'browser.action':{label:'Browser action',group:'Browser',sideEffect:'browser',permissions:['debugger'],parse:browserInput,execute:(v,c)=>{if(v.operation==='type'&&'textExpression' in v){const value=c.evaluate(v.textExpression);if(typeof value!=='string')throw new AppError('EXPRESSION_TYPE');c.wait({kind:'browser',request:{operation:'type',target:v.target,mode:v.mode,text:text(value,10000,true)}});}else c.wait({kind:'browser',request:v});}},
 'timing.delay':action<'timing.delay'>('Delay','Timing',raw=>{const v=fields(raw,['durationMs']);return {durationMs:expression(v.durationMs)};},(v,c)=>c.wait({kind:'delay',durationMs:integer(requireInteger(c.evaluate(v.durationMs)))})),
 'timing.waitForSignal':action<'timing.waitForSignal'>('Wait for signal','Timing',raw=>{const v=fields(raw,['key']);return {key:identifier(v.key)};},(v,c)=>c.wait({kind:'signal',key:v.key})),
 'logic.set':action<'logic.set'>('Set variable','Variables',raw=>{const v=fields(raw,['name','value'],['scope']);return {name:variableName(v.name),value:expression(v.value),...(v.scope===undefined?{}:{scope:oneOf<VariableScope>(v.scope,['local','workflow'])})};},(v,c)=>c.set(v.name,c.evaluate(v.value),v.scope)),
 'logic.if':action<'logic.if'>('If / Else','Conditions',(raw,c)=>{const v=fields(raw,['condition','then'],['else']);return {condition:expression(v.condition),then:c.block(v.then),else:c.block(v.else===undefined?[]:v.else)};},(v,c)=>c.block(requireBoolean(c.evaluate(v.condition))?v.then:v.else)),
 'logic.switch':action<'logic.switch'>('Switch / Case','Conditions',(raw,c)=>{const v=fields(raw,['value','cases'],['default']);return {value:expression(v.value),cases:list(v.cases,1000).map(rawCase=>{const k=fields(rawCase,['match','steps']);return {match:expression(k.match),steps:c.block(k.steps)};}),default:c.block(v.default===undefined?[]:v.default)};},(v,c)=>{const value=c.evaluate(v.value);const match=v.cases.find(k=>equalValues(value,c.evaluate(k.match)));c.block(match?.steps??v.default);}),
 'logic.repeat':action<'logic.repeat'>('Repeat N times','Loops',(raw,c)=>{const v=fields(raw,['count','steps']);return {count:expression(v.count),steps:c.block(v.steps,true)};},(v,c)=>{const count=requireInteger(c.evaluate(v.count));if(count<0)throw new AppError('EXPRESSION_RANGE');c.loop({mode:'repeat',remaining:count},v.steps);}),
 'logic.for':action<'logic.for'>('For range','Loops',(raw,c)=>{const v=fields(raw,['variable','start','endExclusive','increment','steps']);return {variable:variableName(v.variable),start:expression(v.start),endExclusive:expression(v.endExclusive),increment:expression(v.increment),steps:c.block(v.steps,true)};},(v,c)=>{const increment=requireInteger(c.evaluate(v.increment));if(increment===0)throw new AppError('EXPRESSION_RANGE');c.loop({mode:'for',variable:v.variable,next:requireInteger(c.evaluate(v.start)),endExclusive:requireInteger(c.evaluate(v.endExclusive)),increment},v.steps);}),
 'logic.while':action<'logic.while'>('While','Loops',(raw,c)=>{const v=fields(raw,['condition','steps']);return {condition:expression(v.condition),steps:c.block(v.steps,true)};},(v,c)=>c.loop({mode:'while',condition:v.condition},v.steps)),
 'logic.forEach':action<'logic.forEach'>('For each','Loops',(raw,c)=>{const v=fields(raw,['variable','items','steps']);return {variable:variableName(v.variable),items:expression(v.items),steps:c.block(v.steps,true)};},(v,c)=>{const items=c.evaluate(v.items);if(!Array.isArray(items))throw new AppError('EXPRESSION_TYPE');c.loop({mode:'each',variable:v.variable,items,index:0},v.steps);}),
 'logic.break':action<'logic.break'>('Break','Loops',(raw,c)=>{if(!c.inLoop)invalid();return empty(raw);},(_,c)=>c.control('break')),
 'logic.continue':action<'logic.continue'>('Continue','Loops',(raw,c)=>{if(!c.inLoop)invalid();return empty(raw);},(_,c)=>c.control('continue')),
 'logic.callFunction':action<'logic.callFunction'>('Call function','Functions',raw=>{const v=fields(raw,['functionId','args'],['result']);return {functionId:identifier(v.functionId),args:args(v.args),...(v.result===undefined?{}:{result:variableName(v.result)})};},(v,c)=>c.call('function',v.functionId,v.args,v.result)),
 'logic.callWorkflow':action<'logic.callWorkflow'>('Run sub-workflow','Functions',raw=>{const v=fields(raw,['workflowId','args'],['result']);return {workflowId:identifier(v.workflowId),args:args(v.args),...(v.result===undefined?{}:{result:variableName(v.result)})};},(v,c)=>c.call('workflow',v.workflowId,v.args,v.result)),
 'logic.return':action<'logic.return'>('Return','Functions',raw=>{const v=fields(raw,[],['value']);return v.value===undefined?{}:{value:expression(v.value)};},(v,c)=>c.return(v.value===undefined?null:c.evaluate(v.value))),
 'logic.assert':action<'logic.assert'>('Assert condition','Conditions',raw=>{const v=fields(raw,['condition']);return {condition:expression(v.condition)};},(v,c)=>{if(!requireBoolean(c.evaluate(v.condition)))throw new AppError('ASSERTION_FAILED');}),
 'logic.stop':action<'logic.stop'>('Stop workflow','Control',empty,(_,c)=>c.stop()),
 'logic.comment':action<'logic.comment'>('Comment','Control',raw=>{const v=fields(raw,['text']);return {text:text(v.text,4000,true)};},()=>{}),
};
export function isActionKind(value:unknown):value is ActionKind{return typeof value==='string'&&Object.hasOwn(ACTION_REGISTRY,value);}
export function executeAction<K extends ActionKind>(step:Step<K>,context:ActionContext):void{ACTION_REGISTRY[step.kind].execute(step.input,context);}
export function actionCatalog(){return (Object.keys(ACTION_REGISTRY) as ActionKind[]).map(kind=>{const {label,group,sideEffect,permissions}=ACTION_REGISTRY[kind];return {kind,label,group,sideEffect,permissions:[...permissions]};});}
