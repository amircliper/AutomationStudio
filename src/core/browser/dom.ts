import type { BrowserRequest, Target } from './model.ts';
export type DomOperation='readText'|'readAttribute'|'readTable'|'waitElement'|'click'|'hover'|'type'|'scroll'|'point'|'focus'|'checkFocus'|'select'|'setChecked'|'prepareUpload'|'uploadFile';
export type DomResult={status:'ok';x?:number;y?:number;value?:string|null|string[][]}|{status:'missing'|'ambiguous'|'origin'|'unsupported'};
// Bundled static function. CDP passes user values as data arguments, never as source.
// Keep this function self-contained: it runs in an isolated world, not the extension.
export function domAction(target:Target,op:DomOperation,value?:string):DomResult {
 if(location.origin!==target.origin)return {status:'origin'};
 let doc:Document=document;let root:Document|ShadowRoot=doc;
 function find(r:Document|ShadowRoot,css:string):Element[] {return Array.from(r.querySelectorAll(css));}
 try {
  for(const css of target.frames){const matches=find(doc,css);if(matches.length!==1)return {status:matches.length?'ambiguous':'missing'};const frame=matches[0];if(frame?.tagName!=='IFRAME')return {status:'unsupported'};const next=(frame as HTMLIFrameElement).contentDocument;if(!next)return {status:'unsupported'};doc=next;root=doc;}
  for(const css of target.shadow){const matches=find(root,css);if(matches.length!==1)return {status:matches.length?'ambiguous':'missing'};const shadow=matches[0]?.shadowRoot;if(!shadow)return {status:'unsupported'};root=shadow;}
  const win=doc.defaultView;if(!win)return {status:'missing'};
  function available(e:Element):boolean {
   if(!e.isConnected||e.closest('[inert],[hidden],[aria-hidden="true"]')||e.matches(':disabled')||e.getAttribute('aria-disabled')==='true')return false;
   const style=win!.getComputedStyle(e),rect=e.getBoundingClientRect();
   return rect.width>0&&rect.height>0&&style.visibility==='visible'&&style.display!=='none';
  }
  let matches:Element[]=[];for(const css of [target.css,...target.alternatives]){matches=find(root,css).filter(e=>available(e)&&(target.text===undefined||(e.textContent??'').trim()===target.text.trim()));if(matches.length)break;}
  if(matches.length!==1)return {status:matches.length?'ambiguous':'missing'};
  const el=matches[0]!;
  const style=win.getComputedStyle(el),rect=el.getBoundingClientRect();
  if(!el.isConnected||!rect.width||!rect.height||style.visibility!=='visible'||style.display==='none'||el.matches(':disabled')||el.closest('[inert]')||el.getAttribute('aria-disabled')==='true')return {status:'missing'};
  if(op==='readText'||op==='readAttribute'||op==='readTable'){
   if(el.closest('input,textarea,[contenteditable=true]'))return {status:'unsupported'};
   if(op==='readAttribute'){if(!value||!/^(?:aria-[a-z0-9-]+|data-[a-z0-9-]+|title|alt|href|src|id|class|role)$/i.test(value))return {status:'unsupported'};const v=el.getAttribute(value);return v===null||v.length<=100000?{status:'ok',value:v}:{status:'unsupported'};}
   if(op==='readText'){const v=(el as HTMLElement).innerText;if(typeof v!=='string'||v.length>100000)return {status:'unsupported'};return {status:'ok',value:v};}
   if(el.tagName!=='TABLE')return {status:'unsupported'};const table=el as HTMLTableElement;if(table.rows.length>1000)return {status:'unsupported'};const rows:string[][]=[];let size=0,cells=0;for(const row of Array.from(table.rows)){const values:string[]=[];for(const cell of Array.from(row.cells)){if(++cells>10000||cell.querySelector('input,textarea,[contenteditable=true]'))return {status:'unsupported'};const t=cell.innerText;size+=t.length;if(size>500000)return {status:'unsupported'};values.push(t);}rows.push(values);}return {status:'ok',value:rows};
  }
  if(op==='prepareUpload'||op==='uploadFile'){
   if(target.frames.length||!el.matches('input[type=file]')||el.tagName!=='INPUT')return {status:'unsupported'};
   if(op==='prepareUpload')return {status:'ok'};
   const f=JSON.parse(value??'');if(f.kind!=='file'||typeof f.name!=='string'||typeof f.base64!=='string'||f.base64.length>349528)return {status:'unsupported'};
   const binary=atob(f.base64);if(binary.length>262144)return {status:'unsupported'};const input=el as HTMLInputElement;
   const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0)),dt=new DataTransfer();dt.items.add(new File([bytes],f.name,{type:'application/octet-stream'}));
   input.files=dt.files;if(input.files?.length!==1||input.files[0]?.name!==f.name||input.files[0]?.size!==bytes.length)return {status:'unsupported'};
   // Verify the attached File itself, not just its name and size: handlers can
   // clear the selection or substitute another file during synchronous events.
   const attached=input.files[0];
   input.dispatchEvent(new Event('input',{bubbles:true,composed:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
   return {status:input.isConnected&&input.files?.length===1&&input.files[0]===attached?'ok':'unsupported'};
  }
  if(op==='waitElement')return {status:'ok'};
  if(op==='scroll'){el.scrollIntoView({block:'center',inline:'center',behavior:'instant'});return {status:'ok'};}
  if(op==='point'||op==='focus'||op==='checkFocus'){
   if(target.frames.length)return {status:'unsupported'};
   // Do not scroll implicitly: coordinates must be visible and unobstructed.
   const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
   if(x<0||y<0||x>=win.innerWidth||y>=win.innerHeight||style.pointerEvents==='none')return {status:'missing'};
   let hit:Element|null=doc.elementFromPoint(x,y);while(hit?.shadowRoot){const inner=hit.shadowRoot.elementFromPoint(x,y);if(!inner||inner===hit)break;hit=inner;}
   if(!hit||(hit!==el&&!el.contains(hit)))return {status:'missing'};
   if(op==='focus'||op==='checkFocus'){
    const h=el as HTMLElement;if(!['INPUT','TEXTAREA'].includes(el.tagName)&&!h.isContentEditable)return {status:'unsupported'};
    if(el.matches('[readonly],input[type=file],input[type=password],input[type=hidden],input[type=checkbox],input[type=radio]'))return {status:'unsupported'};
    if(op==='focus')h.focus({preventScroll:true});if(root.activeElement!==el)return {status:'missing'};
   }
   return {status:'ok',x,y};
  }
  if(op==='select'){
   if(el.tagName!=='SELECT'||(el as HTMLSelectElement).multiple)return {status:'unsupported'};const select=el as HTMLSelectElement;const opts=Array.from(select.options).filter(o=>o.value===value&&!o.disabled&&!o.closest('optgroup[disabled]'));if(opts.length!==1)return {status:opts.length?'ambiguous':'missing'};if(select.value!==value){const setter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(doc.createElement('select')),'value')?.set;if(!setter)return {status:'unsupported'};setter.call(select,value);select.dispatchEvent(new Event('input',{bubbles:true,composed:true}));select.dispatchEvent(new Event('change',{bubbles:true}));}return {status:select.isConnected&&select.value===value?'ok':'unsupported'};
  }
  if(op==='setChecked'){
   if(el.tagName!=='INPUT'||!el.matches('input[type=checkbox],input[type=radio]')||!['true','false'].includes(value??''))return {status:'unsupported'};const input=el as HTMLInputElement,want=value==='true';if(input.type==='radio'&&!want)return {status:'unsupported'};if(input.checked!==want)input.click();return {status:input.isConnected&&input.checked===want?'ok':'unsupported'};
  }
  if(op==='click'){if(!(el as HTMLElement).click||style.pointerEvents==='none')return {status:'unsupported'};(el as HTMLElement).click();return {status:'ok'};}
  if(op==='hover'){el.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,composed:true}));el.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,composed:true}));return {status:'ok'};}
  if(op==='type'){
   if(el.matches('[readonly],input[type=file],input[type=password],input[type=hidden],input[type=checkbox],input[type=radio]'))return {status:'unsupported'};
   const h=el as HTMLElement;const proto=el.tagName==='INPUT'?Object.getPrototypeOf(doc.createElement('input')):el.tagName==='TEXTAREA'?Object.getPrototypeOf(doc.createElement('textarea')):null;
   const setter=proto&&Object.getOwnPropertyDescriptor(proto,'value')?.set;
   const desired=el.tagName==='TEXTAREA'?(value??'').replace(/\r\n?/g,'\n'):(value??'');
   if(setter){
    // Native controls may silently sanitize or clamp a value (number/date/range,
    // single-line input). Check a detached copy before modifying the real field.
    const probe=el.cloneNode(false) as HTMLInputElement|HTMLTextAreaElement;
    setter.call(probe,desired);if(probe.value!==desired)return {status:'unsupported'};
    setter.call(el,desired);if((el as HTMLInputElement|HTMLTextAreaElement).value!==desired)return {status:'unsupported'};
   }else if(h.isContentEditable){h.textContent=value??'';}else{return {status:'unsupported'};}
   el.dispatchEvent(new Event('input',{bubbles:true,composed:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
   // Site event handlers may reject or replace the control synchronously. Do not
   // claim that literal text entry succeeded if the original target no longer
   // holds the requested value. The adapter has already marked this as an effect;
   // do not roll back site changes or automatically replay the operation.
   if(!el.isConnected||(setter?(el as HTMLInputElement|HTMLTextAreaElement).value:h.textContent)!==desired)return {status:'unsupported'};
   return {status:'ok'};
  }
  return {status:'unsupported'};
 }catch{return {status:'unsupported'};}
}
