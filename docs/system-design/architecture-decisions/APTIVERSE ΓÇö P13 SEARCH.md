# APTIVERSE — P13 SEARCH

## Purpose
Global search across paths, lessons, projects, resources, contributions, jobs, notes.

## Route
`/search`

## Resources
- Design image: `../designs/P13-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Type-tabbed results | Counts labelled; keyword highlighting; filters + sort + grid/list. |
| Personal notes searchable | Own notes included as My Notes results. |
| PG FTS direction | Real index via PostgreSQL full-text; sample index until backend search lands. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
