# Phase 16C — Runtime regression stabilization (0.15.6)

## Scope
Exact baseline: AutomationStudio-Phase16B-v0.15.5-QA-Candidate.zip. Feature freeze at 0.15.3 remains mandatory. No new runtime actions, features, encryption, dependencies, permissions, schema or architecture changes. Version bump, bug fix, regression tests and QA evidence only.

## Reproduced defects
DOM Type validated its native setter before dispatching input/change, then reported success without checking the final original target. Two isolated real Chromium cases reproduced false success: (1) an input listener rewrote the value to `rejected`; (2) a change listener replaced the textarea with a new one. Both cases expected `unsupported` and got `ok` on the unmodified runtime; see phase16c-browser-before.txt.

The existing DOM Type now checks that the original element remains connected and holds the requested literal text after synchronous event dispatch. Textarea newline normalization remains intact. It reports `unsupported` if this cannot be confirmed. No rollback of site effects or re-dispatch is introduced. Existing scheduler logic classifies an attempted unconfirmed effect as OUTCOME_UNKNOWN and forbids automatic retry, explicitly verified by a new core test. A site that intentionally formats text or replaces its control can now produce an uncertain outcome rather than success. Asynchronous changes after this check, CDP insertion mode, and actual server acceptance are not validated by this fix.

## Actual verification
- Node 22.16.0; strict core passed. Source syntax/transpile and relative imports checked for 93 TypeScript files (not full typecheck).
- 315/315 core tests passed, including 314 previous tests and one new scheduler regression. Release gate repeated all three passing offline stages.
- 10/10 isolated browser scenarios passed in Chrome/144.0.7559.96, including the two new cases. These use actual Chromium and isolated-world DOM/XML/Canvas functions, not a loaded extension or end-to-end HTTP adapter.
- Registry probe returned curl exit 6 (could not resolve registry.npmjs.org). The actual release gate failed during typecheck preparation because tesseract.js-core is missing. Vitest integration, WXT build, artifact verification of a real build, and all full-extension acceptance tests remain blocked/not run. No dependency versions or permissions changed. Temporary global TypeScript symlink removed from delivery.

## Release decision
QA candidate only, not a production or stable artifact. Do not remove OCR or bypass the gate to obtain a green build. Run existing Build.cmd on an authorized test system with Node 22.12+, pnpm 10.13.0 and registry access. If install fails, collect its console output; if release verification fails, collect qa-results/verification.json and the failing log. If build succeeds, load .output/chrome-mv3 and execute RELEASE_ACCEPTANCE.md. Full installed-extension, background tab, visual and real soak tests are still required. Further scope expansion is prohibited.
