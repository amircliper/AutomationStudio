# Phase 2 manual UI matrix (not executed in delivery environment)

Install/build using README. Load `.output/chrome-mv3` as unpacked. Do not load `lab/phase0` instead. Test on current stable Chrome, Windows, 100% and 125% zoom, at desktop width, narrow window and minimum side panel width. Verify each row independently; record Chrome version and outcome.

| ID | Scenario | Expected | Status |
|---|---|---|---|
| UI-01 | Open extension popup | Brand, connection state, workspace and side panel controls fit without clipping | Pending |
| UI-02 | Click Open workspace | Dashboard opens in a tab; popup closes | Pending |
| UI-03 | Click Open side panel | Panel opens in the owning window from a user click; no unauthorized site access | Pending |
| UI-04 | Change current tab | Side panel shows the current tab identifier, not page title/URL | Pending |
| UI-05 | Navigate all seven sections | Correct headings; future modules explicitly labeled unavailable; no fake jobs | Pending |
| UI-06 | Ctrl+K / Cmd+K, filter, Enter, Escape | Search filters by name/description, opens selected section and closes; keyboard focus sensible | Pending |
| UI-07 | Change Light/Dark/System, Save | Theme persists; other open surfaces refresh; System tracks OS theme | Pending |
| UI-08 | Draft settings, navigate, return, Discard | Draft preserved while navigating; Discard restores saved values | Pending |
| UI-09 | Invalid capacities and valid integer values | Invalid values rejected; valid ones persist, no fixed product cap | Pending |
| UI-10 | Edit settings in two views, save one | Other view detects changed persisted values and blocks stale draft once refreshed | Pending |
| UI-11 | Stop/reload background, refresh | Clear error or recovery; no lost saved settings | Pending |
| UI-12 | Right-click recent event / keyboard context menu | Copy fixed event details or show clipboard failure; no website data | Pending |
| UI-13 | Responsive layout, tab/shift-tab, reduced motion | No horizontal overflow in supported widths; visible focus; menus/dialogs usable | Pending |
| UI-14 | Inspect production manifest | MV3, sidePanel only as new permission, no broad host access, no debugger/content scripts | Pending |
| UI-15 | Close/reopen browser and workspace | Saved theme/settings survive, no automation starts | Pending |

No screenshot or real browser UI signoff was produced in the restricted environment. The separate Phase 0 matrix remains a release gate for browser automation adapters.
