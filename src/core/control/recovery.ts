import { describeTab } from './model.ts';
import type { TabInterruption } from '../execution/scheduler.ts';
export type RecoveryTab = Parameters<typeof describeTab>[0];
// A pending navigation is temporary; the adapter will still validate the actual document.
export function interruptionForTab(tab:RecoveryTab|undefined):TabInterruption|null {
 if(!tab)return 'tab-closed';
 if(tab.discarded)return 'tab-discarded';
 if(tab.frozen)return 'tab-frozen';
 const info=describeTab({...tab,pendingUrl:undefined});
 return !info?.eligible?'tab-unavailable':null;
}
