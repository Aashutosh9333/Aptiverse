# APTIVERSE — P15 PROJECT CATALOGUE

## Purpose
Project discovery: guided/independent, categories, preview, start/create/archive.

## Route
`/projects`

## Resources
- Design image: `../designs/P15-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Reuse submission/review/evidence | Projects feed P16 → review → P12; no duplicate workflow. |
| Guided vs independent modes | Milestone-guided or self-directed building. |
| Review availability labelled | Self-reported vs review-backed kept transparent. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
