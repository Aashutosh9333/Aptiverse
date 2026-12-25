# APTIVERSE — P19 PUBLIC PORTFOLIO

## Purpose
Standalone public portfolio for recruiters/employers/community.

## Route
`/p/[handle]`

## Resources
- Design image: `../designs/P19-screen.png`
- System design SVG: `../svg/P19-p19.svg`

## Important architecture decisions

| Decision | Reason |
|---|---|
| Standalone public layout | No app sidebar; username URL; server-rendered direction for SEO. |
| Live evidence validation | Revoked evidence shown revoked; no stale verification. |
| No arbitrary skill percentages | Evidence counts instead of proficiency claims. |
| Privacy-aware contact | Personal contact details protected; private/unpublished/not-found states. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
