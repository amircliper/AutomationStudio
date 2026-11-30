// @vitest-environment jsdom
import {describe,it,expect} from 'vitest';
import {targetFor,sensitiveElement} from '../../src/core/recording/selector.ts';
// jsdom may not supply CSS.escape; these fixtures use plain ASCII identifiers.
if(!globalThis.CSS)Object.defineProperty(globalThis,'CSS',{value:{escape:(v:string)=>v},configurable:true});
else if(!CSS.escape)Object.defineProperty(CSS,'escape',{value:(v:string)=>v,configurable:true});
describe('recording selector generator',()=>{
 it('selects a unique stable attribute, not input contents',()=>{document.body.innerHTML='<input id="sample" data-testid="sample-input" value="private-example">';const el=document.querySelector('input')!;const target=targetFor(el,'https://example.test')!;expect(document.querySelector(target.css)).toBe(el);expect(target.css).toContain('data-testid');expect(JSON.stringify(target)).not.toContain('private-example');});
 it('does not choose a duplicated id and resolves a structural alternative',()=>{document.body.innerHTML='<section><button id="same">A</button><button id="same">B</button></section>';const el=document.querySelectorAll('button')[1]!;const target=targetFor(el,'https://example.test')!;expect(document.querySelectorAll(target.css).length).toBe(1);expect(document.querySelector(target.css)).toBe(el);});
 it('generates open shadow chain and rejects sensitive elements',()=>{document.body.innerHTML='<div id="host"></div><input type="password">';const host=document.querySelector('div')!,root=host.attachShadow({mode:'open'});root.innerHTML='<button id="inner">Click</button>';const target=targetFor(root.querySelector('button')!,'https://example.test')!;expect(target.shadow.length).toBe(1);expect(document.querySelector(target.shadow[0]!)).toBe(host);expect(root.querySelector(target.css)).toBe(root.querySelector('button'));expect(sensitiveElement(document.querySelector('input')!)).toBe(true);expect(targetFor(document.querySelector('input')!,'https://example.test')).toBeNull();});
});
