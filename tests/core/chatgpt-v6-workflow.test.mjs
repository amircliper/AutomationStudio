import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ExecutionScheduler} from '../../src/core/execution/scheduler.ts';
import {parseWorkflowBundle} from '../../src/core/workflow/validation.ts';

const file=new URL('../../examples/chatgpt-auto-continue-v6-stop-on-errors.json',import.meta.url);
const error='Hmm...something seems to have gone wrong.';
const limit="You've reached the maximum length for this conversation, but you can keep talking by starting a new chat.";

async function run(initial,afterSend,count=2){
 const workflow=parseWorkflowBundle(JSON.parse(await readFile(file,'utf8')));
 const rows=new Map(),store={list:async()=>structuredClone([...rows.values()]),put:async row=>rows.set(row.id,structuredClone(row))};
 let now=1000,state=initial,types=0,clicks=0;
 const scheduler=new ExecutionScheduler(store,{now:()=>now,id:()=>`v6-${initial}`,maxConcurrentRuns:1,maxProbeTasks:1,browser:{execute:async({request})=>{
  if(request.operation==='readText')return {value:state==='error'?error:state==='limit'?limit:'ChatGPT said: normal response'};
  if(request.operation==='type')types++;
  if(request.operation==='click'){clicks++;state=afterSend;}
  return true;
 }}});
 await scheduler.initialize();
 const started=await scheduler.start({workflow,args:{},config:{tabId:17,mode:{kind:'count',count},iterationDelayMs:0}});
 let result;
 for(let i=0;i<350;i++){
  now+=1000;
  await scheduler.tick();
  await new Promise(resolve=>setImmediate(resolve));
  result=await scheduler.inspect(started.id);
  if(['completed','stopped','failed'].includes(result.status))break;
 }
 return {result,types,clicks,workflow};
}

test('v6 stops on a failed ChatGPT reply before typing',async()=>{
 const {result,types,clicks,workflow}=await run('error','normal');
 assert.equal(workflow.workflows[0].name,'ChatGPT Auto Continue V6 - Stop on Reply Errors');
 assert.equal(workflow.workflows[0].steps.some(s=>s.id==='wait-for-latest-assistant-reply'&&s.input.target.css.includes('[data-chatgpt-assistant-response]')),true);
 assert.equal(result.status,'stopped');
 assert.equal(types,0);
 assert.equal(clicks,0);
});

test('v6 stops on conversation limit before typing',async()=>{
 const {result,types,clicks}=await run('limit','normal');
 assert.equal(result.status,'stopped');
 assert.equal(types,0);
 assert.equal(clicks,0);
});

test('v6 does not send a second message after ChatGPT reports a reply failure',async()=>{
 const {result,types,clicks}=await run('normal','error');
 assert.equal(result.status,'stopped');
 assert.equal(types,1);
 assert.equal(clicks,1);
});

test('v6 can complete two normal sends',async()=>{
 const {result,types,clicks}=await run('normal','normal');
 assert.equal(result.status,'completed');
 assert.equal(result.completedIterations,2);
 assert.equal(types,2);
 assert.equal(clicks,2);
});
