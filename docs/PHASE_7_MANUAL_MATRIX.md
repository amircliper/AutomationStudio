# Phase 7 acceptance matrix — pending actual Chrome

Build using README. Use a disposable Chrome profile and the existing Phase 5/6 loopback lab. Never test real business submissions while validating the preview. Record Chrome version, resolution, theme, result, and reproduction for each row.

| Test | Expected |
|---|---|
| New → Add comment/variable → Save → reopen | Saved project data and version are retained; no synthetic counts |
| New unsaved edit → navigate to Overview → Workflows | Same in-memory working copy survives; close/reload warns where supported |
| Import `examples/logic-workflow.json` | Nested workflow displays; all expression and call settings visible |
| Record on one lab tab → Stop → refresh drafts → open | Same canonical captured steps, original draft unchanged |
| Add If → add Loop to Then → move step to Else | Correct branch order and indentation; no duplicate IDs |
| Drop loop on its own descendant | Rejected, tree unchanged |
| Duplicate conditional with children; copy/paste | New step IDs in all descendants; Undo and Redo restore structure |
| Keyboard up/down buttons, Ctrl/Cmd+Z and Ctrl/Cmd+S | Sibling ordering/history/save; input text editing retains native undo |
| Set Timeout Never, interval and Retry, error branch | Options survive save/reopen; canonical validator rejects invalid values |
| Add function/parameter and call with expressions | Correct argument map; invalid refs fail validation |
| Pick element from popup on lab page; select safe text control | Highlight, click intercepted where supported, inspector fills origin/selector; no real form submission |
| Pick and Escape; wrong document; expiry; navigate away | No incorrect target selection; stale data rejected |
| Picker on tab with active run or recording | Start denied; other tabs remain unaffected |
| Test logic workflow without a tab | Scheduler reports actual status; no physical input |
| Test browser step with chosen lab tab | Only specified tab affected; status/error/stop shown |
| Test single root step with missing variables | Controlled failure/pause, not silent use of previous test state |
| Start test, navigate elsewhere, return | Same test monitor retains run ID during dashboard navigation |
| Open same saved project in two dashboards; save both | One successful revision, stale save rejected; no overwritten project |
| Restart Chrome, open project | Persisted version remains; unsaved in-memory edits are not guaranteed |
| Light/Dark/System, narrow viewport, keyboard navigation | Readable, scrollable panels, focus visible; no clipping or layout overflow |
| Upgrade existing v3 IndexedDB | Existing settings, logs, runs, recordings intact; projects store created |

Before release, run all earlier Chrome matrices, full dependency-backed typecheck, React tests, fake IndexedDB tests, WXT build, and stress/soak tests. All rows above are pending until actually executed.
