# Phase 5 delivery report — 0.5.0

Browser Automation Engine preview. Cumulative source extends Phase 4; Phase 0 laboratory is unchanged. The typed browser action family supports click, hover, type (literal or declarative text expression), scroll, navigate, waitElement, waitUrl. DOM mode is default; CDP input is opt-in. The browser adapter is wired to the background Scheduler through an explicit-tab transport. It attaches and detaches per operation. The same-origin iframe and open-shadow DOM resolver, ordered selector fallbacks and exact text filtering are implemented but not yet verified in Chrome. No arbitrary JavaScript from workflows. No recorder, visual editor, run dashboard, OCR or image search in this phase.

## Reliability decisions

- The existing run object now stores a durable effect-intent marker before dispatch. Successful continuation requires acknowledgment persistence. A certified precondition failure uses the existing error policy; uncertain outcomes are terminal OUTCOME_UNKNOWN and never automatically retried, including after worker restart or ack storage failure. Stop during effect is best effort; pause during in-flight effect is rejected. No exactly-once or server-side confirmation guarantee.
- Browser operations are not tied to popup or dashboard; no window/tab activation is requested. Real background behavior, minimization, freeze/discard, event semantics and debugger warnings need Chrome acceptance testing.
- No new dependencies or IndexedDB schema migration. Added required `debugger` permission (sensitive); no broad host access. The health protocol reports adapter-preview, not ready. Existing checkpoint storage remains plaintext. Old engines cannot parse the newly added browser action family.
- Explicit HTTP(S) origin for selectors, exact URL for navigation waits. Cross-origin iframes, closed shadow roots, CDP iframe coordinates, keyboard shortcuts, password fields, image recognition, and document identity reconciliation are out of scope. DOM click can differ from physical click and does not guarantee an unobstructed target; prefer explicit assertions and CDP when applicable. Per-operation attachment may be inefficient for long waits; benchmark before release. A non-settling browser transport can retain its operation slot.

## Verification

- 90/90 Node core tests (25 new), strict core typecheck, source transpile/import check and example schema validation passed. New tests use an injected fake CDP transport and in-memory storage, not real Chrome.
- npm registry DNS resolution remains unavailable. Full WXT/React typecheck, package build, real IndexedDB integration and UI checks are pending. Chromium managed policy blocks extension installation and website navigation. Phase 0 and Phase 5 real-browser matrices remain open. No production readiness claim.
- Use `PHASE_5_MANUAL_MATRIX.md` and `lab/phase5/Start-Lab.cmd` with the built extension; example workflow is in `examples/browser-workflow.json`. Source development may proceed to Phase 6, but do not deploy before gates close.
