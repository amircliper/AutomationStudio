# Phase 10 manual validation (pending)

Run full install/typecheck/test/build first. Use a disposable Chrome profile and non-sensitive demo projects.

| ID | Scenario | Expected |
|---|---|---|
| P10-01 | Upgrade an unpacked v0.9.0 profile | Existing saved projects, settings, runs, recordings remain readable |
| P10-02 | Save project with duplicate image in condition and nested step | One unique current image and correct reference count |
| P10-03 | Save another project referencing same image | Library shows both names, one asset row |
| P10-04 | Pick a saved image in an image action | Preview and image bytes match; origin unchanged |
| P10-05 | Search by name/tag/folder, then filter folder | Matching projects only |
| P10-06 | First save new project, edit valid step and wait | Initial manual save, subsequent auto-save after 1.5 s |
| P10-07 | Edit invalid image action | Auto-save reports error, no invalid saved project |
| P10-08 | Two editors modify same saved project | One update succeeds, second conflicts and auto-save stops |
| P10-09 | Disable auto-save | Changes stay dirty until manual save |
| P10-10 | Restore previous revision | Current project version increments and prior data is restored |
| P10-11 | Duplicate and delete project | New ID, independent history; confirmation on deletion |
| P10-12 | Delete project sharing asset with another | Other project still opens and runs with image |
| P10-13 | Export FLOW, import in clean profile | New working copy, images and metadata preserved, manual save |
| P10-14 | Corrupt file or remove referenced asset | Import fails; current editor and library unchanged |
| P10-15 | Backup multiple projects; restore into existing workspace | Copies created, existing IDs untouched |
| P10-16 | Force conflict/quota error in batch restore | No partial commit |
| P10-17 | Start execution then edit/delete saved source | Running job retains pinned bundle and resources |
| P10-18 | Dark/light, keyboard, small viewport, large history | Usable layout, focus, previews, scroll and status feedback |
