import { AppError } from '../errors/app-error.ts';
import { fields, integer, identifier, list, text, unique } from '../workflow/data.ts';
import type { WorkflowBundle } from '../workflow/model.ts';
import { parseWorkflowBundle } from '../workflow/validation.ts';
export interface ProjectMetadata {folder:string;tags:string[]}
export interface Project {metadata?:ProjectMetadata;id:string;version:number;updatedAt:number;bundle:WorkflowBundle}
export interface ProjectSave {metadata?:ProjectMetadata;id:string;expectedVersion:number;bundle:WorkflowBundle}
export interface ProjectStore {list():Promise<Project[]>;save(input:ProjectSave,now:number):Promise<Project>;history?(id:string):Promise<Project[]>;restoreCopies?(inputs:ProjectSave[],now:number):Promise<Project[]>;remove?(id:string,expectedVersion:number):Promise<void>}
export function parseMetadata(raw:unknown):ProjectMetadata{const v=fields(raw,['folder','tags']);const folder=text(v.folder,200,true).trim();const tags=list(v.tags,20).map(x=>text(x,40).trim());if(tags.some(x=>!x||x.includes(',')))throw new AppError('INVALID_WORKFLOW');unique(tags.map(x=>x.toLowerCase()));return {folder,tags};}
export const MAX_BACKUP_PAYLOAD=12_000_000;
export function parseCopies(raw:unknown):ProjectSave[]{const copies=list(raw,100).map(parseProjectSave);if(!copies.length||copies.some(x=>x.expectedVersion!==0))throw new AppError('INVALID_REQUEST');unique(copies.map(x=>x.id));if(JSON.stringify(copies).length>MAX_BACKUP_PAYLOAD)throw new AppError('INVALID_PROJECT_PACKAGE');return copies;}
export function parseProjectId(raw:unknown):{id:string}{return {id:identifier(fields(raw,['id']).id)};}
export function parseRemove(raw:unknown):{id:string;expectedVersion:number}{const v=fields(raw,['id','expectedVersion']);return {id:identifier(v.id),expectedVersion:integer(v.expectedVersion,1)};}
export function parseProjectSave(raw:unknown):ProjectSave{const v=fields(raw,['id','expectedVersion','bundle'],['metadata']);return {...(v.metadata===undefined?{}:{metadata:parseMetadata(v.metadata)}),id:identifier(v.id),expectedVersion:integer(v.expectedVersion),bundle:parseWorkflowBundle(v.bundle)};}
export function decodeProject(raw:unknown):Project{const v=fields(raw,['id','version','updatedAt','bundle'],['metadata']);return {...(v.metadata===undefined?{}:{metadata:parseMetadata(v.metadata)}),id:identifier(v.id),version:integer(v.version,1),updatedAt:integer(v.updatedAt),bundle:parseWorkflowBundle(v.bundle)};}
export function decodeProjects(raw:unknown):Project[]{return list(raw).map(decodeProject);}
export function nextProject(input:ProjectSave,current:Project|undefined,now:number):Project{const v=parseProjectSave(input);if((current?.version??0)!==v.expectedVersion)throw new AppError('PROJECT_CONFLICT');const bundle=structuredClone(v.bundle);for(const w of bundle.workflows){const prev=current?.bundle.workflows.find(p=>p.id===w.id);w.revision=Math.max(w.revision,prev?prev.revision+1:1);}const metadata=v.metadata??current?.metadata;return {...(metadata?{metadata}:{}),id:v.id,version:v.expectedVersion+1,updatedAt:now,bundle};}
