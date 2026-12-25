# APTIVERSE — P24 JOB PIPELINE

## Purpose
Employer ATS: manage candidates through recruitment stages on an interactive Kanban board, evaluate engineering evidence, assign reviewers, coordinate hiring decisions. Journey: P23 Hiring Workspace → P24 Job Pipeline → P25 Candidate Review.

## Route
`/hire/jobs/[jobId]`

## Resources
- Design image: `../designs/P24-screen.png`
- System design SVG: `../svg/P24-p24.svg`

## Important architecture decisions

| Decision | Reason |
|---|---|
| Kanban-first interface | Visual recruitment management |
| Alternative list view | Efficient management of large applicant volumes |
| Horizontally scrollable board | Maintain readable candidate cards |
| Collapsible sidebar | Maximize available workspace |
| Context-preserving candidate drawer | Avoid losing pipeline position |
| Accessible drag-and-drop | Efficient stage management with keyboard alternatives |
| Backend-controlled transitions | Protect recruitment workflow integrity |
| Optimistic concurrency control | Prevent conflicting recruiter updates |
| Versioned pipeline configuration | Preserve historical recruitment context |
| Progressive column loading | Support large applicant volumes |
| Shared application records | Synchronize P22, P23, P24 and P25 |
| Separate UI and server state | Avoid duplicated application data |
| Human-led hiring decisions | Avoid misleading automated candidate rankings |
| Reuse P23 recruitment components | Reduce duplicated implementation |
| Dedicated P25 candidate review | Keep detailed evaluation separate from pipeline management |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
