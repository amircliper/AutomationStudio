import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ExecutionScheduler} from '../../src/core/execution/scheduler.ts';
import {parseWorkflowBundle} from '../../src/core/workflow/validation.ts';
import {AppError} from '../../src/core/errors/app-error.ts';

const phrase="You've reached the maximum length for this conversation, but you can keep talking by starting a new chat.";
const file=new URL('../../examples/chatgpt-auto-continue-v5-stable.json',import.meta.url);

async function run(initiallyFull,limitAfterSend=true,failRead=false){
 const workflow=parseWorkflowBundle(JSON.parse(await readFile(file,'utf8')));
 const rows=new Map(),store={list:async()=>structuredClone([...rows.values()]),put:async row=>rows.set(row.id,structuredClone(row))};
 let now=1000,full=initiallyFull,reads=0,types=0,clicks=0;
 const scheduler=new ExecutionScheduler(store,{now:()=>now,id:()=>`v5-${initiallyFull?'full':'after-send'}`,maxConcurrentRuns:1,maxProbeTasks:1,browser:{execute:async({request})=>{
  if(request.operation==='readText'){reads++;if(failRead)throw new AppError('UNSUPPORTED_TARGET');return {value:full?phrase+'\nStart new chat':'ChatGPT said: normal response'};}
  if(request.operation==='type')types++;
  if(request.operation==='click'){clicks++;if(limitAfterSend)full=true;}
  return true;
 }}});
 await scheduler.initialize();
 const started=await scheduler.start({workflow,args:{},config:{tabId:17,mode:{kind:'count',count:50},iterationDelayMs:0}});
 let result;
 for(let i=0;i<(limitAfterSend?200:3500);i++){
  now+=1000;
  await scheduler.tick();
  await new Promise(resolve=>setImmediate(resolve));
  result=await scheduler.inspect(started.id);
  if(['completed','stopped','failed'].includes(result.status))break;
 }
 return {result,reads,types,clicks,workflow};
}

test('v5 stops a full conversation before any typing or sending',async()=>{
 const {result,reads,types,clicks,workflow}=await run(true);
 assert.equal(workflow.workflows[0].name,'ChatGPT Auto Continue V5 - Stable Reply Wait and Limit Stop');
 assert.equal(workflow.workflows[0].steps.filter(step=>step.kind==='browser.action'&&step.input.operation==='waitElement').every(step=>step.input.target.alternatives.includes('aside[role="alert"]')),true);
 assert.equal(workflow.workflows[0].steps.some(step=>step.id==='wait-for-next-response-start'),false);
 assert.equal(workflow.workflows[0].steps.some(step=>step.id==='wait-for-submitted-composer-empty'),true);
 assert.equal(result.status,'stopped');
 assert.equal(reads,1);
 assert.equal(types,0);
 assert.equal(clicks,0);
});

test('v5 stops after a limit appears following a send, without starting another iteration',async()=>{
 const {result,reads,types,clicks}=await run(false);
 assert.equal(result.status,'stopped');
 assert.ok(reads>=4);
 assert.equal(types,1);
 assert.equal(clicks,1);
});

test('v5 still completes the selected 50 iterations when no limit appears',async()=>{
 const {result,types,clicks}=await run(false,false);
 assert.equal(result.status,'completed');
 assert.equal(result.completedIterations,50);
 assert.equal(types,50);
 assert.equal(clicks,50);
});

test('v5 fails closed before typing when the page cannot be inspected',async()=>{
 const {result,types,clicks}=await run(false,true,true);
 assert.equal(result.status,'failed');
 assert.equal(types,0);
 assert.equal(clicks,0);
});
