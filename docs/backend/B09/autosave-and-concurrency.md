# Autosave and Concurrency

Draft PUT/PATCH carries the loaded `revision`; mismatch → 409
DRAFT_CONFLICT with currentRevision, never silent overwrite. Editor states:
dirty → saving → saved; conflict opens the conflict dialog and keeps a
browser recovery copy; offline/failed keep the copy and surface status.
Debounce 1.2s, manual Save button, one in-flight save. This is optimistic
concurrency for a single author, not real-time collaboration — no
collaborative claim. Hierarchy patches use the same revision pattern;
reorders are transactional exact-set rewrites.
