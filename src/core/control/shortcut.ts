import { AppError } from '../errors/app-error.ts';
import { fields, identifier, integer } from '../workflow/data.ts';
import { httpUrl } from '../browser/model.ts';
import type { Project } from '../studio/projects.ts';
import type { BrowserTab } from './model.ts';
export interface WorkflowShortcut {projectId:string;expectedVersion:number;origin:string}
export function parseShortcut(raw:unknown):WorkflowShortcut {const v=fields(raw,['projectId','expectedVersion','origin']);const u=new URL(httpUrl(v.origin));if(u.href!==`${u.origin}/`)throw new AppError('INVALID_REQUEST');return {projectId:identifier(v.projectId),expectedVersion:integer(v.expectedVersion,1),origin:u.origin};}
export function shortcutProject(p:Project):boolean{return p.bundle.workflows.find(w=>w.id===p.bundle.entryWorkflowId)?.parameters.length===0;}
export function resolveShortcut(raw:unknown,projects:Project[],tab:BrowserTab|null):Project{const config=parseShortcut(raw),project=projects.find(p=>p.id===config.projectId);if(!project||project.version!==config.expectedVersion)throw new AppError('PROJECT_CONFLICT');if(!shortcutProject(project))throw new AppError('INVALID_REQUEST');if(!tab?.eligible||!tab.active||tab.origin!==config.origin)throw new AppError('UNSUPPORTED_TARGET');return project;}
