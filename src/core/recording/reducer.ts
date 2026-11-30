import { AppError } from '../errors/app-error.ts';
import { DEFAULT_STEP_OPTIONS } from '../workflow/validation.ts';
import type { Step } from '../workflow/model.ts';
import { draftBundle, safePage, type CaptureEvent, type RecordingDraft } from './model.ts';
const MAX_STEPS=1500,MAX_BYTES=1_000_000;
export function appendCapture(original:RecordingDraft,event:CaptureEvent,at:number,id:()=>string):RecordingDraft{
 if(original.status!=='recording')throw new AppError('RECORDING_STATE');
 const d=structuredClone(original);d.updatedAt=Math.max(d.updatedAt,at);
 if(event.kind==='omitted'){d.omitted++;d.lastKind='omitted';return d;}
 if(event.kind!=='navigation'&&(event.kind==='scrollViewport'?event.origin:event.target.origin)!==d.origin)throw new AppError('WRONG_ORIGIN');
 if((event.kind==='type'||event.kind==='select')&&!d.captureText){d.omitted++;d.lastKind='omitted';return d;}
 const base={id:id(),enabled:true,options:{...DEFAULT_STEP_OPTIONS}};
 let step:Step;
 if(event.kind==='navigation'){
  const url=safePage(event.url);if(new URL(url).origin!==d.origin)throw new AppError('WRONG_ORIGIN');
  // Wait for click-driven navigation, never replay the navigation as a second mutation.
  step={...base,kind:'browser.action',input:{operation:event.direct?'navigate':'waitUrl',url}};d.lastUrl=url;
 }else if(event.kind==='scrollViewport')step={...base,kind:'browser.action',input:{operation:'scrollViewport',origin:event.origin,x:event.x,y:event.y}};
 else if(event.kind==='type')step={...base,kind:'browser.action',input:{operation:'type',target:event.target,mode:'dom',text:event.value}};
 else if(event.kind==='select')step={...base,kind:'browser.action',input:{operation:'select',target:event.target,mode:'dom',value:event.value}};
 else if(event.kind==='setChecked')step={...base,kind:'browser.action',input:{operation:'setChecked',target:event.target,mode:'dom',checked:event.checked}};
 else if(event.kind==='scroll')step={...base,kind:'browser.action',input:{operation:'scroll',target:event.target}};
 else step={...base,kind:'browser.action',input:{operation:event.kind,target:event.target,mode:'dom'}};
 const previous=d.steps.at(-1);
 if(d.mode==='smart'&&d.lastKind==='scrollViewport'&&event.kind==='scrollViewport'&&previous?.kind==='browser.action'&&previous.input.operation==='scrollViewport'){d.steps[d.steps.length-1]={...step,id:previous.id};}
 else if(d.mode==='smart'&&d.lastKind==='type'&&event.kind==='type'&&previous?.kind==='browser.action'&&previous.input.operation==='type'&&JSON.stringify(previous.input.target)===JSON.stringify(event.target)){
  d.steps[d.steps.length-1]={...step,id:previous.id};
 }else{
  if(d.mode==='exact'&&d.lastEventAt!==null){const elapsed=Math.max(0,at-d.lastEventAt);if(elapsed>0)d.steps.push({...base,id:id(),kind:'timing.delay',input:{durationMs:{kind:'literal',value:elapsed}}});}
  d.steps.push(step);
 }
 d.lastEventAt=at;d.lastKind=event.kind;
 if(d.steps.length>MAX_STEPS||JSON.stringify(d.steps).length>MAX_BYTES)throw new AppError('RECORDING_LIMIT');
 draftBundle(d);return d;
}
