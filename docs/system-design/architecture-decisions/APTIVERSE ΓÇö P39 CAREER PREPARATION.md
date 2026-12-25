# APTIVERSE — P39 CAREER PREPARATION

## Purpose
Career planning/preparation layer connecting learning ecosystem to career: skill gaps, resume builder, portfolio readiness, technical practice, interview preparation. Journey Learn → Build → Get Reviewed → Prove Skills → Prepare → Apply → Interview. P40 = interview simulation/evaluation; shared practice records.

## Route
`/career`

## Resources
- Design image: `../designs/P39-screen.png`
- System design SVG: `../svg/P39-p39.svg`

## Database entities (proposed)
career_goals, career_role_templates, career_role_competencies, preparation_plan_templates, career_preparation_plans, preparation_milestones, preparation_tasks, preparation_task_activity, preparation_checklists, preparation_checklist_items, career_skill_assessments, skill_evidence_references, resumes, resume_versions, resume_sections, resume_analysis_results, resume_export_jobs, technical_question_collections, question_practice_attempts, revision_queue_items, career_resource_references, career_coaching_conversations, career_coaching_suggestions. Reuse existing Prisma models where equivalent.

## API (base /api/v1/career)
GET preparation/overview, goals CRUD, role-templates, preparation-plans CRUD + milestones, preparation-tasks CRUD + complete, skill-gaps + detail, resumes CRUD + versions/analyze/exports, portfolio-readiness, practice/questions/attempts/revision-queue, preparation/analytics, resources, coach conversations/messages/apply suggestion (user-approved only).

## Rules
- Skill coverage = documented competencies vs target, not employability score; evidence classification honest.
- AI coach suggestions user-approved before applying; no guaranteed placement claims.

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
