# Phase 16B — Build & runtime stabilization (0.15.5)

## Scope
Exact baseline: AutomationStudio-Phase16A-v0.15.4-QA-Candidate.zip. Owner's feature freeze remains in force. No new runtime action, capability, encryption, dependency, permission or database migration. Only fixes and regression/QA evidence.

## Reproduced defects and fixes
1. DOM Type called the native setter and reported success even when HTML sanitized invalid input (e.g. number input containing 42 became empty after an invalid string). The actual Chromium regression failed on the previous implementation (`ok` instead of `unsupported`). A detached clone now verifies the native setter can represent the intended string before modifying the real field. A post-assignment check occurs before dispatching input/change. Textarea newline normalization is preserved. Invalid numeric text leaves 42 unchanged with zero input/change events; valid 123 is applied with both events. This is DOM-mode only; CDP literal insertion has not been fully validated and site-specific handlers may modify values later. Existing adapter error classification remains unchanged; no new automatic retries.
2. Release artifact validator accepted zero-byte generated entries. The regression initially failed with a missing expected exception. The validator now requires a nonempty regular file in addition to the existing path/file checks. This is a structural gate, not proof of executable correctness.

## Actual verification
- Node 22.16.0. Strict core passed. Source syntax/transpile and relative imports passed for 93 TypeScript files (not full typecheck).
- 314/314 core tests passed, including 313 previous tests and one new artifact validation regression.
- 8/8 isolated browser component scenarios passed in Chrome/144.0.7559.96, including the new native DOM regression. Before/after outputs preserved. The test uses an in-memory document and actual CDP isolated world; no full installed extension or HTTP adapter result is implied.
- Registry probe: curl returned code 6, could not resolve registry.npmjs.org. The actual release:verify run passed core, source and core tests, then failed at typecheck's OCR preparation because tesseract.js-core is not installed. No dependency installation, lockfile, WXT output, React/Dexie integration or actual OCR execution was verified. Prior managed-browser HTTP restriction remains unverified in a supported browser profile. No permission/policy bypass attempted.
- Offline checks used a temporary symlink to globally installed TypeScript; not included in package.

## Release decision
QA candidate, not approved for Production. Next actionable step is a real installation/build with the unchanged Build.cmd in an authorized environment with npm access. Use qa-results/verification.json and the failing log for specific bug fixes. If build succeeds, follow RELEASE_ACCEPTANCE.md for full-extension tests, actual background/multitab/OCR/visual behavior and soak tests. No further feature work is authorized.
