import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WorkspaceDatabase, DexieFoundationStore } from '../../src/persistence/database.ts';
import { DEFAULT_SETTINGS } from '../../src/core/settings/settings.ts';
import { LOG_RETENTION, type LogEntry } from '../../src/core/logging/log.ts';
let db: WorkspaceDatabase; let store: DexieFoundationStore;
const log=(n:number):LogEntry=>({id:String(n),at:n,level:'info',event:'SETTINGS_UPDATED'});
beforeEach(()=>{db=new WorkspaceDatabase(`test-${crypto.randomUUID()}`);store=new DexieFoundationStore(db);});
afterEach(async()=>{await db.delete();});
describe('IndexedDB foundation',()=>{
  it('initializes one row even with concurrent reads',async()=>{const values=await Promise.all([store.getSettings(),store.getSettings()]);expect(values).toEqual([DEFAULT_SETTINGS,DEFAULT_SETTINGS]);expect(await db.settings.count()).toBe(1);});
  it('persists settings and events after reopening the database',async()=>{const next={...DEFAULT_SETTINGS,maxConcurrentRuns:11};await store.saveSettings(next,log(1));db.close();await db.open();expect(await store.getSettings()).toEqual(next);expect(await store.recentLogs()).toEqual([log(1)]);});
  it('rolls back settings when the audit event cannot be committed',async()=>{await store.getSettings();await store.appendLog(log(1));await expect(store.saveSettings({...DEFAULT_SETTINGS,maxConcurrentRuns:88},log(1))).rejects.toThrow();expect(await store.getSettings()).toEqual(DEFAULT_SETTINGS);});
  it('retains the newest bounded set of events',async()=>{await db.logs.bulkAdd(Array.from({length:LOG_RETENTION},(_,i)=>log(i)));await store.appendLog(log(LOG_RETENTION));expect(await db.logs.count()).toBe(LOG_RETENTION);expect(await db.logs.get('0')).toBeUndefined();expect((await store.recentLogs())[0]?.id).toBe(String(LOG_RETENTION));});
});

describe('Execution checkpoints (schema v2)',()=>{
  it('retains shared Map identity across IndexedDB close/reopen and resumes logical runs',async()=>{
    const {DexieRunStore}=await import('../../src/persistence/database.ts');
    const {ExecutionScheduler}=await import('../../src/core/execution/scheduler.ts');
    const runStore=new DexieRunStore(db);let now=100;const options={now:()=>now,id:()=> 'run-1',maxConcurrentRuns:1,maxProbeTasks:1};
    const a=new ExecutionScheduler(runStore,options);await a.initialize();
    const workflow={schemaVersion:1,entryWorkflowId:'main',workflows:[{id:'main',name:'Main',revision:1,parameters:[],steps:[{id:'s',kind:'timing.delay',input:{durationMs:{kind:'literal',value:50}}},{id:'r',kind:'logic.return',input:{value:{kind:'literal',value:9}}}]}]};
    await a.start({workflow,args:{},config:{tabId:null,mode:{kind:'count',count:1},iterationDelayMs:0}});await a.tick();db.close();await db.open();now+=60;
    const b=new ExecutionScheduler(new DexieRunStore(db),options);await b.initialize(true);await b.tick();await b.tick();const row=await b.inspect('run-1');expect(row.status).toBe('completed');expect(row.engine.result).toBe(9);expect(row.engine.root.variables).toBe(row.engine.root.globals);
  });
  it('upgrades a version 1 database without losing settings',async()=>{
    const Dexie=(await import('dexie')).default;const name=`upgrade-${crypto.randomUUID()}`;const old=new Dexie(name);old.version(1).stores({settings:'key',logs:'id,at'});await old.table('settings').put({key:'workspace',value:{...DEFAULT_SETTINGS,maxConcurrentRuns:13}});old.close();const upgraded=new WorkspaceDatabase(name);try{expect((await new DexieFoundationStore(upgraded).getSettings()).maxConcurrentRuns).toBe(13);expect(await upgraded.runs.count()).toBe(0);}finally{await upgraded.delete();}
  });
});

describe('Recording drafts (schema v3)',()=>{
 it('upgrades a v2 database without losing settings and retains drafts across reopen',async()=>{
  const Dexie=(await import('dexie')).default;const {DexieRecordingStore}=await import('../../src/persistence/database.ts');const name=`recording-${crypto.randomUUID()}`;const old=new Dexie(name);old.version(2).stores({settings:'key',logs:'id,at',runs:'id,status,updatedAt'});await old.table('settings').put({key:'workspace',value:{...DEFAULT_SETTINGS,maxConcurrentRuns:17}});old.close();const upgraded=new WorkspaceDatabase(name);
  try{const recordings=new DexieRecordingStore(upgraded);await recordings.put({id:'draft1',tabId:1,origin:'https://example.test',mode:'smart',captureText:false,status:'stopped',createdAt:100,updatedAt:101,lastEventAt:null,lastKind:null,steps:[],omitted:0,token:'token',sequence:0,lastUrl:'https://example.test/'});upgraded.close();await upgraded.open();expect((await new DexieFoundationStore(upgraded).getSettings()).maxConcurrentRuns).toBe(17);expect((await recordings.list())[0]?.id).toBe('draft1');expect(await upgraded.runs.count()).toBe(0);}finally{await upgraded.delete();}
 });
});

describe('Workflow projects (schema v4)',()=>{
 it('upgrades v3, preserves recording rows and commits exactly one competing project update',async()=>{
  const Dexie=(await import('dexie')).default;const {DexieProjectStore}=await import('../../src/persistence/database.ts');const {newBundle}=await import('../../src/core/studio/editor.ts');const name=`studio-${crypto.randomUUID()}`;const old=new Dexie(name);old.version(3).stores({settings:'key',logs:'id,at',runs:'id,status,updatedAt',recordings:'id,status,updatedAt'});await old.table('settings').put({key:'workspace',value:{...DEFAULT_SETTINGS,maxConcurrentRuns:19}});await old.table('recordings').put({id:'draft1',status:'stopped',updatedAt:10});old.close();const upgraded=new WorkspaceDatabase(name);
  try{const store=new DexieProjectStore(upgraded);const input={id:'p',expectedVersion:0,bundle:newBundle('main')};await store.save(input,10);const results=await Promise.allSettled([store.save({...input,expectedVersion:1},11),store.save({...input,expectedVersion:1},12)]);expect(results.filter(x=>x.status==='fulfilled')).toHaveLength(1);expect(results.filter(x=>x.status==='rejected')).toHaveLength(1);upgraded.close();await upgraded.open();expect((await store.list())[0]?.version).toBe(2);expect((await new DexieFoundationStore(upgraded).getSettings()).maxConcurrentRuns).toBe(19);expect(await upgraded.recordings.count()).toBe(1);}finally{await upgraded.delete();}
 });
});

describe('Project assets and revisions (schema v5)',()=>{
 async function sample(){const {newBundle,createStep}=await import('../../src/core/studio/editor.ts');const bundle=newBundle('main');const w=bundle.workflows[0]!;const step=createStep('browser.smartClick','image',w,bundle);if(step.kind!=='browser.action'||!('query' in step.input))throw Error('Unexpected image action');step.input.query={origin:'https://test.example',template:{width:2,height:2,rgb:'AQIDBAUGBwgJCgsM'},similarity:95,scales:[1]};w.steps.push(step);return bundle;}
 it('deduplicates across projects and keeps prior revisions and assets after reopening',async()=>{const {DexieProjectStore}=await import('../../src/persistence/database.ts');const store=new DexieProjectStore(db),bundle=await sample();const a=await store.save({id:'a',expectedVersion:0,bundle},1);await store.save({id:'b',expectedVersion:0,bundle},2);expect(await db.assets.count()).toBe(1);const next=structuredClone(bundle);next.workflows[0]!.steps=[];await store.save({id:'a',expectedVersion:1,bundle:next},3);db.close();await db.open();expect((await store.history('a'))[0]).toEqual(a);expect(await db.assets.count()).toBe(1);await store.remove('b',1);expect(await db.assets.count()).toBe(1);await store.remove('a',2);expect(await db.assets.count()).toBe(0);});
 it('restores a batch atomically and rolls back if any project ID conflicts',async()=>{const {DexieProjectStore}=await import('../../src/persistence/database.ts');const store=new DexieProjectStore(db),bundle=await sample();await store.save({id:'existing',expectedVersion:0,bundle},1);await expect(store.restoreCopies([{id:'new',expectedVersion:0,bundle},{id:'existing',expectedVersion:0,bundle}],2)).rejects.toMatchObject({code:'PROJECT_CONFLICT'});expect((await store.list()).map(p=>p.id)).toEqual(['existing']);expect(await db.assets.count()).toBe(1);});
 it('upgrades v4 and keeps old inline projects readable, then normalizes on save',async()=>{const Dexie=(await import('dexie')).default;const {DexieProjectStore}=await import('../../src/persistence/database.ts');const name=`assets-${crypto.randomUUID()}`;const old=new Dexie(name);const bundle=await sample();old.version(4).stores({settings:'key',logs:'id,at',runs:'id,status,updatedAt',recordings:'id,status,updatedAt',projects:'id,updatedAt'});await old.table('projects').put({id:'old',version:1,updatedAt:10,bundle});old.close();const upgraded=new WorkspaceDatabase(name);try{const store=new DexieProjectStore(upgraded);expect((await store.list())[0]?.id).toBe('old');await store.save({id:'old',expectedVersion:1,bundle},11);expect(await upgraded.assets.count()).toBe(1);expect((await store.history('old'))[0]?.version).toBe(1);expect(await upgraded.revisions.count()).toBe(1);}finally{await upgraded.delete();}});
 it('retains the twenty most recent previous versions',async()=>{const {DexieProjectStore}=await import('../../src/persistence/database.ts');const store=new DexieProjectStore(db),bundle=await sample();for(let i=0;i<24;i++)await store.save({id:'p',expectedVersion:i,bundle},i+1);const revisions=await store.history('p');expect(revisions.length).toBe(20);expect(revisions[0]?.version).toBe(23);expect(revisions.at(-1)?.version).toBe(4);});
});

describe('Execution history cleanup (schema v5, no migration)',()=>{
 it('deletes only terminal runs and preserves unfinished records after reopen',async()=>{
  const {DexieRunStore}=await import('../../src/persistence/database.ts');const {ExecutionScheduler}=await import('../../src/core/execution/scheduler.ts');
  const runs=new DexieRunStore(db);let seq=0,now=100;const scheduler=new ExecutionScheduler(runs,{now:()=>now,id:()=>`run-${++seq}`,maxConcurrentRuns:2,maxProbeTasks:1});await scheduler.initialize();
  const workflow={schemaVersion:1,entryWorkflowId:'main',workflows:[{id:'main',name:'Main',revision:1,parameters:[],steps:[{id:'r',kind:'logic.return',input:{value:{kind:'literal',value:9}}}]}]};
  const config={tabId:null,mode:{kind:'count',count:1},iterationDelayMs:0};const done=await scheduler.start({workflow,args:{},config});await scheduler.tick();await scheduler.tick();const paused=await scheduler.start({workflow,args:{},config,startPaused:true});
  await expect(runs.removeTerminal([done.id,paused.id])).rejects.toMatchObject({code:'RUN_STATE'});expect(await db.runs.count()).toBe(2);now=200;expect(await scheduler.pruneHistory(now)).toBe(1);db.close();await db.open();expect((await runs.list()).map(r=>r.id)).toEqual([paused.id]);
 });
});
