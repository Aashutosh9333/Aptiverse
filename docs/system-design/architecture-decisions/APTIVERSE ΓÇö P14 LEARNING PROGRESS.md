# APTIVERSE — P14 LEARNING PROGRESS

## Purpose
Learning analytics: metrics, activity, streaks, heatmap, skills, goals.

## Route
`/learn/progress`

## Resources
- Design image: `../designs/P14-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Coverage is not verified skill | Curriculum coverage never presented as professional skill score. |
| Derived from real records | Progress/streak/time computed from learning events when backend analytics lands. |
| Goals + export | Create/edit goal dialog; CSV export of progress report. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
