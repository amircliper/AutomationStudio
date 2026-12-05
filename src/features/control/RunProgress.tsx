import { terminal, type RunSummary } from '../../core/execution/model.ts';
import { formatDuration, runProgress } from '../../core/control/model.ts';

export function RunProgress({run,now}:{run:RunSummary;now:number}) {
 const progress=runProgress(run,now);
 const count=run.mode.kind==='count';
 const duration=run.mode.kind==='duration';
 const indefinite=progress.percent===null;
 const ended=terminal(run.status);
 const title=run.mode.kind==='count'?`${run.completedIterations} of ${run.mode.count} iterations`:run.mode.kind==='duration'?(progress.remainingMs===null?`Time limit ${formatDuration(run.mode.durationMs)}`:`${formatDuration(run.mode.durationMs-progress.remainingMs)} of ${formatDuration(run.mode.durationMs)}`):'Until stopped';
 const percentage=progress.percent===null?null:Math.round(progress.percent);
 return <div className="control-progress" aria-label={`${run.workflowName} progress`}>
  <div className="control-progress-heading"><strong>{title}</strong><span>{percentage===null?(ended?'Ended':'In progress'):`${percentage}%`}</span></div>
  {(!indefinite||!ended)&&<div className={`control-progress-track${indefinite?' is-indeterminate':''}${run.status==='paused'||run.status==='interrupted'?' is-suspended':''}`} role="progressbar" aria-label={count?'Completed iterations':duration?'Elapsed run duration':'Run until stopped'} aria-valuemin={indefinite?undefined:0} aria-valuemax={indefinite?undefined:100} aria-valuenow={progress.percent===null?undefined:percentage!} aria-valuetext={indefinite?'Runs until stopped':undefined}><span style={indefinite?undefined:{width:`${progress.percent}%`}}/></div>}
  <div className="control-progress-meta">
   {!count&&<span>{run.completedIterations} completed</span>}
   <span>Elapsed {formatDuration(progress.elapsedMs)} <small>wall time</small></span>
   {duration&&progress.remainingMs!==null&&<span>{formatDuration(progress.remainingMs)} remaining</span>}
   {progress.averageMs!==null&&<span>≈ {formatDuration(progress.averageMs)} per completion <small>wall average</small></span>}
  </div>
 </div>;
}
