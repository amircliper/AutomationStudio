import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const pages=new Map([['/fixture.html','fixture.html'],['/virtual','fixture.html'],['/next.html','next.html'],['/frame.html','frame.html']]);
createServer(async(req,res)=>{const file=pages.get(new URL(req.url,'http://127.0.0.1:8767').pathname);if(req.method!=='GET'||!file){res.writeHead(404);res.end();return;}try{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(await readFile(new URL(file,import.meta.url)));}catch{res.end();}}).listen(8767,'127.0.0.1',()=>console.log('Phase 6 lab: http://127.0.0.1:8767/fixture.html'));
