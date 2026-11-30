import test from 'node:test';
import assert from 'node:assert/strict';
import { SECTIONS, searchSections } from '../../src/features/workspace/navigation.ts';
import { isTrustedSender, parseResponse } from '../../src/shared/messaging/protocol.ts';
test('all eight sections have unique IDs and labels',()=>{assert.equal(SECTIONS.length,8);assert.equal(new Set(SECTIONS.map(s=>s.id)).size,8);assert.equal(new Set(SECTIONS.map(s=>s.label)).size,8)});
test('command palette handles case, spacing, and multiword queries',()=>{assert.deepEqual(searchSections('  BROWSER   TABS  ').map(x=>x.id),['tabs']);assert.deepEqual(searchSections('image resources').map(x=>x.id),['assets']);assert.deepEqual(searchSections('settings').map(x=>x.id),['settings']);});
test('empty search shows all sections and unknown search returns none',()=>{assert.equal(searchSections(' ').length,8);assert.deepEqual(searchSections('unobtainium'),[])});
test('side panel sender remains exact and does not authorize websites or arbitrary pages',()=>{const allowed=['popup.html','dashboard.html','sidepanel.html'].map(p=>'chrome-extension://abc/'+p);assert.equal(isTrustedSender({id:'abc',url:allowed[2]},'abc',allowed),true);assert.equal(isTrustedSender({id:'abc',url:allowed[2]+'?x=1'},'abc',allowed),false);assert.equal(isTrustedSender({id:'abc',url:'chrome-extension://abc/other.html'},'abc',allowed),false);});
test('health decoder rejects stale phase data or invented engine availability',()=>{for(const data of [{phase:2,database:'ready',automation:'not-implemented'},{phase:4,database:'ready',automation:'ready'},{phase:3,database:'ready',automation:'not-implemented'}])assert.throws(()=>parseResponse('foundation.health','a',{version:1,id:'a',ok:true,data}));});
