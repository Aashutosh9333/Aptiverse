# B15 Model Reuse Audit

Status: implemented build-only (full regression after B18). Not production, not deployed.
Honesty rules: readiness = Career Preparation Readiness (never hiring probability);
self-reported != verified; ATS = heuristic; no auto-application; AI unavailable (B17 skipped for now, next version).

Reused, not duplicated: User/UserProfile/Portfolio/PortfolioSkill/Skill
(B04/B02), SkillEvidence (B03), LearningPath/Topic/TopicProgress/
CurriculumSkillLink (B01/B09), Project/ProjectEnrollment (B02),
Education/Experience/Certification/SocialLink records (B04),
Job/JobSkill/JobApplication/ApplicationSnapshot/ApplicationDocument/
SavedJob (B05/B06), Organization/InstitutionRoleAssignment/
CohortMembership/AcademicCompletionRecord (B14), UserPaper (B13),
CareerPreference (B08 settings surface; B15 profile mirrors shared
fields), Notification + LearningActivity (activity timeline reuse),
AdminAuditLog (B10). New models only where no owner existed: career
profile/role catalogue/goals/plans/readiness/tasks, resumes/versions/
templates/analyses, cover letters, exports, milestones, behavioral
notes, interview prep progress, document shares (20 models).
