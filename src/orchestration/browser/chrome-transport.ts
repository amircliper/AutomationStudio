import { AppError } from '../../core/errors/app-error.ts';
import { interruptionForTab } from '../../core/control/recovery.ts';
import type { DebugTransport } from '../../core/browser/adapter.ts';
// No active-tab switching, window activation or OS input. One explicit tab per command.
export const chromeDebugTransport:DebugTransport={
 attach:async tabId=>{const tab=await chrome.tabs.get(tabId);if(interruptionForTab(tab))throw new AppError('BROWSER_UNAVAILABLE');await chrome.debugger.attach({tabId},'1.3');},
 detach:tabId=>chrome.debugger.detach({tabId}),
 send:(tabId,method,params)=>chrome.debugger.sendCommand({tabId},method,params),
};
