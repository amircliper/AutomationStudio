import { fields, integer, identifier } from '../workflow/data.ts';
import { AppError } from '../errors/app-error.ts';
// One bounded, local JPEG per run; deliberately excluded from summaries and timeline exports.
export const MAX_FAILURE_IMAGE=350_000;
export interface FailureImage { jpeg:string; at:number; stepId:string }
export function validJpeg(v:unknown):v is string {
 if(typeof v!=='string'||v.length>MAX_FAILURE_IMAGE||v.length<8||v.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(v))return false;
 try { const bytes=atob(v);return bytes.charCodeAt(0)===255&&bytes.charCodeAt(1)===216&&bytes.charCodeAt(2)===255&&bytes.charCodeAt(bytes.length-2)===255&&bytes.charCodeAt(bytes.length-1)===217; }catch{return false;}
}
const images=new WeakMap<object,string>();
export function attachFailureImage(error:object,jpeg:unknown){if(validJpeg(jpeg))images.set(error,jpeg);}
export function readFailureImage(error:unknown):string|undefined{return error&&typeof error==='object'?images.get(error):undefined;}
export function decodeFailureImage(raw:unknown):FailureImage|null {if(raw===null)return null;const v=fields(raw,['jpeg','at','stepId']);if(!validJpeg(v.jpeg))throw new AppError('MESSAGE_UNAVAILABLE');return {jpeg:v.jpeg,at:integer(v.at),stepId:identifier(v.stepId)};}
