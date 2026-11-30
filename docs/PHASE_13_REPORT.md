# Phase 13 — Recovery & Resilience

Version 0.13.0. Cumulative source based on Phase 12. This is a source delivery, not a release or browser validation claim.

## Delivered
- Scheduler lifecycle interruptions for close, replacement, freeze, discard, unavailable targets, and externally canceled debugger sessions. Bound nonterminal runs preserve remaining wait, invalidate pending probes and require explicit rebinding then resume. A pending fault remains a fault; an unacknowledged dispatched effect becomes terminal OUTCOME_UNKNOWN and cannot be auto-retried. The same recovered tab can be selected again. Startup checks existing tab eligibility before normal dispatch. Chrome versions that do not report the frozen property cannot supply that event.
- Cold restart invalidates tab bindings on already interrupted runs too, closing a stale-ID edge case. Same-session persisted logical waits retain their original deadlines; full browser restart freezes remaining time at last saved checkpoint and requires user confirmation.
- Independent per-operation watchdogs: existing 10-second default for read/probe, 30-second default for effects, capped by step deadline. A hung browser task releases global probe capacity at watchdog expiry but remains quarantined on its tab until adapter settlement. Late results cannot advance canceled/expired runs. Cancellation is cooperative; no guarantee of canceling a CDP command sent to Chrome.
- Storage-failure barriers for tab interruption and Stop all; a failed write cannot permit subsequent scheduler dispatch while the barrier is pending in the same worker. Emergency Stop uses trusted local Chrome storage as a pending marker, checked at startup; clears only after successful run and schedule stop. A storage failure writing the marker is explicitly reported. No cross-store transaction or guaranteed durable stop when storage fails is claimed.
- Resume, Skip and debug stepping validate tab eligibility; Chrome transport validates eligibility at attach; user receives a recovery notice in Control Center. Existing workflow origin checks remain in the adapter. Neither rebinding nor a tab becoming ready automatically starts a run.
- Version metadata and engineering documents updated. IndexedDB schema stays v5, no dependencies or permissions added. Phase 0 lab unchanged.

## Verified
- `npm run check:core`: passed.
- `npm run test:core`: 237 passed, 10 new and 227 prior, zero failures. Fake time and in-memory persistence; actual watchdog timer test with a mock adapter. See `phase13-test-results.txt`.
- `npm run check:source`: 78 TypeScript files syntax/transpile and relative imports checked using global TypeScript; not a full project typecheck.
- Registry DNS lookup returned no address. Full dependencies, WXT production build, real IndexedDB, real Chrome lifecycle and visual QA remain pending.

## Open gates and decisions
- Real Chrome lifecycle events, CDP detach/reattach, screenshot/input on inactive/minimized tabs, alarm timing and emergency-stop marker recovery must be exercised with the manual matrix. Freeze/Discard require explicit rebind, not automatic reactivation. No automatic DevTools reconnection while effects are uncertain.
- A quarantined hung CDP call may never settle; the same tab cannot be reused until settlement or a restart. Reinspect the website and old run before a new action. Other tabs can use the freed scheduler slots; this does not prove Chrome itself releases underlying resources. No exact timing guarantee during worker suspension. No automatic replay of missed schedules.
- Worker-local interruption barriers are not themselves durable if storage is unavailable and the worker is killed before commit. Startup reconciliation checks current tab state, not a full historical document identity ledger. Stop marker cannot protect against failure before its first successful write. Stop all cannot undo an action already sent.
- Checkpoints are full snapshots; delta storage, retained-run cleanup and encryption not implemented. Screenshot on failure remains deferred. Prior partial features remain: OCR/pixel text, native XLSX, HTTP Request, independent concurrent watcher, generic file actions, configurable shortcuts. Recorder coverage and all prior manual/browser gates remain open. Do not claim release readiness until these are completed or explicitly scoped out.
