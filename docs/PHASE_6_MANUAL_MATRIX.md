# Phase 6 — real Chrome acceptance matrix (pending)

Build using README. Start `lab/phase6/Start-Lab.cmd` or `node lab/phase6/server.mjs`. Open `http://127.0.0.1:8767/fixture.html` in two tabs. Use fake values only. Every row below is unverified in a real extension until executed.

| Scenario | Expected |
|---|---|
| Start Smart from popup on A, close popup, click increment on A | Badge/indicator visible; saved step count increments |
| Switch to B, type/click, then return to A | B is never recorded; A continues |
| Enable text, type `ABC` then click | Smart stores one final value snapshot for consecutive input events; click separate |
| Exact, type slowly | Supported input snapshots and delays are retained; not raw key/mouse path |
| Text disabled / password / OTP | No typed secret/value in draft/export; omitted count grows for observed skipped events |
| Click Open shadow button | Unique selector chain resolves to open shadow target |
| Click Next page, wait for indicator, click second | Wait for URL and subsequent action stored; same tab document identity rotates |
| Type same-origin URL into address bar | Navigate step or interruption with preserved draft if permission lost |
| Click SPA route button | Wait for URL stored; same document binding retained |
| Click query URL button | Interrupt; query is not stored; acknowledged prior steps remain |
| Open a cross-origin URL / close tab | Draft interrupted; no new tab capture |
| Stop from side panel or workspace | Indicator/badge clear; draft can be exported and parsed; no further capture |
| Suspend/restart worker while target stays intact | Verify live agent, retain acknowledged steps; if absent interrupt |
| Close/reopen browser | Interrupted draft; no silent recording on restored tab |
| Start run on recording tab through internal API | TAB_BUSY; another tab can run independently |
| Upgrade installed v2 DB | Existing settings/logs/runs retained; new recordings table accessible |
| Export JSON with text enabled | Explicit export contains acknowledged text; review before sharing |

Also run Phase 0 and Phase 5 matrices. Verify document navigation races, rapid typing before navigation/stop, browser permission revocation and UI accessibility on real Chrome. Do not use this preview on production workflows.
