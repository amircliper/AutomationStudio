# Action catalog

The single executable registry is `src/core/workflow/registry.ts`; `actionCatalog()` returns its metadata. Each action has a stable ID, typed input, parser, executor, English label, group, permissions and side-effect classification. Logical and timing actions emit pure logical state or scheduler wait requests. The browser action family emits a typed request, which the scheduler dispatches via an explicit tab-bound adapter; see BROWSER_AUTOMATION.md. Cancellation is checked between transitions.

| Action ID | Purpose |
|---|---|
| logic.set | Set local or workflow-scoped variable |
| logic.if | If / Else (nested else-if supported) |
| logic.switch | First matching case or default |
| logic.repeat | Repeat N times |
| logic.for | End-exclusive integer range |
| logic.while | While condition is true |
| logic.forEach | Iterate an array snapshot |
| logic.break | Exit nearest loop |
| logic.continue | Continue nearest loop |
| logic.callFunction | Call a function with explicit parameters |
| logic.callWorkflow | Call bundled sub-workflow |
| logic.return | Return value from call or root |
| logic.assert | Assert a boolean condition |
| logic.stop | Stop entire run |
| logic.comment | Nonexecuting annotation |
| timing.delay | Scheduler delay with declarative duration |
| timing.waitForSignal | Scheduler poll of a named read-only probe; no real provider in background yet |

## Planned, not registered yet

| Group | Planned actions |
|---|---|
| Timing | watcher and dedicated condition-based run mode |
| Interaction | click, double/right click, hover, scroll, drag, type, clear, key, select, check |
| Browser | navigate, refresh, back/forward, wait for navigation, explicit tab creation/selection/closure |
| DOM | find, wait, assert, text/attribute extraction, element existence, frame-aware selectors |
| Vision | OCR, pixel Find Text, masks and full-page image search |
| Advanced | CSV/Excel, permitted file upload/download, HTTP request, watcher, schedule, shortcuts |
| Debug | breakpoint, step control, watch variables, log and failure diagnostics |

Future actions must extend the same registry, with cancellation, permission and side-effect contracts. Editor-specific field controls and external action adapters are deferred. No custom JavaScript action in v1. Unknown or planned action IDs are rejected, not silently skipped.

## Browser action family (Phase 5)

`browser.action`: click, hover, type, scroll, navigate, waitElement, waitUrl. Input uses an operation discriminator, and the registry classifies this family as browser-dependent. The scheduler uses per-operation read-only/effect classification. No custom script actions. See Phase 9 below for vision operations.

Phase 6 does not introduce new playback actions. Recorder maps supported events to browser.action and timing.delay; unsupported events are omitted rather than inventing actions.

## Vision (Phase 9)

`browser.action` adds `waitImage`, `waitImageAbsent`, `smartClick`; `vision.if` adds immediate or timed condition with Then/Else blocks and a read-only `checkImage` or `waitImage` request. Smart Click uses a read-only match before durable effect intent, then captures again and clicks a unique match. Crop/preview are Studio tools, not runtime actions. OCR is not yet implemented.

## Phase 11 additions
`browser.action` operations `readText`, `readAttribute`, `readTable` use a target and result variable; attribute uses an allowlist. These are read-only probes. Expression Builder adds CSV/JSON parsing and formatting, string operations and UTC ISO date conversion. Explicit Return can be exported from completed runs. Native XLSX and HTTP requests are not implemented.

## Phase 15 additions

| Action | Contract |
|---|---|
| HTTP request | `browser.action`, operation `http`: GET/POST, absolute same-origin URL, literal JSON body (POST), result variable `{status, ok, body}`; durable effect semantics |
| Select option | `browser.action`, operation `select`: unique enabled single-select option by value, DOM mode |
| Set checked | `browser.action`, operation `setChecked`: desired checkbox/radio state, DOM mode; radio may only be set true |

Raw XLSX worksheet import is available in constant expressions; XLSX result export is available for tabular results.

### Phase 15C — English pixel OCR (source preview)

- `browser.action/readOcr`: expected origin and result variable; returns `{text, confidence}` from the visible viewport.
- `browser.action/checkOcrText`: expected origin, substring, case sensitivity, minimum page confidence and Boolean result variable; checks once. Use `logic.if` with the result for branching.
- `browser.action/waitOcrText`: same match fields without result variable; uses existing wait/timeout/error policy. No input or click. OCR runtime must be validated on Chrome; English model only, no remote fallback.

## Phase 15D update
Bounded portable file attachment and same-origin fetch (explicit result export), optional watcher rearm after confirmed absence, one pinned workflow shortcut, and viewport scroll recording/playback are implemented in source. See PHASE_15D_REPORT.md for constraints and unresolved real-browser validation.

## Version 0.15.9 — focused key typing

`browser.action` operation `typeFocused` takes an expected HTTP(S) origin and literal text of up to 1,000 characters. It sends CDP key events to the editable field already focused in the assigned tab; it does not search for an element or change focus. The same field and origin are checked before each character. Password, disabled and read-only controls are rejected. Enter may submit a form. Once a key event is dispatched, an unconfirmed outcome follows the existing no-replay rule.
