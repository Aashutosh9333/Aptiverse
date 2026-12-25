# B06 Database Design

Migration `20261224600000_b06_recruitment_ats` — additive only, no dropped
tables/columns. 84 → 103 Prisma models (+19). Field detail:
`docs/database/data-dictionary.md`; diagram: `docs/database/er-diagram.md`.

New models: OrganizationInvitation, HiringTeamMember, RecruitmentPipeline,
PipelineStage, ApplicationStageHistory, CandidateNote, CandidateTag,
ApplicationTag, EvaluationCriterion, CandidateEvaluation,
EvaluationCriterionResult, InterviewParticipant, InterviewFeedback,
InterviewHistory, JobOffer, OfferRevision, ApplicationInformationRequest,
JobRevision, RecruitmentAuditLog.

Altered additively: `Job.department`; `JobScreeningQuestion.version`;
`JobApplication.currentStageId/stageEnteredAt/assignedToId/
rejectionReasonCode`; `ApplicationInterview.organizationId/jobId/title/
kind/instructions/cancelledAt/completedAt/version` (org/job backfilled from
application/job); `OrganizationMember` role/status CHECKs widened.

Integrity: FKs to organization/job/application/user throughout; CHECKs for
role/status/kind enums and score/compensation ranges; partial unique
indexes — one pending invitation per (organizationId, normalizedEmail),
one active offer per application, one draft evaluation per
(applicationId, evaluatorId); unique (jobId,userId) team,
(applicationId,tagId), (interviewId,userId), (interviewId,authorId)
feedback; trigram indexes on `JobApplication.fullName/email` for candidate
search; append-only trigger on `RecruitmentAuditLog`. All timestamps UTC.
Multi-row writes (stage move + histories + notification + audit; offer
actions; interview schedule + stage sync) run in transactions; optimistic
`version` checks return 409 on stale writes; unique violations map to 409.
