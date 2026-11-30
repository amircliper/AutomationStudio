# Phase 15C real-environment acceptance — NOT RUN

Use a disposable Chrome profile and a local test fixture; no production/customer data. Run `Build.cmd` first. Verify the extension package contains the local OCR assets and does not request remote code or model data. All checks below remain pending.

| ID | Scenario | Expected |
|---|---|---|
| OCR01 | Build after installing pinned dependencies | Complete typecheck, integration tests, asset preparation and package validation succeed |
| OCR02 | Disconnect external network after build; load a locally served canvas with English text | Read image text returns text and page-level confidence; no CDN requests |
| OCR03 | Check present and absent phrase; case sensitivity and line breaks | Boolean result follows normalized substring and confidence threshold |
| OCR04 | Use check result in If/Else | Correct branch selected; no clicks from OCR itself |
| OCR05 | Wait indefinitely on delayed text while second workflow executes | Both runs remain independent; target wait completes after text appears |
| OCR06 | Set finite timeout on absent text | Configured policy applies; no false match or input |
| OCR07 | Navigate to another origin or replace document during recognition | Read fails closed; no stale results accepted |
| OCR08 | Pause/Stop during OCR initialization and recognition | No late result affects paused/stopped run; resources released when worker settles |
| OCR09 | Stress concurrent OCR and image matching | Host caps enforced; inspect CPU/RAM, timeouts and responsiveness |
| OCR10 | Minimize Chrome / background tab | Verify actual screenshot availability and cadence, document any limitation |
| OCR11 | Export workflow and inspect timeline | Configured phrase may be in project; recognized page text not automatically logged; variables retained locally |
| OCR12 | Remove OCR asset or modify CSP in disposable build | Artifact validator rejects package; runtime errors safely rather than fallback to CDN |
