# Phase 12 manual acceptance matrix (pending real Chrome)

| Scenario | Expected |
|---|---|
| Start test paused from Studio | Inspector opens; no first action dispatched |
| Set a breakpoint then Continue | Pause before the selected enabled step |
| Resume on breakpoint in a loop | Execute once, pause again next iteration |
| Step Into a function | Pause before the first enabled child |
| Step Over a function | Pause at caller's next enabled action unless breakpoint/error |
| Step across Delay/Wait for Image | Normal wait, independent other runs, pause only at safe boundary |
| Attempt debug during in-flight effect | Command rejected; never duplicate an effect |
| Force an assertion and choose Skip | Fault retained in timeline even after success |
| Close inspector / dashboard | Run remains independent |
| Reload dashboard / suspend worker | Timeline persists, current breakpoint retained |
| Inspect run from Executions card | Opens correct History detail |
| Reveal then hide a variable | Value displayed only after explicit request; no value in timeline export |
| Inspect prior version run | Existing summary visible, empty timeline allowed |
| Generate more than 200 events | Only latest 200 retained with increasing sequences |
| Disconnect background | Stale warning; no debug start/resume from stale state |
| Check themes and narrow dashboard | Responsive layout, readable timeline and controls |
| Stop run after uncertain effect | OUTCOME_UNKNOWN retained; no auto-retry |
