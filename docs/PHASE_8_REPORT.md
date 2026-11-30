# Phase 8 — Multi-tab Control Center

Version 0.8.0. Cumulative source based on Phase 7. Offline core validated; this is not a production-ready build.

## Implementation

- Browser Tabs: all non-incognito windows, local title/origin, active/frozen/discarded status when reported by Chrome, recording and run ownership, search, multi-selection, explicit target navigation and assignment.
- Executions: actual scheduler summaries, current action/step, revision, count progress, wall-clock elapsed duration, wait/deadline, retry, error, status filters and per-run controls. No invented counters. Poll every 1.5 s while the surface is mounted, with single outstanding request; failed/stale refresh disables new starts/resumes.
- Launch: saved project revision checked on the background side, a single snapshot for the batch, one independent Run per accepted tab; validated typed inputs, count/duration/forever, delay between iterations, explicit effect confirmation. No arbitrary JavaScript. Individual errors are reported without rolling back accepted runs.
- Popup and Side Panel: compact current-tab controls; close the popup without cancelling execution. Dashboard provides global Stop all, with explicit confirmation and warning about dispatched effects.
- Background: validates HTTP(S), excludes incognito, Chrome Web Store, pending navigation, discarded/frozen targets; checks picker and scheduler ownership. Start/rebind/control requests share the existing launch serialization. Stop-all advances a launch epoch so an earlier queued launch or later batch member cannot be admitted after the barrier check. A start already in the commit window may finish before the serialized stop operation. The stop request does not undo effects already dispatched; if persistence or messaging fails, status is uncertain and must be inspected. New explicitly requested launches after the stop request can run after the stop barrier.
- Recovery: ignore stale tab ownership for runs requiring explicit binding; never resume such a run without binding; closing a reused tab cannot alter an old unbound run.
- No database schema changes (v4). Run summaries are derived from persisted records, not stored as new columns. `tabs` permission added for cross-window metadata; titles can themselves contain private text, so not logged or persisted by Control Center. No new dependencies.

## Validation

147 Node core tests (132 existing plus 15 new), strict core typecheck, and 59 TypeScript source syntax/relative-import checks. All passed. These tests use mock transports and stores; they do not prove UI rendering, Chrome runtime behavior, or IndexedDB integration. The npm registry continues to fail DNS resolution (EAI_AGAIN), so React/WXT full typecheck, dependency integration and build were not run. Earlier Phase 0 actual Chrome acceptance gate remains open. See manual matrix.

## Decisions and limits

- Single batch request capped at 50 tab IDs as an input-size defense, not a global run cap; additional batches may be submitted. Capacity remains configurable; waiting runs still count against configured admitted-run capacity, while releasing probe slots between checks.
- Batch response is not atomic; already-accepted runs may execute while other targets are validated. No automatic retry of a launch after transport timeout. Local client timeout can precede completion; inspect run list.
- Live means polling, not a real-time guarantee under Chrome throttling. Current action label may represent the last interpreter transition. Elapsed is wall-clock and includes pauses. Existing persisted timestamps and historical records are retained; virtualized/paginated full history is deferred to Phase 12.
- Visibility of frozen tabs depends on Chrome version (optional property). No automated reactivation of suspended tabs. Actual browser input reliability remains unverified.
- Same Chrome profile shares site cookies/session. Run variables/checkpoints are independent, not isolated website accounts. Never run against real sites without reviewing the workflow.
- Image waiting is not implemented yet; the existing signal and element-wait infrastructure is ready for Phase 9. Signal probes without a provider still fail safely. No claims of recognition or background screenshot success.
