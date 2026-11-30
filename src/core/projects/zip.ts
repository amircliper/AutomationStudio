// A deliberately small ZIP STORE-only codec. No compression, ZIP64, encryption, or paths from user input.
import { AppError } from '../errors/app-error.ts';
const fail=():never=>{throw new AppError('INVALID_PROJECT_PACKAGE');};
export const MAX_ARCHIVE=32*1024*1024;
const MAX_ENTRIES=2000,enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const names=/^(manifest\.json|projects\/[0-9]{1,3}\.json|assets\/[a-f0-9]{64}\.json)$/;
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export function crc32(bytes:Uint8Array):number{let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]!^(c>>>8);return (c^0xffffffff)>>>0;}
export function writeZip(entries:ReadonlyMap<string,Uint8Array>):Uint8Array{return writeStored(entries,names);}
export function writeWorkbookZip(entries:ReadonlyMap<string,Uint8Array>):Uint8Array{return writeStored(entries,/^(?:\[Content_Types\]\.xml|_rels\/\.rels|xl\/workbook\.xml|xl\/_rels\/workbook\.xml\.rels|xl\/worksheets\/sheet1\.xml)$/);}
function writeStored(entries:ReadonlyMap<string,Uint8Array>,allowed:RegExp):Uint8Array{
 if(!entries.size||entries.size>MAX_ENTRIES)fail();let size=22;for(const [name,b] of entries){if(!allowed.test(name))fail();size+=76+2*name.length+b.length;}if(size>MAX_ARCHIVE)fail();
 const out=new Uint8Array(size),d=new DataView(out.buffer);let p=0;const central:{name:Uint8Array;b:Uint8Array;crc:number;offset:number}[]=[];
 const u16=(o:number,n:number)=>d.setUint16(o,n,true),u32=(o:number,n:number)=>d.setUint32(o,n,true);
 for(const [name,b] of entries){const n=enc.encode(name),crc=crc32(b);central.push({name:n,b,crc,offset:p});u32(p,0x04034b50);u16(p+4,20);u16(p+12,33);u32(p+14,crc);u32(p+18,b.length);u32(p+22,b.length);u16(p+26,n.length);out.set(n,p+30);out.set(b,p+30+n.length);p+=30+n.length+b.length;}
 const start=p;for(const c of central){u32(p,0x02014b50);u16(p+4,20);u16(p+6,20);u16(p+14,33);u32(p+16,c.crc);u32(p+20,c.b.length);u32(p+24,c.b.length);u16(p+28,c.name.length);u32(p+42,c.offset);out.set(c.name,p+46);p+=46+c.name.length;}
 u32(p,0x06054b50);u16(p+8,central.length);u16(p+10,central.length);u32(p+12,p-start);u32(p+16,start);return out;
}
export function readZip(bytes:Uint8Array):Map<string,Uint8Array>{try{
 if(bytes.length<22||bytes.length>MAX_ARCHIVE)fail();const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=(p:number)=>d.getUint16(p,true),u32=(p:number)=>d.getUint32(p,true),end=bytes.length-22;
 if(u32(end)!==0x06054b50||u16(end+4)||u16(end+6)||u16(end+20))fail();const count=u16(end+10),start=u32(end+16);if(!count||count>MAX_ENTRIES||u16(end+8)!==count||start+u32(end+12)!==end)fail();
 const result=new Map<string,Uint8Array>();let p=start,local=0;for(let i=0;i<count;i++){
 if(p+46>end||u32(p)!==0x02014b50||u16(p+8)||u16(p+10)||u16(p+30)||u16(p+32)||u16(p+34)||u32(p+42)!==local)fail();const len=u32(p+24),nl=u16(p+28),crc=u32(p+16);if(u32(p+20)!==len||p+46+nl>end||local+30+nl+len>start)fail();const name=dec.decode(bytes.subarray(p+46,p+46+nl));if(!names.test(name)||result.has(name))fail();
 if(u32(local)!==0x04034b50||u16(local+6)||u16(local+8)||u16(local+28)||u16(local+26)!==nl||u32(local+14)!==crc||u32(local+18)!==len||u32(local+22)!==len||dec.decode(bytes.subarray(local+30,local+30+nl))!==name)fail();
 const data=bytes.slice(local+30+nl,local+30+nl+len);if(crc32(data)!==crc)fail();result.set(name,data);local+=30+nl+len;p+=46+nl;}
 if(p!==end||local!==start)fail();return result;
 }catch{return fail();}}
