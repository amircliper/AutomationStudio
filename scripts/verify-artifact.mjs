import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, relative, isAbsolute, sep } from 'node:path';
export function verifyArtifact(output,version){
 const manifest=JSON.parse(readFileSync(resolve(output,'manifest.json'),'utf8'));
 const require=(condition,message)=>{if(!condition)throw Error(message);};
 const file=(path)=>{require(typeof path==='string'&&path.length>0,'Missing extension entry path');const full=resolve(output,path),rel=relative(output,full);require(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep)&&existsSync(full)&&statSync(full).isFile()&&statSync(full).size>0,`Missing or invalid extension file: ${path}`);};
 // Inspect the direct script and stylesheet references emitted by WXT/Vite.
 // This is intentionally a check of generated entry HTML, not a general HTML
 // parser or a recursive JavaScript module graph validator.
 const htmlEntry=(path)=>{
  file(path);
  const html=readFileSync(resolve(output,path),'utf8').replace(/<!--[^]*?-->/g,'');
  let scripts=0;
  const local=(ref)=>{
   require(typeof ref==='string'&&ref.trim()===ref&&ref.length>0&&!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref)&&!ref.includes('\\'),`Nonlocal or invalid entry asset: ${ref} (${path})`);
   const url=new URL(ref,new URL(path,'https://extension.invalid/'));
   require(url.origin==='https://extension.invalid'&&!url.search&&!url.hash,`Nonlocal or invalid entry asset: ${ref} (${path})`);
   const asset=decodeURIComponent(url.pathname).replace(/^\//,'');file(asset);
  };
  for(const tag of html.matchAll(/<(script|link)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)){
   const attrs=new Map();
   for(const a of tag[2].matchAll(/([^\s=<>"'\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))attrs.set(a[1].toLowerCase(),a[2]??a[3]??a[4]??'');
   if(tag[1].toLowerCase()==='script'&&attrs.has('src')){local(attrs.get('src'));scripts++;}
   if(tag[1].toLowerCase()==='link'&&(attrs.get('rel')??'').toLowerCase().split(/\s+/).some(r=>r==='stylesheet'||r==='modulepreload'))local(attrs.get('href'));
  }
  require(scripts>0,`Missing external entry script: ${path}`);
 };
 require(manifest.manifest_version===3,'Manifest V3 required');require(manifest.version===version,'Manifest version differs from package version');
 require(manifest.background?.service_worker,'Missing background service worker');file(manifest.background.service_worker);htmlEntry(manifest.action?.default_popup);htmlEntry(manifest.side_panel?.default_path);
 htmlEntry('dashboard.html');htmlEntry('vision.html');file('picker-agent.js');file('recorder-agent.js');
 for(const path of Object.values(manifest.icons??{}))file(path);
 const allowed=new Set(['alarms','storage','debugger','activeTab','scripting','webNavigation','tabs','offscreen','sidePanel']);const perms=manifest.permissions??[];
 require(Array.isArray(perms)&&perms.every(p=>allowed.has(p)),'Unexpected required permission');require([...allowed].every(p=>perms.includes(p)),'Required permission missing');
 require(!manifest.host_permissions?.length&&!manifest.optional_host_permissions?.length,'Unexpected host permissions');require(!manifest.externally_connectable,'Unexpected external messaging permission');
 require(!manifest.content_scripts?.length,'Unexpected persistent content scripts');
 require(manifest.commands?.['open-workspace']&&manifest.commands?.['emergency-stop']&&manifest.commands?.['run-workflow'],'Missing shortcut commands');
 const csp=manifest.content_security_policy?.extension_pages??'';require(csp.includes("script-src 'self'")&&!/'unsafe-eval'|'unsafe-inline'|https?:/i.test(csp),'Unexpected extension CSP');
 if(csp.includes("'wasm-unsafe-eval'")){for(const asset of ['worker.min.js','eng.traineddata.gz','tesseract-core-lstm.wasm.js'])file(`ocr/${asset}`);}
 require(csp.includes("'wasm-unsafe-eval'"),'Local OCR requires WASM CSP');
 // This is a structural check, not a complete security or store review.
 return 'Manifest, required entry files and direct HTML assets, permissions, shortcuts and CSP verified';
}
