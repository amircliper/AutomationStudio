// Static isolated-world function. Inputs are data, never code. All methods are effects.
export async function pageHttp(url:string,method:'GET'|'POST',body:string):Promise<{status:number;ok:boolean;body:string}>{
 const target=new URL(url);if(target.origin!==location.origin||target.username||target.password||target.hash||!['GET','POST'].includes(method))throw Error('Invalid request');
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);
 try{const response=await fetch(target.href,{method,credentials:'same-origin',redirect:'error',cache:'no-store',signal:controller.signal,...(method==='POST'?{body,headers:{'Content-Type':'application/json'}}:{})});const reader=response.body?.getReader();let size=0;const chunks:Uint8Array[]=[];
 if(reader){try{for(;;){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>262144){await reader.cancel();throw Error('Response too large');}chunks.push(r.value);}}finally{reader.releaseLock();}}const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}return {status:response.status,ok:response.ok,body:new TextDecoder().decode(bytes)};}finally{clearTimeout(timer);}
}
