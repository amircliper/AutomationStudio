# Release acceptance — required before stable v1.0.0

Current source: **0.15.13 QA candidate**. The owner authorized focused key typing, per-tab progress, and persistent finished-run reports as exceptions to the earlier feature freeze. Read-only browser probes retry while the step deadline remains open. Visible DOM targets are resolved before ambiguity checks, and the V6 ChatGPT workflow stops on reply errors and checks for a completed assistant turn before typing. The full-extension manual acceptance rows remain **NOT RUN**. Do not equate a successful build or focused browser smoke test with a production release.

## 1. Automated build gate

On a test Windows system with Node 22.12+ and internet access, install pnpm 10.13.0 (`npm install -g pnpm@10.13.0`) and run `Build.cmd` from the extracted source. First successful install creates `pnpm-lock.yaml`; commit and use frozen installs afterward. Send `qa-results/verification.json` and the failing log if verification stops. `pnpm release:verify` is the same QA pipeline after installation. No stale `.output/chrome-mv3` is accepted. If every automatic check passes, load only `.output/chrome-mv3` in Chrome using Developer mode → Load unpacked. Do not load the source root. Use a disposable browser profile and local fixture pages, not production credentials or real form submissions. The loopback labs under `lab/phase0`, `lab/phase5`, `lab/phase6`, and `lab/phase9` can be started using their Start-Lab scripts. Review each earlier phase's manual matrix as well.

## 2. Manual acceptance cases

Record Chrome version, OS, extension version, time, fixture URL, steps, result, relevant sanitized logs and evidence. Mark each PASS only when observed. A failure is a release blocker until resolved or explicitly accepted with a documented scope decision.

| ID | Scenario | Expected | Status |
|---|---|---|---|
| Q01 | Install built MV3 extension in clean profile | Loads without manifest/service worker errors; opens dashboard, popup, side panel | NOT RUN |
| Q02 | Fresh database, save preferences, restart | Correct schema/settings persist | NOT RUN |
| Q03 | Upgrade from v0.13.0 with projects and history | No existing project, revision, recording or run lost | NOT RUN |
| Q04 | Light/Dark/System, resize dashboard, keyboard navigation | Readable contrast, no overflow, visible focus, accessible dialog controls | NOT RUN |
| Q05 | Record one fixture tab, switch tabs, return, stop | Only selected tab captured; draft retained; no unrelated events | NOT RUN |
| Q06 | Sensitive field and text opt-in tests | Password/payment fields excluded under supported heuristics; no raw secrets in logs; known gaps documented | NOT RUN |
| Q07 | Recorder navigation and SPA | Supported same-origin paths captured; unsupported navigation stops visibly | NOT RUN |
| Q08 | Edit steps, nested branches, drag, undo/redo, save/reopen | Schema and state preserved, no silent overwrite | NOT RUN |
| Q09 | Element picker and DOM/CDP click/type in test page | Intended element only; exact fixture counters match; no physical cursor movement | NOT RUN |
| Q10 | Same-origin frame/open shadow target; unsupported targets | Supported cases operate; others fail safely | NOT RUN |
| Q11 | Run on inactive tabs and different windows | No activation, no effect on user tab; exact test counters | NOT RUN |
| Q12 | Minimize Chrome, use another application | Document which operations continue; no claim of support unless actual fixture counts match | NOT RUN |
| Q13 | Wait for image 3 min then reveal, other tabs running | Unique image detected and clicked once; other jobs progress | NOT RUN |
| Q14 | Image absent, multiple matches, resize/scale | Correct Timeout/Else or ambiguity error; no random click | NOT RUN |
| Q15 | 30+ minute Never Timeout, then show image | Detects when visible, does not exhaust CPU or lose execution | NOT RUN |
| Q16 | Pause/Resume/Stop and stop all with multiple waits | Correct remaining wait; no additional dispatch after cancellation; already-sent effects handled honestly | NOT RUN |
| Q17 | Freeze/Discard/close target, choose replacement | No automatic wrong-tab action; explicit rebind and resume | NOT RUN |
| Q18 | Terminate worker while waiting, restart same session | Safe state recovered; no duplicated effect | NOT RUN |
| Q19 | Close/reopen Chrome | Old tab IDs invalidated, confirmation required, no missed schedule replay | NOT RUN |
| Q20 | Interrupt effect after dispatch and before acknowledgment | OUTCOME_UNKNOWN, no automatic retry | NOT RUN |
| Q21 | Schedule once/periodically, close dashboard | Intended launches only; skipped missed times and disabled schedules after emergency stop | NOT RUN |
| Q22 | Import/export JSON/FLOW, backup/restore, malformed file | Resources retained; no overwrite; invalid files rejected | NOT RUN |
| Q23 | Debug breakpoints/step controls, history and variable reveal | Run isolation, no sensitive values in default timeline | NOT RUN |
| Q24 | Cleanup history with old and recent, active and uncertain runs | Only eligible terminal rows deleted; protected runs intact after restart | NOT RUN |
| Q25 | Assign Chrome commands and trigger emergency stop | Same durable stop path, schedules disabled; verify actual state | NOT RUN |
| Q26 | Browser load stress: 1/5/10 tabs with DOM & vision waits | Exact counts; measure CPU/RAM, queue delay and responsiveness; compare baseline | NOT RUN |
| Q27 | Real soak test of at least two hours | No lost work/duplicate actions, inspect worker and memory trends; repeat longer for intended workload | NOT RUN |
| Q28 | Privacy/security review and import validation | No unexpected hosts or remote code; review debugger access, sensitive values, data retention and export disclosures | NOT RUN |
| Q29 | Review Chrome Web Store requirements if publishing | Required disclosures, permissions justification and actual store acceptance, if applicable | NOT RUN |

## 3. Feature closure and sign-off

The owner froze the product at 0.15.3 and later explicitly authorized focused key typing in 0.15.9. Validate the implemented capabilities within their documented limits. Do not develop other previously proposed or incomplete extensions of the scope (including encryption). Document supported limits, data protection, uncertain outcomes and restart behavior. Historical feature backlog statements below are not implementation requirements. A successful build alone does not close these gates. A QA artifact is not a production or Web Store approval.

## Phase 15 follow-up gates

- Test real same-origin GET/POST including HTTP errors, CSP restrictions, abort, cross-origin rejection and session changes. Never replay a dispatched request after uncertain response.
- Test native XLSX workbook chooser, named sheets, text/numeric/boolean data, sparse rows, formulas rejection, and Excel result download.
- Test native select, check and radio recording/playback in Chrome with text capture off/on and reactive controls.
- Remaining scope blockers: OCR, concurrent watcher, automatic failure screenshot, generic file actions, per-workflow shortcut and incomplete exact recorder. The original release gates remain mandatory.

## Phase 15B follow-up gates

- Execute the manual matrix in PHASE_15B_MANUAL_MATRIX.md. Optional screenshots and Pause/Stop image watchers are implemented in source, not yet validated in Chrome.
- Full OCR/pixel text, arbitrary watcher branches/rearming, generic file actions, per-workflow shortcuts, complete exact recorder, performance tuning and all previously unverified real-environment gates remain open. This supersedes the older status for basic failure screenshot and observer capability only.

## Phase 15C follow-up gates

Execute `PHASE_15C_MANUAL_MATRIX.md`. Local OCR source is present; actual Tesseract initialization, asset packaging, offline recognition, accuracy, background timing, resource profiling and all original gates remain unverified. OCR text clicking, generic file actions, arbitrary watcher branches, per-workflow shortcuts and full exact recording remain scope items. Stable release not approved.

## Phase 15D follow-up gates

Execute `PHASE_15D_MANUAL_MATRIX.md` in real Chrome. Bounded static local file attachment, same-origin binary fetch and explicit export, one pinned workflow shortcut, optional watcher rearming and top-level viewport recording/playback are implemented in source. Arbitrary watcher branches, larger/dynamic file actions, unattended download, multiple workflow shortcut mappings, complete Exact Recording, OCR click targeting and actual OCR model/Chrome verification remain open. No stable release approval.

## Phase 16A — current release status (supersedes historical scope backlog)

- No new product feature is authorized. The 0.15.3 scope and existing limitations remain the acceptance boundary. Production sign-off requires a working generated extension, full TypeScript, React/IndexedDB integration, browser acceptance, stress/soak and visual QA for that scope.
- 313 core tests, strict core typecheck and source syntax/import check passed. Seven isolated real Chromium scenarios passed using actual DOM/XML/Canvas functions; this does not certify the full extension or HTTP/CDP adapter flow. See `PHASE_16A_REPORT.md`.
- On a normal test machine run `Build.cmd` first. For the real CDP fixture smoke test, after dependencies are installed, set `CHROMIUM_BIN` to the Chrome/Chromium executable and run `pnpm test:browser`. For isolated browser primitives run `pnpm test:browser:isolated`. The fixture uses a temporary browser profile and a loopback test server, not live data. These are additional component-level checks, not a substitute for loading the extension and running Q01–Q29 for frozen scope.
- Current environment blocks npm registry DNS and loopback navigation through its managed Chromium policy. Neither restriction is an extension defect. No production artifact is present. Do not claim stable release or mark manual cases passed until observed on a supported test machine.

## Phase 16B — current status

- Scope unchanged; no new feature, dependency, permission or schema.
- 314 core tests and eight real isolated Chromium component scenarios passed. New regressions: native numeric input rejects invalid text without modifying the existing value or dispatching input/change, and empty generated entry files fail artifact validation.
- Release gate actually stopped at OCR dependency preparation (missing tesseract.js-core); npm registry DNS still unavailable. No built extension, full WXT typecheck, UI/Dexie integration or full acceptance sign-off.
- Next required evidence: run Build.cmd on a supported test machine with registry access, retain verification.json and failing logs; if build succeeds, run frozen-scope Chrome acceptance. Do not mark any full-extension acceptance row passed from isolated tests.

## Phase 16C — current status

- Frozen 0.15.3 scope unchanged. 315 core tests, strict core and syntax/import checks (93 files), and 10 isolated real Chromium scenarios passed. Two reproduced DOM Type false-success cases fixed; the scheduler still treats unconfirmed effects as OUTCOME_UNKNOWN and does not retry.
- Full typecheck/build remain blocked by missing OCR dependencies and unavailable npm registry DNS. No full installed extension, React/Dexie integration or manual acceptance case is certified. See `PHASE_16C_REPORT.md`. The next actionable gate is running `Build.cmd` on a machine with authorized npm access and providing the real failing log, if any.

## Phase 16D — current status

- Frozen scope unchanged. 318 core tests and 14 isolated real Chromium scenarios passed. Four reproduced false-success cases in existing select, checkbox and file attachment actions fixed; unconfirmed effects are not retried.
- Full typecheck/build remain blocked by missing OCR dependencies and unavailable registry DNS. No full installed extension, React/Dexie integration or manual acceptance case is certified. See `PHASE_16D_REPORT.md`. The next actionable gate is running `Build.cmd` in an authorized environment with npm access.

## Phase 16E — current status

- No product runtime change. Direct HTML entry asset validation now rejects missing or empty referenced scripts/styles/module preloads, absent external scripts and nonlocal references. The four added regression tests failed against the previous checker and pass with this patch. This is not a recursive module dependency check.
- 322 core tests, strict core typecheck, syntax/import check (93 TypeScript files), and 14 isolated Chromium scenarios passed. Full extension build and acceptance remain blocked or unverified.
- npm registry DNS failed again; release gate stopped in OCR dependency preparation, before WXT full typecheck. No installation-ready artifact exists.
- The next required evidence is a real dependency install and Build.cmd output from a registry-enabled environment; no additional feature work is authorized.
