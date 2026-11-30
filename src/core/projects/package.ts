import { AppError } from '../errors/app-error.ts';
import { fields, integer, list, oneOf, unique } from '../workflow/data.ts';
import { parseMetadata, MAX_BACKUP_PAYLOAD, type ProjectMetadata } from '../studio/projects.ts';
import type { WorkflowBundle } from '../workflow/model.ts';
import { assetId, packBundle, parseAsset, parseAssetId, unpackBundle } from './assets.ts';
import type { ImageTemplate } from '../vision/model.ts';
import { readZip, writeZip, MAX_ARCHIVE } from './zip.ts';
export { MAX_ARCHIVE };
export type PortableProject={bundle:WorkflowBundle;metadata?:ProjectMetadata};
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
export async function exportPackage(projects:PortableProject[],kind:'flow'|'backup'):Promise<Uint8Array>{
 if(!projects.length||projects.length>100||kind==='flow'&&projects.length!==1)throw new AppError('INVALID_PROJECT_PACKAGE');const entries=new Map<string,Uint8Array>(),assetIds=new Set<string>();let total=0,expanded=0;
 function put(name:string,value:unknown){const b=enc.encode(JSON.stringify(value));total+=b.length;if(total>MAX_ARCHIVE)throw new AppError('INVALID_PROJECT_PACKAGE');entries.set(name,b);}
 for(let i=0;i<projects.length;i++){const p=projects[i]!,{packed,assets}=await packBundle(p.bundle);expanded+=JSON.stringify(p.bundle).length;if(expanded>MAX_BACKUP_PAYLOAD-100_000)throw new AppError('INVALID_PROJECT_PACKAGE');put(`projects/${i}.json`,{packed,metadata:parseMetadata(p.metadata??{folder:'',tags:[]})});for(const a of assets)if(!assetIds.has(a.id)){assetIds.add(a.id);put(`assets/${a.id}.json`,a);}}
 put('manifest.json',{format:'automation-studio',version:1,kind,count:projects.length,assets:[...assetIds]});return writeZip(entries);
}
export async function importPackage(bytes:Uint8Array):Promise<{kind:'flow'|'backup';projects:PortableProject[]}>{try{
 const entries=readZip(bytes);function get(name:string):unknown{const b=entries.get(name);if(!b)throw new AppError('INVALID_PROJECT_PACKAGE');entries.delete(name);return JSON.parse(dec.decode(b));}
 const m=fields(get('manifest.json'),['format','version','kind','count','assets']);if(m.format!=='automation-studio'||m.version!==1)throw new AppError('INVALID_PROJECT_PACKAGE');const kind=oneOf(m.kind,['flow','backup']),count=integer(m.count,1),ids=list(m.assets,1900).map(parseAssetId);unique(ids);if(count>100||kind==='flow'&&count!==1)throw new AppError('INVALID_PROJECT_PACKAGE');
 const assets=new Map<string,ImageTemplate>();for(const id of ids){const a=parseAsset(get(`assets/${id}.json`));if(a.id!==id||await assetId(a.template)!==id)throw new AppError('INVALID_PROJECT_PACKAGE');assets.set(id,a.template);}
 const projects:PortableProject[]=[];const used=new Set<string>();let expanded=0;for(let i=0;i<count;i++){const p=fields(get(`projects/${i}.json`),['packed','metadata']);const bundle=unpackBundle(p.packed,assets);expanded+=JSON.stringify(bundle).length;if(expanded>MAX_BACKUP_PAYLOAD-100_000)throw new AppError('INVALID_PROJECT_PACKAGE');const packed=await packBundle(bundle);for(const a of packed.assets)used.add(a.id);projects.push({bundle,metadata:parseMetadata(p.metadata)});}
 if(entries.size||used.size!==assets.size)throw new AppError('INVALID_PROJECT_PACKAGE');return {kind,projects};
 }catch{throw new AppError('INVALID_PROJECT_PACKAGE');}}
