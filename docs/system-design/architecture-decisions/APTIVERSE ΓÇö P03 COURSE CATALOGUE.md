# APTIVERSE — P03 COURSE CATALOGUE

## Purpose
Learning path catalogue with search, tabs, save, enroll.

## Route
`/learn`

## Resources
- Design image: `../designs/P03-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Only live paths enrollable | Coming-soon paths labelled; enrollment persisted/API-backed. |
| Reusable catalogue pattern | Search + chips + tabs + grid/list reused across catalogue pages. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
