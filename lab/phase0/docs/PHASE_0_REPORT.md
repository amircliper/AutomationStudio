# Phase 0 — technical feasibility report

## Scope and implementation

- Native MV3 service worker and dashboard (no build required). This is an intentional PoC deviation from the production WXT/TypeScript/React stack.
- `chrome.debugger` CDP adapter: Page.captureScreenshot, Input.dispatchMouseEvent and Input.insertText; DOM geometry via chrome.scripting.
- Two independent experiment types: repeated click/type; finite or indefinite image wait, then click once. Check intervals are configurable (250–60000 ms in this lab).
- Per-run state and log persistence via chrome.storage.local; state is interrupted on worker restart, not blindly replayed. Before any mutating action, an in-flight marker is saved; uncertain outcomes require stopping the run. Pause freezes finite timeout while manually paused; downtime while interrupted counts towards timeout in this prototype.
- Per-tab ownership, explicit target rebinding, stop and pause at safe boundaries. Stop cannot undo a dispatched action. Alarm is a coarse recovery wakeup only, not a millisecond scheduler.
- The image matcher is bounded RGB sample matching for a small distinctive fixture tile; it is not OpenCV, general visual matching, OCR, multi-scale detection or a calibrated probability. Processing is currently inside the service worker for feasibility only; production processing must be moved out of the scheduler.
- Only the local supplied fixture is allowed. No remote code, arbitrary custom JavaScript, arbitrary website automation, or credential handling.

## Evidence available in this environment

- JavaScript syntax checks passed.
- Node tests passed: synthetic RGB image matching, mock parallel runs, indefinite waiting, late match, finite timeout, pause/resume, ownership, tab closure and rebinding, mock worker restart with unknown outcome rejection. See raw output.
- Real Chromium 144 integration **blocked**: extension service worker did not load within 15 seconds; navigation to chrome://extensions/ and the loopback fixture both returned ERR_BLOCKED_BY_ADMINISTRATOR. No policy bypass attempted. Consequently real CDP click/type, background screenshots, physical pointer independence, minimized execution, debugger detach and actual restart are unverified. No browser performance claims are made.

## Architecture decision

Retain the production hybrid DOM-first + CDP + Vision approach as a candidate, pending the real Chrome exit gate. Use explicit target ownership, persisted checkpoints, asynchronous waits, bounded worker pools and explicit resume. Use Chrome 120+ initially; active debugger sessions can extend MV3 worker lifetime (Chrome 118+), but are not durable storage. Alarms are coarse (30 seconds minimum in Chrome 120+) and may be delayed.

Production still requires permission review, robust navigation/document identity, command cancellation and time limits, actual rendering tests, screenshot coordinate calibration (zoom/DPR), resource limits, IndexedDB, isolated vision workers, and WXT/TypeScript/React. The prototype uses storage.local and per-run timers solely for feasibility; neither is the final production scheduler/database.

## Exit gate

**OPEN — real Windows Chrome tests required.** Complete the manual matrix. If CDP screenshot or input does not work reliably in background/minimized conditions, choose a documented fallback (active tab/window constraints or optional dedicated local runner), not a silent focus-stealing workaround. Multi-hour soak and resource measurements are a later quality gate, but a several-minute wait is required here before asserting feasibility.

References:
- https://developer.chrome.com/docs/extensions/reference/api/debugger
- https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle
- https://developer.chrome.com/docs/extensions/reference/api/alarms
- https://chromedevtools.github.io/devtools-protocol/tot/Input/
- https://chromedevtools.github.io/devtools-protocol/tot/Page/
