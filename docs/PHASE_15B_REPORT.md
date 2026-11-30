# Phase 15B — Feature Completion Follow-up (0.15.1)

## Baseline and delivery

Cumulative source reconstructed from the delivered `AutomationStudio-Phase15-v0.15.0-QA-Preview.zip`, with version incremented to 0.15.1. No previous lab or historical phase report was removed. Source-only QA preview, not a production release.

## Failure screenshot (opt-in)

- Manual Studio tests and saved-project batch launches accept an optional `captureFailure` boolean. Default absent/off; scheduled launches do not opt in.
- Browser adapter captures one JPEG after an eligible reported browser error, on the explicit attached tab only. Expected origin, frame ID, loader ID and URL are checked before and after capture. No reattach or tab activation is attempted. Wrong origin, navigation actions, missing-image search and cancellation are excluded. Capture failures retain the original classified error when returned within the watchdog deadline. A diagnostic request that hangs is still subject to the existing watchdog; an uncertain effect is never replayed.
- JPEG base64 is bounded to 350,000 characters, with format-marker validation. This is a lightweight format check, not a full JPEG decoder. Latest image, time and step ID are stored in the same RunRecord checkpoint. Older images are replaced. No screenshot is included in summaries, structural timeline exports, project packages or public logs. Reveal and delete are explicit trusted-extension commands. Images can contain private page content; they are not masked or encrypted. A later eligible failure can recreate a deleted screenshot while a run remains active. History retention applies to the owning run.
- No guarantee of a screenshot for watchdog timeouts, lost debugger, tab closure, logical errors, navigation errors, or timeouts after repeated negative checks. Capture is best-effort, not a prerequisite for failure handling. The screenshot records the page after the error, not necessarily the exact frame at dispatch.

## Independent image watcher (initial scope)

- Optional per manual run/batch. Uses an existing uniquely identified, configured image-based step as a template, including disabled template-only steps. Interval 500–3,600,000 ms; one observer per run; Pause or Stop on first positive match. An ambiguous visual match counts as presence; no clicking or input is performed.
- Separate observer task state and schedule, persisted with the run. Checks may occur while the main workflow is running logical steps, delaying or waiting, but the shared task pool and per-tab exclusion prohibit overlapping same-tab browser operations. No in-flight browser effect is interrupted by the watcher. Cadence is best-effort; slow or hanging browser work can postpone checks or cause transient targets to be missed.
- On match, pause preserves remaining waits and run duration; stop terminates the run. Match is persisted, so resume/restart will not rearm the one-shot observer. Manual pause/stop, Stop All, tab interruption and late responses obey cancellation and stale-response barriers. Watchdog expiry releases shared processing capacity but retains the affected tab's task ownership until the original request settles. Errors are not matches and can be retried on the next interval. No watcher state is shared between runs.
- History and Control Center expose observer status. The observer is not yet a general event handler: arbitrary branches, repeat/rearm, multiple observers, independent DOM/OCR/URL triggers and schedule-level configuration are not implemented. It is not a hard real-time monitor or an OS-level watcher.

## Verification

- Strict core TypeScript: passed using installed TypeScript 5.8.3.
- Core tests: 281/281 passed (256 previous + 12 failure diagnostic + 13 watcher tests), no failures. Logs: `phase15b-test-results.txt`.
- Syntax/transpile and relative import existence: 86 TypeScript files passed using global TypeScript; not a full React/WXT typecheck.
- Real Chrome, React, IndexedDB and release acceptance remain unverified. npm registry DNS resolution was unavailable in the current environment; no installable artifact was generated.
- No new dependencies, permissions, server, indexed schema version or arbitrary JavaScript support.

## Open scope

OCR/pixel Find Text, arbitrary watcher actions/rearm, generic upload/download, per-workflow shortcuts, complete Exact Recording, performance mode tuning and all previously unverified real-environment gates remain open. No scope is silently removed. Release requires feature closure or explicit scope agreement and the original acceptance matrix.
