# Phase 5 — real Chrome acceptance matrix (pending)

This matrix supplements the Phase 0 feasibility gate. Do not run against production sites. Build the actual extension, not the Phase 0 lab. Start `lab/phase5/Start-Lab.cmd` (or `node lab/phase5/server.mjs`) and open two tabs at `http://127.0.0.1:8766/fixture.html`. Keep a third tab active for unrelated work. Obtain target tab IDs using the Phase 5 side panel on each target, then open the extension dashboard. Its developer console can send typed internal test commands; there is no user-authored code action in the workflow. Paste the contents of `examples/browser-workflow.json` as the value of `workflow` below. Use only a trusted local fixture. No workflow editor or launch UI exists until Phases 7–8.

```js
const workflow = /* paste the JSON object from examples/browser-workflow.json */;
const call = (command, payload = null) => chrome.runtime.sendMessage({
  version: 1, id: crypto.randomUUID(), command, payload
});
// Replace 101 and 102 with the actual two fixture tab IDs.
const run = tabId => call('execution.start', {
  workflow, args: {}, config: {tabId, mode:{kind:'count', count:1}, iterationDelayMs:0}
});
await Promise.all([run(101), run(102)]);
await call('execution.list');
// Emergency stop:
await call('execution.stopAll');
```

Run `execution.list` separately during tests. Verify fixture DOM counters as well as status; no dashboard click counters are implemented yet. Chrome may show the debugger banner; attachment is scoped to an individual operation and is detached in `finally`. Opening DevTools on the **target** may detach the extension. The dashboard console is a separate tab.

| Test | Expected outcome | Status |
|---|---|---|
| Two simultaneous runs, third tab active | Both fixture tabs get independent click, shadow, frame and delayed counters of 1; input contains Automation Studio; third tab is not activated by the extension | Pending |
| Never timeout | Change fixture delay to several minutes or manually reveal target. Other tab completes; first remains Waiting until target appears | Pending |
| Minimize Chrome | Measure actual progress and focus behavior; no guarantee until verified | Pending |
| DOM vs CDP typing | DOM replaces input; CDP inserts at the caret; verify input events and application result | Pending |
| Duplicate selector | Use `.duplicate`; expect `AMBIGUOUS_TARGET` and no click | Pending |
| Origin mismatch | Modify target.origin; expect `WRONG_ORIGIN` and no click | Pending |
| CSS alternatives | Set missing primary and one unique fallback; expect successful match; ambiguous primary must fail | Pending |
| iframe & shadow | Same-origin frame DOM click and open shadow click verified by counters; cross-origin and closed shadow explicitly unsupported | Pending |
| Navigation | Explicit navigate to fixture URL followed by waitUrl and waitElement; confirm page ready separately | Pending |
| Target closed before dispatch | Interrupted, rebind required | Pending |
| Target closed during effect / debugger detached | Conservative OUTCOME_UNKNOWN if effect potentially dispatched; no automatic replay | Pending |
| Manual pause during acknowledged in-flight effect | Rejected until effect settles; Stop marks outcome unknown if unresolved | Pending |
| Worker restart during effect | Persisted intent without acknowledgment becomes OUTCOME_UNKNOWN, no duplicate click | Pending |
| Chrome freeze/discard | Verify observed progress and recovery; no guaranteed behavior | Pending |
| Permission and CWS review | Check debugger warning, manifest, authorized target only and no host wildcards | Pending |

Do not treat transport-mock tests as browser validation. All these real-browser checks remain open at delivery.
