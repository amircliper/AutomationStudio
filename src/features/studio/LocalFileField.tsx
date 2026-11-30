import { useEffect, useRef, useState } from 'react';
import { encodeFile, MAX_FILE_BYTES, type PortableFile } from '../../core/browser/files.ts';
import { Button, Notice } from '../../shared/ui/primitives.tsx';
export function LocalFileField({file,onChange}:{file:PortableFile|null;onChange:(file:PortableFile|null)=>void}){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);const epoch=useRef(0);const latest=useRef(onChange);latest.current=onChange;
 useEffect(()=>()=>{epoch.current++;},[]);
 async function select(f:File){const token=++epoch.current;setError('');setBusy(true);try{if(f.size>MAX_FILE_BYTES)throw Error('limit');const next=encodeFile(f.name,new Uint8Array(await f.arrayBuffer()));if(epoch.current===token)latest.current(next);}catch{if(epoch.current===token)setError('Choose a file up to 256 KiB with a safe ASCII filename.');}finally{if(epoch.current===token)setBusy(false);}}
 return <fieldset className="studio-field"><legend>Local file</legend><p>{file?`${file.name} · ${Math.floor(file.base64.length*3/4)-(file.base64.endsWith('==')?2:file.base64.endsWith('=')?1:0)} bytes`:'No file selected'}</p><label>Choose file<input type="file" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void select(f);}}/></label><Button variant="secondary" size="small" disabled={!file||busy} onClick={()=>{epoch.current++;onChange(null);}}>Remove file</Button>{error&&<Notice error>{error}</Notice>}<small>File bytes are stored unencrypted in saved projects, versions, exports, backups and run checkpoints. Do not select secrets or personal files you do not intend to share.</small></fieldset>;
}
