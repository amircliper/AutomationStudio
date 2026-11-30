# Phase 11 manual acceptance matrix (pending real Chrome)

| Scenario | Expected |
|---|---|
| Add schedule on saved parameterless workflow and eligible tab | Confirmation required; exact saved version and origin displayed |
| Close dashboard before due time | Run is accepted by scheduler without UI if Chrome remains open |
| Recurring schedule | One run per due time, fixed interval, no duplicate launches |
| Edit saved project before due time | Schedule fails and disables, no stale version executed |
| Close target tab or change its origin | Schedule fails and disables; never chooses another tab |
| Stop all with no active runs | Future schedules become inactive |
| Restart browser | Old schedules inactive; no launch on recycled tab ID |
| Sleep through due time by >=60 sec | Skip missed occurrence, no backlog |
| Terminate worker after durable claim | No replay, unknown result shown |
| Load CSV text file with BOM, 001 IDs, quoted multiline cells | Text imported; parseCsv preserves strings |
| Read text and attribute from fixture | Result variable available to subsequent steps; no input events |
| Read HTML table, Return rows, export CSV and JSON | Correct explicit output; formula-like strings neutralized in CSV |
| Read missing/ambiguous element | Existing error policy; no guessed result |
| Stop or pause while read is in flight | Late result does not advance cancelled run |
| Verify light/dark and narrow dashboard | Readable controls, errors and schedule statuses |
