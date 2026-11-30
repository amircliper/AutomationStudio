# Project & Asset Management — Phase 10

## User experience

Workflows retains the Studio and saved-project selector. Search matches name, folder label, and tags. Folder filtering is an exact label match (not a hierarchical file system); slash-separated labels can represent a convention. Project organization & portable files exposes metadata, duplicate, delete, revision history, FLOW export/import and project backup. The first save of a new or imported working copy is manual; subsequent valid dirty edits auto-save after 1.5 seconds of inactivity while Studio is active, unless disabled. Auto-save stops on a validation/storage/version conflict and resumes after successful manual save or opening another project. Unsaved working copies and incomplete actions are not durably saved. Manual save is always available. Leaving the dashboard while edits remain dirty triggers the existing beforeunload protection, subject to browser behavior.

Version history retains up to 20 previous snapshots plus the current version. Restore creates a new optimistic project version; does not rewind the version counter. Delete removes project and its saved revisions after confirmation, without touching pinned execution checkpoints. Duplicate creates a new project ID and separate version history. Concurrent editor updates conflict instead of silently overwriting. Project metadata is optional for old callers; omission preserves existing metadata. Tags are case-insensitively unique, comma-free, at most 20, each at most 40 characters. Folder labels are at most 200 characters.

Asset Library lists unique image templates used by current saved projects, count of references and project names, with preview and search. Image action inspector can reuse a saved template; the target origin and other action settings remain unchanged. The library is not a standalone upload repository; a template is added by saving an image action. No standalone free assets, file/CSV assets, or OCR model assets in this phase.

## Storage design

IndexedDB v5 adds `assets` and `revisions` to the existing stores. The repository normalizes new/updated project bundles: image templates in actual vision actions, nested branches, functions and error policies are stored by SHA-256 of width, height and canonical base64 RGB. The packed workflow preserves its step IDs, geometry, conditions, and settings; `refs` maps actual image step IDs to asset IDs. Identical images share one stored row across saved projects and retained normalized revisions. Literal objects that happen to look like images are not rewritten. Read hydration reconstructs the canonical schema v1 bundle and validates it; Scheduler still receives inline images in the pinned bundle. Older inline v4 projects remain readable and normalize at their next save. A first legacy revision may retain inline image data until it is pruned. Checkpoint and recording stores are unchanged and may still hold inline data.

Hashing occurs outside Dexie transactions. Project writes, previous-version snapshot, asset rows, and garbage collection commit together. Delete uses the same transaction boundary; assets still referenced by another saved project or retained revision are retained. The collector currently scans project/revision rows and primary asset keys. History and project listing hydrate full bundles; pagination, streaming, and large-library optimization are future work. No changes to automation permissions or backend.

## Portable format v1

`.flow` contains a single project; `.flowbackup` contains current saved projects, not revision history, recordings, runs, settings or unsaved drafts. Both are standard uncompressed ZIP (STORE) containers, with no executable code. Export requires canonical valid bundles. Import verifies CRC32, allowed exact entry names, local/central directory consistency, SHA-256 asset contents, manifest version, project count, unique references, and canonical Workflow schema. Unknown/extra entries, unsupported formats, missing images, unsafe data, compressed/encrypted/ZIP64 archives are rejected. There is no filesystem extraction. Archive format is intentionally narrow; a general-purpose ZIP editor may emit compressed or otherwise unsupported entries. Re-export through Automation Studio rather than repacking manually.

```
manifest.json                format, version, kind, count, asset IDs
projects/0.json              packed bundle + folder and tags
assets/<sha256>.json         canonical RGB template + ID
```

Limits: 32 MiB archive, 2,000 entries, 100 projects, approximately 12 million JSON characters after hydration for a restore batch, plus existing canonical bundle budgets. Backup restore assigns fresh project IDs and commits as an atomic batch; conflicts or storage failures abort the transaction. It does not merge or replace existing projects. Single-project import opens an editable new working copy; save explicitly. JSON import/export remain supported without metadata normalization (JSON exports canonical inline Workflow only). File contents are **not encrypted** or signed; CRC and hash verify consistency, not author trust. Review before sharing or executing. Never import arbitrary executable code.

## Verification

Offline core tests exercise packaging, deduplication and hydration, malformed archive rejection, metadata, optimistic versions, and typed service delegation. Dependency-backed IndexedDB tests cover real transaction behavior, migration, pruning and cleanup, but are pending in the current environment. UI and real Chrome manual tests remain open. See PHASE_10_REPORT.md.
