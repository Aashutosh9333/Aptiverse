# B09 Completion Report

Verdict: COMPLETE WITH MINOR ISSUES (limitations below).

Delivered: hierarchy Path→Course→Module→Topic→LessonVersion/blocks with
reusable courses; 5 curriculum roles + permission matrix; 22 new models
(148 total) + additive migration with triggers; path/course/module/topic
CRUD/duplicate/archive/restore/reorder/move; prerequisites with cycle
detection; lesson draft autosave with optimistic concurrency; structured
block document (19 types) + markdown import/export; Monaco/Tiptap editor
preserved on server documents; assessment versions with server grading;
exercise versions with private-test protection; resources/assets; editorial
review with snapshot/stale checks; quality gates; publish/unpublish/
rollback; operator-processed scheduled publishing; progress compatibility;
actual-count analytics; template-simulation generation with draft-only
import; JSON/Markdown/CSV import-export; audit + notifications; idempotent
seed; P28/P29 real wiring (mock files deleted); learner published panels;
OpenAPI 329→405 paths / 399→492 ops; contracts updated.

Minor issues / limitations:
- AI generation is a labelled deterministic template simulation; no
  provider until B17. Code execution/grading unavailable until B16;
  exercise submissions are stored only.
- Scheduled publishing has no background worker; operator must call
  process-due. Not automatic.
- Assets use inline DB storage (≤700KB); production needs object storage +
  malware scanning.
- P02–P05 retain pre-existing illustrative panels below the new real
  published panels; full mock removal for those pages is outside B09 scope.
- Bootstrap/tree reads are bounded (200/500/1000) rather than paginated.
- E2E network-fulfilled (live API in integration), B01–B08 pattern.

Verification: unit 139, integration 156, e2e 54, lint/typecheck/build clean.

B10 readiness: curriculum audit, roles and content states are seams for
moderation/admin; no B09 rework needed. Human boundaries B10–B17 respected:
no moderation console, forums, cohorts, AI provider or execution built.
