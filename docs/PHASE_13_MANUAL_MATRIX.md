# Phase 13 — Manual acceptance matrix (not executed here)

Build using README. Use only disposable lab/test pages; do not use production forms or real credentials. Record extension version, Chrome version, actual result and browser logs for each test. The tests below are pending.

| ID | Scenario | Expected |
|---|---|---|
| R01 | Run an infinite image wait and an independent logical run on a second tab | Second run finishes independently |
| R02 | Close the waiting tab | Interrupted, remaining wait preserved; no automatic replacement |
| R03 | Reopen lab tab; choose target explicitly, then Resume | Wait continues with saved state; no action before Resume |
| R04 | Discard a waiting lab tab using Chrome's supported tab-discard controls | Interrupted; no click until rebind and resume |
| R05 | Freeze a waiting tab where the Chrome version exposes the state | Interrupted, no automatic activation |
| R06 | Browser replaces a target tab (where reproducible) | Old binding invalidated; new tab not silently assigned |
| R07 | Cancel debugger during a read-only wait | Safe interruption; inspect/rebind/resume required |
| R08 | Cancel debugger while effect dispatch is in flight | OUTCOME_UNKNOWN; no auto-retry; inspect lab counter |
| R09 | Terminate extension Service Worker while waiting safely | Same-session checkpoint recovered, no duplicate effect |
| R10 | Terminate worker after effect intent before acknowledgment (instrument disposable test) | OUTCOME_UNKNOWN; no replay |
| R11 | Close and reopen Chrome while a run is paused/rebound | Old tab ID invalidated, explicit binding required |
| R12 | Force adapter hang in test build on tab A | Watchdog expires; tab A stays locked, tab B can proceed |
| R13 | Inject one failed IndexedDB write during interruption in a test build | No subsequent dispatch before persisted interruption |
| R14 | Inject one failed stop commit, then recover storage | Stop barrier cancels probes and persists stopped states |
| R15 | Persist Stop all marker then terminate worker before completion | Startup stops runs and disables schedules before normal execution |
| R16 | Fail stop-marker write in a test build | Error reported; no claim of durable stop |
| R17 | Open same workflow in different tab; leave Chrome minimized | Verify actual timing, screenshot and click behavior; record limitations |
| R18 | Run parallel tasks for several hours on lab pages | Record CPU, memory, retained runs and latency; inspect stalled jobs |

Do not treat mock tests as passing this matrix. A missing Chrome API/event on an older browser must be recorded as unsupported, not passed.
