import { decodeScreenshot } from './raster.ts';
import { matchImage } from '../../core/vision/matcher.ts';
import { parseImageQuery } from '../../core/vision/model.ts';
import { toErrorInfo } from '../../core/errors/app-error.ts';
// Dedicated worker: no browser permissions, networking, or persistent data.
self.onmessage=async(e:MessageEvent<{png:string;query:unknown}>)=>{
 try{const query=parseImageQuery(e.data.query),raster=await decodeScreenshot(e.data.png);const result=await matchImage(raster,query);self.postMessage({ok:true,data:{result,width:raster.width,height:raster.height}});}
 catch(error){self.postMessage({ok:false,error:toErrorInfo(error)});}
};
