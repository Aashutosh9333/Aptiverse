# APTIVERSE — P07 RESOURCE LIBRARY

## Purpose
Free resource library + Open Resource Finder.

## Route
`/library`

## Resources
- Design image: `../designs/P07-screen.png`
- System design SVG: `../svg/P07-07_page.svg`, `../svg/P07-07_page1.svg`

## Important architecture decisions

| Decision | Reason |
|---|---|
| Centralized resource repository | Curated real resources with real URLs; no fabricated results. |
| PostgreSQL FTS + pg_trgm first | No Elasticsearch/paid vector search initially; zero-cost. |
| External linking + citations | Host third-party content only where license permits; else metadata + link. |
| Many-to-many collections | Saved resources, collections, submissions with moderation. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
