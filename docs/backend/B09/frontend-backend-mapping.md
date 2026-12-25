# B09 Frontend–Backend Mapping (P28 A–H + P29 + learning)

Audit before B09: P28 (`/studio`) and P29 (`/studio/topics/[topicId]`) were
complete UI over `curriculum.mock.ts` / `lesson-editor.mock.ts` Zustand sample
state; every service file was an endpoint-contract stub; legacy
paths/topics/exercises/manage API modules were seed-data or 501. Learner
paths/topics existed as thin `LearningPath`/`Topic` rows (status/module label
only) with enrollment/progress/bookmark/quiz FKs.

| Surface | Before | B09 backend | Frontend wiring |
|---|---|---|---|
| P28 A Overview/metrics | sample totals (36/428/1248) | `GET /curriculum/bootstrap` actual counts | TanStack Query → Zustand hydrate; real totals |
| P28 B Create path/course/module | local add | POST paths/courses/modules, slug 409 | store actions call API + refetch |
| P28 C AI generator | simulated timer + local path | POST generate (template simulation) + explicit import-as-draft | real proposal id, import action |
| P28 D Curriculum tree | mock tree, local move/remove | bootstrap tree; reorder endpoints; archive | keyboard move buttons call reorder APIs |
| P28 E Courses | mock rows | courses CRUD/duplicate/archive, PathCourse attach/reorder | real rows, attach by reference |
| P28 F Resources | mock rows | resources CRUD dedupe by URL, lesson attach | real catalog |
| P28 G Assessment/exercise | mock rows | assessment/exercise versions per topic | exercise drawer creates draft version |
| P28 H Reviews/validation/publish/schedule | local decide/publish | reviews, quality validate, publish, schedule+process-due | decide/publish/submit call API |
| P29 metadata/draft | localStorage sample | GET/PUT draft with revision | hydrate once, debounced autosave, conflict dialog |
| P29 rich/blocks/markdown/Monaco | local blocks | structured document schema (blocks incl. code) | same editor components, server document |
| P29 objectives/quiz/exercise/resources/assets | local | objectives in document; assessment/exercise versions; resource attach; assets | builders create versions; picker attaches |
| P29 preview/versions/review/publication | sample versions | preview, versions/compare/restore, review, publish/rollback | real version list, restore, submit/publish |
| Learner P02/P03/P04/P05/P07/P13/P14 | mock catalogue/roadmap/lesson; search live-only | published paths/path/topic, attempts | PublishedPaths/PathDetail/Lesson panels; search unchanged live-only |

Mock files deleted: `curriculum/data/curriculum.mock.ts`,
`lesson-editor/data/lesson-editor.mock.ts`. No sample fallback on API error:
P28/P29 show a role-gate message. Remaining illustrative panels inside
P02–P05 (pre-B09 scope) still exist below the real published panels; the
published hierarchy, lesson, assessment and exercise data are real and
draft-excluded. See completion-report limitations.
