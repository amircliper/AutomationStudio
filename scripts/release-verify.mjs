// Reproducible, fail-closed automated QA. Does not approve a store release.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyArtifact } from './verify-artifact.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const qa=resolve(root,'qa-results'), output=resolve(root,'.output/chrome-mv3');
rmSync(qa,{recursive:true,force:true});
mkdirSync(qa,{recursive:true});
const report={version:JSON.parse(readFileSync(resolve(root,'package.json'),'utf8')).version,startedAt:new Date().toISOString(),node:process.version,platform:process.platform,automated:'pending',manual:'required',stableReleaseApproved:false,steps:[]};
const save=()=>writeFileSync(resolve(qa,'verification.json'),JSON.stringify(report,null,2)+'\n');
function log(name,status,detail){report.steps.push({name,status,detail});save();console.log(`[${status.toUpperCase()}] ${name}: ${detail}`);}
// Do not permit a stale build to satisfy a current verification attempt.
rmSync(output,{recursive:true,force:true});
const [major,minor]=process.versions.node.split('.').map(Number);
if(major<22||(major===22&&minor<12)){log('runtime','failed','Node.js 22.12+ required');report.automated='failed';save();process.exit(1);}
function run(script){
 // The script names are fixed constants, not user input. npm can invoke the
 // installed local package executables even when pnpm performed the install.
 const r=spawnSync(process.platform==='win32'?'npm.cmd':'npm',['run',script],{cwd:root,encoding:'utf8',shell:process.platform==='win32',timeout:15*60*1000,maxBuffer:64*1024*1024,env:process.env});
 const filename=script.replaceAll(':','-')+'.log';writeFileSync(resolve(qa,filename),`${r.stdout??''}\n${r.stderr??''}\n${r.error?.message??''}`);
 const ok=r.status===0&&!r.error;log(script,ok?'passed':'failed',`${filename}; exit=${r.status??'none'}`);return ok;
}
const scripts=['check:core','check:source','test:core','typecheck','test','build'];
let ok=true;
for(const script of scripts){if(!ok){log(script,'blocked','An earlier automated gate failed');continue;}ok=run(script);}

if(ok){try{log('artifact','passed',verifyArtifact(output,report.version));}catch(e){ok=false;log('artifact','failed',String(e.message));}}else log('artifact','blocked','Build not verified');
report.automated=ok?'passed':'failed';report.finishedAt=new Date().toISOString();save();
console.log(`Automated QA ${report.automated}. Manual Chrome, visual, security and scope gates remain REQUIRED. No stable release approval. Report: ${resolve(qa,'verification.json')}`);
process.exitCode=ok?0:1;
