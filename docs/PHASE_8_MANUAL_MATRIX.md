# Phase 8 manual acceptance — not executed in delivery environment

Prerequisites: complete earlier build and Phase 0 browser gates. Use lab/phase5 loopback pages or harmless logic workflows only. Avoid sensitive data and real submissions. Set max concurrent runs to 2 for the queue cases.

| ID | Scenario | Expected |
|---|---|---|
| C01 | Open two Chrome windows and several ordinary tabs | Browser Tabs lists title/origin/window and excludes incognito; extension pages unavailable |
| C02 | Save a delay/count workflow and choose three tabs | Three independent accepted runs; excess queued; progress independent |
| C03 | Assign different saved workflows to different tabs | Each displays correct saved revision and count |
| C04 | Start a second run on occupied tab or recording tab | UI blocks or background returns TAB_BUSY; other free targets unaffected |
| C05 | Select a tab then close it before confirmation | Per-target error, no unintended tab execution |
| C06 | Open launch modal, edit and save project elsewhere, launch | PROJECT_CONFLICT; no runs created |
| C07 | Run waiting workflow while second runs; pause/resume first | Separate status, counters, wait timing; second not paused |
| C08 | Run forever and stop manually | No further transitions; stop does not undo action already sent |
| C09 | Start several and click Stop all during active/queued runs | All accepted earlier runs stop or report OUTCOME_UNKNOWN for dispatched effects; no delayed old batch admission |
| C10 | Stop all while another workspace starts a batch | Earlier queued members rejected; explicit later requests may run after stop |
| C11 | Close target tab and reopen Chrome | Needs replacement, explicit rebind then resume; reused tab ID not auto-bound |
| C12 | Popup/Side Panel current-tab playback | Assign and control current eligible tab; other tabs unaffected; closing UI does not cancel run |
| C13 | Freeze/discard and navigate tabs | No new launch for known unavailable targets; actual run behavior recorded separately |
| C14 | Force worker disconnect / timeout | Stale warning, no fabricated success or automatic retry; inspect Executions |
| C15 | Switch Light/Dark/System, resize side panel, keyboard navigation | Readable forms and accessible control labels; no horizontal overflow |
| C16 | Validate network permissions and sensitive title/query | Local-only tab metadata; no query/fragment in displayed origin, no tab metadata logging |
| C17 | Real CDP action on background tab and minimize Chrome | Record actual results; verify other tabs and physical input unaffected; no assumed pass |
