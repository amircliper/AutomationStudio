import { fields, invalid, text, bool } from '../workflow/data.ts';
import { AppError } from '../errors/app-error.ts';
export const MAX_OCR_TEXT=100_000;
export interface OcrResult { text:string; confidence:number }
export function parseOcrOrigin(raw:unknown):string {const s=text(raw,4096);try{const u=new URL(s);if(!['http:','https:'].includes(u.protocol)||u.origin!==s)invalid();return s;}catch{return invalid();}}
export function parseOcrResult(raw:unknown):OcrResult {try{const v=fields(raw,['text','confidence']);if(typeof v.confidence!=='number'||!Number.isFinite(v.confidence)||v.confidence<0||v.confidence>100)invalid();return {text:text(v.text,MAX_OCR_TEXT,true),confidence:v.confidence};}catch{throw new AppError('OCR_UNAVAILABLE');}}
export function parseOcrSearch(raw:unknown){const v=fields(raw,['needle','caseSensitive','minConfidence']);if(typeof v.minConfidence!=='number'||!Number.isFinite(v.minConfidence)||v.minConfidence<0||v.minConfidence>100)invalid();return {needle:text(v.needle,1000),caseSensitive:bool(v.caseSensitive),minConfidence:v.minConfidence};}
export function containsOcrText(result:OcrResult,search:ReturnType<typeof parseOcrSearch>):boolean {if(result.confidence<search.minConfidence)return false;const normalize=(s:string)=>{const t=s.normalize('NFKC').replace(/\s+/gu,' ').trim();return search.caseSensitive?t:t.toLowerCase();};const needle=normalize(search.needle);return needle.length>0&&normalize(result.text).includes(needle);}
