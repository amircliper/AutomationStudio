# Phase 15 — Feature Completion (partial)

Version 0.15.0 — cumulative QA preview. Stable release remains blocked.

## Delivered

- HTTP request action integrated into the existing registry, browser adapter, inspector and scheduler. Same-origin GET/POST; fixed URL and literal JSON POST body; 100,000 character body limit; 256 KiB response limit; 15-second in-page fetch abort; no redirects, custom headers or arbitrary scripts. Uses the target site's session. Results include status, ok, body (non-2xx is a returned HTTP response, not automatically a retry). All methods are effectful: durable intent precedes dispatch, acknowledgment stores the response in run-local scope, uncertain outcome prevents replay. This does not guarantee server transaction success or cancel a server action already sent.
- Single native select by unique enabled option value; explicit checkbox/radio state, no unnecessary click if already in desired state; radio false unsupported. Recorder captures trusted change events, suppresses duplicate raw click/input for those controls, retains text opt-in for select values and existing sensitive field filter. Custom widgets, drag, raw wheel/keyboard and cross-origin frames still limited.
- Native XLSX reading and export without additional runtime package. Bounded ZIP central directory, CRC, STORE/DEFLATE, raw worksheet values and sheet selection; rejects malformed and external worksheet references, formula/error cells. Supports inline and shared strings, boolean and numeric values; no date/style interpretation, XLS, macros, formula calculation or formatted-number restoration. Bounds: 16 MB input, 8 MB each selected ZIP part, 16 MB decoded selected parts, 1,000 rows, 256 columns, 20,000 rectangular cells, 1 million text characters. Exports one raw Result worksheet using inline strings (formula-like text remains inert), finite numbers, booleans. Trailing empty cells are not guaranteed round-trip. No file-system extraction. Excel importer UI uses DOMParser, native decompression and explicit worksheet selection; result export is wired to completed executions.
- No new dependencies, permissions, DB schema migration, backend or user script capability. Full cumulative source preserves Phase 0 lab and previous documentation.

## Verified in final reconstructed source

- Strict core TypeScript: PASS.
- 256/256 core tests, 10 new, no failures. Includes effect acknowledgment and lost-response handling with mock transport, XLSX real compressed fixture and archive/export tests, recorder reducer behavior. See phase15-test-results.txt.
- Generated XLSX opened independently with openpyxl: preserved text `001`, formula-like string `=1+1` as text, boolean, numeric and escaped XML content. Python library is a test tool only, not a runtime dependency.
- 82 TypeScript files passed syntax/transpile and relative import existence checks using global compiler (not full typecheck).
- Two XML/worksheet integration tests authored; not executed because dependency-backed environment is unavailable.
- Temporary workspace was reset before original packaging; the changes were reconstructed on the exact Phase 14 ZIP, and core tests and workbook export verification were rerun successfully. This archive is the reconstructed source.

## Remaining blockers

OCR/pixel Find Text, truly independent same-tab watcher, automatic screenshot on failure, generic file upload/download, per-workflow shortcuts and complete exact recorder are not implemented. HTTP is intentionally same-origin and limited methods, XLSX is raw data only. Full WXT build, React and IndexedDB integration, actual Chrome input/screenshot/minimized tab behavior, real soak and visual UX checks remain pending. No installable production output or stable approval. Feature completion is partial; remaining scope cannot be silently removed.
