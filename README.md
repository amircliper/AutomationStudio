<div align="center">
  <img src="src/public/icons/128.png" alt="Automation Studio logo" width="88" />
  <h1>Automation Studio</h1>
  <p><strong>Build visual workflows. Automate browser tasks. Control independent runs.</strong></p>
  <p>A local-first browser automation workspace for Google Chrome.</p>
  <img src="docs/readme-assets/status.svg" alt="Version 0.15.13 · QA candidate" width="550" />
  <p>
    <a href="#quick-start">Quick Start</a> ·
    <a href="#workspace">Workspace</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#quality-and-release-status">Quality</a> ·
    <a href="#maintainer-handoff">Handoff</a>
  </p>
</div>

> [!IMPORTANT]
> **Version 0.15.13 — QA candidate, not production-ready.** Finished execution reports remain visible beside each tab, with successful iterations, recorded errors, elapsed time and finish reason. The V6 ChatGPT workflow stops on response errors and checks that the latest turn is a completed assistant reply before typing. Load the generated `.output/chrome-mv3` directory into Chrome; the source directory is not an extension.

## Overview

Automation Studio is a visual, declarative automation environment for repetitive web tasks. Record supported browser interactions, edit workflows with conditions and loops, assign saved projects to individual tabs, and inspect independent executions from a central workspace. The design combines DOM/CDP browser actions with local image matching and OCR rather than allowing user-authored JavaScript.

The extension is built around a single execution scheduler and persistent checkpoints. It is designed to let one workflow wait for a target while other workflows continue independently, without taking over the physical mouse. Full installed-extension behavior on inactive or minimized Chrome windows is still an acceptance gate, not a verified guarantee.

| | |
| :--- | :--- |
| **Visual authoring** — action catalog, nested blocks, inspector, element picker, undo/redo and recording drafts. | **Parallel execution** — explicit tab assignment, independent run state, bounded capacity, pause/resume/stop. |
| **Vision** — template matching, Smart Click, image conditions, local English OCR read/check/wait. | **Portable projects** — local persistence, revisions, reusable image assets, JSON and `.flow` packages. |
| **Data automation** — DOM extraction, CSV/JSON, raw XLSX import/export, bounded same-origin HTTP and file actions. | **Diagnostics** — timeline, breakpoints, step controls, opt-in failure screenshots, conservative recovery. |

These are capabilities represented in the source; full integration and real-browser acceptance remain open. See [current limits](#current-capabilities-and-limits).

## Quick Start

### ChatGPT auto continue

On a `chatgpt.com` conversation, the extension shows an **Auto continue** switch near the composer. Turn it on for that conversation to send `باریکلا ادامه بده` after each completed assistant reply. It waits for the response's unique DOM key, the visible Voice control, the absence of the Stop control, and an empty composer. Each response key is sent at most once in the tab session, including after a reload. Turn the switch off to pause. The switch is never shown on other websites.

For a saved workflow in Studio, import `examples/chatgpt-auto-continue.json` with **Import JSON**, then **Save project**. In **Browser Tabs**, assign it to the desired ChatGPT tab and set **Iterations** to the maximum number of messages to send. Each workflow iteration waits for the visible Voice button and an empty composer, types the message using CDP, clicks Send, and waits for the next answer to start. There is no inner infinite loop, so an iteration count of 10 sends at most 10 messages. A pre-existing draft stops the run after 30 seconds rather than leaving it waiting indefinitely. Stop any previous run and clear its unsent draft before starting this revision. Keep the on-page switch off when running this workflow so the two mechanisms do not send twice.


### 1. Prerequisites

| Requirement | Version / notes |
| :--- | :--- |
| Node.js | **22.12+** (Node 22 LTS recommended) |
| pnpm | **10.13.0** |
| Chrome | **120+** (use current stable for validation) |
| Network | Access to npm for the initial dependency install, including OCR assets |
| Environment | Windows for `Build.cmd`; an authorized disposable Chrome test profile |

### 2. Install and build

Extract the source ZIP. Open PowerShell in the `AutomationStudio` directory containing `package.json`.

```powershell
npm install -g pnpm@10.13.0
.\Build.cmd
```

`Build.cmd` installs the pinned top-level dependencies, runs the release verification pipeline and exits at the first failing stage. Alternatively, run the equivalent commands for a fresh checkout:

```bash
pnpm install --no-frozen-lockfile
pnpm release:verify
```

After the first successful install, commit the generated `pnpm-lock.yaml` and use `pnpm install --frozen-lockfile` for subsequent builds. The delivered source has no fabricated lockfile, bundled `node_modules` or generated distribution. The OCR preparation script copies worker, WASM and English language data from installed packages into extension-local assets.

### 3. Load into Chrome

For QA, use the generated and structurally verified build. Full release approval still requires the complete automated and manual acceptance gates.

1. Open `chrome://extensions` and enable **Developer mode**.
2. Select **Load unpacked** and choose `.output/chrome-mv3`.
3. Pin Automation Studio, then open its popup and select **Open workspace** or **Open side panel**.
4. Use a disposable profile and fixture pages for acceptance, not production accounts or irreversible actions.

> [!WARNING]
> Do not load the repository root or `lab/phase0` as the product. A successful build alone does not establish production readiness. If the build stops, preserve the console output, `qa-results/verification.json` (if created) and the failing log.

### Developer commands

| Command | Purpose |
| :--- | :--- |
| `pnpm dev` | WXT development mode for Chrome |
| `pnpm check:core` | Strict TypeScript check of the core |
| `pnpm check:source` | Syntax/transpile and relative import checks |
| `pnpm typecheck` | Full WXT preparation and TypeScript check |
| `pnpm test:core` | Node-based core and regression tests |
| `pnpm test` | Vitest integration and UI tests |
| `pnpm test:browser:isolated` | Real isolated Chromium component smoke test |
| `pnpm test:browser` | Browser adapter/CDP smoke test with local fixtures |
| `pnpm demo:workflow` | Offline declarative workflow example |
| `pnpm demo:scheduler` | Simulated independent-run/wait example |
| `pnpm build` | Create the Chrome MV3 build |
| `pnpm release:verify` | Run all automated release gates |
| `pnpm zip` | Create WXT distribution archive; use after validation |

For browser smoke tests set `CHROMIUM_BIN` to the installed Chromium/Chrome executable if it is not available as `chromium` on the PATH. These tests are separate from installed-extension acceptance.

## Workspace

| Module | What it provides |
| :--- | :--- |
| **Overview** | Background/storage health, local activity and navigation |
| **Workflows** | Action catalog, step editor, nested branches, inspector and project management |
| **Browser Tabs** | Select eligible tabs, launch independent runs and see each tab's progress |
| **Executions** | Live progress, iteration counts, elapsed time, waits and execution controls |
| **Schedules** | One-time and fixed-interval launches with explicit tab/revision binding |
| **History** | Timeline, safe errors, debugger, variable snapshots and optional failure screenshots |
| **Asset Library** | Reusable saved-project image templates and reference management |
| **Settings** | Theme, capacity controls and Chrome shortcut configuration |
| **Popup / Side Panel** | Tab-specific controls, recording and quick access |

Run progress appears on each assigned tab and in Executions. Timed progress follows the run clock and pauses with the run; displayed elapsed and per-completion average use wall time.

### From recording to execution

```mermaid
flowchart LR
    A["Record a tab"] --> B["Recording draft"]
    C["Create or import"] --> D["Workflow Studio"]
    B --> D
    D --> E["Validate and save"]
    E --> F["Assign target tabs"]
    F --> G["Independent runs"]
    G --> H["History and debug"]
    classDef author fill:#ede9fe,stroke:#8b5cf6,color:#312e81
    classDef run fill:#dbeafe,stroke:#3b82f6,color:#1e3a8a
    classDef done fill:#d1fae5,stroke:#10b981,color:#065f46
    class A,B,C,D,E author
    class F,G run
    class H done
```

- Open the popup on an eligible HTTP(S) tab and start **Smart** or **Exact** recording; text capture is opt-in. Stop and save the draft.
- Open **Workflows**, edit the draft or create/import a project. Search the action catalog and configure the inspector. Use the popup's **Pick element** on a safe test page, then **Use picked element** in Studio. Image actions can use a crop from **Capture image** or an imported image.
- Save the project. Test a workflow or a supported standalone step on an explicitly selected tab; these are real actions, not a dry run. For parallel execution use **Browser Tabs** and assign a saved project to one or more eligible tabs.
- Open **Executions** for live controls and **History** to inspect results. Verify the actual target state before retrying uncertain effects.

Keyboard navigation includes `Ctrl/Cmd+K` for the workspace palette, `Ctrl/Cmd+S` to save a workflow, and editor undo/redo. Chrome extension commands are assigned via `chrome://extensions/shortcuts`; no default key is assigned. One saved-workflow shortcut slot is supported.

### Example: visual wait without blocking another run

```mermaid
sequenceDiagram
    participant S as Scheduler
    participant A as Run A / Tab A
    participant B as Run B / Tab B
    S->>A: Probe for image
    A-->>S: Not found; wait
    S->>B: Dispatch eligible step
    B-->>S: Step completed
    S->>B: Continue workflow
    B-->>S: Run completed
    Note over S,A: Wait until next check; no busy loop
    S->>A: Probe again
    A-->>S: Unique match
    S->>A: Persist intent, recheck, dispatch click
    A-->>S: Acknowledgment or uncertain outcome
```

This is the intended scheduler behavior, supported by simulated regression scenarios. Real background screenshots, input dispatch and long-duration timing must still pass the Chrome acceptance matrix.

## Current capabilities and limits

The table below supersedes outdated feature-status statements in historical phase reports. **Implemented** means present in the frozen source, not fully certified in Chrome.

| Area | Implemented in source | Current limits |
| :--- | :--- | :--- |
| Workflow engine | Declarative expressions, variables, conditions, switches, loops, functions, sub-workflows, delay and error policies | No arbitrary user scripts; signal wait has no production provider |
| Recording | Smart/Exact modes, supported click/text/select/check/radio changes and top-level wheel-driven viewport snapshots | One explicitly selected tab; top-level same-origin capture; exact mode is not raw physical replay; navigation/stop may lose pending events |
| Browser actions | DOM/CDP click, hover, type, navigation, scroll, wait, form state and extraction | Same-origin frame/open shadow support varies by mode; CDP coordinates are top-level; no server-side success guarantee |
| Focused key typing | Sends key events for supplied text to the field already focused on the assigned tab, without a selector | Requires an editable focused field and an expected origin; up to 1,000 characters; Enter can submit a form |
| Vision | Screenshot capture, crop, threshold, scales, search region, Smart Click, image checks and waits | Target template up to 192 × 192 pixels; visible viewport, ambiguity fails safely; real background capture unverified |
| OCR | English read/check/wait, normalized substring matching and page-level confidence | Local Tesseract model not yet exercised; no coordinate-based text click or multilingual OCR |
| Multi-tab execution | Per-tab ownership, queue, run once/count/duration/forever, iteration delay | One active operation per tab; max 50 targets per batch; shared browser cookies/session are not isolated |
| Image watcher | One optional watcher per run, Pause/Stop, optional Pause rearm after confirmed absence | No arbitrary action branches or multiple watchers; no same-tab command overlap |
| Projects | Folder labels, tags, auto-save, revisions, asset deduplication, JSON/FLOW/backup | 20 previous revisions; backup contains current saved projects, not full workspace/history; unencrypted |
| Data | Text, attribute and table extraction, CSV/JSON, raw XLSX named sheets and result export | No full spreadsheet formatting, formula evaluation or Excel date interpretation; explicit returned result export |
| HTTP and files | Same-origin GET/POST, explicit local file attachment, same-origin binary fetch and export | No cross-origin/custom headers/redirects; file cap 256 KiB; visible single file input, no arbitrary local paths or automatic download |
| Schedules | One-time and fixed intervals, saved revision/origin/session binding | Minimum recurring interval one minute; no missed-launch backfill; full browser restart disables schedules |
| Debug and history | Breakpoints, Step Into/Over, explicit variable snapshots, latest 200 events, optional failure image | Failure capture is best-effort and off by default; no reversal of dispatched effects |
| Recovery | Checkpoints, interruption, explicit rebind, watchdogs, durable emergency stop | Uncertain effects require inspection; no guaranteed continuation on a closed or frozen tab |

The documented limits are **not a feature backlog**. Under the owner-mandated freeze they define the current product boundary; do not extend them without new authorization.

## Smart Click and execution safety

```mermaid
flowchart TD
    A["Capture assigned tab"] --> B["Match template locally"]
    B --> C{"Result?"}
    C -->|"No match"| D["Wait until next check"]
    D --> E{"Timeout reached?"}
    E -->|"No / unlimited"| A
    E -->|"Yes"| F["Apply error policy"]
    C -->|"Ambiguous"| F
    C -->|"Unique match"| G["Persist dispatch intent"]
    G --> H["Capture and verify again"]
    H --> I{"Target still valid?"}
    I -->|"No match"| D
    I -->|"Ambiguous or invalid"| F
    I -->|"Yes"| J["Dispatch click"]
    J --> K{"Acknowledged?"}
    K -->|"Yes"| L["Continue workflow"]
    K -->|"Uncertain"| M["OUTCOME_UNKNOWN; no automatic retry"]
    classDef work fill:#dbeafe,stroke:#3b82f6,color:#1e3a8a
    classDef wait fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef failure fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef ok fill:#d1fae5,stroke:#10b981,color:#065f46
    class A,B,G,H,J work
    class D,E wait
    class F,M failure
    class L ok
```

The diagram is a simplified control flow. A missing target remains a wait until the applicable timeout; cancellation, invalid origin/document, transport failure or ambiguity are handled by the existing error and recovery paths. Never Timeout controls the overall search wait, not an individual transport operation.

- Effects are protected by a persisted intent before dispatch. An unacknowledged effect is not automatically repeated, even when retry is configured.
- Watchdogs bound individual operations; an unsettled tab may remain quarantined while capacity is released for other tabs.
- A full Chrome restart invalidates old tab ownership. Interrupted runs require explicit eligible-tab selection and resume. Stop All cannot undo actions already dispatched; it stops runs and disables schedules, not recordings.
- Browser acknowledgments describe observed browser behavior, not proof of a server-side transaction or later asynchronous site acceptance.

## Architecture

```mermaid
flowchart TD
    subgraph UI["Extension surfaces"]
        P["Popup"]
        W["Dashboard / Studio"]
        SP["Side panel"]
    end
    P --> MSG["Typed messaging / sender validation"]
    W --> MSG
    SP --> MSG
    MSG --> BG["MV3 background / FoundationService"]
    BG --> REC["Recording controller"]
    BG --> SCH["Execution scheduler"]
    BG --> DB[("Dexie / IndexedDB v5")]
    SCH --> INT["Workflow interpreter"]
    SCH --> AD["Browser adapter / CDP"]
    SCH --> DB
    BG --> CS[("Chrome Storage / alarms")]
    REC --> TAB["Explicit target tab"]
    AD --> TAB
    AD --> VIS["Offscreen vision host"]
    VIS --> WK["Template matching workers / local OCR"]
    classDef surface fill:#ede9fe,stroke:#8b5cf6,color:#312e81
    classDef core fill:#dbeafe,stroke:#3b82f6,color:#1e3a8a
    classDef storage fill:#d1fae5,stroke:#10b981,color:#065f46
    classDef browser fill:#fef3c7,stroke:#d97706,color:#78350f
    class P,W,SP surface
    class MSG,BG,SCH,INT,REC core
    class DB,CS storage
    class AD,TAB,VIS,WK browser
```

### Technology stack

| Layer | Technology |
| :--- | :--- |
| Extension | Chrome Manifest V3 · WXT 0.20.21 |
| Language | TypeScript 5.8.3, strict core contracts |
| Interface | React 19.1 · Tailwind CSS 4.1 · Radix UI · Lucide |
| Storage | Dexie 4.0.11 / IndexedDB schema v5 · Chrome Storage |
| Automation | Chrome APIs · Chrome DevTools Protocol · packaged DOM functions |
| Vision | TypeScript template matching · Web Workers · OffscreenCanvas |
| OCR | Tesseract.js 6.0.1 · Core 6.0.0 · local English model |
| QA | Node test runner · Vitest · React Testing Library · fake-indexeddb · Chromium smoke fixtures |

### Repository layout

```text
AutomationStudio/
├── src/
│   ├── core/                 # Workflow, scheduler, browser, vision, projects, monitoring
│   ├── orchestration/        # Chrome integration and background use cases
│   ├── persistence/          # Dexie schema, stores and repositories
│   ├── entrypoints/          # WXT background, popup, dashboard, side panel, vision
│   ├── features/             # Workspace and domain-specific UI
│   ├── shared/               # Messaging contracts and design system
│   └── public/               # Extension assets
├── tests/                    # Core, browser, integration, UI and fixtures
├── scripts/                  # OCR preparation, build gates, demos and artifact validation
├── examples/                 # JSON and FLOW sample workflows
├── lab/                      # Independent local fixture pages and Phase 0 feasibility lab
├── docs/                     # Specifications, reports, acceptance matrices and evidence
├── .github/workflows/         # CI validation
├── Build.cmd                 # Windows install + verification entry point
├── package.json              # Pinned top-level dependencies and commands
└── wxt.config.ts             # MV3 configuration
```

## Projects and local data

| Format | Purpose |
| :--- | :--- |
| `.json` | Canonical declarative workflow bundle |
| `.flow` | Portable project with embedded/referenced image assets in a versioned ZIP container |
| `.flowbackup` | Current saved projects and assets; restore creates independent copies |
| `.csv` / `.xlsx` | Tabular workflow input or explicit result export |

IndexedDB v5 includes settings, logs, runs, recordings, projects, assets and revisions. The project repository deduplicates image content by SHA-256; local file attachments are not deduplicated. A full workflow snapshot is persisted for an execution. Saving a new project revision does not modify existing runs. Import validates schema and package contents; it does not execute the imported project.

Try the sample [logic workflow](examples/logic-workflow.json), [portable FLOW package](examples/logic-workflow.flow) or [browser workflow](examples/browser-workflow.json). `pnpm demo:workflow` runs the logical example with synthetic input and returns `16`; `pnpm demo:scheduler` demonstrates a simulated three-minute wait with independent progress.

> [!CAUTION]
> Project content, selected files, run checkpoints, backups and optional screenshots are stored locally **without encryption**. Do not import credentials, private records or sensitive screenshots unless their local storage and export are intended. Recording filters sensitive fields heuristically, not comprehensively. Review every imported workflow before execution. Use only websites and data you are authorized to automate.

No product backend, account or remote code service is required. The source includes `debugger`, `tabs`, `activeTab`, `scripting`, `webNavigation`, `storage`, `alarms`, `offscreen` and `sidePanel` permissions, without persistent broad host grants. OCR is designed to use extension-local assets; actual offline model initialization remains unverified.

## Quality and release status

<div align="center">
  <img src="docs/readme-assets/qa-trend.svg" alt="Core regression tests grew from 311 in 0.15.3 to 322 in 0.15.8; 14 isolated Chromium scenarios passed in the last candidate. Production build is blocked." width="900" />
</div>

Historical evidence for **0.15.8 / Phase 16E**:

| Gate | Result | Evidence |
| :--- | :--- | :--- |
| Strict core TypeScript | ✅ Passed | [Core check](docs/phase16e-core-check.txt) |
| Syntax/transpile and relative imports | ✅ 93 files | [Source check](docs/phase16e-source-check.txt) |
| Core regression tests | ✅ 322 / 322 | [Test results](docs/phase16e-test-results.txt) |
| Isolated real Chromium scenarios | ✅ 14 / 14 | [Chromium 144 evidence](docs/phase16e-browser-isolated-results.txt) |
| Release-validator regression | ✅ 10 / 10 after fix | [Before](docs/phase16e-artifact-before.txt) · [After](docs/phase16e-artifact-after.txt) |
| Dependency installation / OCR preparation | ❌ Blocked | [Typecheck log](docs/phase16e-typecheck.log) |
| Full WXT / React TypeScript check | ⏳ Not completed | [Verification JSON](docs/phase16e-verification.json) |
| React / IndexedDB integration | ⏳ Not run in full gate | [Verification JSON](docs/phase16e-verification.json) |
| Production build / actual artifact validation | ⏳ Blocked | [Verification JSON](docs/phase16e-verification.json) |
| Installed-extension acceptance, UX, real soak | ⏳ Required | [Release acceptance](docs/RELEASE_ACCEPTANCE.md) |

That environment could not resolve `registry.npmjs.org`; its OCR preparation failed because `tesseract.js-core` was not installed. For 0.15.9, dependencies installed, full TypeScript passed, WXT built, structural artifact validation passed, and 12 real Chrome 158 CDP smoke scenarios passed, including focused key typing and Smart Click. The ZIP was checked against the generated directory. The complete automated release pipeline and installed-extension acceptance have not run. The simulated stress test is not a real browser soak or CPU/RAM benchmark.

### Release gate

```mermaid
flowchart TD
    A["Install pinned dependencies"] --> B["Core check + source check + core tests"]
    B --> C["OCR preparation + full typecheck"]
    C --> D["Integration tests"]
    D --> E["Production build + artifact validation"]
    E --> F["Install in clean Chrome profile"]
    F --> G["Acceptance + UX + real soak"]
    G --> H{"All required evidence passed?"}
    H -->|"No"| I["Reproduce defect; fix; regression test"]
    I --> B
    H -->|"Yes"| J["Owner release approval"]
    classDef gate fill:#dbeafe,stroke:#3b82f6,color:#1e3a8a
    classDef blocked fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef approval fill:#d1fae5,stroke:#10b981,color:#065f46
    class A,B,D,E,F,G gate
    class C,I blocked
    class J approval
```

The 0.15.9 build and focused browser smoke test succeeded locally. The complete automated release pipeline, installed-extension acceptance, stress and soak gates remain open.

## Maintainer handoff

The owner froze the product after 0.15.3; 0.15.4–0.15.8 contain stabilization and release-validation fixes only. Version 0.15.9 contains the explicitly requested focused key typing action and build fixes. Historical roadmap language does not authorize other previously proposed features.

### Continuation rules (including Codex)

1. Read [Engineering Guidelines](docs/ENGINEERING_GUIDELINES.md), [latest phase report](docs/PHASE_16E_REPORT.md) and [Release Acceptance](docs/RELEASE_ACCEPTANCE.md) before changing source.
2. Run `Build.cmd` or the equivalent release gate in a registry-enabled environment. Preserve the real failure evidence; do not disable checks to obtain a green status.
3. Reproduce each defect within the frozen scope, make the smallest compatible correction and add a regression test when practical. Keep existing functionality, schema, persistence and documented behavior intact.
4. Run automated checks again. If successful, load the actual generated MV3 artifact into a clean Chrome profile and execute the manual matrices, including OCR and long-duration/multi-tab behavior. Record versions, fixture steps, outcomes and sanitized evidence.
5. Do not introduce further features, encryption, additional permissions, unsupported automation modes, arbitrary JavaScript or speculative architecture/dependency changes without owner authorization. Do not remove accepted functionality to pass a build. Report an actual blocker when a fix requires a decision outside scope.
6. Do not label the release stable or production-ready until the required build and acceptance gates have genuinely passed and the owner approves it.

### Stabilization history

| Version | Phase | Existing defect / verification improvement | Core tests |
| :--- | :--- | :--- | ---: |
| 0.15.3 | [15D](docs/PHASE_15D_REPORT.md) | Frozen functional baseline | 311 |
| 0.15.4 | [16A](docs/PHASE_16A_REPORT.md) | Excel sparse dimensions, file reselection and document identity checks | 313 |
| 0.15.5 | [16B](docs/PHASE_16B_REPORT.md) | Invalid typed value preserves original input; empty artifact rejection | 314 |
| 0.15.6 | [16C](docs/PHASE_16C_REPORT.md) | Detect synchronous input rewrite/replacement | 315 |
| 0.15.7 | [16D](docs/PHASE_16D_REPORT.md) | Detect select/check/file replacement and unconfirmed effects | 318 |
| **0.15.8** | [16E](docs/PHASE_16E_REPORT.md) | Verify direct HTML entry asset references | **322** |

Version 0.15.9 built locally and its focused typing action was exercised with CDP in Chrome 158. The full installed extension and manual acceptance remain unverified.

## Documentation

| Start here | Reference |
| :--- | :--- |
| Product and engineering | [Requirements](docs/PRODUCT_REQUIREMENTS.md) · [Engineering guidelines](docs/ENGINEERING_GUIDELINES.md) · [Architecture](docs/ARCHITECTURE.md) · [Technical decisions](docs/TECHNICAL_DECISIONS.md) |
| Workflow and runtime | [Workflow specification](docs/WORKFLOW_SPECIFICATION.md) · [Action catalog](docs/ACTION_CATALOG.md) · [Execution engine](docs/EXECUTION_ENGINE.md) · [Browser automation](docs/BROWSER_AUTOMATION.md) |
| UI and projects | [UI/UX guidelines](docs/UI_UX_GUIDELINES.md) · [Recording engine](docs/RECORDING_ENGINE.md) · [Project and asset management](docs/PROJECT_ASSET_MANAGEMENT.md) |
| Quality and security | [Testing guidelines](docs/TESTING_GUIDELINES.md) · [Security guidelines](docs/SECURITY_GUIDELINES.md) · [Release acceptance](docs/RELEASE_ACCEPTANCE.md) |
| Historical roadmap | [Development roadmap](docs/DEVELOPMENT_ROADMAP.md) · [QA phase report](docs/PHASE_14_REPORT.md) · [Latest stabilization report](docs/PHASE_16E_REPORT.md) |
| Real browser labs | [Phase 0](lab/phase0/) · [Phase 5](lab/phase5/) · [Phase 6](lab/phase6/) · [Phase 9](lab/phase9/) |
| Additional acceptance | [Excel and HTTP](docs/PHASE_15_REPORT.md) · [Watcher and screenshots](docs/PHASE_15B_MANUAL_MATRIX.md) · [OCR](docs/PHASE_15C_MANUAL_MATRIX.md) · [Files and shortcuts](docs/PHASE_15D_MANUAL_MATRIX.md) |

Reports and test logs from earlier phases are retained in `docs/` as historical evidence. When an older report contradicts a later one, use the latest observed version status and the frozen scope above.

---

<div align="center">
  <strong>Automation Studio</strong><br />
  <sub>Local-first browser automation · v0.15.13 · QA candidate</sub>
</div>
