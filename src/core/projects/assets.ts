import { branches } from '../studio/editor.ts';
import { parseWorkflowBundle } from '../workflow/validation.ts';
import { copyValue, fields, identifier, list, text, invalid } from '../workflow/data.ts';
import { parseTemplate, type ImageTemplate } from '../vision/model.ts';
import type { Step, WorkflowBundle } from '../workflow/model.ts';
import { AppError } from '../errors/app-error.ts';
export interface Asset { id:string; template:ImageTemplate }
export interface PackedBundle { bundle:WorkflowBundle; refs:Record<string,string> }
export interface AssetUsage extends Asset { uses:number; projects:string[] }
export function imageSteps(bundle:WorkflowBundle, visit:(stepId:string,query:{template:ImageTemplate})=>void):void {
 function walk(steps:Step[]){for(const s of steps){if(s.kind==='vision.if')visit(s.id,s.input.query);else if(s.kind==='browser.action'&&'query' in s.input)visit(s.id,s.input.query);for(const b of branches(s))walk(b.steps);}}
 for(const w of bundle.workflows){walk(w.steps);for(const f of w.functions)walk(f.steps);if(w.onError.mode==='branch')walk(w.onError.steps);}
}
export async function assetId(template:ImageTemplate):Promise<string>{const t=parseTemplate(template);const bytes=new TextEncoder().encode(`${t.width}x${t.height}:${t.rgb}`);const digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');}
export function parseAssetId(raw:unknown):string{const id=text(raw,64);if(!/^[a-f0-9]{64}$/.test(id))invalid();return id;}
export function parseAsset(raw:unknown):Asset{const v=fields(raw,['id','template']);return {id:parseAssetId(v.id),template:parseTemplate(v.template)};}
export async function packBundle(raw:unknown):Promise<{packed:PackedBundle;assets:Asset[]}>{
 const bundle=parseWorkflowBundle(raw),refs:Record<string,string>=Object.create(null),assets=new Map<string,Asset>(),pending:{id:string;query:{template:ImageTemplate}}[]=[];
 imageSteps(bundle,(id,query)=>pending.push({id,query}));const known=new Map<string,string>();
 for(const {id,query} of pending){const template=query.template,key=`${template.width}x${template.height}:${template.rgb}`;let hash=known.get(key);if(!hash){hash=await assetId(template);known.set(key,hash);assets.set(hash,{id:hash,template});}refs[id]=hash;query.template={...template,rgb:''};}
 return {packed:{bundle,refs},assets:[...assets.values()]};
}
export function unpackBundle(raw:unknown,assets:ReadonlyMap<string,ImageTemplate>):WorkflowBundle{
 try{const p=fields(copyValue(raw),['bundle','refs']),refs=fieldsOfRefs(p.refs),seen=new Set<string>();const bundle=p.bundle as WorkflowBundle;let hydratedChars=0;
 imageSteps(bundle,(id,q)=>{if(seen.has(id)||!Object.hasOwn(refs,id)||q.template.rgb!=='')invalid();const t=assets.get(refs[id]!);if(!t||t.width!==q.template.width||t.height!==q.template.height)invalid();hydratedChars+=t.rgb.length;if(hydratedChars>2_000_000)invalid();q.template=parseTemplate(t);seen.add(id);});
 if(seen.size!==Object.keys(refs).length)invalid();return parseWorkflowBundle(bundle);
 }catch{throw new AppError('INVALID_PROJECT_PACKAGE');}
}
function fieldsOfRefs(raw:unknown):Record<string,string>{if(!raw||typeof raw!=='object'||Array.isArray(raw))return invalid();const result:Record<string,string>=Object.create(null);for(const [k,v] of Object.entries(raw)){result[identifier(k)]=parseAssetId(v);}return result;}
export function decodeAssets(raw:unknown):Asset[]{return list(raw,10000).map(parseAsset);}
export async function inventory(projects:{id:string;bundle:WorkflowBundle}[]):Promise<AssetUsage[]>{const result=new Map<string,AssetUsage>();for(const p of projects){const {packed,assets}=await packBundle(p.bundle);const counts=new Map<string,number>();for(const id of Object.values(packed.refs))counts.set(id,(counts.get(id)??0)+1);for(const a of assets){const count=counts.get(a.id)??0;const prev=result.get(a.id);if(prev){prev.uses+=count;prev.projects.push(p.id);}else result.set(a.id,{...a,uses:count,projects:[p.id]});}}return [...result.values()];}
