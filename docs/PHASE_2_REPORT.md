# Phase 2 delivery — Design System & Application Shell

Version: 0.2.0. Cumulative source based on Phase 1, with the original Phase 0 lab preserved byte-for-byte. This delivery introduces the shared English-only workspace, seven navigation sections, accessible search palette, responsive sidebar, theme system, settings editor, toast/notice states, popup and WXT side panel, safe system activity list, shared buttons/cards/status/empty/loading states, dialog/tooltip/dropdown/context menu primitives and error boundary. Recording/playback controls are disabled and future pages are explicitly unavailable. No workflow engine, recorder, tab assignment or execution monitoring is implemented. No fake run counts.

## Verification

- Node 22.16.0 and TypeScript 5.8.3: strict offline core typecheck passed.
- Node test runner: 15/15 offline tests passed (10 foundation and 5 new navigation/protocol tests).
- TypeScript syntax/transpile and relative import existence: 24 files passed. This is not a full React/WXT typecheck.
- CSS syntax parsed with PostCSS; not a visual or accessibility audit.
- Added four jsdom UI tests and retained four IndexedDB integration tests. They were not executed here.
- npm registry DNS resolution failed (`EAI_AGAIN`). WXT, React, Radix, Tailwind plugin and test dependencies could not be installed. No generated lockfile, production build, extension installation or browser visual validation is claimed.
- Phase 0 real Chrome validation remains open; Phase 1 full build and database validation remain open.

## Design decisions

Source-owned shadcn-style primitives rather than running a CLI; Tailwind v4 with shared semantic CSS tokens. Theme applied after persisted settings load; a short initial system-theme render is possible. Cross-view invalidation is advisory; simultaneous settings saves can still be last-write-wins. No schema migration. No permissions for page content or debugger; WXT adds Side Panel permission. Dashboard sections use in-memory navigation; only settings/system events are functional. Next phase is Workflow Model & Interpreter.
