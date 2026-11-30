# Technical decisions

| ADR | Decision | Rationale/status |
|---|---|---|
| 001 | WXT 0.20.x + React + TypeScript strict, Chrome MV3 | Chosen baseline, not a claim of latest versions. WXT owns manifest/build entrypoints. Full dependency verification pending. |
| 002 | Chrome 120+ | Existing Phase 0 minimum; debugger/alarms limitations still require real Chrome validation. |
| 003 | Local-first IndexedDB + Dexie | Durable local settings/events; future transactional checkpoints. |
| 004 | Typed and runtime-validated message protocol | Four explicit foundation commands; no generic command execution. Handwritten small decoders for current payloads. Zod deferred to workflow schema phase; no parallel validation stack for the same schema. |
| 005 | React UI only, injected repository and clock | Core testable without browser or framework. Zustand is deferred until shared UI state warrants it. |
| 006 | Minimal current permission set | No site access; Phase 2 adds only standard Side Panel permission. |
| 007 | Phase 0 separate and unchanged | Avoid copying PoC timers, image matcher and storage schema into production core. Gate still open. |
| 008 | Default capacity 5 runs / 2 vision tasks; retain 500 diagnostic events | Provisional defaults, adjustable capacity; no fixed product concurrency ceiling. |
| 009 | Small diagnostic UI now; Design System in Phase 2 | Phase 2 implements a shared application shell; visual validation remains pending. |
| 010 | Pin direct dependencies; real lockfile after first successful install | Registry DNS unavailable. Do not invent resolved dependency graph. |

References for build structure: https://wxt.dev/guide/essentials/project-structure ; https://wxt.dev/guide/essentials/entrypoints ; https://wxt.dev/guide/essentials/config/manifest.html .

## Phase 2

- ADR 011: Tailwind CSS v4 with local, shadcn-style source-owned component primitives (CVA, clsx, tailwind-merge), Radix Dialog, Tooltip, Dropdown Menu, Context Menu and Lucide. No remote fonts, scripts, or runtime component fetch. The shadcn CLI is not required.
- ADR 012: Seven workspace routes are in-memory sections, with an accessible command palette and a persistent settings draft while navigating. No query/hash routing is used, preserving exact sender validation.
- ADR 013: WXT sidepanel entrypoint generates the side panel manifest configuration and permission. Opening the panel is done directly from a click using a previously obtained window ID, preserving user activation. See https://wxt.dev/guide/essentials/entrypoints.html and https://developer.chrome.com/docs/extensions/reference/api/sidePanel .
- ADR 014: Settings synchronization uses a fixed local invalidation signal; the existing background message boundary remains the source of truth. External edits detected before saving block overwrite, but simultaneous saves are still last-write-wins; atomic revision conflicts may be added when needed.

## Phase 3

- Use an explicit-stack interpreter rather than recursive run-to-completion or executable scripts; one transition per advance supports later cooperative scheduling.
- Use an exact declarative parser and action registry with no new dependencies. Keep logic action types and runtime metadata centralized.
- Workflow scope is explicit inside functions; sub-workflows and runs are independent. Calls use a pinned bundle snapshot.
- Error policies and timing fields are modeled but not applied in Phase 3. Diagnostic snapshots are not recoverable checkpoints.

## Phase 4

- Use structured-clone graph checkpoints to retain scope aliasing; not portable JSON or imported data. Persist through a new Dexie v2 store.
- Keep per-run admission and probe concurrency independent. Poll named read-only signals with a bounded watchdog; no actual browser probe adapter in this build.
- Freeze timeout and duration on explicit pause and cold restart; same-session worker wake keeps safe logical deadlines. The session marker is not a guarantee of worker liveness.
- Queue resumption for capacity enforcement; retain tab ownership while paused, require explicit rebind after loss.
- Execute pure logical fault continuation by rollback to pre-fault checkpoint; effect-intent ledger and unknown outcome policy are mandatory before Phase 5 mutations.
- Use best-effort awake timers and 30-second alarm fallback rather than permanent keep-alive. No new package dependency.

## Phase 5

- Use a single discriminated browser action family, statically validated. Adapter transport is injectable and isolated from React and scheduler.
- CDP per-operation attach/detach, packaged DOM function in an isolated world, explicit origin and selectors; no tab activation or OS input. DOM is default; CDP is opt-in.
- Durable in-flight marker stored in existing run object; no database schema bump. Conservative terminal OUTCOME_UNKNOWN instead of blind retry or resume. Adapter-certified no-effect failures may use normal policies.
- Phase 0 real Chrome gate remains open. Ship source preview only, no claim of production reliability.

## Phase 6
- Use temporary activeTab, packaged dynamic injection and document-scoped navigation events; avoid broad host permission. Start only from target popup.
- Save drafts separately from future project versioning; export canonical schema v1. Text capture opt-in, no raw keys; conservative navigation handling.
- Verify a live agent on warm worker wake; never silently restart capture after cold browser restart.


## Phase 7

Phase 7 uses native drag and drop plus sibling reorder buttons to avoid adding unverified dependencies. Manual canonical saves use optimistic versioning; full asset package/autosave/version history scheduled Phase 10. Picker uses temporary activeTab access without new permissions. UI test execution delegates to scheduler and limits isolated single-step runs to root scope.


## Phase 9

Phase 9: dependency-free RGB matcher with exact integral-sum pruning, offscreen dedicated Worker, inline template for now; OpenCV.js and OCR not bundled. Defer OCR and asset deduplication to follow-up; keep schema backward-readable by current engine.


## Phase 10

Phase 10 uses a strict STORE-only ZIP codec without new dependencies, SHA-256 content addressing, lazy legacy normalization, 20 retained previous versions and project-only backup restore-as-copy. See PROJECT_ASSET_MANAGEMENT.md.


## Phase 12

Phase 12 decision: embed a bounded timeline and debugger state in RunRecord (no migration); use structural events and explicit watch snapshots. Screenshot-on-failure deferred pending opt-in/privacy and capture identity guarantees.

- Phase 13: conservative interruption and explicit rebind even for a recovered original tab; retain tab quarantine for unresolved CDP operations while releasing global probe capacity after a bounded watchdog; preserve safe no-replay semantics over automatic recovery. Keep existing IndexedDB schema and use a local emergency-stop marker. No new dependencies.


## Phase 14 — QA preview

Phase 14: keep 0.14.0 as QA preview; no stable version without full gates. Explicit sidePanel permission documents existing capability. Terminal history prune is manual with uncertainty protection. Preserve existing product scope; unresolved features remain tracked.
