# UI/UX guidelines

English only; no translation or RTL layer. The product is desktop-first but must adapt to narrow workspace windows and the Chrome side panel. Prioritize task clarity over ornament; no fabricated execution counters, fake progress, or controls that pretend to execute unimplemented functionality.

## Phase 2 design system

- Indigo accent, neutral surfaces, subtle borders, layered cards; a single shared theme CSS file. System font stack, no remote font loading. Light, Dark and System modes share semantic color tokens; System follows `prefers-color-scheme`.
- Visual spacing uses 4/8px increments where practical. Controls have consistent minimum heights, compact variants and labeled icons; typography hierarchy uses restrained size and weight. Status badges contain text as well as color.
- Tailwind CSS v4 and local shadcn-style components: Button (variants/sizes), Panel, Badge, Notice, Loading, EmptyState, Modal, Hint and menu primitives. Use Radix for dialog/menu/tooltip interaction, CVA and class merging for button variants; use Lucide for icons. Shared design primitives belong in `src/shared/ui/`, not duplicated in feature pages.
- Persisted theme applies to dashboard, popup and side panel. Changes require explicit Save; Discard restores the last saved values. Do not silently overwrite an externally changed settings draft. The dashboard keeps the draft when navigating sections; closing the page discards unsaved edits.
- Accessible focus, semantic headings/forms, descriptive icon-only buttons, keyboard controls, status/alert regions, reduced motion and responsive layouts are mandatory. Success notifications use a dismissible toast; errors are visible inline. Keyboard palette: Ctrl/Cmd+K; Enter opens first filtered section; Escape closes dialog. The mobile navigation closes after choosing a section. Do not add a remote design system or a second toast library.

## Surfaces

Dashboard: Overview, Workflows, Browser Tabs, Executions, History, Asset Library, Settings. Overview reports actual storage connection and structured system events. All automation modules explicitly identify their planned phase until implemented. The popup gives quick access to workspace and side panel; the side panel shows its current tab ID and planned recording/run controls. Both show background connection status. No website inspection in this phase.

Future studio: nested step list, searchable action catalog, keyboard navigation, drag and drop, undo/redo and clear action summaries. A central browser tab list and execution monitor must show target, workflow, current step, iteration, elapsed time, waiting reason, timeout, and error state; pause, resume, stop and emergency stop must be discoverable. Indefinite waits must be labeled Never timeout, never a fake progress percentage. Avoid exposing arbitrary page content or secrets in diagnostics.

Phase 6: Record current tab from popup, Smart/Exact modes with explicit text opt-in; red REC badge and passive page indicator; saved step/omission count and Stop and save draft on all surfaces. Workflows displays recorded drafts and explicit JSON export; future playback remains disabled. No fake run counts.


## Phase 7

Studio uses shared theme tokens and primitives: searchable catalog, nested steps, inspector. Use keyboard-accessible sibling reorder alongside native drag. Keep actual test status visible, warn live effects, keep project save state explicit. No fake run counts.

Phase 8: report observed execution status, distinguish acceptance from completion, show stale polling timestamps, require explicit effect confirmation for batch runs, use per-target error messages and explicit rebind. Keep current-tab controls compact; use existing design tokens. Wall-clock elapsed includes pause; no timeout is distinct from zero remaining time. No fake live data.


## Phase 9

Phase 9 image inspector uses crop preview, threshold slider, scale presets, normalized region fields, and crop modal with pointer selection and numeric bounds. No match/score claims from untested runtime. Show Waiting for image and Clicking image separately. All labels English.


## Phase 10

Show first manual save, auto-save status, conflict/error state and explicit version restore/delete confirmations. Asset Library shows actual previews, current references and project names. File exports disclose unencrypted scope.


## Phase 12

Phase 12 history uses existing theme tokens and shared UI components. Distinguish stale status from live status and make variable value disclosure explicit. Studio paused tests link directly to the inspector.


## Phase 14 — QA preview

The current QA preview displays validation status honestly. History deletion is explicit with confirmation. Chrome keyboard shortcuts are intentionally unassigned. Performance mode is a stored preference until automatic tuning is implemented.
