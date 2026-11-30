import { packBundle, unpackBundle, type Asset, type PackedBundle } from '../core/projects/assets.ts';
import { AppError } from '../core/errors/app-error.ts';
import { parseCopies, parseProjectSave } from '../core/studio/projects.ts';
import { nextProject, type Project, type ProjectStore, type ProjectSave } from '../core/studio/projects.ts';
import type { RecordingDraft, RecordingStore } from '../core/recording/model.ts';
import { terminal, type RunRecord, type RunStore } from '../core/execution/model.ts';
import Dexie, { type Table } from 'dexie';
import { DEFAULT_SETTINGS, parseSettings, type Settings } from '../core/settings/settings.ts';
import { LOG_RETENTION, type LogEntry } from '../core/logging/log.ts';
import type { FoundationStore } from './contracts.ts';
type ProjectRow = Project | (Omit<Project,'bundle'> & {packed:PackedBundle});
type RevisionRow = {id:string;projectId:string;row:ProjectRow;version:number};
interface SettingsRow { key: 'workspace'; value: Settings }
export class WorkspaceDatabase extends Dexie {
  settings!: Table<SettingsRow, string>;
  logs!: Table<LogEntry, string>;
  runs!: Table<RunRecord, string>;
  recordings!: Table<RecordingDraft, string>;
  projects!: Table<ProjectRow, string>;
  assets!: Table<Asset,string>;
  revisions!: Table<RevisionRow,string>;
  constructor(name = 'automation-studio') {
    super(name);
    this.version(1).stores({settings:'key',logs:'id,at'});
    this.version(2).stores({settings:'key',logs:'id,at',runs:'id,status,updatedAt'});
    this.version(3).stores({settings:'key',logs:'id,at',runs:'id,status,updatedAt',recordings:'id,status,updatedAt'});
    this.version(4).stores({settings:'key',logs:'id,at',runs:'id,status,updatedAt',recordings:'id,status,updatedAt',projects:'id,updatedAt'});
    this.version(5).stores({assets:'id',revisions:'id,projectId,version'});
  }
}
export class DexieFoundationStore implements FoundationStore {
  constructor(private readonly db: WorkspaceDatabase) {}
  async getSettings(): Promise<Settings> {
    return this.db.transaction('rw',this.db.settings,async()=>{
      const row=await this.db.settings.get('workspace');
      if (row) return parseSettings(row.value);
      const value={...DEFAULT_SETTINGS};
      await this.db.settings.add({key:'workspace',value});
      return value;
    });
  }
  private async appendAndTrim(event: LogEntry): Promise<void> {
    await this.db.logs.add(event);
    const excess=(await this.db.logs.count())-LOG_RETENTION;
    if(excess>0) { const ids=await this.db.logs.orderBy('at').limit(excess).primaryKeys(); await this.db.logs.bulkDelete(ids); }
  }
  async saveSettings(settings: Settings,event: LogEntry): Promise<void> {
    const value=parseSettings(settings);
    await this.db.transaction('rw',this.db.settings,this.db.logs,async()=>{
      await this.db.settings.put({key:'workspace',value}); await this.appendAndTrim(event);
    });
  }
  async appendLog(event: LogEntry): Promise<void> {
    await this.db.transaction('rw',this.db.logs,()=>this.appendAndTrim(event));
  }
  async recentLogs(): Promise<LogEntry[]> { return this.db.logs.orderBy('at').reverse().limit(50).toArray(); }
}

export class DexieRunStore implements RunStore {
  constructor(private readonly db: WorkspaceDatabase) {}
  async list():Promise<RunRecord[]> { return this.db.runs.toArray(); }
  async put(run:RunRecord):Promise<void> { await this.db.transaction('rw',this.db.runs,async()=>{await this.db.runs.put(run);}); }
  async removeTerminal(ids:string[]):Promise<void>{await this.db.transaction('rw',this.db.runs,async()=>{const rows=await this.db.runs.bulkGet(ids);if(rows.some(r=>!r||!terminal(r.status)||r.error?.code==='OUTCOME_UNKNOWN'))throw new AppError('RUN_STATE');await this.db.runs.bulkDelete(ids);});}
}

export class DexieRecordingStore implements RecordingStore {
 constructor(private readonly db: WorkspaceDatabase){}
 async list(){return this.db.recordings.toArray();}
 async put(draft:RecordingDraft){await this.db.transaction('rw',this.db.recordings,async()=>{await this.db.recordings.put(draft);});}
}

export class DexieProjectStore implements ProjectStore {
 constructor(private readonly db:WorkspaceDatabase){}
 private async hydrate(row:ProjectRow):Promise<Project>{if('bundle' in row)return row;const {packed,...rest}=row;const ids=[...new Set(Object.values(packed.refs))];const assets=await this.db.assets.bulkGet(ids);return {...rest,bundle:unpackBundle(packed,new Map(assets.flatMap(a=>a?[[a.id,a.template] as const]:[])))};}
 private async commit(input:ProjectSave,prepared:Awaited<ReturnType<typeof packBundle>>,now:number):Promise<Project>{
  const previous=await this.db.projects.get(input.id),current=previous?await this.hydrate(previous):undefined;const project=nextProject(input,current,now);
  for(const a of prepared.assets){const existing=await this.db.assets.get(a.id);if(existing&&(existing.template.rgb!==a.template.rgb||existing.template.width!==a.template.width||existing.template.height!==a.template.height))throw new AppError('STORAGE_UNAVAILABLE');if(!existing)await this.db.assets.add(a);}
  const {bundle,...rest}=project;for(const w of prepared.packed.bundle.workflows)w.revision=bundle.workflows.find(x=>x.id===w.id)!.revision;
  const row:ProjectRow={...rest,packed:prepared.packed};
  if(previous){await this.db.revisions.put({id:`${input.id}/${previous.version}`,projectId:input.id,version:previous.version,row:previous});const old=(await this.db.revisions.where('projectId').equals(input.id).toArray()).sort((a,b)=>b.version-a.version).slice(20);await this.db.revisions.bulkDelete(old.map(x=>x.id));}
  await this.db.projects.put(row);return project;
 }
 private async collect(){const used=new Set<string>();const add=(r:ProjectRow)=>{if('packed' in r)for(const id of Object.values(r.packed.refs))used.add(id);};for(const r of await this.db.projects.toArray())add(r);for(const r of await this.db.revisions.toArray())add(r.row);const keys=await this.db.assets.toCollection().primaryKeys();await this.db.assets.bulkDelete(keys.filter(x=>!used.has(x)));}
 async list(){return this.db.transaction('r',this.db.projects,this.db.assets,async()=>Promise.all((await this.db.projects.orderBy('updatedAt').reverse().toArray()).map(r=>this.hydrate(r))));}
 async history(id:string){return this.db.transaction('r',this.db.revisions,this.db.assets,async()=>Promise.all((await this.db.revisions.where('projectId').equals(id).toArray()).sort((a,b)=>b.version-a.version).map(r=>this.hydrate(r.row))));}
 async save(raw:ProjectSave,now:number){const input=parseProjectSave(raw),prepared=await packBundle(input.bundle);return this.db.transaction('rw',this.db.projects,this.db.assets,this.db.revisions,async()=>{const result=await this.commit(input,prepared,now);await this.collect();return result;});}
 async restoreCopies(raw:ProjectSave[],now:number){const inputs=parseCopies(raw),prepared=await Promise.all(inputs.map(i=>packBundle(i.bundle)));return this.db.transaction('rw',this.db.projects,this.db.assets,this.db.revisions,async()=>{const result:Project[]=[];for(let i=0;i<inputs.length;i++)result.push(await this.commit(inputs[i]!,prepared[i]!,now));return result;});}
 async remove(id:string,expectedVersion:number){await this.db.transaction('rw',this.db.projects,this.db.assets,this.db.revisions,async()=>{const row=await this.db.projects.get(id);if(!row||row.version!==expectedVersion)throw new AppError('PROJECT_CONFLICT');await this.db.projects.delete(id);await this.db.revisions.where('projectId').equals(id).delete();await this.collect();});}
}
