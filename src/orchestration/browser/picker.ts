import { AppError } from '../../core/errors/app-error.ts';
import { parseTarget, type Target } from '../../core/browser/model.ts';
const KEY='automationStudioPicker';
interface PickState{token:string;tabId:number;documentId:string;expires:number;target:Target|null;pending:boolean}
export class Picker {
 private queue=Promise.resolve();
 private serial<T>(work:()=>Promise<T>):Promise<T>{const next=this.queue.then(work);this.queue=next.then(()=>{},()=>{});return next;}
 private async state():Promise<PickState|undefined>{return (await chrome.storage.session.get(KEY))[KEY] as PickState|undefined;}
 async start(tabId:number,available:()=>Promise<boolean>){return this.serial(async()=>{const current=await this.state();if(current?.pending&&current.expires>Date.now())throw new AppError('PICKER_BUSY');const tab=await chrome.tabs.get(tabId);if(!tab.active||tab.incognito||!tab.url||!/^https?:/.test(tab.url)||!(await chrome.windows.get(tab.windowId)).focused||!await available())throw new AppError('PICKER_BUSY');const token=crypto.randomUUID();const injected=await chrome.scripting.executeScript({target:{tabId,frameIds:[0]},files:['picker-agent.js']});const documentId=injected[0]?.documentId;if(!documentId)throw new AppError('BROWSER_UNAVAILABLE');const next:PickState={token,tabId,documentId,expires:Date.now()+60_000,target:null,pending:true};await chrome.storage.session.set({[KEY]:next});try{if(await chrome.tabs.sendMessage(tabId,{picker:'start',token},{documentId})!==true)throw new AppError('BROWSER_UNAVAILABLE');}catch(e){await chrome.storage.session.remove(KEY);throw e;}return null;});}
 async result(tabId:number,documentId:string,token:unknown,target:unknown){return this.serial(async()=>{const current=await this.state();if(!current?.pending||current.expires<Date.now()||current.token!==token||current.tabId!==tabId||current.documentId!==documentId)return false;const parsed=target===null?null:parseTarget(target);if(parsed&&parsed.origin!==new URL((await chrome.tabs.get(tabId)).url??'about:blank').origin)return false;await chrome.storage.session.set({[KEY]:{...current,target:parsed,pending:false,expires:Date.now()+600_000}});return true;});}
 async read(){const current=await this.state();return current&&current.expires>Date.now()&&!current.pending?current.target:null;}
 async busy(tabId:number){const current=await this.state();return Boolean(current?.pending&&current.expires>Date.now()&&current.tabId===tabId);}
}
