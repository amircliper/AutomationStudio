import { AppError } from '../../core/errors/app-error.ts';
import type { Raster } from '../../core/vision/matcher.ts';
export async function decodeScreenshot(base64:string):Promise<Raster>{
 if(base64.length>48_000_000)throw new AppError('VISION_LIMIT');
 const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
 try{if(bitmap.width*bitmap.height>8_500_000)throw new AppError('VISION_LIMIT');const canvas=new OffscreenCanvas(bitmap.width,bitmap.height),ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new AppError('VISION_UNAVAILABLE');ctx.drawImage(bitmap,0,0);return {width:bitmap.width,height:bitmap.height,rgba:ctx.getImageData(0,0,bitmap.width,bitmap.height).data};}finally{bitmap.close();}
}
