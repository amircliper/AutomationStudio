import { fields, integer, invalid, list, text } from '../workflow/data.ts';
export interface ImageTemplate { width:number; height:number; rgb:string }
export interface SearchRegion { x:number; y:number; width:number; height:number }
export interface ImageQuery { origin:string; template:ImageTemplate; similarity:number; scales:number[]; region?:SearchRegion }
export const MAX_TEMPLATE=192;
export function parseTemplate(raw:unknown):ImageTemplate {
 const v=fields(raw,['width','height','rgb']);const width=integer(v.width,2),height=integer(v.height,2);if(width>MAX_TEMPLATE||height>MAX_TEMPLATE)invalid();
 const rgb=text(v.rgb,Math.ceil(width*height*3/3)*4);if(rgb.length!==width*height*4||!/^[A-Za-z0-9+/]+$/.test(rgb))invalid();
 return {width,height,rgb};
}
function number(v:unknown,min:number,max:number):number{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)return invalid();return v;}
export function parseImageQuery(raw:unknown):ImageQuery {
 const v=fields(raw,['origin','template','similarity','scales'],['region']);let url:URL;try{url=new URL(text(v.origin,4096));}catch{return invalid();}if(!['http:','https:'].includes(url.protocol)||url.origin!==v.origin)invalid();
 const scales=list(v.scales,5).map(x=>number(x,0.5,2));if(!scales.length||new Set(scales).size!==scales.length)invalid();
 let region:SearchRegion|undefined;if(v.region!==undefined){const r=fields(v.region,['x','y','width','height']);region={x:number(r.x,0,1),y:number(r.y,0,1),width:number(r.width,0.001,1),height:number(r.height,0.001,1)};if(region.x+region.width>1.000000001||region.y+region.height>1.000000001)invalid();}
 return {origin:url.origin,template:parseTemplate(v.template),similarity:number(v.similarity,50,100),scales,...(region?{region}:{})};
}
export const defaultImageQuery=():ImageQuery=>({origin:'https://example.invalid',template:{width:2,height:2,rgb:''},similarity:95,scales:[1]});
