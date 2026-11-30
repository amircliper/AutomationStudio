import type { Target } from '../browser/model.ts';
// All selection is local to the root. Avoid text selectors and input values.
export function sensitiveElement(el:Element):boolean{
 const hint=[el.getAttribute('type'),el.getAttribute('autocomplete'),el.getAttribute('name'),el.getAttribute('id'),el.getAttribute('aria-label')].join(' ').toLowerCase();
 return /password|passcode|passwd|secret|token|otp|one.time|verification|credit.card|card.number|cc-|cvv|cvc|security.code|pin\b|\bssn\b|iban|bank.account|national.id|authenticat|\bhidden\b|\bfile\b/.test(hint);
}
function candidates(el:Element,root:Document|ShadowRoot):string[]{
 const tag=el.localName;const out:string[]=[];const esc=(s:string)=>CSS.escape(s);
 function add(s:string){try{if(s.length<=1024&&root.querySelectorAll(s).length===1&&root.querySelector(s)===el&&!out.includes(s))out.push(s);}catch{/* invalid selector */}}
 for(const a of ['data-testid','data-test','data-qa','id','name']){const v=el.getAttribute(a);if(v&&v.length<=120&&!/\d{5,}|@|\s|[a-f0-9]{20,}/i.test(v))add(`${tag}[${a}=${esc(v)}]`);}
 let node:Element|null=el;const parts:string[]=[];
 while(node&&parts.length<32){let i=1;for(let p=node.previousElementSibling;p;p=p.previousElementSibling)if(p.localName===node.localName)i++;parts.unshift(`${node.localName}:nth-of-type(${i})`);add(parts.join(' > '));node=node.parentElement;}
 return out;
}
export function targetFor(el:Element,origin:string):Target|null{
 if(sensitiveElement(el))return null;
 const root=el.getRootNode();if(!(root instanceof Document||root instanceof ShadowRoot))return null;
 const css=candidates(el,root);if(!css.length)return null;
 const shadow:string[]=[];let current:Document|ShadowRoot=root;
 while(current instanceof ShadowRoot){if(current.mode!=='open'||shadow.length>=8||sensitiveElement(current.host))return null;const host=current.host,parent=host.getRootNode();if(!(parent instanceof Document||parent instanceof ShadowRoot))return null;const c=candidates(host,parent)[0];if(!c)return null;shadow.unshift(c);current=parent;}
 // The first preview intentionally captures top-level documents only.
 if(current!==document)return null;
 return {origin,css:css[0]!,alternatives:css.slice(1,5),frames:[],shadow};
}
