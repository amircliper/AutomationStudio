# Execution engine — Phase 5

## Boundaries

`core/workflow` owns declarative instructions and a bounded explicit-stack interpreter; `core/execution` owns run admission, timing, cancellation, retry and fault continuation. Neither depends on React, Chrome or Dexie. `RunStore` is the persistence port. Background is the single writer and uses `DexieRunStore` (schema v2). All commands and summaries go through the existing sender-authorized message protocol.

Phase 5 adds typed browser requests. Read-only waits poll at the configured interval. Before effects, persist wait.dispatched; clear it only with a committed acknowledged transition or certified precondition failure. Any unacknowledged effect on restart, timeout, stop, lost response or failed acknowledgment persistence is terminal OUTCOME_UNKNOWN (not resumable). Pause is rejected while a mutating action is in flight. A known pre-dispatch failure can use normal error policy. This is not an exactly-once guarantee or a server-side business confirmation. Explicit origin and selectors are enforced; full document identity/reconciliation and Chrome validation remain open.

## State and timing

- Queued, running, waiting, retrying, paused, interrupted, completed, stopped and failed. One mutation owner per nonterminal tab assignment; paused runs release admission capacity but retain ownership. Null tab is valid for logic-only execution.
- Run mode count (one or N), duration or forever until stopped. Each iteration starts with the immutable original input and isolated variables. Completed iteration count excludes partial iterations. Duration starts on admission, excludes manual pause and cold interruption, and ends the run at a safe transition boundary, including waits. User-visible condition-based completion can be expressed using workflow logic; a separate run-mode condition and watchers remain later work.
- `timing.delay` has `durationMs` as a declarative integer expression; `timing.waitForSignal` has a named key and polls the injected asynchronous probe. The latter is a test/adapter contract, not image recognition. `timeoutMs: null` means no deadline; otherwise expiry is inclusive (`now >= deadline`). `checkIntervalMs` starts after the preceding negative probe completes. The independent probe watchdog defaults to 10 seconds. A stalled read-only browser probe retries while its step deadline remains open; signal probe errors use the configured error policy. The production background deliberately has no signal probe adapter in this phase.
- Delay after successful nonterminal steps is applied independently; skipped or terminal instructions do not add a trailing delay. Stop prevents future work, aborts the current probe, and discards late results; it cannot reverse a dispatched browser action.
- One bounded interpreter transition per admitted run per tick. No busy loop. Independent run admission and probe capacity are configurable through settings. Due probes rotate fairly; pending waits do not occupy probe capacity between checks. All adapters must honor `AbortSignal`; timed-out uncooperative adapters can otherwise keep underlying work alive even when their logical slot is released.
- Error policies: retry with delay and bounded retries, pause for manual retry/skip, skip, stop (failed) and alternative branch. A retry restores the exact pre-fault logical checkpoint, not prior completed steps. A failed loop transition skipped exits that loop. Non-step faults and transition-budget exhaustion fail rather than loop indefinitely. Retry attempts count towards the interpreter transition budget.

## Checkpoint and recovery

`WorkflowInterpreter.checkpoint()` is a local structured-clone graph containing the full frame stack, shared scopes/maps, immutable workflow definitions, transition counters and result. `snapshot()` remains a detached diagnostic view. Local checkpoints are version 1 and not portable JSON or a trusted input from import files. The scheduler persists each committed transition, wait, command and fault in a single run row. Repository failure leaves the prior in-memory state authoritative. Full graph serialization is a correctness-first implementation; compact/incremental checkpoints, retention and large-workflow performance benchmarking are later work. Stop All commits each run separately, not as one atomic cross-run transaction.

Pause stores remaining deadline and next-check delays; admission after resume restores them. Cold browser restart marks active runs interrupted using the last persisted timestamp, conservatively freezing downtime, and requires explicit resume; assigned tabs require explicit rebinding. A closed tab also requires replacement. A session marker in `chrome.storage.session` distinguishes ordinary worker restarts from browser restart/reload. Within the same session, safe logical runs and read-only waits restore automatically; expired deadlines are checked again. Phase 5 also fails closed for persisted in-flight effect markers on every restart. Checkpoint integrity migration, storage quotas, detailed unknown-outcome reconciliation, document identity and tab session reattachment remain Phase 13 work.

The background uses a best-effort timer while awake and a 30-second periodic alarm while work exists; no fake keepalive. Chrome can suspend workers or throttle timers. Alarm timing and sub-second polling are not guaranteed when the browser is idle/minimized/asleep. The worker does not run with Chrome closed. The Phase 0 lab is separate.

## Internal protocol

All commands use `{version:1,id,command,payload}` and sender validation. `execution.start`: `{workflow, args, config:{tabId,mode,iterationDelayMs}}`, where mode is `{kind:"count",count:1}`, `{kind:"duration",durationMs:60000}` or `{kind:"forever"}`. `execution.list` and `execution.stopAll`: null payload. `execution.control`: `{runId,operation}` with pause/resume/stop/skip. `execution.rebind`: `{runId,tabId}`. The background validates tab existence on assignment/rebinding. Summaries contain status, step ID, iteration, counts, timing, safe error and reason only; no workflow contents, arguments or variable values. Paused/interrupted waits expose frozen remaining time rather than misleading absolute timestamps. Internal inspect is not exposed as a message. The user-facing monitor arrives in Phase 8.

Phase 6 adds scheduler-owned recording tab reservations. A recorded tab cannot be assigned a run and an owned run tab cannot start recording. Independent tabs continue.

## Phase 8 control contract

`execution.batchStart` accepts `{projectId, expectedVersion, tabIds, args, mode, iterationDelayMs}`. IDs must be unique; 1–50 per message. The project is loaded once from persistent storage and version-checked before dispatch. Each target returns `{tabId,ok:true,run}` or `{tabId,ok:false,error}`. Accepted means queued, not completed. No automatic retry on lost responses. `execution.list` is read-only and no longer kicks the scheduler. Summary includes workflowName, workflowRevision, mode, needsBinding, effectInFlight, action and stepName; no arguments or raw browser request values. Terminal summaries also include a stable end timestamp, recorded fault count, finish reason, and stop step name. The Tabs page shows the latest terminal report beside each tab; Executions initially shows all runs. Stop-all serializes with admission and cancels older pending admission via an in-memory epoch, but cannot undo already dispatched effects. See Phase 8 report for boundaries.


## Phase 9

Phase 9: `smartClick` starts with read-only `waitImage` polls. On positive result, `visionReady` is checkpointed; the next dispatch persists intent and rechecks the target. A safe IMAGE_NOT_FOUND resets to polling; unknown effect remains terminal. `vision.if` resolves its branch in the interpreter checkpoint; timed waits select Else on wait timeout; immediate probe failures use error policy. Existing pause and cancellation contracts apply.

## Phase 11 scheduled launches
ScheduleManager persists a launch claim in trusted Chrome local storage before passing a run to the existing Scheduler. The browser session, saved project version and target origin must match. A pending claim on recovery is unknown and disables future launches; missed due times are skipped, not replayed. Stop all disables schedules as well. Chrome alarms are best effort; exact timing is not guaranteed. Read-only browser result probes write validated values to the current interpreter scope and existing checkpoint; cancellation and timeout still apply.


## Phase 12

Phase 12 debugger: pause before enabled block steps; Continue bypasses a breakpoint once. Step Into/Over are persistent plans using the canonical interpreter stack. Waits and effects retain existing scheduler semantics. Timeline events commit with the run and retain the latest 200.


## Phase 13 recovery contracts
- Tab interruptions are serialized with scheduler transitions. An interruption is persisted before further dispatch; failed writes retain a worker-local barrier and are retried. Pending read results are invalidated; any unacknowledged durable effect becomes OUTCOME_UNKNOWN. Rebinding and resuming are separate explicit operations. Cold restart invalidates all nonterminal tab bindings, including previously rebound interrupted runs.
- Individual browser effect watchdog defaults to 30 seconds; the browser read-probe watchdog defaults to 10 seconds. A read-only browser probe that times out retries after its adapter settles while the step deadline remains open; a finite step deadline still faults. Effectful actions are never replayed after an uncertain timeout. A timed-out browser task is excluded from active probe capacity but retains a per-tab task lock until settlement. Cancellation is cooperative; no guarantee that Chrome cancels a sent command. An adapter that never settles may require browser/worker restart and manual inspection.
- Stop all keeps an in-memory barrier if a checkpoint write fails. The background persists a pending stop flag in trusted local Chrome storage before handling the request and clears it only when run stop and schedule disable complete. Startup checks the flag before dispatch. A failure to persist the flag is explicitly reported; no guarantee of durable stop in that case. No cross-store atomic transaction is claimed.
- Checkpoints remain full snapshots; no delta checkpoint optimization or automatic history pruning beyond existing timeline limits is claimed.


## Phase 14 — QA preview

Phase 14 adds serialized explicit terminal-history pruning. Active and uncertain runs are protected; store rechecks eligibility transactionally. Chrome emergency-stop command shares the trusted UI stop route, including schedule disabling.

## Phase 15B observer and diagnostic rules

The optional image watcher uses one read-only probe per eligible run, with its own cancellation and persisted next-check timestamp. It shares the browser task pool and per-tab lock; same-tab effects are never preempted or overlapped. A match pauses (freezing remaining run/step timing) or stops once. The persisted match is not rearmed by Resume. Probe errors are distinct from negative matches. Failure images are optional, local, bounded, and retained only in the owning RunRecord, never in general timeline exports. See PHASE_15B_REPORT.md for scope and limits.
