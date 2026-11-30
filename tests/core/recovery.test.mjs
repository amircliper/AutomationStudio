import test from 'node:test';
import assert from 'node:assert/strict';
import { interruptionForTab } from '../../src/core/control/recovery.ts';
const tab={id:1,windowId:1,title:'Example',url:'https://example.test/',active:false,discarded:false,incognito:false};
test('recovery classifies frozen, discarded, missing and restricted tabs',()=>{assert.equal(interruptionForTab(undefined),'tab-closed');assert.equal(interruptionForTab({...tab,discarded:true}),'tab-discarded');assert.equal(interruptionForTab({...tab,frozen:true}),'tab-frozen');assert.equal(interruptionForTab({...tab,url:'chrome://settings/'}),'tab-unavailable');assert.equal(interruptionForTab({...tab,incognito:true}),'tab-unavailable');assert.equal(interruptionForTab(tab),null);});
test('temporary pending navigation alone does not interrupt an existing binding',()=>{assert.equal(interruptionForTab({...tab,pendingUrl:'https://example.test/next'}),null);});
