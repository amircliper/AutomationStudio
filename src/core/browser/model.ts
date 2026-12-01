import { parseViewport, type ViewportPosition } from './viewport.ts';
import { fileName, parseFile, type PortableFile } from './files.ts';
import { parseOcrOrigin, parseOcrSearch } from '../vision/ocr.ts';
import { parseImageQuery, type ImageQuery } from '../vision/model.ts';
import { fields, list, oneOf, text, invalid, variableName, bool } from '../workflow/data.ts';
export interface Target { origin:string; css:string; alternatives:string[]; frames:string[]; shadow:string[]; text?:string }
export type BrowserRequest =
 | { operation:'readOcr'; origin:string; result:string }
 | { operation:'waitOcrText'; origin:string; needle:string; caseSensitive:boolean; minConfidence:number }
 | { operation:'checkOcrText'; origin:string; needle:string; caseSensitive:boolean; minConfidence:number; result:string }
 | { operation:'waitImage'|'waitImageAbsent'|'checkImage'|'smartClick'; query:ImageQuery }
 | { operation:'readText'|'readTable'; target:Target; result:string }
 | { operation:'readAttribute'; target:Target; attribute:string; result:string }
 | ({ operation:'scrollViewport' } & ViewportPosition)
 | { operation:'uploadFile'; target:Target; file:PortableFile|null }
 | { operation:'fetchFile'; url:string; name:string; result:string }
 | { operation:'http'; url:string; method:'GET'|'POST'; body:string; result:string }
 | { operation:'select'; target:Target; mode:'dom'; value:string }
 | { operation:'setChecked'; target:Target; mode:'dom'; checked:boolean }
 | { operation:'waitElement'; target:Target }
 | { operation:'waitUrl'; url:string }
 | { operation:'click'|'hover'; target:Target; mode:'dom'|'cdp' }
 | { operation:'type'; target:Target; mode:'dom'|'cdp'; text:string }
 | { operation:'typeFocused'; origin:string; text:string }
 | { operation:'scroll'; target:Target }
 | { operation:'navigate'; url:string };
export const isReadOnly=(r:BrowserRequest)=>r.operation==='readOcr'||r.operation==='waitOcrText'||r.operation==='checkOcrText'||r.operation==='readText'||r.operation==='readTable'||r.operation==='readAttribute'||r.operation==='waitElement'||r.operation==='waitUrl'||r.operation==='waitImage'||r.operation==='waitImageAbsent'||r.operation==='checkImage';
export const isImageRequest=(r:BrowserRequest):r is Extract<BrowserRequest,{query:ImageQuery}>=>'query' in r;
export function httpUrl(raw:unknown):string {const s=text(raw,4096);try{const u=new URL(s);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)invalid();return u.href;}catch{return invalid();}}
export function parseTarget(raw:unknown):Target {const v=fields(raw,['origin','css'],['frames','shadow','text','alternatives']);const origin=httpUrl(v.origin);if(new URL(origin).origin+'/'!==origin)invalid();return {origin:new URL(origin).origin,css:text(v.css,1024),alternatives:list(v.alternatives===undefined?[]:v.alternatives,8).map(x=>text(x,1024)),frames:list(v.frames===undefined?[]:v.frames,8).map(x=>text(x,1024)),shadow:list(v.shadow===undefined?[]:v.shadow,8).map(x=>text(x,1024)),...(v.text===undefined?{}:{text:text(v.text,1000,true)})};}
export function parseBrowserRequest(raw:unknown):BrowserRequest {const v=raw as Record<string,unknown>;switch(v?.operation){
 case 'readOcr':{fields(v,['operation','origin','result']);return {operation:'readOcr',origin:parseOcrOrigin(v.origin),result:variableName(v.result)};}
 case 'checkOcrText':{fields(v,['operation','origin','needle','caseSensitive','minConfidence','result']);return {operation:'checkOcrText',origin:parseOcrOrigin(v.origin),result:variableName(v.result),...parseOcrSearch({needle:v.needle,caseSensitive:v.caseSensitive,minConfidence:v.minConfidence})};}
 case 'waitOcrText':{fields(v,['operation','origin','needle','caseSensitive','minConfidence']);return {operation:'waitOcrText',origin:parseOcrOrigin(v.origin),...parseOcrSearch({needle:v.needle,caseSensitive:v.caseSensitive,minConfidence:v.minConfidence})};}
 case 'waitImage':case 'waitImageAbsent':case 'checkImage':case 'smartClick':{fields(v,['operation','query']);return {operation:v.operation,query:parseImageQuery(v.query)};}
 case 'readText':case 'readTable':case 'readAttribute':{const op=v.operation;fields(v,op==='readAttribute'?['operation','target','result','attribute']:['operation','target','result']);const target=parseTarget(v.target),result=variableName(v.result);if(op==='readAttribute'){const attribute=text(v.attribute,128);if(!/^(?:aria-[a-z0-9-]+|data-[a-z0-9-]+|title|alt|href|src|id|class|role)$/i.test(attribute))invalid();return {operation:op,target,result,attribute};}return {operation:op,target,result};}
 case 'scrollViewport':{fields(v,['operation','origin','x','y']);return {operation:'scrollViewport',...parseViewport({origin:v.origin,x:v.x,y:v.y})};}
 case 'uploadFile':{fields(v,['operation','target','file']);const target=parseTarget(v.target);if(target.frames.length)invalid();return {operation:'uploadFile',target,file:v.file===null?null:parseFile(v.file)};}
 case 'fetchFile':{fields(v,['operation','url','name','result']);const url=httpUrl(v.url);if(new URL(url).hash)invalid();return {operation:'fetchFile',url,name:fileName(v.name),result:variableName(v.result)};}
 case 'http':{fields(v,['operation','url','method','body','result']);const url=httpUrl(v.url),method=oneOf(v.method,['GET','POST']),body=text(v.body,100000,true);if(new URL(url).hash||(method==='GET'&&body))invalid();if(method==='POST'){try{JSON.parse(body);}catch{invalid();}}return {operation:'http',url,method,body,result:variableName(v.result)};}
 case 'select':{fields(v,['operation','target','mode','value']);return {operation:'select',target:parseTarget(v.target),mode:oneOf(v.mode,['dom']),value:text(v.value,10000,true)};}
 case 'setChecked':{fields(v,['operation','target','mode','checked']);return {operation:'setChecked',target:parseTarget(v.target),mode:oneOf(v.mode,['dom']),checked:bool(v.checked)};}
 case 'waitElement':case 'scroll':{fields(v,['operation','target']);return {operation:v.operation,target:parseTarget(v.target)};}
 case 'waitUrl':case 'navigate':{fields(v,['operation','url']);return {operation:v.operation,url:httpUrl(v.url)};}
 case 'typeFocused':{fields(v,['operation','origin','text']);const origin=httpUrl(v.origin);if(new URL(origin).origin+'/'!==origin)invalid();const value=text(v.text,1000,true);if(value.length===0||/[\u0000-\u0009\u000b-\u001f\u007f]/.test(value))invalid();return {operation:'typeFocused',origin:new URL(origin).origin,text:value};}
 case 'click':case 'hover':case 'type':{const op=v.operation;fields(v,op==='type'?['operation','target','text']:['operation','target'],['mode']);const target=parseTarget(v.target),mode=oneOf(v.mode===undefined?'dom':v.mode,['dom','cdp']);if(mode==='cdp'&&target.frames.length)invalid();return op==='type'?{operation:op,target,mode,text:text(v.text,10000,true)}:{operation:op,target,mode};}
 default:return invalid();}}
export interface BrowserDispatch {runId:string;tabId:number;request:BrowserRequest;signal:AbortSignal;captureFailure?:boolean}
export interface BrowserAdapter {execute(dispatch:BrowserDispatch):Promise<boolean|{value:import('../workflow/model.ts').Value}>}
