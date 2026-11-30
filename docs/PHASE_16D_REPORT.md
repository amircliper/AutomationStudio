# Phase 16D — Form playback regression fixes (0.15.7)

## Scope
Exact baseline: AutomationStudio-Phase16C-v0.15.6-QA-Candidate.zip. The owner-mandated freeze at 0.15.3 remains in force. Only fixes for reproduced existing behavior, regression tests, release evidence and version metadata changed. No new action, feature, encryption, permission, dependency, data migration or architecture change.

## Reproduced defects and fixes
Four real isolated-world Chromium regressions failed on the unchanged 0.15.6 runtime (see `phase16d-browser-before.txt`): a select replaced by the page after change; a checkbox replaced after change; a file input cleared by the page; and a file replaced by a different File object with the same name and size. All reported `ok` incorrectly. The select/checked operations now verify the original element remains connected and has the requested state. Upload verifies the original connected input still holds exactly the attached File object after synchronous input/change events. Identity, rather than only filename/size, detects substitution without hashing, encryption or additional file reads. The existing adapter treats an unsupported result after effect dispatch as uncertain; three new scheduler/adapter tests verify no automatic retry for select, setChecked and uploadFile. Existing normal select, checkbox and binary file attachment tests still pass. These are conservative confirmations: a site that intentionally clears or replaces its control after accepting a file may report uncertainty. No rollback or extra dispatch is added, and asynchronous site changes or remote upload acceptance are not verified.

## Actual verification
- Node 22.16.0; strict core typecheck passed; source syntax/transpile and relative imports checked for 93 TypeScript files (not full typecheck).
- 318/318 core tests passed (315 previous + 3 regression tests).
- 14/14 isolated real Chromium 144.0.7559.96 scenarios passed (10 previous + 4 reproduced regressions). They exercise actual DOM/XML/Canvas functions, not a loaded extension.
- Registry probe returned curl exit 6 (could not resolve registry.npmjs.org). The automated release gate passed core, source and core tests, then stopped at typecheck preparation because tesseract.js-core is missing. Vitest integration, full WXT typecheck, production build and actual artifact validation remain blocked/not run. See `phase16d-verification.json` and `phase16d-typecheck.log`.
- No installed-extension end-to-end acceptance, visual review or real soak test is certified. No lockfile/dependency changes, fabricated OCR assets or bypass of the release gate. Temporary global TypeScript link and generated QA working directory removed from delivery; actual logs retained under docs.

## Release decision
QA candidate only. Further offline patch rounds alone cannot clear the production blocker. Run `Build.cmd` on an authorized Windows test system with Node 22.12+, pnpm 10.13.0 and registry access. If dependency installation fails, retain console output; if release verification fails, send `qa-results/verification.json` and the relevant failing log. If build succeeds, load `.output/chrome-mv3` in Chrome and run the existing frozen-scope acceptance matrix. No feature expansion is authorized. Stable 1.0.0 remains unapproved.
