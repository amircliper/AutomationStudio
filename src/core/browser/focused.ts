// These packaged functions run in the target page's isolated world.
export function activeTextElement(): Element | null {
 let element=document.activeElement;
 while(element?.shadowRoot?.activeElement)element=element.shadowRoot.activeElement;
 return element;
}

export function checkFocusedTextElement(this:Element,expectedOrigin:string):'ok'|'origin'|'unsupported'{
 if(location.origin!==expectedOrigin)return 'origin';
 let active=document.activeElement;
 while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;
 if(active!==this||!this.isConnected||this.getClientRects().length===0)return 'unsupported';
 const style=getComputedStyle(this);
 if(style.visibility==='hidden'||style.display==='none')return 'unsupported';
 if(this instanceof HTMLInputElement){
  if(this.disabled||this.readOnly||!['text','search','email','tel','url'].includes(this.type))return 'unsupported';
 }else if(this instanceof HTMLTextAreaElement){
  if(this.disabled||this.readOnly)return 'unsupported';
 }else if(!(this instanceof HTMLElement)||!this.isContentEditable)return 'unsupported';
 return 'ok';
}
