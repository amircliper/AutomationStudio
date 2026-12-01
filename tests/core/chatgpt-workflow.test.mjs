import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ExecutionScheduler} from '../../src/core/execution/index.ts';

test('ChatGPT workflow respects a ten-iteration run limit', async () => {
 const workflow=JSON.parse(await readFile(new URL('../../examples/chatgpt-auto-continue.json',import.meta.url),'utf8'));
 const rows=new Map();
 const store={list:async()=>structuredClone([...rows.values()]),put:async row=>rows.set(row.id,structuredClone(row)),removeTerminal:async()=>{}};
 let now=1000;
 const operations=[];
 const scheduler=new ExecutionScheduler(store,{
  now:()=>now,id:()=> 'chatgpt-count-test',maxConcurrentRuns:1,maxProbeTasks:1,
  browser:{execute:async ({request})=>{operations.push(request.operation);return true;}},
 });
 await scheduler.initialize();
 const run=await scheduler.start({workflow,args:{},config:{tabId:7,mode:{kind:'count',count:10},iterationDelayMs:0}});
 let state;
 for(let i=0;i<500;i++){
  now+=1000;
  await scheduler.tick();
  await new Promise(resolve=>setImmediate(resolve));
  state=await scheduler.inspect(run.id);
  if(state.status==='completed'||state.status==='failed')break;
 }
 assert.equal(state.status,'completed');
 assert.equal(state.completedIterations,10);
 assert.equal(operations.filter(x=>x==='type').length,10);
 assert.equal(operations.filter(x=>x==='click').length,10);
});
