import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const pages=new Map([['/fixture.html','fixture.html'],['/frame.html','frame.html']]);
createServer(async(req,res)=>{const file=pages.get(new URL(req.url,'http://127.0.0.1:8766').pathname);if(req.method!=='GET'||!file){res.writeHead(404);res.end();return;}try{const html=await readFile(new URL(file,import.meta.url));res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html);}catch{res.writeHead(500);res.end();}}).listen(8766,'127.0.0.1',()=>console.log('Phase 5 lab: http://127.0.0.1:8766/fixture.html'));
