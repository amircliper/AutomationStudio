import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, type Settings } from '../../core/settings/settings.ts';
import type { LogEntry } from '../../core/logging/log.ts';
import { toErrorInfo } from '../../core/errors/app-error.ts';
import { request } from '../../shared/messaging/client.ts';
export function useWorkspace(){
 const [settings,setSettings]=useState<Settings>({...DEFAULT_SETTINGS});
 const [logs,setLogs]=useState<LogEntry[]>([]);
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const busy=useRef(false); const queued=useRef(false); const channel=useRef<BroadcastChannel|null>(null);
 const load=useCallback(async(check=true):Promise<void>=>{
  if(busy.current){queued.current=true;return;}busy.current=true;
  if(check){setStatus('loading');setError('');}
  try{if(check)await request('foundation.health',null);const current=await request('settings.get',null);const events=await request('logs.recent',null);setSettings(current);setLogs(events);setStatus('ready');setError('');}
  catch(e){setStatus('error');setError(toErrorInfo(e).message);}finally{busy.current=false;if(queued.current){queued.current=false;void load(false);}}
 },[]);
 useEffect(()=>{void load();const bc=new BroadcastChannel('automation-studio-settings-v1');channel.current=bc;bc.onmessage=e=>{if(e.data==='settings-changed')void load(false);};return()=>{bc.close();channel.current=null;};},[load]);
 useEffect(()=>{document.documentElement.dataset.theme=settings.theme;},[settings.theme]);
 async function save(next:Settings){
  if(busy.current||status!=='ready')return false;busy.current=true;setSaving(true);setError('');setNotice('');
  try{const saved=await request('settings.save',next);setSettings(saved);setNotice('Settings saved.');channel.current?.postMessage('settings-changed');try{setLogs(await request('logs.recent',null));}catch{setError('Settings were saved, but recent activity could not be refreshed.');}return true;}
  catch(e){setError(toErrorInfo(e).message);return false;}finally{busy.current=false;setSaving(false);if(queued.current){queued.current=false;void load(false);}}
 }
 return {settings,logs,status,saving,error,notice,load,save,clearNotice:()=>setNotice(''),clearError:()=>setError('')};
}
export type Workspace = ReturnType<typeof useWorkspace>;
