import { fields, invalid, text } from '../workflow/data.ts';
// Bounded portable files, never local filesystem paths. Canonical base64 prevents ambiguous encodings.
export const MAX_FILE_BYTES=256*1024;
export interface PortableFile {kind:'file';name:string;base64:string}
export function fileName(raw:unknown):string {const s=text(raw,128);if(!/^[A-Za-z0-9][A-Za-z0-9._ -]*$/.test(s)||/[. ]$/.test(s)||/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(s))invalid();return s;}
export function parseFile(raw:unknown):PortableFile {const v=fields(raw,['kind','name','base64']);if(v.kind!=='file')invalid();const name=fileName(v.name),base64=text(v.base64,Math.ceil(MAX_FILE_BYTES/3)*4,true);if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64))invalid();const decoded=atob(base64);if(decoded.length>MAX_FILE_BYTES||btoa(decoded)!==base64)invalid();return {kind:'file',name,base64};}
export function encodeFile(name:string,bytes:Uint8Array):PortableFile {if(bytes.length>MAX_FILE_BYTES)invalid();let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return parseFile({kind:'file',name,base64:btoa(binary)});}
export function decodeFile(raw:unknown):{name:string;bytes:Uint8Array}{const f=parseFile(raw);return {name:f.name,bytes:Uint8Array.from(atob(f.base64),c=>c.charCodeAt(0))};}
// Static isolated-world function; no remote code, redirects, file paths or cross-origin fetch.
export async function pageFetchFile(url:string,name:string):Promise<PortableFile>{
 const target=new URL(url);if(target.origin!==location.origin||target.username||target.password||target.hash||!['https:','http:'].includes(target.protocol))throw Error('Invalid request');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{
 const response=await fetch(target.href,{method:'GET',credentials:'same-origin',redirect:'error',cache:'no-store',signal:controller.signal});if(!response.ok)throw Error('Download failed');
 const reader=response.body?.getReader();let binary='',size=0;if(reader){try{for(;;){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>262144){await reader.cancel();throw Error('File too large');}for(const b of r.value)binary+=String.fromCharCode(b);}}finally{reader.releaseLock();}}
 return {kind:'file',name,base64:btoa(binary)};
 }finally{clearTimeout(timer);}
}
