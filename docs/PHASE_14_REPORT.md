# Phase 14 — Quality Assurance & Release preparation

**Version 0.14.0 — QA preview / cumulative source. Release status: BLOCKED.**

## Changes in this delivery

- Retained execution history can be pruned explicitly in History (older than 7, 30, or 90 days). The scheduler serializes deletion with execution mutations, removes only old terminal runs, preserves OUTCOME_UNKNOWN records, and conservatively preserves records on tabs with unsettled tasks. The database transaction rechecks terminal status and uncertainty before deleting any row; memory is changed only after storage succeeds. No automatic deletion or schema change. Results and timelines belonging to removed runs are deleted with them. Uncertain records still require a future explicit resolution/retention policy.
- Added two Chrome commands (open workspace, emergency stop). Both are intentionally unassigned by default. Emergency stop calls the same shared durable stop route as the trusted UI, including schedule disabling. It cannot undo already-dispatched actions or stop recording. A failed shortcut stop attempts to show a warning badge/title; absence of a badge is not confirmation. Per-workflow bindings remain open. Real Chrome command behavior has not been tested.
- Added explicit `sidePanel` permission to the manifest configuration for the existing side-panel UI. No new dependencies or broad host permissions. IndexedDB stays schema v5.
- Fixed Vitest's integration glob to include TSX tests, including the previously excluded Studio UI test. The tests have not run here because dependencies are unavailable.
- Clarified QA preview status in the UI and README. Performance mode is stored, but automatic performance-mode tuning is not implemented. Run and task capacity settings are enforced.
- Added automated fail-closed QA pipeline, structural artifact validation, report/log generation, and Windows Build.cmd/CI integration. Old Chrome output is removed before verification. CI artifacts are labelled QA preview, not store-ready. Existing dependency versions remain pinned; transitive lockfile must be generated on the first successful online install, then committed.

## Actual validation

- `check:core`: passed with the globally available TypeScript compiler. Not the pinned full WXT compiler/typecheck.
- `check:source`: passed syntax/transpile and relative import existence checks across 78 TypeScript source/test/config files. Not a full typecheck.
- `test:core`: 246 passed, 0 failed (237 previous + 9 new). See `phase14-test-results.txt`.
- Scheduler stress test: 40 tab-bound runs, 20 iterations each (800 completed iterations), 8 admitted concurrently at most; in-memory persistence and synthetic clock. Six-hour simulated infinite wait across six same-session scheduler restarts with 30 independent completed iterations. Not a physical Chrome or real-time soak test.
- Artifact validator: tested against synthetic fixture files, including malformed permissions, unsafe CSP, stale version, path escape and missing file cases. No actual WXT artifact was available.
- Additional IndexedDB cleanup integration test written, unexecuted.
- `release:verify` actually ran. Core and source checks and core tests passed. Full typecheck failed with exit 127 (`wxt: not found`); subsequent integration test/build/artifact gates were blocked. See `phase14-verification.json` and `phase14-build-blocker.txt`.
- `npm ping --fetch-retries=0 --fetch-timeout=5000` failed with EAI_AGAIN for registry.npmjs.org. Managed Chromium policy contains `ExtensionInstallBlocklist: ["*"]` and `URLBlocklist: ["*"]`. No attempt to alter or bypass these policies. No actual Chrome/React visual/IndexedDB integration testing or production ZIP created.

## Release blockers (not silently removed from scope)

- OCR / Find Text on image, native XLSX, HTTP Request, independent concurrent watcher, generic upload/download/file actions, per-workflow shortcuts, automatic screenshot on failure, and full recorder/playback coverage are still incomplete. Existing DOM text extraction and CSV support are not substitutes for OCR/XLSX.
- Performance modes do not automatically tune CPU usage; full checkpoints, unencrypted local storage and lack of an uncertain-outcome resolution ledger remain limitations. History pruning reduces retained terminal-run storage only; it is not delta checkpoint storage.
- Full online dependency installation and committed lockfile; full WXT/React/Chrome typecheck; integration tests; successful production build and validation of actual generated manifest/files; real Chrome foreground/background/minimized CDP and vision tests; actual worker suspension/restart, privacy and permissions review; accessibility, visual UI, memory/CPU stress and real multi-hour soak; Chrome Web Store review if publishing.
- The user must not be told the stable v1.0.0 is ready until the remaining capabilities are completed or explicitly scoped out and the real environment gates pass. See `RELEASE_ACCEPTANCE.md`.
