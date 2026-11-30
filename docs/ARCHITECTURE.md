# Architecture

## Current dependencies

```
Popup / Dashboard / Side panel (React)
       | typed request + correlated response
       v
Background listener (Chrome sender authorization)
       | validated unknown input
       v
FoundationService (use cases; injected store and clock)
       | FoundationStore interface
       v
DexieFoundationStore / DexieRunStore -> IndexedDB (version 2)
```

`core/` holds pure settings, errors, and structured logging contracts. `shared/messaging/` owns versioned command envelopes and decoders. `orchestration/foundation/` contains use cases, not UI. `persistence/` holds repository interfaces and concrete schema. `entrypoints/` contains WXT entrypoints only. `features/workspace/` owns the shared workspace shell, navigation, settings and quick-access surfaces; `shared/ui/` owns reusable components and design tokens. Phase 2 uses the existing background commands and adds only an exact trusted side-panel URL. BroadcastChannel sends a fixed settings invalidation signal between open extension pages; every view refetches via validated messaging. Draft edits stay in the settings view during navigation. Phase 4 adds the run checkpoint store. The UI shows the current browser tab identifier in the side panel without broad tabs permission, titles or URLs. The UI does not start workflows yet.

## Persistence

Schema v1: settings (`key` primary key, single workspace row); logs (`id` primary key, `at` index). Default initialization is transactional. Settings and audit event commit atomically. Retain latest 500 events and fetch at most 50 in the diagnostic UI. Database is opened lazily after background startup; no long-lived state is required. Future schema versions must preserve data and provide explicit migrations. Schema v2 retains settings/logs and adds runs (`id`, `status`, `updatedAt`). Assets and saved workflow libraries remain future work.

## Messaging

Version 1 request: `{version, id, command, payload}`. Response: `{version, id, ok, data}` or `{version, id, ok, error}`. Supported commands: foundation.health, settings.get, settings.save, logs.recent, execution.start/list/control/rebind/stopAll. Phase 5 health reports phase 5 and browser automation adapter-preview. Exact sender URL and extension ID are checked. Request fields and command payload are validated. Responses are correlated by ID and validated. No generic execution/eval route. UI request timeout is 10 seconds; timeout does not cancel an already committed save. Refresh reconciles persisted state.

## Future boundaries

Recorder, DOM/CDP adapters, vision workers, project/asset repositories and recovery will be implemented in their respective phases. Persist run checkpoint and uncertain-outcome markers from the scheduler phase onward. Keep tab ownership and resource admission separate. Phase 0 evidence is an unresolved gate for adapters, not proof of successful background rendering.

## Phase 3 logical core

`core/workflow/model.ts` defines declarative data; `validation.ts` validates and normalizes it using `registry.ts` as the single action definition source. `expressions.ts` evaluates typed AST data. `interpreter.ts` uses an explicit stack and separate scopes, yielding after each transition. No React, browser, storage or timer dependency. Phase 4 adds `core/execution` (scheduler, state, config, transport), checkpoint restoration, typed commands and a background driver. A session marker and alarms support safe logical wakeup. Phase 5 adds core/browser (typed requests, packaged DOM resolver, CDP adapter) and orchestration/browser (Chrome transport). Scheduler persists effect intent before dispatch and fails closed on uncertain outcomes. Real Chrome gate remains open.

## Phase 6
`core/recording` contains model, reducer, selector generation and serialized controller. `orchestration/recording` owns Chrome injection and badge. The packaged `recorder-agent` unlisted script listens only after a start command. RecordingController is background-owned and reserves tabs in the existing scheduler. Dexie schema v3 adds recordings. Typed UI commands and draft export reuse the existing workflow model.


## Phase 7

Studio UI -> core/studio immutable tree operations and canonical validator -> typed project messages -> background transactional Dexie store. Picker uses explicit popup invocation and session-scoped tab/document/token. Studio tests use existing execution.start; no duplicate engine.

Phase 8: `core/control/model.ts` defines tab eligibility, ownership, batch contracts and presentation-safe derived labels; `features/control` contains polling, assignment forms and controls. Background remains the authority for target validation and serialization. Control Center never invokes CDP directly. Schema v4 is unchanged.


## Phase 9

Phase 9: `core/vision` owns canonical image query parsing and matching; CDP adapter provides tab-bound screenshots and safe coordinate mapping; `orchestration/vision` and `entrypoints/vision` host local worker jobs; Studio owns crop and preview. No separate execution engine.


## Phase 10

Phase 10 adds core/projects (asset packing, portable format, ZIP codec), a v5 project repository with asset/revision stores and project UI. The execution core continues to receive canonical inline image bundles. See PROJECT_ASSET_MANAGEMENT.md.


## Phase 12

Phase 12 adds core/monitoring and features/monitoring. Optional bounded timeline and debug state are stored in the existing RunRecord; the trusted FoundationService routes execution.detail, execution.watch and execution.debug.

## Phase 15D update
Bounded portable file attachment and same-origin fetch (explicit result export), optional watcher rearm after confirmed absence, one pinned workflow shortcut, and viewport scroll recording/playback are implemented in source. See PHASE_15D_REPORT.md for constraints and unresolved real-browser validation.
