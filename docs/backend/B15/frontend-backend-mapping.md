# B15 Frontend-Backend Mapping (P39 /career)

Status: implemented build-only (full regression after B18). Not production, not deployed.
Honesty rules: readiness = Career Preparation Readiness (never hiring probability);
self-reported != verified; ATS = heuristic; no auto-application; AI unavailable (B17 skipped for now, next version).

| P39 surface | Backend |
|---|---|
| Overview/KPIs/readiness | GET /users/me/career/overview |
| Goal drawer/role selector/preferences | GET /career/roles, goals CRUD, PATCH profile |
| Roadmap/plan wizard/calendar | roadmap generate/get, plan item PATCH, tasks |
| Skill gap analysis | GET /career/goals/:id/skill-gaps |
| Resume builder/templates/versions/export/analysis | /resumes CRUD, versions, analyze, tailor, export (blob) |
| Portfolio tab | GET /users/me/career/portfolio (B04 reuse); demo-labelled module content where no endpoint |
| Practice tab | interview-prep checklist API; real sessions = B16, demo-labelled |
| Resources tab | recommendations/learning (published only) |
| Analytics | GET /users/me/career/analytics |
| AI coach | GET /career/ai/status (unavailable, labelled simulation) |
| Cover letters | API + hook wired; no P39 UI surface existed |

Guest: sample data under visible Demo banner. Authenticated: stores hydrate
from API, seed cleared first, errors surface — no mock fallback.
