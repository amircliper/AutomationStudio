# Phase 4 delivery report — 0.4.0

Implemented the execution scheduler, run states, configurable admission and independent asynchronous probe capacity, timing, finite/unlimited waits, count/duration/forever execution, pause/resume/stop/stop-all, error policy continuation, tab ownership/rebind, full logical checkpoints and the background integration. Database schema v2 adds the run table without deleting prior stores. New permissions: alarms and storage; no host, debugger or scripting permission. Existing Phase 0 lab is preserved. No new package dependencies.

## Evidence

- `npm run check:core`: passed with installed TypeScript compiler.
- `npm run test:core`: 65/65 tests, 23 new relative to Phase 3, including concurrency, mock signal match after simulated minutes, timeout, retry, pause, rebind, cancellation, resource fairness, structured-clone restore, failed storage commit and typed messaging.
- `npm run demo:scheduler`: passed; independent run completed while the first waited, then both completed after simulated 180,000 ms. Not a real image test.
- `npm run check:source`: 36 TypeScript files syntax/transpile and relative imports passed using the available global compiler (temporary symlink removed).
- Actual npm registry DNS resolution remains unavailable in this environment. Full dependency install, WXT typecheck/build, React tests, Dexie/IndexedDB integration (including new upgrade and restore tests), alarm/worker lifecycle on Chrome, actual background timing and prior Phase 0 real Chrome gate remain unverified. No installable production build supplied.

## Design decisions and remaining limitations

Core logic only; no DOM/CDP/vision provider or new UI monitor. Polling probe is an injected test/adapter interface. Production background intentionally fails unsupported probe requests. Awake timers and 30-second Chrome alarms are best effort; exact background detection latency cannot be promised. Safe same-session logical recovery is implemented, cold browser restart needs confirmation and tab rebind. Before adding any site mutations, Phase 5 must implement durable dispatch intent/outcome verification and unknown-outcome protection. Compact checkpoints, run retention, aggregate memory limits, durable history events, watcher and condition run mode remain later phases. The full graph is stored unencrypted; secrets must not be used until secret-handling support exists. Stop All uses individual committed transitions, not a global atomic operation. A probe that ignores cancellation can continue underlying work after logical watchdog expiry. See `EXECUTION_ENGINE.md` for precise semantics. No claim of production readiness.
