import { AppError } from '../../core/errors/app-error.ts';
import { parseResponse, type Command, type Commands } from './protocol.ts';
export async function request<K extends Command>(command: K,payload: Commands[K]['input']): Promise<Commands[K]['output']> {
  const id=crypto.randomUUID();
  let response: unknown;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    response=await Promise.race([chrome.runtime.sendMessage({version:1,id,command,payload}),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new AppError('MESSAGE_UNAVAILABLE')),10000);})]);
  } catch { throw new AppError('MESSAGE_UNAVAILABLE'); }
  finally { if(timer!==undefined) clearTimeout(timer); }
  return parseResponse(command,id,response);
}
