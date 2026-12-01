import { pageScrollViewport } from './viewport.ts';
import { activeTextElement,checkFocusedTextElement } from './focused.ts';
import { pageFetchFile,parseFile } from './files.ts';
import { containsOcrText,parseOcrResult,type OcrResult } from '../vision/ocr.ts';
import { attachFailureImage } from '../monitoring/failure-image.ts';
import { pageHttp } from './http.ts';
import { copyValue } from '../workflow/data.ts';
import type { Value } from '../workflow/model.ts';
import { isImageRequest } from './model.ts';
import type { ImageQuery } from '../vision/model.ts';
import type { MatchResult } from '../vision/matcher.ts';
import { AppError, type ErrorCode } from '../errors/app-error.ts';
import { domAction, type DomOperation, type DomResult } from './dom.ts';
import type { BrowserAdapter, BrowserDispatch, Target } from './model.ts';
// Only the adapter may certify that no effect was attempted.
export class BrowserPreconditionError extends AppError {constructor(code:ErrorCode){super(code);}}
export interface DebugTransport {attach(tabId:number):Promise<void>;detach(tabId:number):Promise<void>;send(tabId:number,method:string,params?:Record<string,unknown>):Promise<unknown>}
function object(v:unknown):Record<string,unknown>{if(!v||typeof v!=='object')throw new AppError('BROWSER_UNAVAILABLE');return v as Record<string,unknown>;}
function checkSignal(signal:AbortSignal){if(signal.aborted)throw new AppError('RUN_STATE');}
function domError(r:DomResult){if(r.status==='ambiguous')throw new AppError('AMBIGUOUS_TARGET');if(r.status==='origin')throw new AppError('WRONG_ORIGIN');if(r.status==='missing')throw new AppError('TARGET_NOT_FOUND');if(r.status!=='ok')throw new AppError('UNSUPPORTED_TARGET');}
export class CdpBrowserAdapter implements BrowserAdapter {
 private readonly busy=new Set<number>();
 constructor(private readonly transport:DebugTransport,private readonly vision?:(png:string,query:ImageQuery,signal:AbortSignal)=>Promise<{result:MatchResult;width:number;height:number}>,private readonly ocr?:(png:string,signal:AbortSignal)=>Promise<OcrResult> ){}
 async execute({tabId,request,signal,captureFailure}:BrowserDispatch):Promise<boolean|{value:Value}>{
  if(this.busy.has(tabId))throw new AppError('TAB_BUSY');this.busy.add(tabId);let attached=false, effectAttempted=false;let identity:Record<string,unknown>|undefined;
  const send=async(method:string,params?:Record<string,unknown>)=>{checkSignal(signal);const r=await this.transport.send(tabId,method,params);checkSignal(signal);return object(r??{});};
  try {
   checkSignal(signal);await this.transport.attach(tabId);attached=true;checkSignal(signal);
   const tree=object((await send('Page.getFrameTree')).frameTree),frame=object(tree.frame);
   if(typeof frame.url!=='string'||!/^https?:\/\//i.test(frame.url))throw new AppError('UNSUPPORTED_TARGET');
   identity=frame;
   if(request.operation==='waitUrl')return frame.url===request.url;
   if(request.operation==='navigate'){effectAttempted=true;const r=await send('Page.navigate',{url:request.url});if(r.errorText||r.isDownload)throw new AppError('BROWSER_UNAVAILABLE');return true;}
   if(request.operation==='readOcr'||request.operation==='waitOcrText'||request.operation==='checkOcrText'){
    if(new URL(frame.url).origin!==request.origin)throw new AppError('WRONG_ORIGIN');if(!this.ocr)throw new AppError('OCR_UNAVAILABLE');
    if(typeof frame.id!=='string'||typeof frame.loaderId!=='string'||!frame.loaderId)throw new AppError('BROWSER_UNAVAILABLE');
    const shot=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});if(typeof shot.data!=='string'||shot.data.length>48_000_000)throw new AppError('VISION_LIMIT');
    const result=parseOcrResult(await this.ocr(shot.data,signal));checkSignal(signal);
    const current=object(object((await send('Page.getFrameTree')).frameTree).frame);if(current.id!==frame.id||current.loaderId!==frame.loaderId||current.url!==frame.url)throw new AppError('BROWSER_UNAVAILABLE');
    if(request.operation==='readOcr')return {value:copyValue(result)};const matched=containsOcrText(result,request);return request.operation==='checkOcrText'?{value:matched}:matched;
   }
   if(isImageRequest(request)){
    const query=request.query;if(new URL(frame.url).origin!==query.origin)throw new AppError('WRONG_ORIGIN');if(!this.vision)throw new AppError('VISION_UNAVAILABLE');
    const viewport=async()=>{const v=object((await send('Page.getLayoutMetrics')).cssVisualViewport);const {clientWidth:w,clientHeight:h,offsetX:x,offsetY:y,scale}=v;if(typeof w!=='number'||typeof h!=='number'||w<=0||h<=0||x!==0||y!==0||scale!==1)throw new AppError('UNSUPPORTED_TARGET');return {w,h};};
    const initial=await viewport();const screenshot=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});if(typeof screenshot.data!=='string')throw new AppError('VISION_UNAVAILABLE');
    const {result,width,height}=await this.vision(screenshot.data,query,signal);checkSignal(signal);
    // Validate the document and viewport even on a negative match; absence on another page is not evidence.
    const current=object(object((await send('Page.getFrameTree')).frameTree).frame),view=await viewport();if(current.id!==frame.id||current.loaderId!==frame.loaderId||current.url!==frame.url||initial.w!==view.w||initial.h!==view.h)throw new AppError('BROWSER_UNAVAILABLE');
    if(request.operation==='waitImageAbsent')return result.status==='missing';
    if(request.operation!=='smartClick')return result.status!=='missing';
    if(result.status==='missing')throw new AppError('IMAGE_NOT_FOUND');if(result.status==='ambiguous')throw new AppError('IMAGE_AMBIGUOUS');
    // Screenshots include classic scrollbars, while CSS visual viewport dimensions exclude them.
    const m=result.match;if(width<=0||height<=0)throw new AppError('UNSUPPORTED_TARGET');
    const pixelsPerCss=Math.min(width/view.w,height/view.h);
    const extraWidth=width/pixelsPerCss-view.w,extraHeight=height/pixelsPerCss-view.h;
    if(!Number.isFinite(pixelsPerCss)||pixelsPerCss<=0||extraWidth>32||extraHeight>32)throw new AppError('UNSUPPORTED_TARGET');
    const xy={x:(m.x+m.width/2)/pixelsPerCss,y:(m.y+m.height/2)/pixelsPerCss};if(!Number.isFinite(xy.x)||!Number.isFinite(xy.y)||xy.x<0||xy.y<0||xy.x>=view.w||xy.y>=view.h)throw new AppError('UNSUPPORTED_TARGET');
    checkSignal(signal);effectAttempted=true;await this.transport.send(tabId,'Input.dispatchMouseEvent',{type:'mousePressed',...xy,button:'left',buttons:1,clickCount:1});await this.transport.send(tabId,'Input.dispatchMouseEvent',{type:'mouseReleased',...xy,button:'left',buttons:0,clickCount:1});checkSignal(signal);return true;
   }
   if(typeof frame.id!=='string'||typeof frame.loaderId!=='string'||!frame.loaderId)throw new AppError('BROWSER_UNAVAILABLE');
   const world=await send('Page.createIsolatedWorld',{frameId:frame.id,worldName:'automation-studio'});if(typeof world.executionContextId!=='number')throw new AppError('BROWSER_UNAVAILABLE');
   // A reload or same-origin navigation can replace the document while the world is created.
   // Reject before dispatch rather than applying the action to the newly loaded page.
   const bound=object(object((await send('Page.getFrameTree')).frameTree).frame);
   if(bound.id!==frame.id||bound.loaderId!==frame.loaderId||bound.url!==frame.url)throw new AppError('BROWSER_UNAVAILABLE');
   if(request.operation==='typeFocused'){
    if(new URL(frame.url).origin!==request.origin)throw new AppError('WRONG_ORIGIN');
    const focus=await send('Runtime.callFunctionOn',{executionContextId:world.executionContextId,functionDeclaration:activeTextElement.toString(),returnByValue:false,userGesture:false});
    const objectId=object(focus.result).objectId;
    if(focus.exceptionDetails||typeof objectId!=='string')throw new AppError('UNSUPPORTED_TARGET');
    const checkFocus=async()=>{
     const response=await send('Runtime.callFunctionOn',{objectId,functionDeclaration:checkFocusedTextElement.toString(),arguments:[{value:request.origin}],returnByValue:true,userGesture:false});
     if(response.exceptionDetails)throw new AppError('UNSUPPORTED_TARGET');
     const status=object(response.result).value;
     if(status==='origin')throw new AppError('WRONG_ORIGIN');
     if(status!=='ok')throw new AppError('UNSUPPORTED_TARGET');
    };
    for(const character of request.text.replace(/\r\n?/g,'\n')){
     await checkFocus();checkSignal(signal);
     const enter=character==='\n';
     const key=enter?'Enter':character;
     const down={type:'keyDown',key,...(enter?{code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13}:{}),text:enter?'\r':character,unmodifiedText:enter?'\r':character};
     effectAttempted=true;
     try{await send('Input.dispatchKeyEvent',down);}finally{await this.transport.send(tabId,'Input.dispatchKeyEvent',{type:'keyUp',key,...(enter?{code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13}:{})}).catch(()=>{});}
    }
    // A terminal Enter may submit the form and replace or blur the editor.
    // Its key events were dispatched; checking the old focus afterward would
    // incorrectly turn a successful submission into OUTCOME_UNKNOWN.
    if(!request.text.endsWith('\n')&&!request.text.endsWith('\r'))await checkFocus();
    const after=object(object((await send('Page.getFrameTree')).frameTree).frame);
    if(after.id!==frame.id||after.loaderId!==frame.loaderId||after.url!==frame.url)throw new AppError('BROWSER_UNAVAILABLE');
    return true;
   }
   if(request.operation==='scrollViewport'){
    if(new URL(frame.url).origin!==request.origin)throw new AppError('WRONG_ORIGIN');effectAttempted=true;const response=await send('Runtime.callFunctionOn',{executionContextId:world.executionContextId,functionDeclaration:pageScrollViewport.toString(),arguments:[{value:{origin:request.origin,x:request.x,y:request.y}}],returnByValue:true,userGesture:false});if(response.exceptionDetails||object(response.result).value!==true)throw new AppError('UNSUPPORTED_TARGET');return true;
   }
   if(request.operation==='fetchFile'){
    if(new URL(request.url).origin!==new URL(frame.url).origin)throw new AppError('WRONG_ORIGIN');
    effectAttempted=true;const response=await send('Runtime.callFunctionOn',{executionContextId:world.executionContextId,functionDeclaration:pageFetchFile.toString(),arguments:[{value:request.url},{value:request.name}],returnByValue:true,awaitPromise:true,userGesture:false});
    if(response.exceptionDetails)throw new AppError('BROWSER_UNAVAILABLE');const file=parseFile(object(response.result).value);if(file.name!==request.name)throw new AppError('BROWSER_UNAVAILABLE');return {value:copyValue(file)};
   }
   if(request.operation==='http'){
    if(new URL(request.url).origin!==new URL(frame.url).origin)throw new AppError('WRONG_ORIGIN');
    effectAttempted=true;const response=await send('Runtime.callFunctionOn',{executionContextId:world.executionContextId,functionDeclaration:pageHttp.toString(),arguments:[{value:request.url},{value:request.method},{value:request.body}],returnByValue:true,awaitPromise:true,userGesture:false});
    if(response.exceptionDetails)throw new AppError('BROWSER_UNAVAILABLE');const r=object(object(response.result).value);if(typeof r.status!=='number'||!Number.isInteger(r.status)||r.status<100||r.status>599||typeof r.ok!=='boolean'||typeof r.body!=='string'||r.body.length>262144)throw new AppError('BROWSER_UNAVAILABLE');return {value:copyValue({status:r.status,ok:r.ok,body:r.body})};
   }
   const runDom=async(target:Target,operation:DomOperation,value?:string):Promise<DomResult>=>{
    const response=await send('Runtime.callFunctionOn',{executionContextId:world.executionContextId,functionDeclaration:domAction.toString(),arguments:[{value:target},{value:operation},{value:value??''}],returnByValue:true,userGesture:false});
    if(response.exceptionDetails)throw new AppError('UNSUPPORTED_TARGET');const result=object(object(response.result).value);if(!['ok','missing','ambiguous','origin','unsupported'].includes(String(result.status)))throw new AppError('UNSUPPORTED_TARGET');return result as DomResult;
   };
   if(request.operation==='uploadFile'){if(!request.file)throw new AppError('FILE_NOT_SELECTED');domError(await runDom(request.target,'prepareUpload'));effectAttempted=true;domError(await runDom(request.target,'uploadFile',JSON.stringify(request.file)));return true;}
   if('result' in request){const r=await runDom(request.target,request.operation,request.operation==='readAttribute'?request.attribute:undefined);domError(r);if(r.status!=='ok'||r.value===undefined)throw new AppError('UNSUPPORTED_TARGET');return {value:copyValue(r.value)};}
   if(request.operation==='waitElement'){const r=await runDom(request.target,'waitElement');if(r.status==='missing')return false;domError(r);return true;}
   if(request.operation==='scroll'||request.mode==='dom'){domError(await runDom(request.target,'waitElement'));effectAttempted=true;const r=await runDom(request.target,request.operation,request.operation==='type'?request.text:request.operation==='select'?request.value:request.operation==='setChecked'?String(request.checked):undefined);domError(r);return true;}
   const r=await runDom(request.target,'point');domError(r);
   if(request.operation==='type'){effectAttempted=true;domError(await runDom(request.target,'focus'));domError(await runDom(request.target,'checkFocus'));await send('Input.insertText',{text:request.text});return true;}
   if(r.status!=='ok'||typeof r.x!=='number'||typeof r.y!=='number'||!Number.isFinite(r.x)||!Number.isFinite(r.y))throw new AppError('TARGET_NOT_FOUND');
   const xy={x:r.x,y:r.y};effectAttempted=true;await send('Input.dispatchMouseEvent',{type:'mouseMoved',...xy});
   if(request.operation==='click'){// Re-check after hover in case it changes the layout.
    const p=await runDom(request.target,'point');domError(p);if(p.status!=='ok'||p.x!==r.x||p.y!==r.y)throw new AppError('TARGET_NOT_FOUND');
    checkSignal(signal);await this.transport.send(tabId,'Input.dispatchMouseEvent',{type:'mousePressed',...xy,button:'left',buttons:1,clickCount:1});
    // Always try release after an acknowledged press, even if cancellation arrives.
    // This is cleanup of an already-dispatched action, not an additional click.
    await this.transport.send(tabId,'Input.dispatchMouseEvent',{type:'mouseReleased',...xy,button:'left',buttons:0,clickCount:1});checkSignal(signal);
   }
   return true;
  }catch(error){const code=error instanceof AppError?error.code:'BROWSER_UNAVAILABLE';const failure=effectAttempted?new AppError(code):new BrowserPreconditionError(code);
   // Do not reattach after failure, capture another tab, or capture a different document.
   const expectedOrigin='target' in request?request.target.origin:'query' in request?request.query.origin:'origin' in request?request.origin:request.operation==='http'||request.operation==='fetchFile'||request.operation==='waitUrl'?new URL(request.url).origin:null;
   let originMatches=false;try{originMatches=expectedOrigin!==null&&typeof identity?.url==='string'&&new URL(identity.url).origin===expectedOrigin;}catch{/* malformed URL is not a capture target */}
   if(captureFailure&&identity&&attached&&!signal.aborted&&originMatches&&code!=='WRONG_ORIGIN'&&code!=='IMAGE_NOT_FOUND'){
    const same=(f:Record<string,unknown>)=>typeof identity!.id==='string'&&typeof identity!.loaderId==='string'&&identity!.loaderId.length>0&&identity!.id===f.id&&identity!.loaderId===f.loaderId&&identity!.url===f.url;
    try{const before=object(object((await send('Page.getFrameTree')).frameTree).frame);
     if(same(before)){const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:45,fromSurface:true,captureBeyondViewport:false});const after=object(object((await send('Page.getFrameTree')).frameTree).frame);if(same(after))attachFailureImage(failure,shot.data);}
    }catch{/* diagnostic failure never replaces original error */}
   }
   throw failure;}
  finally{try{if(attached)await this.transport.detach(tabId);}catch{/* target may already be detached */}finally{this.busy.delete(tabId);}}
 }
}
