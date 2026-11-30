# Phase 4 manual validation

After successful dependency installation and `Build.cmd`, load the generated extension. Use the background worker console for diagnostics; the user-facing run monitor is Phase 8. Test only synthetic logic, not production sites. Inspect Chrome extension logs without sensitive inputs.

1. Run `pnpm demo:scheduler`, `pnpm test:core`, `pnpm test`; verify 65 core tests and Dexie upgrade/restore tests pass.
2. In dashboard DevTools, use the internal message protocol documented in `EXECUTION_ENGINE.md`. Submit a simple workflow consisting of `timing.delay` and `logic.return` with distinct run IDs assigned by the background. Use `execution.list` to inspect statuses. Assign existing tabs only or null for a logic run.
3. Start another short run during a 5-minute delay; it must finish independently. Close dashboard/popup; check statuses again later. Observe wake/alarm latency, not exact millisecond behavior.
4. Pause and resume; verify wait remaining time is retained. Close target tab and ensure run becomes interrupted, cannot resume without valid rebind. Stop All and ensure no subsequent logical transitions.
5. Stop service worker from Chrome tools while safe logical wait is pending; verify same-session recovery when alarm wakes it. Fully exit and reopen Chrome; verify active run interrupted with explicit Resume and rebind as required.
6. Compare settings and prior logs before/after v1 -> v2 update. Verify no broad host/debugger/scripting permissions in generated manifest. A named signal wait should fail/pause with PROBE_UNAVAILABLE, not fake image recognition.
7. Complete the separate Phase 0 real Chrome matrix before enabling browser effects. Test new dispatch ledger and ambiguous outcomes in Phase 5.
