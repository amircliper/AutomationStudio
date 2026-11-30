# Automation Studio — Phase 0 feasibility lab

Version 0.0.1 · Chrome Manifest V3 · English UI · Local-only

This is a disposable technical prototype, not the production extension. The extension supports only the included loopback fixture at `http://127.0.0.1:8765/fixture.html`. It does not record real sites, import workflows or contain the final studio. No backend, cloud service, npm dependency installation or build is needed for this lab. The fixture server requires Node.js or Python. The eventual production implementation remains TypeScript Strict + WXT + React.

## Windows quick start

1. Extract the entire ZIP into a directory.
2. Double-click `Start-Lab.cmd` (or run `node tests/server.js` from the directory). Keep the terminal open. The local test page should open at http://127.0.0.1:8765/fixture.html if entered manually.
3. In Chrome 120+, open `chrome://extensions`, enable Developer mode, click **Load unpacked**, select the **extension** directory (not the repository root).
4. Pin the extension and click its icon. The dashboard opens in a new tab.
5. Click **Open test tab** twice, return to the dashboard. Select each fixture tab and start a repeat experiment, e.g. 10 iterations / 1000 ms. Keep working in another tab. The fixture counters and input values should update independently. Chrome may show the normal debugger notification; do not dismiss it unless testing interruption.
6. For visual search, choose a free fixture tab, select **Wait for image & click**, click **Capture visible test target**. In the fixture click **Show after delay**, choose a suitable delay (e.g. 20 seconds; set the field before clicking), then return to the dashboard, select **Never timeout**, and start. Before the tile appears, start a separate repeat experiment on another tab. The visual run should stay Waiting and then click the tile exactly once; verify the fixture's Image clicks counter.
7. Complete the scenarios in `docs/MANUAL_TEST_MATRIX.md`. Stop all experiments before removing the extension. Closing a tab interrupts the run; resume requires an explicit target selection. A run with an unknown in-flight outcome cannot resume in this lab.

## Tests

- `npm run check` — JS syntax checks, no dependency install.
- `npm test` — pure pixel matcher and mocked Chrome API orchestration tests (Node 22 recommended).
- `python -m pip install playwright` followed by `python tests/smoke.py` — optional genuine Chromium integration suite. Set `CHROMIUM_PATH` to an extension-capable Chromium executable; on Windows PowerShell, e.g. `$env:CHROMIUM_PATH='C:\path\to\chromium.exe'`; optionally set `HEADED=1`. This uses a temporary browser profile. Real Chrome may restrict command-line extension loading; use the manual Load unpacked path if so. Integration suite requires an environment that permits extensions and loopback navigation. It must not be used to circumvent managed-browser policy.

## Status

See `docs/PHASE_0_REPORT.md`, `docs/MANUAL_TEST_MATRIX.md`, `docs/test-results.json` and `docs/unit-test-results.txt`. The Phase 0 exit gate remains open until real Chrome integration is verified. Mock tests do not establish background rendering or physical input behavior.
