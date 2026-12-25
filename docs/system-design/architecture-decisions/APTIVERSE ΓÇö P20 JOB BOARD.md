# APTIVERSE — P20 JOB BOARD

## Purpose
Job discovery with skill alignment and portfolio-powered applications.

## Route
`/jobs`

## Resources
- Design image: `../designs/P20-screen.png`
- System design SVG: `../svg/P20-p20.svg`

## Important architecture decisions

| Decision | Reason |
|---|---|
| Split-pane discovery | Browse without losing search context; preview panel. |
| Skill coverage, not employability scores | No misleading hiring predictions or automated rejection. |
| Transparent compensation | Salary ranges shown; fictional sample listings labelled. |
| Private career preferences | Never shown to employers; configurable job alerts. |
| Reuse P12/P18-P19 | Evidence + portfolio power applications. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
