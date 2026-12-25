# B09 Architecture

Modules: `apps/api/src/modules/curriculum/{content,core,routes}.ts` mounted
before legacy stubs in `app.ts`. content.ts = Zod document/block/question
schemas, grading, markdown, quality gates, SVG sanitize, template
generation. core.ts = role→permission matrix, actor loading, audit/notify,
cycle detection, legacy status sync. routes.ts = thin handlers, transactions
for multi-write invariants, unique constraints as race backstop (P2002→409).

Data flow: author draft (revision) → submit (immutable snapshot + quality
gate) → reviewer approve/request-changes → publisher publish (immutable
LessonVersion + pointer + publication + audit + notification, one tx) →
learner reads published pointer only. PostgreSQL authoritative; no cache
that can serve drafts; search indexes live rows only (B01).
