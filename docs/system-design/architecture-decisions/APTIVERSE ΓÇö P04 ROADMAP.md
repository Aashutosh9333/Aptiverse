# APTIVERSE — P04 ROADMAP

## Purpose
Path roadmap: modules, lessons, progress, current lesson.

## Route
`/learn/[pathSlug]`

## Resources
- Design image: `../designs/P04-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| DB-driven content tree | Path → module → topic; canonical topic IDs reusable across paths. |
| Prerequisites as relationships | Not hardcoded ordering inside topics. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
