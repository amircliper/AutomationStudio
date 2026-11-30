# Phase 16A — Production stabilization / bug fixes only (0.15.4)

## Scope
Baseline: exact cumulative `AutomationStudio-Phase15D-v0.15.3-QA-Preview.zip`. Owner explicitly froze product development; no new feature, encryption, or scope expansion. This patch changes existing behavior only to correct defects. No new action, dependency, permission, database schema, or migration. New tests and test-only scripts are not runtime features. Version bumped to 0.15.4 for an identifiable QA candidate. Historical backlog proposals are frozen, not release implementation tasks.

## Fixed defects
1. XLSX round trip discarded trailing null cells and explicit final empty rows. Export now emits blank cells; import preserves explicit bounded row positions. Rectangular normalization remains unchanged. Added core XML output and browser XML-parser regression coverage; existing sparse workbook verified with real DOMParser.
2. Workbook file input retained the selected file after import, preventing same-file selection from reliably raising a new change event. Reset its value after reading the File reference. Source change checked; React interaction requires full integration testing.
3. CDP `Page.createIsolatedWorld` could bind to a replacement document during a reload or same-origin navigation. The adapter now requires valid frame/loader identity and rechecks frame ID, loader ID and URL before dispatch. Regression covers changed loader, URL and frame ID; failure-screenshot tests still cover document changes before and during capture. This narrows the race; it does not make arbitrary browser actions atomic against all later navigation. Full browser adapter verification is still required.

## Verification actually performed
- Node 22.16.0 / global TypeScript 5.8.3, strict core passed. Source syntax/transpile and relative imports passed for 93 TypeScript files (not full typecheck). 313/313 core tests passed, including all 311 baseline tests plus 2 new regressions. A temporary symlink to preinstalled global TypeScript was used for the offline source checker, not packaged.
- Real Chromium 144.0.7559.96: 7 isolated scenarios passed via an actual CDP isolated world in a temporary blank-page fixture: click/type; select/checkbox idempotence; FileList/DataTransfer byte integrity; extraction/ambiguity; open shadow root; workbook XML parsing and blank-row round trip; real screenshot decoding via OffscreenCanvas. These are component checks with synthetic in-memory documents, not a full extension installation or HTTP integration. Production origin validation was not modified to run them.
- The complete browser adapter smoke test attempted a normal local HTTP fixture and was blocked by the managed Chromium organization policy (`127.0.0.1 is blocked`). No full CDP scenario was counted as passing. Do not bypass managed policies; use a normal authorized test profile.
- Actual `release:verify` failed at `typecheck`: OCR preparation reports missing `tesseract.js-core`. A direct npm registry probe failed with `EAI_AGAIN`. No local lockfile or production output was generated. Full typecheck, React/Dexie integration, production WXT build, artifact verification, OCR model, Chrome lifecycle and real visual/soak validation are still unverified. No stable approval.

## Reproduction on a supported test system
1. Extract the cumulative source. Node 22.12+, pnpm 10.13.0, internet access for initial install. Run `Build.cmd`. Keep the generated lockfile after successful installation.
2. If the gate fails, retain `qa-results/verification.json` and the corresponding log. Do not install the source directory.
3. After successful build, use a test profile and load `.output/chrome-mv3` as unpacked. Complete the frozen-scope acceptance matrix. Optional component tests, after dependencies installed: PowerShell `$env:CHROMIUM_BIN = 'C:\Program Files\Google\Chrome\Application\chrome.exe'` (adjust to actual installed path), then `pnpm test:browser` and `pnpm test:browser:isolated`.

## Release decision
**Blocked / QA candidate**. No product-scope expansion. Next work is limited to resolving actual build/runtime defects and validating current features. No claims of zero defects or production readiness until gates pass.
