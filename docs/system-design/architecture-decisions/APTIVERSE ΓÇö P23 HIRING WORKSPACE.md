# APTIVERSE — P23 HIRING WORKSPACE

## Purpose
Employer-side recruitment workspace: publish jobs, manage applicants and pipelines, coordinate hiring teams, discover developers through engineering achievements.

## Route
`/hire`

## Resources
- Design image: `../designs/P23-screen.png`
- System design SVG: `../svg/P23-p23.svg`

## Important architecture decisions

| Decision | Reason |
|---|---|
| Separate employer workspace | Keep developer and recruiter experiences focused |
| Multi-organization membership | Allow users to participate in multiple companies |
| Organization-specific permissions | Prevent cross-company data exposure |
| Six-step job creation wizard | Simplify complex job posting forms |
| Context-preserving drawers | Reduce unnecessary standalone pages |
| Shared recruitment domain | Synchronize candidate and employer applications |
| Configurable hiring stages | Support different company recruitment processes |
| Versioned job postings | Preserve historical application context |
| Human-led candidate evaluation | Avoid misleading automated hiring decisions |
| Optional engineering evidence | Support developers with external experience |
| Private recruitment assessments | Protect candidate work |
| Offer approval workflow | Prevent unauthorized employment offers |
| Shared notification system | Synchronize recruitment updates |
| Reuse P26 and P27 | Avoid duplicate messaging and settings modules |

## Permission model (proposed default)
Owner/Admin: all. Hiring Manager: create/publish jobs, assigned candidate review/stages/interviews, offers if authorized. Recruiter: assigned jobs, publish/stage/offer-issue if authorized, schedule interviews. Reviewer: assigned candidate review + technical feedback. Interviewer: assigned review + feedback. Actual access enforced server-side via organization membership, resource assignments and permissions.

## Job creation wizard (6 steps, one drawer)
Job Basics → Description & Responsibilities → Skills & Requirements → Compensation & Benefits → Application & Hiring Process → Review & Publish. Published job appears in P20 Job Board.

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
