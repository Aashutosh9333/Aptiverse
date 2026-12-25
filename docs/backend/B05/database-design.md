# B05 Database Design

69 → 84 models (+15): Organization, OrganizationMember, Job, JobSkill,
JobScreeningQuestion, JobStatusHistory, SavedJob, JobAlert,
JobApplication, ApplicationSnapshot, ApplicationDocument,
ApplicationEvidenceSelection, ApplicationAnswer,
ApplicationStatusHistory, ApplicationInterview.
Migration `20261224500000_b05_jobs_applications` additive/non-destructive
(unmanaged B01/B02/B04 FTS drops filtered; MediaAsset kind check widened).

Uniques: org slug, job slug, (org,user) membership, saved (user,job),
job skill (job,normalizedName,kind), question (job,position),
answer (application,question), snapshot (application),
evidence/project selection per application, idempotency
(candidate,idempotencyKey), partial unique active native application
(candidate,job) WHERE source=native AND status<>WITHDRAWN.
Checks: enums, salary order, experience order, deadline>published,
positions>=1, application subject (native job XOR external fields),
evidence XOR project, interview duration. Indexes: catalogue
(status,publishedAt), org jobs, category/type/workplace, deadline,
candidate status, job status, history timelines; Job generated
tsvector + GIN + title trigram. Timestamps UTC. History/snapshot
append-only (no update/delete endpoints).
