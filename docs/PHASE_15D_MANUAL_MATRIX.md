# Phase 15D — real Chrome acceptance (all NOT RUN)

Run on authorized non-production test pages after the full build succeeds. Preserve exact version and results, including browser version and console diagnostics without sensitive data.

| ID | Scenario | Expected |
|---|---|---|
| D01 | New Attach local file action, no file selected | FILE_NOT_SELECTED, no page mutation |
| D02 | Pick a binary file, save project, reload studio, FLOW export/import | Identical file bytes and filename; warning about unencrypted persistence |
| D03 | Upload to a unique visible native file input | FileList contains one matching file, input and change fired; inspect site-side behavior |
| D04 | Wrong origin, ambiguous target, nested iframe, hidden or disabled input | No upload; safe precondition error |
| D05 | Abort after FileList assignment or interrupt CDP before acknowledgment | OUTCOME_UNKNOWN; no retry |
| D06 | Fetch same-origin binary with session; Return file; Save returned file | Exact bytes and specified name; no automatic opening |
| D07 | Cross-origin/redirect/404/oversized file fetch | Refused or fails; no automatic replay of dispatched request |
| D08 | Two tabs fetch different files simultaneously | Separate Run result scopes and no cross-tab file mix-up |
| D09 | Watcher Pause, Resume while target remains visible | No repeated pause until successful absence and later positive match |
| D10 | Watcher absence capture error, worker restart, then valid absence and reappearance | Error not counted as absence; restart preserves latch |
| D11 | Configure shortcut, assign Chrome key, close dashboard, invoke on allowed tab | One run of selected revision, no unrelated tab action |
| D12 | Change saved revision, invoke on wrong origin, busy tab, missing event tab or during stop | No launch, failure indicated; inspect executions |
| D13 | Record wheel-driven scroll on a long page in Smart and Exact | Captured viewport positions, Smart coalesces, Exact retains emitted timing |
| D14 | Replay scroll on same origin, then wrong origin or shorter page | Correct offsets; unsupported/clamped result is not acknowledged as success |
| D15 | Nested scrolling, zoom gesture, navigation during wheel burst | Unsupported/best-effort behavior documented; no raw sensitive input |
| D16 | Review UI in light/dark mode and keyboard-only navigation | Inspectors, file chooser, shortcut selection and watcher states usable |
| D17 | Test local OCR from Phase 15C with actual offline model and worker | Recognition accuracy, initialization, cancellation and memory measured |

No Chrome test was performed in this environment. Original acceptance gates remain required.
