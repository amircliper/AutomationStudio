# Phase 16E — Build artifact validation regression fix (0.15.8)

## Scope
Exact baseline: AutomationStudio-Phase16D-v0.15.7-QA-Candidate.zip. Frozen product scope at 0.15.3 remains mandatory. No changes under src/, no new runtime functionality, actions, permissions, dependencies, encryption, or database changes.

## Defect and correction
The previous verifyArtifact checked that the HTML entry files existed, but did not check direct references to their generated UI/worker-host bundles or CSS. A synthetic artifact could pass with missing scripts, missing CSS/module preload files, a shell without a script, or a nonlocal script. Four new regression tests were run on the original checker (6 passed, 4 failed; phase16e-artifact-before.txt), then on the corrected checker (10 passed; phase16e-artifact-after.txt). The checker now validates direct script src and stylesheet/modulepreload href references for popup, side panel, dashboard and vision pages, supports root-relative and page-relative paths, rejects nonlocal URLs and requires an external local script. It uses a narrow generated-markup check, not a general HTML parser, recursive module graph or actual browser-load verification. No change to product runtime.

## Actual results
- Strict core TypeScript passed; 93 TypeScript files passed syntax/transpile and relative import existence checks (not full typecheck).
- 322/322 core tests passed, including 318 existing tests and 4 new release-validator regressions.
- 14/14 existing isolated Chromium 144.0.7559.96 component scenarios passed. No full installed extension test.
- Direct registry probe: curl exit 6, could not resolve registry.npmjs.org. No dependency install or lockfile created. The real release gate passed the three initial checks, failed in OCR preparation due to missing tesseract.js-core and blocked all remaining gates. No WXT production build, no full TypeScript, no React/Dexie integration or actual artifact validation performed. No stable approval.
- Temporary global TypeScript symlink removed before packaging. The new checker was tested against synthetic artifacts only, not a generated WXT distribution.

## Release decision
QA Candidate only. Use a registry-enabled Windows test environment with Node 22.12+ and pnpm 10.13.0; run Build.cmd. If it stops, provide console output or qa-results/verification.json and the failing log. If it succeeds, load the generated extension and complete the existing frozen-scope acceptance cases. Offline regression work cannot substitute for these missing gates. No new product feature is requested or authorized.
