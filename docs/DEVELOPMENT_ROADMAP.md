# Development roadmap

| Phase | Deliverable | Status |
|---|---|---|
| 0 | Technical proof of concept | Source delivered; real Chrome gate open |
| 1 | Project foundation | Source delivered; offline core verified; full build pending |
| 2 | Design System & Application Shell | Source delivered; offline checks passed; browser/production build pending |
| 3 | Workflow Model & Interpreter | Source delivered; strict core and offline tests passed |
| 4 | Execution Scheduler | Source delivered; offline scheduler verified; IndexedDB and real worker validation pending |
| 5 | Browser Automation Engine | Adapter preview delivered; offline verified; Phase 0 and real browser gates open |
| 6 | Recording Engine | Source delivered; offline recorder verified; real Chrome and build gates open |
| 7 | Workflow Studio | Source delivered; offline editor/project/picker checks pass; build and browser gates open |
| 8 | Multi-tab Control Center | Source delivered; offline tests pass; full build and real Chrome gates open |
| 9 | Vision & Smart Click | Source preview delivered; image core passes; OCR, browser and build gates open |
| 10 | Project & Asset Management | Source delivered; offline tests pass; DB/browser/build gates open |
| 11 | Advanced Actions & Scheduling | Partial source delivered; CSV/JSON, DOM extraction, scheduling, result export; XLSX, HTTP, independent watchers, shortcuts and generic file actions open |
| 12 | Monitoring & Debugging | Partial source delivered; history, timeline, debugger and variable snapshots; failure screenshots and browser gates open |
| 13 | Recovery & Resilience | Source delivered; interruption barriers, transport watchdog, restart reconciliation, pending emergency stop; real browser/build gates open |
| 14 | Quality Assurance & Release | QA preview source delivered; 246 offline tests pass; release BLOCKED by missing features and full build/browser gates |
| 15 | Feature Completion | Partial: same-origin HTTP, raw XLSX import/export, native form actions and recording; 256 offline tests pass |
| 15B | Feature Completion follow-up | Optional failure diagnostics and one-shot independent image watcher (Pause/Stop); full Chrome validation and remaining scope open |
| 16 | Real Environment Validation | Pending; requires feature completion or explicit scope agreement and real browser/build gates |

Phase 1 can proceed in parallel with unresolved Phase 0 Chrome validation because the foundation does not depend on background screenshot/input capabilities. Before implementing production automation adapters, run the real Chrome matrix. Before declaring Phase 1 complete, install dependencies, run full typecheck, integration tests, WXT build and manual smoke checks. No production deployment until release validation.

Phase 2 does not close the Phase 0 or Phase 1 validation gates. Run the Phase 2 manual UI matrix after installing dependencies. Phase 3 may proceed independently of browser automation.

Phase 4 delivers scheduling, checkpoint persistence and error-policy continuations for logical operations. It does not close the Phase 0 browser or full build gates. Real browser effects require durable intent/ack and outcome handling before Phase 5 dispatch.

Phase 5 implements tab-bound DOM/CDP adapters and a durable effect-intent marker; mock-transport tests pass. Production verification remains blocked by the Phase 0 and Phase 5 real Chrome matrices. Recording may proceed as source development; do not treat playback as production-validated.

Phase 6 introduces single-tab recording, explicit text capture, draft storage and JSON export. Browser/agent lifecycle, DOM selector tests, database integration and production build are still pending. Phase 7 uses the same canonical workflow format.

Phase 7 uses the canonical workflow model in a step editor and adds manual project persistence (schema v4), a scoped picker, and test execution through the scheduler. UI/browser/IndexedDB integration and earlier gates remain open.

Phase 8 adds saved-project batch launch and polling-based run monitoring with per-tab controls. No schema migration. Real Chrome and dependency-backed tests remain open.

Phase 9 adds local template matching, screenshot crop and conditional image actions with a two-stage smart-click dispatch. OCR and pixel Find Text remain deferred; real Chrome and WXT build gates are open. Phase 10 should separate/deduplicate image assets without breaking existing inline templates.

Phase 10 adds content-addressed image storage, project revision history, portable ZIP files and project backup. Full workspace backup, large-library pagination and earlier OCR/browser gates remain open.

Phase 12 persists a bounded structural timeline and per-run debug state with the same checkpoint. History, debugger, and explicit variable inspection are wired to the background. Screenshot on failure remains open; no actual browser/build verification. Phase 13 is next.

Phase 13 hardens tab interruption, explicit rebinding, watchdog isolation, storage-failure stop barriers and emergency-stop restart handling. All earlier partial features and browser/build/database gates remain open. Phase 14 must address them or obtain explicit scope decisions before release.

Phase 14 adds safe manual history cleanup, two optional Chrome command shortcuts, fixes integration test discovery, and establishes the fail-closed automated verification pipeline. Real Chrome, full WXT/React/Dexie and scope gates remain open. See PHASE_14_REPORT.md and RELEASE_ACCEPTANCE.md. Stable v1.0.0 is not approved.

Phase 15B adds opt-in local failure screenshot capture and one-shot independent image watcher with Pause/Stop. Arbitrary watcher actions, OCR, file actions, shortcut assignment and full recorder coverage remain open. Stable release is not approved.

Phase 15C adds source-level local English OCR read/check/wait actions and a build-time local asset gate. Actual recognition, full build and real Chrome remain unverified. Remaining scope is tracked in PHASE_15C_REPORT.md; do not approve stable release yet.

## Phase 15D update
Bounded portable file attachment and same-origin fetch (explicit result export), optional watcher rearm after confirmed absence, one pinned workflow shortcut, and viewport scroll recording/playback are implemented in source. See PHASE_15D_REPORT.md for constraints and unresolved real-browser validation.

## Phase 16A onward — feature freeze
The owner froze the product at 0.15.3. Only correction of existing defects, compilation, tests and production validation are allowed. Earlier proposed enhancements are historical and must not be implemented without a new explicit scope decision.
