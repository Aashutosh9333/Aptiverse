# APTIVERSE — P25 CANDIDATE REVIEW

## Purpose
Detailed candidate evaluation workspace: resume, portfolio, projects, engineering evidence, screening answers, assessments, interview feedback before hiring decisions. Connects demonstrated engineering ability with career opportunities.

## Route
`/hire/applications/[applicationId]`

## Resources
- Design image: `../designs/P25-screen.png`
- System design SVG: `../svg/P25-p25.svg`

## Evidence classification
Self-reported (declared) · Curriculum exposure (learning) · Project-documented (in submitted project) · Review-backed (criteria accepted in review) · Not Yet Assessed · Revoked (no longer valid). Distinguishes learning, implementation and reviewed achievement without unsupported competence claims.

## Evaluation model
Human reviewer enters ratings (7 criteria); never auto-calculated. Recommendation: More information / Proceed / Hold / Do not proceed + rationale.

## Important architecture decisions

| Decision | Reason |
|---|---|
| Dedicated candidate review page | Provide sufficient space for detailed engineering evaluation |
| Two-column workspace | Review candidate information while recording evaluations |
| Immutable application snapshots | Preserve originally submitted materials |
| Current evidence validity checks | Prevent reliance on revoked evidence |
| Job-specific scorecard templates | Evaluate against relevant role requirements |
| Versioned scorecards | Preserve evaluation history |
| Independent reviewer evaluations | Reduce influence from other reviewers' opinions |
| Secure resume viewer | Protect private applicant documents |
| Context-preserving project drawers | Avoid interrupting candidate review |
| Shared P12 evidence infrastructure | Maintain a single authoritative evidence system |
| Shared P24 stage transitions | Maintain recruitment workflow integrity |
| Separate internal and public feedback | Protect confidential hiring discussions |
| Human-led hiring decisions | Prevent unsupported automated recruitment judgments |
| Shared P26 communication | Avoid duplicate messaging infrastructure |
| Previous/next candidate navigation | Improve reviewer efficiency |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
