import { readFile } from 'node:fs/promises';
import { WorkflowInterpreter } from '../src/core/workflow/index.ts';
const workflow=JSON.parse(await readFile(new URL('../examples/logic-workflow.json',import.meta.url),'utf8'));
const engine=new WorkflowInterpreter(workflow,{items:[1,-2,3,4]});
// Synthetic data only. Do not log production variable contents by default.
for(let i=0;i<1000;i++){
  const event=engine.advance();
  if(event.type==='step')console.log(`${event.stepId}: ${event.action}`);
  if(event.status!=='running'){
    const state=engine.snapshot();
    console.log(JSON.stringify({status:state.status,result:state.result,transitions:state.transitions},null,2));
    if(state.status!=='completed'||state.result!==16)process.exitCode=1;
    break;
  }
  if(i===999)throw new Error('Demo exceeded its transition budget.');
}
