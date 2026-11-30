import {ExecutionScheduler} from '../src/core/execution/index.ts';
let now=0,id=0,visible=false;const rows=new Map();
const scheduler=new ExecutionScheduler({list:async()=>[...rows.values()],put:async row=>rows.set(row.id,structuredClone(row))},{now:()=>now,id:()=>`run-${++id}`,maxConcurrentRuns:5,maxProbeTasks:2,probe:async()=>visible});
await scheduler.initialize();
const make=(steps)=>({schemaVersion:1,entryWorkflowId:'main',workflows:[{id:'main',name:'Demo',revision:1,parameters:[],steps}]});const ret=(value)=>({id:'result',kind:'logic.return',input:{value:{kind:'literal',value}}});
for(const [i,steps] of [[1,[{id:'wait',kind:'timing.waitForSignal',input:{key:'image'},options:{timeoutMs:null,checkIntervalMs:1000}},ret('Image signal matched')]],[2,[ret('Independent run finished')]]])await scheduler.start({workflow:make(steps),args:{},config:{tabId:i,mode:{kind:'count',count:1},iterationDelayMs:0}});
const tick=async()=>{await scheduler.tick();await new Promise(r=>setImmediate(r));await scheduler.list();};await tick();await tick();console.log('At 0 ms:',(await scheduler.list()).map(r=>[r.id,r.status]));now=180000;visible=true;await tick();await tick();console.log('At 180000 ms:',(await scheduler.list()).map(r=>[r.id,r.status]));
