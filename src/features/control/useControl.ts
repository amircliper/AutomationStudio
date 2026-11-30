import { useCallback, useEffect, useRef, useState } from 'react';
import { describeTab, type BrowserTab } from '../../core/control/model.ts';
import type { RunSummary } from '../../core/execution/model.ts';
import type { RecordingSummary } from '../../core/recording/model.ts';
import { toErrorInfo } from '../../core/errors/app-error.ts';
import { request } from '../../shared/messaging/client.ts';
export function useControl(){
 const [tabs,setTabs]=useState<BrowserTab[]>([]),[runs,setRuns]=useState<RunSummary[]>([]),[recordings,setRecordings]=useState<RecordingSummary[]>([]),[error,setError]=useState(''),[updated,setUpdated]=useState(0),[now,setNow]=useState(Date.now());
 const mounted=useRef(false),pending=useRef(false),again=useRef(false);
 const refresh=useCallback(async()=>{if(pending.current){again.current=true;return;}pending.current=true;try{const [raw,rs,rec]=await Promise.all([chrome.tabs.query({}),request('execution.list',null),request('recording.list',null)]);if(mounted.current){setTabs(raw.map(describeTab).filter((t):t is BrowserTab=>t!==null));setRuns(rs);setRecordings(rec);setUpdated(Date.now());setError('');}}catch(e){if(mounted.current)setError(toErrorInfo(e).message);}finally{pending.current=false;if(again.current&&mounted.current){again.current=false;void refresh();}}},[]);
 useEffect(()=>{mounted.current=true;void refresh();const update=()=>void refresh();const timer=setInterval(()=>{setNow(Date.now());void refresh();},1500);chrome.tabs.onUpdated.addListener(update);chrome.tabs.onRemoved.addListener(update);chrome.tabs.onCreated.addListener(update);chrome.tabs.onActivated.addListener(update);return()=>{mounted.current=false;clearInterval(timer);chrome.tabs.onUpdated.removeListener(update);chrome.tabs.onRemoved.removeListener(update);chrome.tabs.onCreated.removeListener(update);chrome.tabs.onActivated.removeListener(update);};},[refresh]);
 return {tabs,runs,recordings,error,updated,now,refresh};
}
