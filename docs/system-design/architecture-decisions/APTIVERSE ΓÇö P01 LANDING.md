# APTIVERSE — P01 LANDING

## Purpose
Public landing: value proposition, pillars, paths, journey, proof profile.

## Route
`/`

## Resources
- Design image: `../designs/P01-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Sample/demo labelling | Demo stats and non-live paths labelled; no fabricated traction claims. |
| DEVNOTES palette | Exact DEVNOTES tokens; no separate landing palette. |
| Guest-first entry | Explore before signup; auth only when saving/claiming. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
