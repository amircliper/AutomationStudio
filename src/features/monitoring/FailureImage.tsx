import { useState } from 'react';
import { request } from '../../shared/messaging/client.ts';
import { Button, Notice, Panel } from '../../shared/ui/primitives.tsx';
import type { FailureImage } from '../../core/monitoring/failure-image.ts';
import { toErrorInfo } from '../../core/errors/app-error.ts';
export function FailureImagePanel({id}:{id:string}) {
 const [image,setImage]=useState<FailureImage|null|undefined>(undefined),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function act(remove=false){setBusy(true);setError('');try{if(remove){await request('execution.clearFailureImage',{id});setImage(null);}else setImage(await request('execution.failureImage',{id}));}catch(e){setError(toErrorInfo(e).message);}finally{setBusy(false);}}
 return <Panel><div className="panel-heading"><div><h2>Failure screenshot</h2><p>Optional local diagnostic. May contain private data. Only the latest captured browser failure is retained.</p></div></div><div className="control-actions"><Button variant="secondary" disabled={busy} onClick={()=>void act()}>Reveal latest</Button>{image&&<><Button variant="ghost" onClick={()=>setImage(undefined)}>Hide</Button><Button variant="danger" disabled={busy} onClick={()=>void act(true)}>Delete screenshot</Button></>}</div>{error&&<Notice error>{error}</Notice>}{image===null&&<p>No screenshot saved.</p>}{image&&<><p className="muted">{new Date(image.at).toLocaleString()} · Step {image.stepId}</p><img alt="Captured browser failure" style={{maxWidth:'100%',height:'auto'}} src={`data:image/jpeg;base64,${image.jpeg}`}/></>}</Panel>;
}
