import { recognizeLocal } from '../../orchestration/vision/ocr-host.ts';
import { AppError,toErrorInfo } from '../../core/errors/app-error.ts';
const ocrTasks=new Map<string,AbortController>();
const tasks=new Map<string,{worker:Worker;finish:(response:unknown)=>void}>();
chrome.runtime.onMessage.addListener((message:unknown,sender,respond)=>{
 if(sender.id!==chrome.runtime.id||sender.tab||!message||typeof message!=='object')return false;
 const m=message as Record<string,unknown>;if(typeof m.id!=='string')return false;const id=m.id;
 if(m.vision==='cancel'){ocrTasks.get(id)?.abort();tasks.get(id)?.finish({ok:false,error:toErrorInfo(new AppError('RUN_STATE'))});return false;}
 if(m.vision==='ocr'){
  if(typeof m.png!=='string'||m.png.length>48_000_000||ocrTasks.has(id)||tasks.has(id)){respond({ok:false,error:toErrorInfo(new AppError('VISION_LIMIT'))});return false;}
  if(ocrTasks.size>=2||tasks.size+ocrTasks.size>=8){respond({ok:false,error:toErrorInfo(new AppError('VISION_LIMIT'))});return false;}
  const controller=new AbortController();ocrTasks.set(id,controller);let replied=false;
  const reply=(value:unknown)=>{if(!replied){replied=true;respond(value);}};
  const timer=setTimeout(()=>{controller.abort();reply({ok:false,error:toErrorInfo(new AppError('ACTION_TIMEOUT'))});},55_000);
  void recognizeLocal(m.png,controller.signal).then(data=>reply({ok:true,data}),error=>reply({ok:false,error:toErrorInfo(error instanceof AppError?error:new AppError('OCR_UNAVAILABLE'))})).finally(()=>{clearTimeout(timer);ocrTasks.delete(id);});return true;
 }
 if(m.vision!=='match'||typeof m.png!=='string'||m.png.length>48_000_000||(tasks.has(id)||ocrTasks.has(id)))return false;
 if(tasks.size+ocrTasks.size>=8){respond({ok:false,error:toErrorInfo(new AppError('VISION_LIMIT'))});return false;}
 let worker:Worker;try{worker=new Worker(new URL('../../orchestration/vision/vision.worker.ts',import.meta.url),{type:'module'});}catch{respond({ok:false,error:toErrorInfo(new AppError('VISION_UNAVAILABLE'))});return false;}
 const timer=setTimeout(()=>finish({ok:false,error:toErrorInfo(new AppError('ACTION_TIMEOUT'))}),30_000);
 function finish(response:unknown){if(!tasks.has(id))return;tasks.delete(id);clearTimeout(timer);worker.terminate();respond(response);}
 tasks.set(id,{worker,finish});worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish({ok:false,error:toErrorInfo(new AppError('VISION_UNAVAILABLE'))});worker.postMessage({png:m.png,query:m.query});return true;
});
