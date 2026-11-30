import { AppError } from '../errors/app-error.ts';
import type { ImageQuery } from './model.ts';
export interface Raster {width:number;height:number;rgba:Uint8ClampedArray}
export interface Match {x:number;y:number;width:number;height:number;score:number}
export type MatchResult={status:'missing'}|{status:'ambiguous'}|{status:'found';match:Match};
const MAX_PIXELS=8_500_000, MAX_WORK=160_000_000;
// Exact RGB mean absolute error on each discrete scale. Integral tile sums provide
// a mathematical lower bound on the error; unlike heuristic subsampling this cannot
// discard a qualifying candidate. Budget exhaustion is an error, never absence.
export async function matchImage(image:Raster,query:ImageQuery,signal?:AbortSignal,yieldControl:()=>Promise<void>=()=>Promise.resolve()):Promise<MatchResult>{
 const {width:W,height:H,rgba}=image;if(!Number.isSafeInteger(W)||!Number.isSafeInteger(H)||W<1||H<1||W*H>MAX_PIXELS||rgba.length!==W*H*4)throw new AppError('VISION_LIMIT');
 const t=query.template,raw=Uint8Array.from(atob(t.rgb),x=>x.charCodeAt(0));let work=0,best:Match|undefined,anchor:Match|undefined;
 const limit=(1-query.similarity/100)*765;const r=query.region??{x:0,y:0,width:1,height:1};const left=Math.floor(r.x*W),top=Math.floor(r.y*H),right=Math.min(W,Math.floor((r.x+r.width)*W)),bottom=Math.min(H,Math.floor((r.y+r.height)*H));
 const same=(a:Match,b:Match)=>Math.abs(a.x+a.width/2-b.x-b.width/2)<Math.min(a.width,b.width)*0.5&&Math.abs(a.y+a.height/2-b.y-b.height/2)<Math.min(a.height,b.height)*0.5;
 const check=()=>{if(signal?.aborted)throw new AppError('RUN_STATE');if(work>MAX_WORK)throw new AppError('VISION_LIMIT');};
 const stride=right-left+1,rows=bottom-top+1,integral=new Float64Array(stride*rows);
 for(let y=1;y<rows;y++){check();if(y%32===0)await yieldControl();let sum=0;for(let x=1;x<stride;x++){const i=((top+y-1)*W+left+x-1)*4;sum+=rgba[i]!+rgba[i+1]!+rgba[i+2]!;integral[y*stride+x]=integral[(y-1)*stride+x]!+sum;work++;}}
 function sumRect(x:number,y:number,x2:number,y2:number){return integral[y2*stride+x2]!-integral[y*stride+x2]!-integral[y2*stride+x]!+integral[y*stride+x]!;}
 for(const scale of query.scales){const w=Math.max(2,Math.round(t.width*scale)),h=Math.max(2,Math.round(t.height*scale));if(w>right-left||h>bottom-top)continue;
  const pixels=new Uint8Array(w*h*3);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(Math.min(t.height-1,Math.floor(y*t.height/h))*t.width+Math.min(t.width-1,Math.floor(x*t.width/w)))*3;pixels.set(raw.subarray(i,i+3),(y*w+x)*3);}
  const tiles:{x:number;y:number;x2:number;y2:number;sum:number}[]=[];
  for(let j=0;j<4;j++)for(let k=0;k<4;k++){const x=Math.floor(k*w/4),y=Math.floor(j*h/4),x2=Math.floor((k+1)*w/4),y2=Math.floor((j+1)*h/4);if(x===x2||y===y2)continue;let sum=0;for(let b=y;b<y2;b++)for(let a=x;a<x2;a++){const i=(b*w+a)*3;sum+=pixels[i]!+pixels[i+1]!+pixels[i+2]!;}tiles.push({x,y,x2,y2,sum});}
  const max=limit*w*h+1e-8;
  for(let y=top;y<=bottom-h;y++){check();if((y-top)%8===0)await yieldControl();for(let x=left;x<=right-w;x++){
   let err=0;for(const p of tiles){err+=Math.abs(sumRect(x-left+p.x,y-top+p.y,x-left+p.x2,y-top+p.y2)-p.sum);work++;if(err>max)break;}if(err>max)continue;
   err=0;for(let j=0;j<h&&err<=max;j++){for(let k=0;k<w;k++){const a=((y+j)*W+x+k)*4,b=(j*w+k)*3;err+=Math.abs(rgba[a]!-pixels[b]!)+Math.abs(rgba[a+1]!-pixels[b+1]!)+Math.abs(rgba[a+2]!-pixels[b+2]!);work++;if(err>max)break;}}
   check();if(err>max)continue;const match={x,y,width:w,height:h,score:100*(1-err/(w*h*765))};
   if(!best){best=match;anchor=match;}else if(!same(anchor!,match)||!same(best,match))return {status:'ambiguous'};else if(match.score>best.score)best=match;
  }}
 }
 return best?{status:'found',match:best}:{status:'missing'};
}
