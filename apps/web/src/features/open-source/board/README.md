# P08 — Open-source board

Route: `/open-source`

Access: Public

Contribution board over a demo task catalogue with internal Aptiverse Tasks
and external GitHub issues clearly separated: GitHub connect banner, stats,
tabs (Discover Tasks / Explore Projects / My Contributions / Saved
Opportunities / My Reviews from the mock store), search + source switch +
category chips, recommended tasks, available opportunities (list/grid),
pagination, and a sidebar (readiness, recommended projects, recent
activity, build-proof card).

Structure: `OpenSourceBoard.tsx` composes sections from `components/`;
state and filtering in `hooks/useOpenSourceBoard.ts` + `utils/filterTasks.ts`;
tasks in `data/tasks.mock.ts`, static page data in `data/board.data.ts`,
tab/source unions in `types/board.types.ts`.
