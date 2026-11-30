# Real Chrome acceptance matrix — Phase 0

All rows start as NOT RUN. Use a disposable Chrome profile if possible. Test only the included fixture. Note Chrome version, OS, window mode, zoom, display scale, interval and actual counter values. Do not ignore debugger warnings or managed policies.

| ID | Scenario | Expected | Result |
|---|---|---|---|
| P0-01 | Load unpacked and open dashboard | No manifest or service-worker errors | NOT RUN |
| P0-02 | Repeat 10 iterations, keep another tab active | Fixture counter increments exactly 10; input receives 10 x characters; no focus switching | NOT RUN |
| P0-03 | Start repeat runs in two tabs | Both finish independently with exact counts | NOT RUN |
| P0-04 | Capture image from inactive tab | Correct screenshot/cropped tile; other tab remains active | NOT RUN |
| P0-05 | Hide image; Never timeout; wait at least 3 minutes while another repeat runs | Waiting continues without blocking second run; show tile, one click only | NOT RUN |
| P0-06 | Hide image and set 5-second timeout | Outcome timeout; image click count unchanged | NOT RUN |
| P0-07 | Repeat while interacting with another application | No physical mouse/keyboard interruption or unexpected window activation | NOT RUN |
| P0-08 | Minimize Chrome during repeat and image wait (show later via fixture) | Compare exact counts, screenshots and elapsed time; record any freeze/throttling | NOT RUN |
| P0-09 | Pause a repeat, wait, resume | Counts remain unchanged during pause; finishes remaining iterations | NOT RUN |
| P0-10 | Close dashboard during repeat, reopen via icon | Repeat continues, counters and history remain visible | NOT RUN |
| P0-11 | Close target tab while waiting, select new fixture tab and resume | Interrupted state, no automatic tab takeover | NOT RUN |
| P0-12 | Dismiss debugger notification or open DevTools on target | Interrupted state, explicit resume only | NOT RUN |
| P0-13 | Close entire Chrome during wait; restart and load dashboard | Persistent interrupted run, explicit target selection before resume | NOT RUN |
| P0-14 | Stop All with two active runs | Runs stop at safe boundaries; no further actions after Stopped | NOT RUN |
| P0-15 | Record CPU/RAM during a 3-minute visual wait and two parallel runs | Measurements recorded, no unbounded growth; note baseline and settings | NOT RUN |

For image tests use the fixture at 100% page zoom initially. Repeat at 125% zoom / different Windows scale and report mismatches; general scale invariance is not implemented. Run in normal foreground, background and minimized conditions separately. Any failure is an input to the Phase 1 architectural decision, not a reason to hide the failure.
