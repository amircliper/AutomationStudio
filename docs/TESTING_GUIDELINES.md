# Testing guidelines

Offline core: `pnpm check:core` and `pnpm test:core` (Node 22 with experimental type transform). Tests use injected in-memory repository and clock; this verifies domain and protocol logic, not the actual database. Full validation: `pnpm check:source` (syntax and relative import existence only), `pnpm typecheck`, `pnpm test` (Vitest with fake-indexeddb and jsdom UI tests), `pnpm build`. Phase 2 offline tests cover command palette filtering, exact sidepanel sender and health state. UI tests cover theme drafts, save/discard, external change detection and disconnected state. The Phase 2 manual UI matrix covers actual layout, gestures and accessibility. Integration cases verify concurrent initialization, persistence after reopen, transaction rollback and log retention. Real Chrome installation and UI smoke checks are manual until Playwright integration is added. Test fixture only for the Phase 0 lab; no production site data in tests.

Future scheduler tests must cover parallel waits, cancellation, deadlines, pause/resume, retries, worker restart, ambiguous outcomes and resource fairness. Adapter tests must cover inactive tabs, zoom/DPR, frames, minimized windows and debugger detach. Final phase requires soak, stress, security and UX testing. Keep raw test results, mark blocked checks explicitly, and do not infer integration success from mocks.

Phase 6 requires recorder unit tests, selector DOM tests, v3 database upgrade and real Chrome matrix. Explicitly distinguish acknowledged-event retention from lossless capture.


## Phase 7

Phase 7 adds offline immutable tree/history/template/project/picker mock tests and a pending schema-v4 migration/concurrency integration test. See PHASE_7_MANUAL_MATRIX.md. UI browser tests and full typecheck still require installed dependencies.


## Phase 9

Phase 9: verify the mock adapter and matcher independently, then run `PHASE_9_MANUAL_MATRIX.md` on actual Chrome. A simulated clock and synthetic raster do not prove browser background operation.


## Phase 10

Phase 10 adds malformed package, dedup/hydration, version metadata and command tests. Run v5 transaction/migration and manual matrix before release.


## Phase 12

Phase 12 requires breakpoint, step into/over, independent waits, timeline atomicity and bounds, restart persistence, and explicit watch tests; real Chrome manual matrix is separate.


## Phase 14 — QA preview

Run `pnpm release:verify` after installation; retain `qa-results/verification.json` and logs. Core tests include structural artifact fixtures, mocked stress and simulated long wait. Integration globs include both TS and TSX. Complete RELEASE_ACCEPTANCE.md for real runtime verification.
