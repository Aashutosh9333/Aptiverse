# APTIVERSE — P37 INSTITUTION WORKSPACE

## Purpose
Institution management extension of Aptiverse (not separate ERP/LMS): multi-tenant workspaces, departments, programs, permissions; students, instructors, cohorts, curriculum, engineering projects/reviews/evidence, academic analytics, career development/placement outcomes. Shared infrastructure, isolated institutional data/permissions; reuse P01–P36 capabilities.

## Route
`/institutions/[orgId]`

## Resources
- Design image: `../designs/P37-screen.png`
- System design SVG: `../svg/P37-p37-2.svg`
- Extra files: designs/p37-institution/p37.html, p37-1.html

## Roles (separate from platform admin)
Institution Owner, Institution Administrator, Department Head, Instructor, Teaching Assistant, Academic Coordinator, Placement Coordinator, Research Coordinator, Engineering Reviewer, Student, Auditor (read-only).

## Database entities (proposed)
institutions, institution_memberships, departments, department_memberships, academic_programs, academic_years, academic_terms, cohorts, cohort_memberships, cohort_instructors, institution_invitations, student_import_jobs, curriculum_assignments, learning_assignment_participants, project_assignments, project_assignment_participants, assessment_assignments, assessment_attempts, assessment_results, institution_announcements, academic_events, research_assignments, placement_campaigns, placement_outcomes, institution_report_jobs, institution_audit_events. Reuse organization/user/role/learning/project/review/evidence tables.

## API (base /api/v1/institutions)
GET /, /:id, PATCH /:id, GET overview/analytics/students/instructors/departments/cohorts/career-readiness/placement-outcomes/members/calendar/audit-logs; POST invitations, student-imports, departments, cohorts, curriculum/project/assessment/research assignments, announcements, reports. Every endpoint validates institution scope server-side.

## Priorities
1 identity/memberships/tenant isolation, 2 departments/students/instructors, 3 cohorts/curriculum, 4 projects/reviews, 5 assessments/analytics, 6 reports/announcements/calendar, 7 research/community, 8 career/placement.

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
