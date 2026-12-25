# APTIVERSE — P38 COHORT DETAIL

## Purpose
Academic execution layer for one cohort: student roster/support, versioned curriculum, assignment center, engineering projects/teams, assessments & gradebook, engineering reviews/evidence, research & community, cohort analytics. P37 = institutional management, P38 = cohort execution, shared backend.

## Route
`/institutions/[orgId]/cohorts/[cohortId]`

## Resources
- Design image: `../designs/P38-screen.png`
- System design SVG: `../svg/P38-p38.svg`

## Database entities (proposed)
cohorts, cohort_memberships, cohort_instructors, cohort_curriculum_assignments, cohort_milestones, academic_assignments, assignment_participants, assignment_submissions, assignment_submission_versions, assignment_feedback, assignment_deadline_revisions, project_teams, project_team_memberships, assessment_assignments, assessment_attempts, assessment_results, grading_policies, grade_revisions, research_assignments, academic_support_plans, academic_support_followups. Reuse P37 schema/domain models.

## API (base /api/v1/institutions/:institutionId/cohorts/:cohortId)
GET/PATCH /, GET overview/students/instructors/curriculum/assignments/projects/assessments/gradebook/reviews/research/calendar/analytics; POST memberships, instructors, curriculum-assignments, assignments + publish/submissions/deadline-revisions, project-teams, grade-publications, support-plans, announcements, reports, archive; DELETE memberships/:id.

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
