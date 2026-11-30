# Phase 9 — Vision & Smart Click

Delivery: source preview v0.9.0. Core and dedicated worker TypeScript checks passed. Real browser and dependency-backed validation remain open.

## Delivered

- Four Studio actions: Smart Click, Wait for image, Wait until image disappears, If image exists (single check or wait within timeout). Immediate false and timed-out waits can enter Else; capture or processing failures use the selected error policy.
- Capture current visible target tab explicitly from popup (`activeTab`), or import local PNG/JPEG/WebP. Crop by drag or integer bounds; preview the crop, set origin, threshold, scales, optional normalized region. The template is raw opaque RGB in base64, embedded in the existing workflow schema. Unconfigured steps cannot be saved or run. No new database store.
- Per-tab CDP screenshot (`Page.captureScreenshot`), viewport and frame validation, mapping pixel centers to CSS coordinates. Read-only polling and explicit effect dispatch remain separate. Recheck image before click after persistent intent. A disappeared image returns to wait; ambiguous images fail closed; an unknown click outcome never auto-retries. A negative probe does not take a durable effect marker.
- Local dedicated Worker via offscreen document (`WORKERS` reason). No remote scripts/models, no external service. Worker terminates on completion, cancellation or 30s host timeout. Scheduler has separate configurable probe capacity, default two. Hard host safety cap eight simultaneous workers protects against worker restart and unreasonable settings. No fake keep-alive.
- Exact mean absolute RGB error at discrete nearest-neighbor scales, using integral tile sums as a provable lower bound for pruning, with full pixel verification. Conservative distinct match detection. Search region reduces cost. Match threshold is a similarity score, not a probability.
- Live execution waiting/clicking labels, no additional UI engine. Dedicated vision lab at loopback port 8179 for visible/hidden/delayed/duplicate targets.

## Verification

- 172/172 Node core tests (147 retained, 25 new): pixel match, threshold, scale, region, ambiguity, invalid input, cancellation, brute-force comparison, mock CDP coordinates and frame changes, two-stage smart click, three-minute simulated wait alongside independent run, conditional branches, timeouts, safe failure, unknown outcome, restart.
- `tsc -p tsconfig.core.json` passes; independent dedicated worker entrypoint strict typecheck passes with DOM libs. 67 TypeScript/TSX files pass syntax/transpilation and relative import existence checks. No full WXT/React/Chrome typecheck claim.
- npm registry hostname could not resolve in this environment. Full dependency install, WXT build, offscreen hosting/Worker bundling, screenshot decode on real Chrome, actual CDP background input, popup and crop UI, IndexedDB integration remain pending. The Phase 0 feasibility gate remains open. See manual matrix.

## Limits and technical decisions

- Instead of OpenCV.js, this delivery uses a dependency-free TypeScript exact matcher in a local Worker. OCR and pixel-based Find Text are **not implemented**; existing DOM target text remains separate. Local bundled OCR engine and language assets need follow-up before release; do not advertise OCR.
- Viewport-only search, no full scrolling capture, mask, arbitrary rotation, or OCR. Scale presets are discrete, not arbitrary zoom invariance. CDP visual viewport must have no pinch offset and scale 1. Supported templates are opaque, 2–192 pixels per axis, screenshot up to 8.5 million pixels; file import <=8 MB. 160 million work-unit budget and scheduler probe deadline limit CPU. Budget/processing errors are not absence. Narrow the region or scale count if too expensive. Highly similar adjacent candidates may be conservatively rejected; matches can still be false positives if the image is not semantically unique. Pixel match cannot prove the webpage action is correct. Page changes between final capture and dispatch cannot be made atomic.
- Popup capture is user-triggered, checks active tab before/after, but rapid tab changes can still cause races. Full snapshot in session storage is capped at 4 million characters, consumed on use, logically expires after 10 minutes (otherwise remains until replaced/cleared/browser session ends). Only crop persists as workflow data, unencrypted, including in checkpoints/JSON exports. Review crops for secrets. Current 2-million-character workflow validation budget remains; large asset collections are Phase 10.
- Worker and offscreen document lifecycle on actual Chrome is unverified. Offscreen host may remain open during browser session without active workers, but is not used as scheduler keep-alive. No OS mouse or active-tab switching in execution adapter, but real background screenshot and input behavior is unverified. Chrome can throttle/stop/freeze tabs. Timing is best effort.
- Do not use against production sites until real browser and release gates are closed.
