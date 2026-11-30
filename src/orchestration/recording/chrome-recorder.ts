import { AppError } from '../../core/errors/app-error.ts';
import type { RecordingDraft } from '../../core/recording/model.ts';
import type { RecorderTransport } from '../../core/recording/controller.ts';
import type { ExecutionScheduler } from '../../core/execution/scheduler.ts';
export function chromeRecorder(scheduler:ExecutionScheduler):RecorderTransport{return {
 async page(tabId,starting){const tab=await chrome.tabs.get(tabId);if(!tab.url||tab.incognito||starting&&(!tab.active||!(await chrome.windows.get(tab.windowId)).focused))throw new AppError('RECORDING_ACCESS');return tab.url;},
 async verify(d){if(!d.documentId)return false;return await chrome.tabs.sendMessage(d.tabId,{recorder:'verify',token:d.token},{documentId:d.documentId})===true;},
 async attach(d,documentId){const results=await chrome.scripting.executeScript({target:{tabId:d.tabId,...(documentId?{documentIds:[documentId]}:{frameIds:[0]})},files:['recorder-agent.js']});const doc=results.find(r=>r.frameId===0)?.documentId;if(!doc||documentId&&doc!==documentId)throw new AppError('RECORDING_ACCESS');const ok=await chrome.tabs.sendMessage(d.tabId,{recorder:'start',token:d.token,sequence:d.sequence,captureText:d.captureText,origin:d.origin},{documentId:doc});if(ok!==true)throw new AppError('RECORDING_ACCESS');return doc;},
 async detach(d:RecordingDraft){await chrome.tabs.sendMessage(d.tabId,{recorder:'stop',token:d.token},d.documentId?{documentId:d.documentId}:{frameId:0});},
 async badge(tabId,active){await chrome.action.setBadgeBackgroundColor({tabId,color:'#b91c1c'});await chrome.action.setBadgeText({tabId,text:active?'REC':''});},
 reserve:tabId=>scheduler.reserveRecordingTab(tabId),release:tabId=>scheduler.releaseRecordingTab(tabId)
};}
