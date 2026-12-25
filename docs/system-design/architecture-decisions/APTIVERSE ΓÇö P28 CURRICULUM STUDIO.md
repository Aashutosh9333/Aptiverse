# APTIVERSE — P28 CURRICULUM STUDIO

## Purpose
Content management engine behind AptiLearn: authorized instructors/curriculum managers create, organize, review and publish learning paths, courses, modules, lessons, exercises and resources.

## Route
`/studio`

## Resources
- Design image: `../designs/P28-screen.png`
- System design SVG: `../svg/P28-p28-1.svg`, `../svg/P28-p28-2.svg`

## Database entities (proposed)
learning_paths, learning_path_versions, courses, course_versions, learning_path_courses, modules, module_contents, lessons, lesson_versions, exercises, exercise_versions, exercise_test_cases, resources, curriculum_resources, learning_objectives, curriculum_prerequisites, content_reviews, content_review_feedback, publishing_releases, ai_generation_jobs, enrollments, learning_progress, curriculum_migrations, audit_logs. Extend Prototype V1 learning entities, do not duplicate. AI/manual content passes validation + human review before learners.

## Important architecture decisions

| Decision | Reason |
|---|---|
| Centralized Curriculum Studio | Manage learning content from one workspace |
| Reusable courses | Avoid duplicating courses across learning paths |
| Expandable curriculum tree | Simplify complex curriculum organization |
| AI-assisted draft generation | Accelerate curriculum creation |
| Human approval before publishing | Protect technical and educational quality |
| Immutable published versions | Preserve content consistency |
| Version-aware enrollment | Protect existing learner progress |
| Shared learner preview components | Maintain consistency with P03–P05 |
| Dedicated P29 Lesson Editor | Separate curriculum organization from detailed lesson authoring |
| Dependency validation | Prevent invalid learning sequences |
| Isolated code execution | Protect backend infrastructure |
| Context-preserving drawers | Reduce unnecessary navigation |
| Transactional publishing | Prevent inconsistent curriculum releases |
| Role-based permissions | Prevent unauthorized content modifications |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
