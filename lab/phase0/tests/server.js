import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('./fixture.html',import.meta.url));
const server=createServer((req,res)=>{if(req.method!=='GET'||new URL(req.url,'http://127.0.0.1:8765').pathname!=='/fixture.html'){res.writeHead(404);res.end('Not found');return;}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html);});server.on('error',e=>{console.error(e.message);process.exitCode=1;});server.listen(8765,'127.0.0.1',()=>console.log('Automation Lab fixture: http://127.0.0.1:8765/fixture.html\nKeep this window open during tests. Press Ctrl+C to stop.'));
