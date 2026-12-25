# APTIVERSE — P21 JOB AND APPLICATION

## Purpose
Job details + five-step application wizard in one drawer.

## Route
`/jobs/[jobId]`

## Resources
- Design image: `../designs/P21-screen.png`
- System design SVG: `../svg/P21-p21.svg`

## Important architecture decisions

| Decision | Reason |
|---|---|
| Single job details page | Reduce unnecessary screens; preserve job context. |
| Five-step application drawer | Personal → Resume/Portfolio → Projects/Evidence → Screening → Review/Submit. |
| Persistent drafts | Continue/discard draft; unsaved-changes protection. |
| Application snapshots | Information preserved exactly as submitted. |
| Explicit sharing consent | Applicant controls shared resume/portfolio/evidence. |
| Idempotent submission + transactions | No duplicate applications; consistent data. |
| Live evidence validation | Only eligible, non-revoked evidence selectable. |
| Human hiring decisions | No automated employability judgments. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
