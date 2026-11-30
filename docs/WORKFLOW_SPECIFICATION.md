# Workflow specification — schema version 1 (Phase 5)

The authoritative model, parser and action registry are in `src/core/workflow/`. A bundle is `{schemaVersion: 1, entryWorkflowId, workflows}`. Each workflow has `id`, `name`, positive integer `revision`, `parameters`, ordered `steps`, optional `functions` and optional `onError`. Functions have `id`, `name`, `parameters`, `steps`. Workflow and function calls resolve only within the pinned bundle; function IDs are scoped to their owning workflow, workflow IDs and step IDs are unique in the bundle. Unknown versions are rejected (no migration from an earlier workflow schema exists). Future versions require explicit migrations.

Each step has `id`, `kind`, `input`, optional `name`, `comment`, `enabled` (default true), and `options`. Options normalize to `timeoutMs: 30000` (null means never timeout), `checkIntervalMs: 1000`, `delayAfterMs: 0`, and optional `onError`. The workflow default is `{mode: "pause"}`. Policy variants: stop, pause, skip, retry (positive maxRetries, nonnegative delayMs, exhausted stop/pause/skip), branch (nested steps). Phase 4 scheduler applies these policies and timing; standalone interpreter advance emits wait requests and fault events, so it must be driven by the scheduler for timing actions. Nested blocks and call arguments are validated, including disabled actions and failure branches.

## Expressions

Declarative AST only: literal, variable, unary, binary, get, array. Values are finite JSON numbers, booleans, null, strings, arrays and objects. Unary: not, negate, length (strings/arrays). Binary: add, subtract, multiply, divide, modulo, eq, ne, lt, lte, gt, gte, and, or, concat. Boolean conditions are strict; and/or short-circuit. Arithmetic does not coerce strings. Comparisons are numeric except eq/ne (structural JSON equality). Division by zero and nonfinite results fail; object access is own-property only and array indexes are nonnegative integers. Missing properties/variables fail explicitly. No arbitrary scripts, dynamic code or implicit globals.

## Scope and control

Each run clones the bundle and arguments. Local variables are created/updated by `logic.set`; nested branches and loops share the containing local scope. Functions have their own local scope, exact named arguments, and optional result assignment in the caller. A variable expression or set action may specify `scope: "workflow"` to access the root variables of that workflow invocation, explicitly shared with its functions only. Sub-workflows have fresh local and workflow scopes. No values are shared between runs. Return exits the current call or completes the root; implicit return is null. Stop terminates the whole run. For ranges are end-exclusive, accept ascending/descending nonzero integer increments, and leave the last assigned loop variable. For each iterates a snapshot. Break/continue target the nearest lexical loop without crossing a call boundary. If/else-if uses a nested if in else. Switch evaluates cases in order, first match only, no fallthrough.

## Validation and budgets

Unknown fields, action kinds, malformed expressions, duplicate IDs, bad calls, invalid options and out-of-loop break/continue are rejected. The importer accepts plain JSON-like values, rejects cycles, sparse arrays, accessors and unsafe keys (`__proto__`, `prototype`, `constructor`). Limits: 100,000 data nodes, depth 80, 2,000,000 string/key characters per input/value; 10,000 steps per bundle, 128 workflows, 128 functions per workflow, 128 parameters, expression/block depth 32 (the overall JSON depth may constrain these further). Runtime default transition budget 1,000,000 and call-depth budget 64 are configurable via the interpreter constructor; variable count per scope is limited to 10,000. These guard pure logical evaluation; they are not limits on run concurrency or wait duration. Scheduler admission and probe concurrency are implemented; aggregate memory quotas and checkpoint compaction remain future work. Variable lookup/type checking of dynamic expressions occurs at runtime, not static inference.

The future editor consumes registry metadata and parser. Portable `.flow` ZIP, assets, repository and file import/export UI remain later phases. See `examples/logic-workflow.json` and `pnpm demo:workflow` for the working offline example.

Phase 5 introduces the `browser.action` discriminated input family. See `BROWSER_AUTOMATION.md`. It emits a browser wait request; the standalone interpreter does not dispatch browser commands. Older workflows remain compatible with schema v1; older engines cannot parse the new action.

Phase 6 recordings export canonical schema v1 via the existing parser. Smart consolidates consecutive type snapshots; Exact inserts timing.delay steps between supported events. Recorded drafts are not executable custom code.


## Phase 7

Phase 7 editor preserves canonical schema v1; projects wrap a bundle with a separate project ID and optimistic version. Step-level alternative branches are editable; workflow-level imported branch preservation is supported without full editing. No executable user scripts.


## Phase 9

Phase 9 image query: `{origin, template:{width,height,rgb}, similarity, scales, region?}`; opaque base64 RGB, normalized optional viewport region. `vision.if` input `{query,within,then,else}`; existing schemaVersion 1 extended with image actions, older versions cannot open unknown actions. Image bytes count toward existing workflow budgets.


## Phase 10

Phase 10 portable files wrap schema v1, not a new execution schema. Stored asset references are rehydrated before execution. Canonical JSON imports/exports remain supported.
