# P09 — Task brief

Route: `/tasks/[taskId]`

Access: Public · member claims

Illustrative APT-104 task brief with mock-store claim journey: claim wiring
(including the duplicate-claim message), acceptance-criteria self-check
counter, progress behaviour demos and the shared `SubmitDrawer`
(`@/components/mock/SubmitDrawer`) for submitting a claimed task.

Structure:

- `TaskBrief.tsx` — page composition only.
- `components/` — `TaskHeader`, `TaskStepper`, `TaskTabs`, `OverviewSections`,
  `ComponentApiSection`, `ProgressDemo`, `AcceptanceChecklist`,
  `GuidelinesSections`, `SubmitPanel`, `TaskSidebar`.
- `hooks/useTaskBrief.ts` — route id, claim/save/checklist/submit-drawer state.
- `data/task.mock.ts` — demo brief content (requirements, criteria, code samples).
- `types/task.types.ts` — requirement/spec/detail row and demo types.

Edge case: On a claim conflict, refresh availability and offer a similar task. Guests keep their draft through sign-in.
