import { AppError } from '../errors/app-error.ts';
import type { Value } from '../workflow/model.ts';
const fail=():never=>{throw new AppError('EXPRESSION_RANGE');};
export const dataText=(v:Value):string=>{if(typeof v!=='string')throw new AppError('EXPRESSION_TYPE');return v;};
// RFC-style quoted cells, CRLF/LF, BOM, embedded newlines; no implicit type coercion.
export function parseCsv(value:string):string[][]{
 const s=value.replace(/^\uFEFF/,'');if(s.length>1_000_000)fail();if(!s)return [];
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false,closed=false,started=false,cells=0;
 function push(){if(++cells>40_000||row.length>=256)fail();row.push(cell);cell='';closed=false;started=false;}
 function line(){push();rows.push(row);row=[];if(rows.length>10_000)fail();}
 for(let i=0;i<s.length;i++){const c=s[i]!;if(quoted){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
  if(c===','){push();continue;}if(c==='\r'||c==='\n'){if(c==='\r'&&s[i+1]==='\n')i++;line();continue;}
  if(closed)fail();if(c==='"'){if(started)fail();quoted=true;started=true;}else{cell+=c;started=true;}}
 if(quoted)fail();if(started||closed||row.length||!/[\r\n]$/.test(s))line();return rows;
}
export function formatCsv(value:Value):string{
 if(!Array.isArray(value)||value.length>10_000)fail();let size=0,cells=0;const rows:string[]=[];
 for(const row of value as Value[]){if(!Array.isArray(row)||row.length>256)fail();const items:string[]=[];for(const x of row as Value[]){if(++cells>40_000)fail();if(x!==null&&typeof x==='object')fail();let s=x===null?'':String(x);
  // Prevent spreadsheet formula interpretation of untrusted text, including leading whitespace.
  if(typeof x==='string'&&(/^[\s\uFEFF]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s)))s="'"+s;
  s='"'+s.replace(/"/g,'""')+'"';size+=s.length+1;if(size>1_000_000)fail();items.push(s);}rows.push(items.join(','));}return rows.join('\r\n');
}
export function isoDate(v:Value):string{if(typeof v!=='number'||!Number.isSafeInteger(v))fail();const d=new Date(v as number);if(!Number.isFinite(d.getTime()))fail();return d.toISOString();}
