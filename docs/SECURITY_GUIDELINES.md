# Security guidelines

- The production foundation requested no explicit privileged permissions. Phase 2 adds WXT’s standard sidePanel permission through the sidepanel entrypoint; Phase 4 adds alarms and storage for the scheduler and session marker; it does not request host access, tabs, scripting, debugger or clipboardWrite permissions. A user-initiated clipboard copy of a fixed diagnostic message may be rejected by Chrome and is handled as a failure. Phase 5 adds required debugger permission for the explicitly assigned tab. No content script, broad host permissions, external message listener or generic network feature is enabled. The adapter sends fixed packaged DOM function source with structured arguments; it does not execute user-provided JavaScript. Only HTTP(S) pages are supported. Debugger access is sensitive and requires permission disclosure and store review. Add permissions only with a documented need in the relevant phase. The separate lab has its own loopback-only manifest and debugger permission.
- Validate all untrusted messages and imported data. Restrict command routing to known extension pages and check sender extension ID. Use the same typed contract on both sides; no external endpoint and no arbitrary executable code.
- Store local settings, structured logs and execution checkpoints in IndexedDB. Checkpoints contain full workflow inputs and variables, not encrypted or redacted; avoid sensitive input until secret handling is implemented. Do not expose checkpoints through UI message summaries. Do not record credentials, tokens, cookies, hidden fields, raw input payloads or full URLs in diagnostics. Screenshots may contain sensitive data; capture only with explicit user intent and design retention/export controls before implementation.
- Do not retry unknown side effects without verification. Require target identity and explicit permission, especially after navigation or tab replacement. Respect browser access restrictions and website authorization. Do not bypass CAPTCHA.
- Use MV3 CSP with packaged scripts only. Review WASM CSP when introducing packaged vision/OCR; no remote code. Audit dependencies and generated manifest on every release. No claim of store review approval or full security audit in this phase.

Phase 6 adds activeTab, scripting and webNavigation. No broad host permissions. Start from the target popup only; navigation events are filtered to the recorded tab. Text capture is explicit and off by default. Heuristic sensitive-field exclusion is not comprehensive DLP; local drafts and JSON are unencrypted. Never record private forms. Query/fragment URLs are refused or interrupt. Agent messages require bound document and token. No remote scripts. See RECORDING_ENGINE.md.


## Phase 7

Picker selection is explicit, top-document bound, with session-only token/result expiry. Do not run picker on sensitive controls; best-effort event suppression does not guarantee no website side effects. Project JSON and typed values are local and unencrypted. Test execution is live and uses existing scheduler protections.

Phase 8 adds `tabs` permission for titles and origins of non-incognito tabs. Control Center does not store or transmit this metadata externally; titles may contain sensitive text. The origin excludes path, query and fragment. Background revalidates eligible targets and checks picker/recording/run ownership. An explicit stop cannot undo already dispatched browser effects; an uncertain result must not be automatically retried.


## Phase 9

Phase 9 explicit screenshot capture only; full screenshot is session-local and consumed once, logical expiry 10 minutes. Crops are unencrypted project data and may be exported. Do not log screenshots. CDP checks origin/document and viewport before click; image recognition is not a security guarantee. Local worker uses bundled code only.


## Phase 10

FLOW import validates exact paths, sizes, CRC32, SHA-256 image content and canonical data; these checks are not signatures. All saved and exported data is unencrypted. Restore creates fresh project IDs and requires confirmation; never auto-execute imports.


## Phase 12

Phase 12 structural events exclude action payloads, input data, raw URLs and variable values. Watch snapshots are explicit, bounded and not included in exported timelines. Automatic failure screenshots remain unimplemented pending safe tab identity and opt-in retention design.


## Phase 14 — QA preview

Phase 14 history cleanup is explicit and terminal-only; uncertain browser outcomes are retained. Data and exported results remain unencrypted. The artifact checker verifies permission allowlist, CSP and expected entries only; it does not substitute for security review.

## Phase 15D update
Bounded portable file attachment and same-origin fetch (explicit result export), optional watcher rearm after confirmed absence, one pinned workflow shortcut, and viewport scroll recording/playback are implemented in source. See PHASE_15D_REPORT.md for constraints and unresolved real-browser validation.
