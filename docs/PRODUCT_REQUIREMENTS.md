# Product requirements

## Approved scope for v1

- Chrome MV3 extension, English only, no translation or RTL subsystem. Local-first; no required server, account, subscription or cloud processing.
- Record exactly one explicitly selected browser tab. Switching tabs does not expand recording scope; same-tab navigation may continue, subject to permissions. Closing the recorded tab ends recording and preserves the draft.
- Step-based nested workflow editor, smart/exact recording and manual authoring. Save workflows with assets, export/import portable JSON and `.flow` packages. No arbitrary JavaScript or user-defined executable code in v1.
- Run different workflows on multiple tabs independently; the same workflow can have separate runs. One controlling run per tab. Workflow version pinned during a run. Browser profile cookies are shared, not isolated by tab.
- Explicit target reassignment when a tab closes; pause rather than silently switching. On browser restart restore state and offer explicit, safe resume; never blindly repeat a side effect of unknown outcome.
- Finite and indefinite waits for image, DOM and conditions; timeout, check interval, post-action delay are separate. A waiting run must not block other runs. Long waits may last minutes or hours. No busy loop.
- Configurable concurrency and resource capacity, no fixed product ceiling. Safe numeric validation, reasonable defaults (5 active runs and 2 vision tasks, adjustable), queue backpressure. These are preferences until the scheduler exists.
- Per-workflow and per-step error policy: retry, skip, pause, stop, alternative branch. Default for uncertain side effects: pause and require verification.
- Light, Dark and System themes; accessible, consistent desktop UI, quick popup, full workspace, side panel, live tab/execution management, history, debugging and emergency stop.
- DOM-first hybrid target resolution, CDP and local image/OCR fallbacks subject to Phase 0 evidence. No physical mouse capture for playback. No silent focus stealing.
- Chrome must remain running for local execution. Frozen/discarded tabs, sleep, system pages and unsupported site interactions have explicit limitations. No CAPTCHA bypass.

Phase 6 includes the application shell, shared design system, logical workflow interpreter and execution scheduler. Browser adapter preview is connected to the internal execution API. Single-tab recording preview and saved draft export are implemented. Full editing UI, run control UI, real image recognition and scheduled triggers are not yet available. Refer to the roadmap for subsequent deliverables. The release is not store-approved merely because it follows MV3 design requirements.

Phase 8: saved projects may be assigned to one or multiple explicit tabs, each with a separate run. A batch reports per-target acceptance/failure. Tab ownership is exclusive, and rebind after interruption is explicit. Current-tab controls plus global dashboard controls are provided. No global fixed run limit; per-request batch validation allows up to 50 targets.


## Phase 9

Phase 9 source preview: Smart Click, wait for appearance/disappearance, immediate/timed conditional image search. OCR and pixel text search are still outstanding; real browser validation is required.
