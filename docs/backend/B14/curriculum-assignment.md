# Curriculum Assignment

## Model
`CohortCurriculum` assigns catalogue content to a cohort by reference: `kind` ∈ `LEARNING_PATH`, `COURSE`, `TOPIC`, `PROJECT`, `RESOURCE`, `QUIZ`, plus `refId` and a **title snapshot**. The snapshot means catalogue renames or removals never break or silently rewrite cohort records. For `QUIZ`, `refId` is a Topic id; answer keys are never read or stored by B14.

## Endpoints
`GET/POST/PATCH/DELETE /cohorts/:cohortId/curriculum`, gated by `institution.curriculum.manage` for writes (director, department head, program coordinator, instructor) and cohort read scope for reads. Ordering/required flags are cohort-local metadata; the underlying catalogue item is shared platform data, referenced not copied.

## Progress is real, not simulated
`GET /cohorts/:cohortId/progress`, `GET /cohorts/:cohortId/students/:studentId/progress`, and `GET /users/me/academic-progress` read actual `Enrollment`, `TopicProgress`, `QuizAttempt`, and `ProjectEnrollment` rows. A student with no activity shows no progress — B14 never fabricates completion percentages. Curriculum percent feeds completion eligibility (default threshold 80%, institution-configurable).

## Known limitation
Curriculum and resource assignment require an existing catalogue `refId`; there is no free-form/external-URL curriculum item type in B14. Institution/cohort resource shelves (`InstitutionResource`) likewise link catalogue `Resource` rows only. External-link curriculum is a future extension, not a hidden capability.
