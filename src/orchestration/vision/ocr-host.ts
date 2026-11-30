import { createWorker, OEM, type Worker as OcrWorker } from 'tesseract.js';
import { AppError } from '../../core/errors/app-error.ts';
import { parseOcrResult, type OcrResult } from '../../core/vision/ocr.ts';
// A task owns its worker until termination. Initialization cannot be interrupted by
// Tesseract's public API, so caller cancellation must not release its host slot early.
export async function recognizeLocal(png:string,signal:AbortSignal):Promise<OcrResult>{
 if(signal.aborted)throw new AppError('RUN_STATE');
 if(png.length>48_000_000)throw new AppError('VISION_LIMIT');
 const bytes=Uint8Array.from(atob(png),c=>c.charCodeAt(0));
 const blob=new Blob([bytes],{type:'image/png'});const bitmap=await createImageBitmap(blob);
 try{if(bitmap.width*bitmap.height>8_500_000)throw new AppError('VISION_LIMIT');}finally{bitmap.close();}
 if(signal.aborted)throw new AppError('RUN_STATE');
 const base=chrome.runtime.getURL('ocr/');let finished=false;let worker:OcrWorker|undefined;let terminated:Promise<unknown>|undefined;
 const terminate=()=>{if(worker&&!terminated)terminated=worker.terminate().catch(()=>{});return terminated;};
 let rejectCancelled:((e:Error)=>void)|undefined;const cancel=()=>{if(worker){void terminate();rejectCancelled?.(new AppError('RUN_STATE'));}};signal.addEventListener('abort',cancel,{once:true});
 try{
  // Error handler rejects the race even on worker initialization failures. No CDN fallback.
  let rejectWorker!:(error:Error)=>void;
  const workerError=new Promise<never>((_,reject)=>{rejectWorker=reject;});
  const work=(async()=>{worker=await createWorker('eng',OEM.LSTM_ONLY,{workerPath:`${base}worker.min.js`,corePath:`${base}tesseract-core-lstm.wasm.js`,langPath:base,workerBlobURL:false,cacheMethod:'none',errorHandler:()=>rejectWorker(new AppError('OCR_UNAVAILABLE'))});
   if(signal.aborted||finished){await terminate();throw new AppError('RUN_STATE');}
   const {data}=await worker.recognize(blob);if(signal.aborted)throw new AppError('RUN_STATE');return parseOcrResult({text:data.text,confidence:data.confidence});})();
  const cancelled=new Promise<never>((_,reject)=>{rejectCancelled=reject;});return await Promise.race([work,workerError,cancelled]);
 }finally{finished=true;signal.removeEventListener('abort',cancel);await terminate();}
}
