# Phase 15B — Real Chrome acceptance matrix

All scenarios below are NOT RUN in the authoring environment. Use a disposable test site and non-sensitive data. First install dependencies and pass full typecheck, integration tests and WXT build. Never test destructive production workflows.

| ID | Scenario | Expected | Status |
|---|---|---|---|
| B01 | Launch with failure screenshot disabled and trigger missing selector | No JPEG retained | NOT RUN |
| B02 | Opt in; trigger a known browser adapter failure on assigned test tab | History offers latest JPEG and correct step/time; no tab activation | NOT RUN |
| B03 | Move to a different Chrome tab before failure | Screenshot belongs to assigned tab, never currently active unrelated tab | NOT RUN |
| B04 | Navigate during screenshot capture or change origin | No unrelated document image retained | NOT RUN |
| B05 | Close tab, detach debugger or hit watchdog during failure | No misleading image; original recovery safeguards remain | NOT RUN |
| B06 | Reveal, hide, delete JPEG; reload extension and history | Deleted screenshot does not return unless a later eligible failure captures another | NOT RUN |
| B07 | Export timeline/project and inspect contents | No failure JPEG included | NOT RUN |
| B08 | Arm watcher on configured disabled image step; main flow delays; reveal image after three minutes | Watcher pauses before subsequent browser action, remaining delay preserved | NOT RUN |
| B09 | Run watcher in one tab and another workflow in another | Independent progress; no global mouse/keyboard interference | NOT RUN |
| B10 | Resume watcher-triggered paused run | No rearm and no repeated Pause; main delay resumes | NOT RUN |
| B11 | Set action to Stop and reveal target | Stops run once, no click or input sent by watcher | NOT RUN |
| B12 | Image appears during a same-tab browser action | Watcher waits for exclusive browser access; never preempts the action | NOT RUN |
| B13 | Navigate to wrong origin while watcher armed | Error shown; no false match, no unsafe dispatch | NOT RUN |
| B14 | Pause/Stop All or discard tab while watcher probe is pending | Stale response ignored; other tabs retain independent execution | NOT RUN |
| B15 | Restart with armed watcher or persisted one-shot match | Existing binding/recovery rules apply; matched observer never rearms | NOT RUN |
| B16 | Batch launch with watcher on multiple tabs | Each run receives separate observer state | NOT RUN |
| B17 | Long-running watcher with low/high task capacity | Record CPU, memory, actual latency, skipped checks and UI responsiveness | NOT RUN |
| B18 | Run on inactive/minimized Chrome tab | Record actual CDP/Screenshot behavior; do not approve unless target identity and input independence pass | NOT RUN |
