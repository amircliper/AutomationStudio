import { parseOcrResult } from '../../core/vision/ocr.ts';
import { AppError,isErrorInfo } from '../../core/errors/app-error.ts';
import type { ImageQuery } from '../../core/vision/model.ts';
import type { MatchResult } from '../../core/vision/matcher.ts';
let creating:Promise<void>|undefined;
async function ensureHost(){
 if(!creating)creating=(async()=>{const url=chrome.runtime.getURL('vision.html');const contexts=await chrome.runtime.getContexts({contextTypes:[chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],documentUrls:[url]});if(!contexts.length)await chrome.offscreen.createDocument({url:'vision.html',reasons:[chrome.offscreen.Reason.WORKERS],justification:'Run local image matching in dedicated workers without blocking the automation scheduler.'});})().finally(()=>{creating=undefined;});return creating;
}
export async function processImage(png:string,query:ImageQuery,signal:AbortSignal):Promise<{result:MatchResult;width:number;height:number}>{
 if(signal.aborted)throw new AppError('RUN_STATE');await ensureHost();if(signal.aborted)throw new AppError('RUN_STATE');const id=crypto.randomUUID();
 const cancel=()=>{void chrome.runtime.sendMessage({vision:'cancel',id}).catch(()=>{});};signal.addEventListener('abort',cancel,{once:true});
 try{const reply=await chrome.runtime.sendMessage({vision:'match',id,png,query});if(signal.aborted)throw new AppError('RUN_STATE');if(!reply?.ok){throw new AppError(isErrorInfo(reply?.error)?reply.error.code:'VISION_UNAVAILABLE');}const d=reply.data;if(!d||!Number.isSafeInteger(d.width)||!Number.isSafeInteger(d.height)||!['found','ambiguous','missing'].includes(d.result?.status))throw new AppError('VISION_UNAVAILABLE');return d;}finally{signal.removeEventListener('abort',cancel);}
}

export async function processOcr(png:string,signal:AbortSignal):Promise<import('../../core/vision/ocr.ts').OcrResult>{
 if(signal.aborted)throw new AppError('RUN_STATE');await ensureHost();if(signal.aborted)throw new AppError('RUN_STATE');const id=crypto.randomUUID();
 const cancel=()=>{void chrome.runtime.sendMessage({vision:'cancel',id}).catch(()=>{});};signal.addEventListener('abort',cancel,{once:true});
 try{const reply=await chrome.runtime.sendMessage({vision:'ocr',id,png});if(signal.aborted)throw new AppError('RUN_STATE');if(!reply?.ok)throw new AppError(isErrorInfo(reply?.error)?reply.error.code:'OCR_UNAVAILABLE');return parseOcrResult(reply.data);}finally{signal.removeEventListener('abort',cancel);}
}
