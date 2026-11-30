# Phase 9 manual acceptance matrix (all pending)

Build using the README, load `.output/chrome-mv3` as unpacked; open `lab/phase9/Start-Lab.cmd` and `http://127.0.0.1:8179/`. Keep the lab separate from production data. Capture the colorful target from the popup and configure the Studio vision step. Use a high similarity (95–100%), original scale, and crop tightly. Review origin and target preview before running.

| ID | Scenario | Expected |
|---|---|---|
| V01 | Popup Capture image, Studio Use latest capture | Local screenshot available once, origin populated; crop preview shows target |
| V02 | Import PNG/JPEG/WebP, drag crop and exact numeric bounds | Preview and bounds match; invalid/oversized/transparent crops rejected |
| V03 | Save and reopen project / JSON export and import | Crop, origin, scale, region and threshold retained |
| V04 | Smart Click on visible target | Click counter increments exactly once |
| V05 | Hide target, Smart Click Never timeout, interval 1000 ms, schedule appearance after 180s | Waiting until visible, then one click |
| V06 | While V05 waits, run logic/click workflow on another tab | Other workflow advances independently; user can use another tab |
| V07 | Smart Click finite timeout while hidden | Configured policy, no click |
| V08 | Show two targets | Ambiguous match fails; restrict region and repeat |
| V09 | Wait for image / wait until image disappears | Completion only when requested condition is met |
| V10 | Immediate If image exists, visible vs hidden | Then vs Else |
| V11 | Timed conditional, appearance before vs after timeout | Then vs Else |
| V12 | Wrong origin, screenshot failure, permission denied | Error policy, not successful negative match |
| V13 | Change browser zoom/DPI, use multi-scale search | Match when discrete scale fits or fail safely; no stale clicks |
| V14 | Minimize and switch tabs with an active image wait | Record actual screenshot/input behavior and throttling; do not assume pass |
| V15 | Pause/Resume/Stop during polling, then wait for target | No post-stop click; paused deadline frozen |
| V16 | Close target tab and bind replacement | Requires explicit binding; origin checked again |
| V17 | Stop service worker during wait, restart / relaunch Chrome | Resume only under existing checkpoint rules; no replay of unknown click |
| V18 | Open DevTools while CDP is attached; force capture error | Safe error or unknown outcome; no auto-retry of click |
| V19 | Multiple 1080p/4K waits; measure CPU/RAM, worker cancellation | Bounded tasks; VISION_LIMIT or timeout if exhausted, no fake absence |
| V20 | Inspect generated extension manifest and offscreen/worker bundle | Only local scripts, offscreen permission, no remote hosted code, no broad host access |
| V21 | Light/Dark, keyboard navigation, crop modal viewport and mobile width | Clear English fields, no clipping; numeric crop accessible |
| V22 | Inspect screenshots and checkpoints | Full screenshot only temporary; crop unencrypted, no screenshot in log |

Record Chrome version, OS, zoom, window state, target tab, results and any failure. OCR remains unimplemented; do not consider OCR acceptance covered by DOM text matching.
