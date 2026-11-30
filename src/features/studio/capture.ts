const KEY='automationStudioVisionCapture';
interface Capture {data:string;origin:string;createdAt:number}
export async function captureCurrentTab(tabId:number,windowId:number):Promise<void>{
 const [tab]=await chrome.tabs.query({active:true,windowId});if(tab?.id!==tabId||!tab.url||!/^https?:\/\//i.test(tab.url)||tab.incognito)throw new Error('Open the target web page and retry.');
 const data=await chrome.tabs.captureVisibleTab(windowId,{format:'png'});const [current]=await chrome.tabs.query({active:true,windowId});if(current?.id!==tabId||current.url!==tab.url)throw new Error('The active page changed during capture.');if(data.length>4_000_000)throw new Error('Screenshot is too large. Import a cropped image instead.');
 await chrome.storage.session.set({[KEY]:{data,origin:new URL(tab.url).origin,createdAt:Date.now()} satisfies Capture});
}
export async function takeCapture():Promise<Capture>{const raw=(await chrome.storage.session.get(KEY))[KEY] as Capture|undefined;await chrome.storage.session.remove(KEY);if(!raw||Date.now()-raw.createdAt>600_000||!raw.data.startsWith('data:image/png;base64,'))throw new Error('No recent capture. Open the target page popup and choose Capture image.');return raw;}
