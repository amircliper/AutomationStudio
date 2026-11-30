# Engineering guidelines

- TypeScript strict, no unchecked indexed access; avoid `any`, unsafe assertions and suppressed diagnostics. Treat incoming payloads as unknown and validate at boundaries. Keep one canonical schema for each command/action.
- React is UI only. Core is independent of React, Chrome APIs and Dexie. Route browser APIs through adapters, state through repositories, and automation through a single action registry (Phase 3). No duplicate execution implementations.
- Register background event listeners synchronously on startup. Do not depend on popup lifetime or artificial service worker keep-alive tricks. Persist critical state before side effects; use transactional commits and explicit recovery policies.
- Do not use global active-tab state for execution. Bind run, tab, frame and document identity. One mutation owner per tab. Every asynchronous action must support cancellation and a safe stop boundary; stop cannot undo dispatched actions.
- All waits are asynchronous and resource-bounded. No infinite busy loops or unbounded worker creation. Waiting jobs release compute slots; separate admitted run capacity from vision task capacity.
- Use stable error codes and safe English messages. Logs use fixed structured events; no raw request bodies, secrets, arbitrary URLs or screenshots by default.
- No eval, Function constructor, imported executable project data, remote-hosted code or silent permission escalation. Bundle executable code locally. Keep permissions at the smallest current scope.
- UI strings, technical docs, commit messages and code identifiers are English. No localization layer. Use semantic HTML, keyboard/focus states, consistent design tokens, accessible status, and explicit error/loading/empty states.
- A phase must deliver source, relevant tests, docs and honest verification status. Keep the prior lab separate. Do not mark unexecuted tests passed. Commit actual generated lockfile after install; no vendored dependencies or fabricated lockfiles.

- Recorder is single-tab and top-document bound. Never persist raw keyboard streams or silently broaden scope; acknowledge events after commit and interrupt on sequence gaps. Explicit text opt-in; warn about unencrypted drafts. Recorder and scheduler share tab reservations.


## Phase 7

Studio edits must retain stable step IDs; copy/duplicate generate new IDs recursively. Guard against cycles when moving blocks. Validate all persisted/imported/exported/tested workflows through the canonical schema; projects use transactional optimistic versions. Picker uses explicit popup invocation, scoped results and expiry; never treat event suppression as a security guarantee.


## Phase 9

Vision templates are data only. Never interpret a failed screenshot or budget exhaustion as an absent image. Search is read-only until persistent intent is committed, then recheck before clicking. Keep heavy matching in bounded local dedicated workers.


## Phase 10

Project writes and asset references must be committed transactionally, including version history and garbage collection. Hash before transactions; hydrate only through the canonical schema validator. File imports are data-only, bounded and validated; never execute imported files or extract untrusted paths.


## Phase 12

Monitoring must persist structural metadata atomically with the checkpoint; no raw variable values, browser payloads, URLs, or screenshots in default logs. Debug commands use the same scheduler, safe pre-action boundaries and existing effect intent handling.


## Phase 14 — QA preview

Release artifacts must pass the complete automated verification pipeline and manual acceptance matrix. Offline core success is not a browser or release approval. Never silently remove an accepted feature from the release scope.
