# Phase 12 — Monitoring & Debugging

Version 0.12.0. Cumulative source based on the delivered Phase 11 archive. Partial phase delivery: screenshot-on-failure and browser validation remain open.

## Delivered
- History dashboard with real stored run counts, status/search filters, newest-first records and live refresh every 1.5 seconds while open. Inspect directly from Studio test and Control Center execution cards. Start a test paused before any actions and automatically open the inspector.
- Persistent bounded structural timeline (latest 200 events per run, monotonic sequence). State changes, interpreter step transitions, durable dispatch intent, fault (even skipped faults), completed iterations, and breakpoint pauses. The `step` event represents interpreter progression, not confirmation of a browser/server side effect. `dispatch` means the intent was persisted, not confirmation that the action occurred. Repeated unchanged probes do not create an event. Timeline and checkpoint commit in the same RunStore write; failed writes do not publish state. JSON timeline export excludes values, input payloads, screenshot content, and raw URLs. Existing records without a timeline are supported without backfilling invented events.
- Per-run breakpoints are configured while safely paused; all workflow/function/branch step IDs are eligible. Break before enabled steps, resume bypasses the current breakpoint once, and the same breakpoint can hit again on a later iteration. Debugger state persists with the run. Step Into stops before the next enabled action (including function/branch children); Step Over stops at the next enabled action at the same or shallower interpreter stack depth, unless a configured breakpoint or fault interrupts sooner. Both honor normal wait, delay, retry, cancellation, tab ownership and dispatch protection. A terminal action may complete the run rather than pause. Debug commands are unavailable when a wait, fault or unresolved tab binding is present. Debugger controls do not execute a second interpreter.
- Current active local/workflow variable names and opt-in value previews, limited to 2,048 characters and depth 8, not added to timeline. Preview is a snapshot, not an automatic watch of values; it may contain private data. Existing run checkpoints are not encrypted. Inspect result shows safe error codes, wait state, attempt, next step when the next frame is a block, transitions and call depth. Structural transitions may temporarily have no next action.
- Typed detail, watch and debug messaging routes with the same trusted extension sender and launch guard. No new permissions or dependencies. Optional timeline/debug fields are stored in the existing runs object store; schema stays v5.

## Verified in this environment
- `npm run check:core`: passed (strict core).
- `npm run test:core`: 227/227 passed, 213 prior + 14 new. In-memory run store and simulated time; no Chrome test. See phase12-test-results.txt.
- `npm run check:source`: 77 TypeScript files syntax/transpile and relative imports verified using a temporary local symlink to global TypeScript; not a full React/WXT typecheck. Symlink removed from delivery.
- Registry DNS lookup yielded no address. Full dependencies, WXT build, React UI and actual IndexedDB/Chrome integration remain unverified.

## Limits and open items
- Screenshot on Failure is not implemented. It must be an explicit opt-in with tab/document identity, bounded storage/retention, privacy warnings and a safe capture path that does not race a replacement run or mask the original fault. No screenshot is fabricated or saved automatically.
- Latest 200 structural events only; older events are pruned. History lists all retained runs using the existing summary API and shows the latest 200 matches; no server paging or automatic run retention yet. Breakpoint UI shows first 250 matching step IDs and allows up to 500 breakpoints per run. Variable names limited to 200 per scope. Persistent checkpoints still contain user data; no new encryption or retention mechanism.
- Step Over follows interpreter stack depth, not a JS debugger; loop and nested workflow semantics follow the canonical interpreter. A running action cannot be undone. Debugging during effect dispatch or unresolved error is not supported. Timer behavior in real Chrome remains subject to lifecycle limits.
- Prior open items remain open: OCR, native XLSX, HTTP Request, independent Watcher, generic upload/download/file actions, keyboard workflow triggers, complete real-browser verification. Do not publish until gates are addressed or scope is explicitly narrowed.

Next: Phase 13 — Recovery & Resilience.
